"""Daily report data. Public exports require a separate list of reviewed labels."""

import re
from jobs import rows, config
import vectors
from verification import CHECKS, scene_fields


def read(db, scene):
    return {
        "indexing": vectors.state(db, config(db, scene))[0],
        "brief": scene_fields(db, scene),
        "events": rows(
            db,
            """select task,workflow,description,status,agent,blocker,date(created) day
            from task_events where scene=? order by created,id""",
            (scene,),
        ),
        "results": rows(
            db,
            """select task, status, detail, date(created) day from progress
            where scene=? and task is not null and status='done' order by id""",
            (scene,),
        ),
        "photos": rows(
            db,
            """select p.id,p.description,p.origin,date(p.acquired) day,
            '/__scene/' || p.asset src from photos p join assets a on p.asset=a.id
            where p.scene=? and a.status='ready' order by p.acquired desc,p.id""",
            (scene,),
        ),
        "links": rows(
            db,
            """select task,photo,date(l.created) day from task_photos l
            join tasks t on t.id=l.task join photos p on p.id=l.photo
            where t.scene=? and t.scene=p.scene""",
            (scene,),
        ),
    }


def public(db, scene, approved):
    source = read(db, scene)
    tasks = approved["tasks"]
    photos = approved.get("photos", {})
    ids = {key: str(i) for i, key in enumerate(tasks)}
    images = {key: str(i) for i, key in enumerate(photos)}
    result = {"events": [], "photos": [], "links": []}
    for row in source["events"]:
        key = row["task"]
        if key not in tasks:
            continue
        if not isinstance(tasks[key], str) or not tasks[key].strip():
            raise ValueError("Supply approved task labels")
        if row["status"] not in ("open", "working", "blocked", "stalled", "done"):
            raise ValueError("Unknown status")
        if row["workflow"] not in CHECKS:
            raise ValueError("Unknown workflow")
        result["events"].append(
            dict(
                task=ids[key],
                description=tasks[key],
                workflow=row["workflow"],
                status=row["status"],
                day=row["day"],
            )
        )
    for row in source["photos"]:
        key = row["id"]
        if key not in photos:
            continue
        label, src = photos[key]
        if not isinstance(label, str) or not re.fullmatch(
            r"/(?:references|progress/studies/img)/[a-zA-Z0-9_-]+\.(?:jpg|png|webp)",
            src,
        ):
            raise ValueError("Use an approved public image")
        result["photos"].append(
            dict(
                id=images[key],
                description=label,
                src=src,
                day=row["day"],
                origin=row["origin"],
            )
        )
    for row in source["links"]:
        if row["task"] in ids and row["photo"] in images:
            result["links"].append(
                dict(task=ids[row["task"]], photo=images[row["photo"]], day=row["day"])
            )
    if len({e["task"] for e in result["events"]}) != len(tasks) or len(
        result["photos"]
    ) != len(photos):
        raise ValueError("Unknown task or missing image")
    return result
