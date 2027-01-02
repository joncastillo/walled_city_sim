"""Copy the persistent queue to a new file. The source database stays intact."""
import argparse
from contextlib import closing
from pathlib import Path
import sqlite3
import sys

HERE = Path(__file__).resolve().parent
WORKFLOW = HERE.parents[3]/"tools/workflow"
sys.path.insert(0,str(WORKFLOW))
import service
from areas.store import SCHEMA

SCENE = "kowloon-persistent"
TABLES = ("scenes","tasks","area_queue","area_progress","area_history","area_packets","area_reservations")


def read(query):
    results = query(";".join(f"select * from {t} where "+("id" if t=="scenes" else "scene")+
                             "='"+SCENE+"' order by rowid" for t in TABLES))
    return dict(zip(TABLES,results,strict=True))


def copy_queue(source,target):
    if not source["area_queue"]["rows"] or source["area_packets"]["rows"]:
        raise ValueError("Run this once before leasing work")
    if any(r["agent"] or r["run"] for row in source["tasks"]["rows"]
           for r in [dict(zip(source["tasks"]["columns"],row))]):
        raise ValueError("Check task ownership before the transfer")
    with target:
        target.execute("insert into projects(id) values(?)",(source["scenes"]["rows"][0][1],))
        for name,data in source.items():
            columns = data["columns"]
            if not all(c.isidentifier() for c in columns):
                raise ValueError("Unexpected column")
            keys = ",".join(columns)
            marks = ",".join("?" for _ in columns)
            target.executemany(f"insert into {name}({keys}) values({marks})",data["rows"])
            check = target.execute(f"select {keys} from {name} order by rowid").fetchall()
            if list(map(tuple,data["rows"]))!=check:
                raise ValueError("Verify the copy of "+name)
        if target.execute("pragma foreign_key_check").fetchone() or target.execute("pragma quick_check").fetchone()!=("ok",):
            raise ValueError("Check the new database before installation")


def export(target,query=service.query):
    source = read(query)
    target.parent.mkdir(exist_ok=True,parents=True)
    with target.open("xb"):
        pass
    with closing(sqlite3.connect(target)) as db:
        db.executescript("pragma foreign_keys=on;"+(WORKFLOW/"schema.sql").read_text("utf8")+SCHEMA)
        copy_queue(source,db)
    return {t:len(r["rows"]) for t,r in source.items()}


def compare():
    before = read(service.query)
    after = read(lambda sql:service.query(sql,map_name=SCENE))
    if before!=after:
        raise ValueError("The two queues differ. Check the current revision and active tasks.")
    return {t:len(r["rows"]) for t,r in after.items()}


def retire_copy():
    """Keep the original snapshot for rollback. Close only the duplicate new-map jobs."""
    counts = compare()
    if counts["area_packets"]:
        raise ValueError("Resolve any work in flight before switching")
    from d1 import statement
    revision = service.query(statement("select revision from area_queue where scene=?",(SCENE,)),
                             map_name=SCENE)[0]["rows"][0][0]
    sql = """create temp table step_guard(ok integer not null check(ok=1));
        insert into step_guard select revision=? from area_queue where scene=?;
        update tasks set status='superseded',blocker='Moved to the separate map database',updated=current_timestamp
            where scene=? and status='open' and agent is null and run is null and id in
                  (select task from area_progress where scene=?);
        insert into step_guard values(changes()=?);
        update area_progress set state='archived' where scene=?;
        insert into step_guard values(changes()=?);
        update area_queue set revision=revision+1 where scene=? and revision=?;
        insert into step_guard values(changes()=1)"""
    args = (revision,SCENE,SCENE,SCENE,counts["tasks"],SCENE,counts["area_progress"],SCENE,revision)
    service.query(statement(sql,args))
    return counts


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument("--export",type=Path)
    choice.add_argument("--compare",action="store_true")
    choice.add_argument("--archive-copy",action="store_true")
    opts = parser.parse_args()
    print(retire_copy() if opts.archive_copy else compare() if opts.compare else export(opts.export))
