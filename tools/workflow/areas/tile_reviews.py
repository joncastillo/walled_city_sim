"""Keep separate, append-only observations of an indexed source crop."""
import json

from d1 import statement
from . import stages
from .evidence import text

SCHEMA = """
create table if not exists area_photo_checks(
 scene text not null,photo text not null,records text not null,item text not null,
 revision integer not null check(revision>0),batch integer not null,
 status text not null check(status in ('retain','exclude','duplicate','hold')),
 original_key text,decision text not null,created text default current_timestamp,
 primary key(scene,photo,records,item,revision),
 foreign key(scene,photo,records) references area_photo_index);
create index if not exists photo_checks_batch on area_photo_checks(scene,photo,records,batch);
create view if not exists area_photo_latest as
 select a.* from area_photo_checks a where not exists(
   select 1 from area_photo_checks b where
   (b.scene,b.photo,b.records,b.item)=(a.scene,a.photo,a.records,a.item) and b.revision>a.revision);
"""


def annotate(db,scene,packet):
    data = db.rows("""select item,decision,revision from area_photo_latest
                   where scene=? and photo=? and records=? and batch=?""",
                   scene,packet["photo"],packet["records"],packet["batch"])
    old = {r["item"]:r for r in data}
    for row in packet["items"]:
        previous = old.get(row["key"])
        row["revision"] = previous["revision"] if previous else 0
        if previous:
            row["previous"] = json.loads(previous["decision"])
    return packet


def checked_crop(crop):
    if not isinstance(crop,list) or len(crop)!=4 or any(type(n) not in (int,float) for n in crop):
        raise ValueError("Give the reviewed box as four fractions of the original photo")
    u,v,w,h = crop
    if not (0<=u<u+w<=1 and 0<=v<v+h<=1):
        raise ValueError("Recheck the crop edges against the original")
    return crop


def record(db,scene,packet,report,save=False):
    """The source can show an object without identifying its address in the game."""
    keys = ("photo","records","original","batch")
    if any(report.get(k)!=packet[k] for k in keys):
        raise ValueError("Review the same source revision and batch")
    if stages.key(report["author"])==stages.key(report["reviewer"]):
        raise ValueError("Use a separate reviewer for this observation")
    if not report.get("items") or not text(report.get("view")):
        raise ValueError("Save the checked view and at least one observation")
    rows = {r["key"]:r for r in packet["items"]}
    scope = scene,packet["photo"],packet["records"]
    sql = ["create temp table photo_check_guard(valid integer not null check(valid=1))",
           statement("""insert into photo_check_guard select exists(select 1 from area_photo_current
                        where scene=? and photo=? and records=?)""",scope)]
    changed = set()
    for row in report["items"]:
        key = row["key"]
        src = rows.get(key)
        if not src or row.get("revision")!=src["revision"] or key in changed:
            raise ValueError("Reopen the batch to check the key and revision")
        changed.add(key)
        if row.get("status") not in ("retain","exclude","duplicate","hold") or not text(row.get("why")):
            raise ValueError("Record a supported decision and the reason")
        target = row.get("sameAs")
        if row["status"]=="duplicate":
            if target not in src.get("compare",[]):
                raise ValueError("Link the duplicate to a flagged match")
            sql.append(statement("""insert into photo_check_guard select exists(select 1 from area_photo_latest
                        where scene=? and photo=? and records=? and item=? and status='retain')""",(*scope,target)))
        elif target is not None:
            raise ValueError("Use the matching key only for duplicates")
        if row["status"]=="retain":
            checked_crop(row.get("crop",None if src.get("checkBox") else src["crop"]))
        else:
            sql.append(statement("""insert into photo_check_guard select not exists(select 1 from area_photo_latest
                        where scene=? and photo=? and records=? and original_key=? and status='duplicate')""",(*scope,key)))
        decision = dict(row,author=report["author"],reviewer=report["reviewer"],view=report["view"])
        sql.append(statement("""insert into area_photo_checks
                  (scene,photo,records,item,revision,batch,status,original_key,decision)
                  values(?,?,?,?,?,?,?,?,?)""",
                  (*scope,key,src["revision"]+1,packet["batch"],row["status"],target,stages.encode(decision))))
    # Run the same consistency checks during a preview and roll back just the preview.
    if not save:
        sql = ["savepoint photo_preview",*sql,"drop table photo_check_guard",
               "rollback to photo_preview","release photo_preview"]
    else:
        sql.append("drop table photo_check_guard")
    db.script(";\n".join(sql))
    return dict(photo=packet["photo"],batch=packet["batch"],checked=len(changed),saved=save)


def progress(db,scene):
    return db.rows("""select i.photo,i.batches,i.candidates,i.possible_twins,i.check_boxes,
                    count(c.item) reviewed,count(case when c.status='retain' then 1 end) retained,
                    count(case when c.status='hold' then 1 end) held,
                    i.candidates-count(case when c.status!='hold' then 1 end) unresolved
                    from area_photo_current i left join area_photo_latest c using(scene,photo,records)
                    where i.scene=? group by i.photo order by i.photo""",scene)
