from jobs import rows, one, spent, config, release
import json


def counts(db, scene):
    result = one(
        db,
        """select count(*) photos,coalesce(sum(inspected),0) inspected,
 coalesce(sum(applicable),0) applicable,coalesce(sum(saturated),0) saturated
 from photos where scene=? and origin='research'""",
        (scene,),
    )
    result.update(
        one(
            db,
            """select count(*) cutouts,count(*) filter(where status='processed') processed,
 count(*) filter(where status='stalled') stalled,round(avg(checked),1) quality,count(checked) graded
 from cutouts join photos p on photo=p.id where p.scene=? and p.origin='research'""",
            (scene,),
        )
    )
    result.update(
        one(
            db,
            """select count(*) objects,count(*) filter(where status='refined') refined,
 count(*) filter(where exists(select 1 from reviews r where r.object=o.id and r.status='accepted'
 and r.reviewer<>o.agent)) accepted from objects o where scene=?""",
            (scene,),
        )
    )
    return result


def stop(db, run, reason, action):
    r = one(db, "select * from runs where id=? and reason is null", (run,))
    scene = r["scene"]
    workflow = r["workflow"]
    if reason not in ("goal", "budget", "pause", "limit", "blocked") or not action:
        raise ValueError("Supply reason and next action")
    summary = counts(db, scene)
    pending = rows(
        db,
        "select id,status,blocker from tasks where scene=? and workflow=? and status!='done'",
        (scene, workflow),
    )
    if reason == "goal":
        if pending:
            raise ValueError("Outstanding tasks")
        if workflow in ("cutouts", "refine") and not summary["photos"]:
            raise ValueError("No evidence")
        if workflow == "cutouts" and summary["saturated"] != summary["photos"]:
            raise ValueError("Unsaturated photos")
        if workflow == "refine" and (
            summary["processed"] != summary["cutouts"]
            or summary["objects"] != summary["refined"]
        ):
            raise ValueError("Outstanding refinement")
        if not db.execute(
            "select 1 from tasks where scene=? and workflow=? and status='done'",
            (scene, workflow),
        ).fetchone():
            raise ValueError("Record verification first")
    if reason == "blocked" and any(
        p["status"] not in ("blocked", "stalled") for p in pending
    ):
        raise ValueError("Eligible work remains")
    summary["outstanding"] = pending
    summary["photos_left"] = [
        p[0]
        for p in db.execute(
            "select id from photos where scene=? and origin='research' and saturated=0",
            (scene,),
        )
    ]
    summary["cutouts_left"] = [
        p[0]
        for p in db.execute(
            "select c.id from cutouts c join photos p on c.photo=p.id where p.scene=? and p.origin='research' and c.status!='processed'",
            (scene,),
        )
    ]
    db.execute(
        "update runs set reason=?,summary=?,next_action=?,ended=unixepoch() where id=?",
        (reason, json.dumps(summary), action, run),
    )
    for a in rows(db, "select id from agents where run=?", (run,)):
        release(db, a["id"])
    return summary


def report(db, scene):
    data = {
        "scene": scene,
        "counts": counts(db, scene),
        "scenes": [r[0] for r in db.execute("select id from scenes order by id")],
        "spent": spent(db, scene),
        "settings": config(db, scene),
    }
    queries = {
        "photos": "select * from photos where scene=?",
        "cutouts": """select c.*,p.origin,p.asset reference,p.description photoName,
 (select group_concat(object,'|') from object_references where cutout=c.id) objects,
 (select agent from scores where cutout=c.id order by rowid desc limit 1) agent
 from cutouts c join photos p on p.id=c.photo where p.scene=?""",
        "objects": "select * from objects where scene=?",
        "scores": "select s.* from scores s join cutouts c on s.cutout=c.id join photos p on p.id=c.photo where p.scene=? order by s.rowid desc",
        "reviews": "select * from reviews where scene=?",
        "tasks": "select * from tasks where scene=? order by workflow='legacy', updated desc",
        "agents": "select a.id,a.port,a.url,a.test,a.heartbeat,r.workflow from agents a join runs r on a.run=r.id where a.lease is not null and r.scene=?",
        "runs": "select id,workflow,reason,next_action from runs where scene=? order by rowid desc",
        "characters": "select id,description,status,asset from characters where scene=?",
        "motions": "select m.* from motions m join characters c on m.character=c.id where c.scene=?",
        "audio": "select * from audio where scene=?",
        "lighting": "select * from lighting where scene=?",
        "progress": "select * from progress where scene=? order by id desc",
    }
    for name, query in queries.items():
        data[name] = rows(db, query, (scene,))
    return data
