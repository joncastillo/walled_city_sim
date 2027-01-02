"""Read the small part of a verified extraction handoff needed for one decision."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path

from changes import fingerprint

OUT = Path(__file__).resolve().parents[4]/".local/places"
PICTURES = ("study","compare")


def read(folder=OUT):
    def load(name):
        return json.loads((folder/(name+".json")).read_text("utf8"))
    if load("review-status")["state"] != "verified":
        raise ValueError("Use run.py to verify the current handoff first")
    saved = load("last-verified")
    batch = load("extraction")
    views = load("views")["records"]
    rows = batch["sources"]
    assignments = {r["task"]+" / "+r["source"]:fingerprint(r) for r in rows}
    if len(assignments)!=len(rows) or assignments!=saved["assignments"]:
        raise ValueError("Assignments changed. Run the place checker again")
    if {k:fingerprint(v) for k,v in batch["tasks"].items()}!=saved["tasks"]:
        raise ValueError("Task descriptions changed. Run the place checker again")
    if {v["id"]:fingerprint(v) for v in views}!=saved["views"]:
        raise ValueError("View notes changed. Run the place checker again")
    return batch["tasks"],rows,{r["reviewOf"]:r for r in views}


def packet(data,task=None,role=None,source=None,offset=0,limit=4):
    tasks,rows,views = data
    pictures = defaultdict(list)
    for row in rows:
        if row["purpose"] in PICTURES:
            if not row["view"]:
                raise ValueError("Missing photo group for "+row["source"])
            pictures[row["view"]].append(row)
    if not task:
        if role or source or offset:
            raise ValueError("Choose an exact task first")
        return dict(views=len(pictures),sources=len(rows),tasks={
            key:dict(status=t["status"],**Counter(r["purpose"] for r in rows if r["task"]==key))
            for key,t in tasks.items() if key.startswith("city-04/")})
    if task not in tasks or not task.startswith("city-04/"):
        raise ValueError("Unknown extraction task")
    if limit<1 or limit>20 or offset<0:
        raise ValueError("Limit must be 1 to 20 and offset must be non-negative")
    selected = [r for r in rows if r["task"]==task]
    candidates = [r for r in selected if (r["purpose"]==role if role else r["purpose"] in PICTURES)]
    if source:
        candidates = [r for r in candidates if r["source"]==source]
        if not candidates:
            raise ValueError("No source matches this task and role")
    groups = defaultdict(list)
    for r in candidates:
        groups[r["view"] if r["purpose"] in PICTURES else r["source"]].append(r)
    items = []
    for key in sorted(groups,key=lambda k:groups[k][0]["source"])[offset:offset+limit]:
        group = groups[key]
        entry = []
        for row in group:
            item = {k:row[k] for k in ("source","purpose","parent","review") if row.get(k)}
            if item["source"] in views:
                v = views[item["source"]]
                item.update(name=v["name"],placement=v["placement"],check=v["check"])
            entry.append(item)
        bundle = dict(records=entry)
        related = [[r["task"],r["purpose"],r["source"]] for r in pictures.get(key,[]) if r not in group]
        if related:
            bundle["sameView"] = related
        items.append(bundle)
    result = dict(task=tasks[task],counts=Counter(r["purpose"] for r in selected),groups=len(groups),items=items)
    if offset+limit<len(groups):
        result["nextOffset"] = offset+limit
    return result


if __name__=="__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("task",nargs="?")
    p.add_argument("--role",choices=(*PICTURES,"context","map","note"))
    p.add_argument("--source")
    p.add_argument("--limit",type=int,default=4)
    p.add_argument("--offset",type=int,default=0)
    try:
        print(json.dumps(packet(read(),**vars(p.parse_args())),ensure_ascii=True,separators=(",",":")))
    except (OSError,KeyError,ValueError) as error:
        p.error(str(error))
