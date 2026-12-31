"""Who asked for a record or a change, and how to put one person's work back."""
import json

SYSTEM = "system"
KINDS = ("tasks", "objects", "photos", "cutouts", "library", "reviews")


def note(db, kind, key, person, before):
    """Record the person behind a new record or a change. The database itself marks new records as 'system'."""
    if kind not in KINDS or person == SYSTEM:
        return
    if before is None:
        db.execute("update requests set requested_by=? where kind=? and record=? and before is null", (person, kind, key))
    else:
        db.execute("insert into requests(kind,record,requested_by,before) values(?,?,?,?)",
                   (kind, key, person, json.dumps(dict(zip(before.keys(), before)))))


def of(db, person):
    """Everything one person asked for, newest first."""
    found = db.execute("select id,kind,record,created,before is not null changed from requests where requested_by=? order by id desc", (person,))
    return [dict(zip(row.keys(), row)) for row in found]


def reverse(db, person):
    """Put back every record that a person changed, and drop their unfinished tasks. Returns what is left to check by hand."""
    if person == SYSTEM:
        raise ValueError("Name a person. The system's own work is not reversed")
    done, left = [], []
    rows = db.execute("select id,kind,record,before from requests where requested_by=? order by id desc", (person,)).fetchall()
    for key, kind, record, before in rows:
        later = db.execute("select requested_by from requests where kind=? and record=? and id>? and requested_by<>?",
                           (kind, record, key, person)).fetchone()
        if later or not before and kind != "tasks":
            left.append(f"{kind} {record}" + (" changed later by " + later[0] if later else " added"))
        elif before:
            old = json.loads(before)
            db.execute(f"update {kind} set " + ",".join(name + "=?" for name in old) + " where id=?", (*old.values(), record))
            done.append(f"{kind} {record} put back")
        elif db.execute("update tasks set status='superseded', blocker='Request withdrawn' where id=? and status in ('open','blocked')",
                        (record,)).rowcount:
            done.append(f"tasks {record} dropped")
        else:
            left.append(f"tasks {record} already worked on")
    return {"done": done, "check by hand": left}
