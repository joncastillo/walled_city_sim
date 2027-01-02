"""Stage source-backed studies, then attach immutable Blender files for refinement."""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "workflow"))
import storage
import service
import d1

WAIT = "Waiting for checked Blender draft"
NOTICE = "Period comparison only. Placement and hidden surfaces unverified."
HOST = Path(__file__).resolve().parents[2]/"project/tools/period-variants/comparisons.json"


def check_queue(scene):
    if HOST.is_file():
        other = json.loads(HOST.read_text("utf8")).get("externalQueues",{})
        if scene in other:
            raise ValueError(other[scene])


def load(path):
    rows = json.loads(path.read_text(encoding="utf8"))
    seen = set()
    for row in rows:
        key = (row["family"], row["id"])
        if key in seen or not all(re.fullmatch("[a-z0-9-]+", x) for x in key):
            raise ValueError(key)
        seen.add(key)
        if not row["source"].startswith("https://") or not all(
            row[k].strip() for k in ("note", "period", "evidence")
        ):
            raise ValueError(key)
    return rows


def key_for(scene, row):
    return f"{scene}/period/{row['family']}/{row['id']}"


def stage(db, scene, row, folder=None):
    check_queue(scene)
    key = key_for(scene, row)
    title = f"Refine {row['family']} / {row['id']} ({row['period']}). {row['note']} {NOTICE}"
    spec = json.dumps(row, sort_keys=True)
    pending = WAIT + " " + hashlib.sha256(spec.encode()).hexdigest()[:16]
    task = db.execute("select status,blocker from tasks where id=?", (key,)).fetchone()
    if not task:
        if folder:
            raise ValueError("Reserve the task first: " + key)
        db.execute(
            "insert into tasks(id,scene,workflow,description,status,blocker) values(?,?,'refine',?,'blocked',?)",
            (key, scene, title + " " + row["source"], pending),
        )
        return "reserved"
    if task[0] != "blocked" or not str(task[1]).startswith(WAIT):
        return "preserved " + task[0]
    if task[1] != pending:
        raise ValueError("Changed specification, use a new revision ID: " + key)
    if not folder:
        return "reserved"
    base = folder / row["family"] / row["id"]
    if json.loads(base.with_suffix(".json").read_text()) != row:
        raise ValueError("Rebuild before publishing " + key)
    assets = {}
    for ext in ("blend", "glb", "png", "json"):
        path = base.with_suffix("." + ext)
        if not path.is_file() or not path.stat().st_size:
            raise ValueError(path)
        asset = storage.asset(db, path)
        if not db.sandbox and service.download(storage.digest(path)) != path.read_bytes():
            raise ValueError("Upload mismatch " + asset)
        assets[ext] = asset
    for ext in ("glb", "png"):
        db.execute("insert into dependencies(input,output) values(?,?)", (assets["blend"], assets[ext]))
    db.execute(
        "insert into library(id,description,asset,metadata) values(?,?,?,?)",
        (key, title, assets["png"], json.dumps(dict(row, assets=assets, status="draft", scene=scene))),
    )
    detail = title + " " + row["source"] + " " + " ".join(f"{k}={v}" for k, v in assets.items())
    db.execute(
        "update tasks set description=?,status='open',blocker=null,updated=CURRENT_TIMESTAMP where id=?",
        (detail, key),
    )
    db.execute(
        "insert into progress(scene,workflow,task,status,detail) values(?,'refine',?,'open',?)",
        (scene, key, "Blender draft uploaded, unscored. " + title),
    )
    return "opened"


def batch(args, rows):
    results = []
    if args.action!="verify":
        check_queue(args.scene)
    with storage.connect() as db:
        for row in rows:
            key = key_for(args.scene, row)
            if args.action == "verify":
                record = db.execute(
                    "select status,metadata from tasks join library using(id) where id=? and workflow='refine'", (key,)
                ).fetchone()
                if not record:
                    raise ValueError("Missing task or study " + key)
                meta = json.loads(record[1])
                if any(meta[k] != v for k, v in row.items()):
                    raise ValueError("Source changed " + key)
                for aid in meta["assets"].values():
                    if not db.execute("select 1 from assets where id=? and status='ready'", (aid,)).fetchone():
                        raise ValueError(aid)
                results.append((key, record[0], meta["assets"]["blend"]))
            else:
                results.append((key, stage(db, args.scene, row, args.folder if args.action == "publish" else None)))
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene")
    parser.add_argument("manifest", type=Path)
    parser.add_argument("action", choices=["reserve", "publish", "verify"])
    parser.add_argument("--folder", type=Path)
    args = parser.parse_args()
    if args.action == "publish" and not args.folder:
        parser.error("publish requires --folder")
    rows = load(args.manifest)
    for attempt in range(5):
        try:
            for result in batch(args, rows):
                print(*result)
            break
        except d1.Conflict:
            if attempt == 4:
                raise
            print("Concurrent edit. Checking the latest task states before retrying.", file=sys.stderr)
