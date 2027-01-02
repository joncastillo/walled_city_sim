"""Publish a checked change in one SQLite transaction, including the ordinary task board."""
import json
import sqlite3
from pathlib import Path

from d1 import literal as q, statement
from .stages import CHECKS, current, digest, encode, instruction, key, task_id

SCHEMA = Path(__file__).with_name("schema.sql").read_text("ascii")


class Database:
    def __init__(self,local=None,*,map_name=None):
        self.local = local
        self.map_name = map_name
        if local is None and not map_name:
            raise ValueError("Select the installed map database")

    def script(self,sql):
        if self.local is None:
            import service
            return [list(map(lambda r:dict(zip(result["columns"],r)), result["rows"]))
                    for result in service.query(sql,map_name=self.map_name)]
        results = []
        self.local.execute("begin immediate")
        try:
            pending = ""
            for part in sql.split(";"):
                pending += part+";"
                if not sqlite3.complete_statement(pending):
                    continue
                cur = self.local.execute(pending)
                results.append([dict(row) for row in cur])
                pending = ""
            if pending.strip("; \n\r\t"):
                raise ValueError("Incomplete statement")
            self.local.commit()
        except BaseException:
            self.local.rollback()
            raise
        return results

    def rows(self,sql,*args):
        return self.script(statement(sql,args))[-1]

    def available(self):
        return bool(self.rows("select name from sqlite_master where name='area_queue'"))

    def install(self,scene,project):
        if self.map_name and scene!=self.map_name:
            raise ValueError("Wrong map database")
        self.script(SCHEMA + statement("insert into scenes(id,project) values(?,?) on conflict do nothing",
                    (key(scene),key(project)))+";"+statement(
                    "insert into area_queue(scene) select id from scenes where id=? and project=? on conflict do nothing",
                    (scene,project)))
        if not self.rows("select id from scenes where id=? and project=?",scene,project):
            raise ValueError("The scene belongs to another project")

    def snapshot(self,scene):
        if not self.available():
            return None,{}
        header,rows = self.script("select * from area_queue where scene="+q(scene)+";"+
            """select a.area,a.wave,a.priority,a.stamp,a.state,a.record,a.task,p.state dispatch
               from area_progress a left join area_packets p on p.task=a.task and p.scene=a.scene
               where a.scene="""+q(scene))
        for row in rows:
            row["record"] = json.loads(row["record"])
        return (header[0] if header else None),{r["area"]:r for r in rows}


def scratch():
    db = sqlite3.connect(":memory:",isolation_level=None)
    db.row_factory = sqlite3.Row
    db.executescript("""pragma foreign_keys=on;
        create table scenes(id text primary key,project text);
        create table tasks(id text primary key,scene text references scenes,workflow text,
            description text,status text,blocker text,agent text,run text,updated text default current_timestamp);""")
    return Database(db)


def guard(header):
    """The remote service serializes writes. Reject a stale local decision inside that lock."""
    return [
        "create temp table area_guard(valid integer not null check(valid=1))",
        statement("update area_queue set revision=revision+1,updated=current_timestamp where scene=? and revision=?",
                  (header["scene"],header["revision"])),
        "insert into area_guard values(changes())",
    ]


def publish(db,lines):
    db.script(";\n".join(lines+["drop table area_guard"]))


def reason(record,all_rows):
    """A child needs the parent's shell. Check combined lighting only after child work."""
    step = current(record)
    if not step:
        return
    if step.get("blocker"):
        return step["blocker"]
    scope,stage = record["scope"],step["stage"]
    parents = sorted(set(scope.get("lots",()))|({scope["parent"]} if scope.get("parent") else set()))
    for parent in parents if stage>="03" else ():
        other = all_rows.get(parent,{}).get("record",{})
        needed = "03" if stage<"04" else "03B"
        if not any(s["stage"]==needed and s["state"]=="done" for s in other.get("steps",[])):
            return "Waiting for "+parent+" / "+needed
    if stage>="09":
        for row in all_rows.values():
            child = row["record"]
            depends = child["scope"].get("parent")==scope["area"] or scope["area"] in child["scope"].get("lots",())
            if depends and row["wave"] and current(child):
                if current(child)["stage"]<"09" or (stage=="11" and current(child)["stage"]<"11"):
                    return "Waiting for "+child["scope"]["area"]+" / "+current(child)["stage"]


def describe(row,all_rows):
    record = row["record"]
    if not row["wave"]:
        return "01","planned",None,None
    step = current(record)
    if not step:
        return None,"done",None,None
    hold = reason(record,all_rows)
    return step["stage"],"blocked" if hold else "open",task_id(record),hold


def change(db,header,before,after,action,anchor=None,wave=None,*,accepted=()):
    """Do not reset worker claims or rewrite a completed review during a refresh."""
    scene = header["scene"]
    lines = guard(header)+list(accepted)
    if anchor:
        lines.append(statement("update area_queue set wave=?,anchor=? where scene=?",(wave,key(anchor),scene)))
    count = 0
    for name,row in sorted(after.items()):
        old = before.get(name,{})
        rec = row["record"]
        scope = rec["scope"]
        if scope["scene"]!=scene or key(scope["area"])!=name:
            raise ValueError("Wrong map or area")
        stage,state,task,hold = describe(row,after)
        stamp = digest([rec,row["wave"],row["priority"],hold])
        if old.get("stamp")==stamp:
            continue
        count += 1
        prev = old.get("task")
        if prev:
            lines.append(statement("""insert into area_guard select not exists(
                select 1 from area_packets where task=? and state in ('leased','returned'))""",(prev,)))
            if prev!=task:
                done = any(s["state"]=="done" and s["version"]==current(old["record"])["version"]
                           for s in rec["steps"])
                lines.append(statement("""update tasks set status=?,blocker=?,updated=current_timestamp
                 where id=? and scene=? and status in ('open','blocked') and agent is null and run is null""",
                 ("done" if done else "blocked",None if done else "Replaced by a revised area",prev,scene)))
                lines.append("insert into area_guard values(changes())")
                lines.append(statement("update area_packets set state='retired' where task=? and state='ready'",(prev,)))
        if task:
            title = name+" / "+stage+" / "+instruction(scope,stage)
            lines.append(statement("""insert into tasks(id,scene,workflow,description,status,blocker)
                 values(?,?,?,?,?,?) on conflict(id) do update set description=excluded.description,
                 status=excluded.status,blocker=excluded.blocker,updated=current_timestamp
                 where tasks.scene=excluded.scene and tasks.workflow=excluded.workflow
                 and tasks.status in ('open','blocked') and tasks.agent is null and tasks.run is null""",
                 (task,scene,CHECKS[stage][0],title,state,hold)))
            lines.append("insert into area_guard values(changes())")
        lines.append(statement("""insert into area_progress
            (scene,area,kind,wave,priority,parent,stage,state,task,record,stamp)
            values(?,?,?,?,?,?,?,?,?,?,?) on conflict(scene,area) do update set wave=excluded.wave,
            kind=excluded.kind,priority=excluded.priority,parent=excluded.parent,stage=excluded.stage,
            state=excluded.state,task=excluded.task,record=excluded.record,stamp=excluded.stamp,updated=current_timestamp""",
            (scene,name,scope["kind"],row["wave"],row["priority"],scope.get("parent"),stage,state,task,encode(rec),stamp)))
        lines.append(statement("insert into area_history(scene,area,revision,task,action,data) values(?,?,?,?,?,?)",
                     (scene,name,header["revision"]+1,task,action,encode(rec))))
    if count or accepted:
        publish(db,lines)
    return count
