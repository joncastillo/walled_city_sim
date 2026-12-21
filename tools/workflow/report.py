from jobs import rows, one, spent, config, release, snapshot
import discovery
import verification
import vectors
import json


def refinement(db, scene, run=None):
    if not run:
        active = db.execute(
            "select id from runs where scene=? and workflow='refine' and reason is null order by rowid desc limit 1",
            (scene,),
        ).fetchone()
        run = active[0] if active else None
    return snapshot(db, run) if run else config(db, scene, "refine")


QUALITY = (
    " and views>0 and processed=views and score>=? and coalesce(weakest_grade,4)>=4"
)


def require_quality(db, scene, obj):
    target = refinement(db, scene)["quality_target"]
    if not db.execute(
        f"select 1 from object_refinement o where o.id=? and o.scene=? {QUALITY}",
        (obj, scene, target),
    ).fetchone():
        raise ValueError("Complete linked cutouts and meet the checker target first")


def counts(db, scene, run=None):
    target = refinement(db, scene, run)["quality_target"]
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
            f"""select count(*) objects,count(*) filter(where status='refined'
 {QUALITY}) refined,
 count(*) filter(where exists(select 1 from reviews r where r.object=o.id and r.status='accepted'
 and r.reviewer<>o.agent)) accepted from object_refinement o where scene=?""",
            (target, scene),
        )
    )
    return result


def stop(db, run, reason, action):
    r = one(db, "select * from runs where id=? and reason is null", (run,))
    scene = r["scene"]
    workflow = r["workflow"]
    if reason not in ("goal", "budget", "pause", "limit", "blocked") or not action:
        raise ValueError("Supply reason and next action")
    discovery.reconcile(db, run)
    summary = counts(db, scene, run if workflow == "refine" else None)
    pending = rows(
        db,
        "select id,status,blocker from tasks where scene=? and workflow=? and status!='done'",
        (scene, workflow),
    )
    if reason == "goal":
        verification.check(db, run, scene, workflow, summary)
        if pending:
            raise ValueError("Outstanding tasks")
        if not db.execute(
            "select 1 from progress where run=? and task is not null and status='done' and length(trim(detail))",
            (run,),
        ).fetchone():
            raise ValueError("Finish a verification task in this run")
    if reason == "blocked" and (
        not pending
        or any(
            p["status"] not in ("blocked", "stalled")
            or not (p["blocker"] or "").strip()
            for p in pending
        )
    ):
        raise ValueError("Record all remaining blockers")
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
        "refine_settings": refinement(db, scene),
    }
    data["indexing"] = vectors.state(db, data["settings"])[0]
    queries = {
        "photos": "select * from photos where scene=?",
        "cutouts": """select c.*,p.origin,p.asset reference,p.description photoName,g.grades,
 (select t.status from discovered_tasks d join tasks t on d.task=t.id where d.kind='cutout' and d.target=c.id and d.phase='diagnose') diagnosis,
 (select count(*) from escalations where cutout=c.id) escalations,
 (select group_concat(object,'|') from object_references where cutout=c.id) objects,
 (select agent from scores where cutout=c.id order by rowid desc limit 1) agent
 from cutouts c join photos p on p.id=c.photo left join retained_grades g on g.cutout=c.id where p.scene=?""",
        "pending_checks": """select s.* from submissions s join cutouts c on s.cutout=c.id and s.render=c.candidate
        join photos p on p.id=c.photo where p.scene=?""",
        "objects": "select * from object_refinement where scene=?",
        "escalations": """select e.*,s.note,s.maker,s.run,r.score result,
        (select group_concat(object,'|') from refinement_views where cutout=e.cutout) objects from escalations e
        join submissions s using(cutout,render) join cutouts c on c.id=e.cutout join photos p on p.id=c.photo
        left join scores r on r.cutout=e.cutout and r.render=e.render and r.kind='checker'
        where p.scene=? order by e.id desc""",
        "scores": "select s.*,g.grades from scores s left join checker_grades g on g.score_id=s.id join cutouts c on s.cutout=c.id join photos p on p.id=c.photo where p.scene=? order by s.rowid desc",
        "color_findings": """select f.*,f.reviewer agent,f.sample baseline,f.evidence preview,
        (select group_concat(v.object,'|') from refinement_views v where v.cutout=f.cutout) objects
        from color_findings f join runs r on f.run=r.id where r.scene=? order by f.id desc""",
        "benchmarks": """select b.* from benchmarks b join runs r on r.id=b.run
        where r.scene=? order by b.id desc""",
        "reviews": "select * from reviews where scene=?",
        "tasks": "select t.*,d.kind subject,d.target,d.phase from tasks t left join discovered_tasks d on d.task=t.id where scene=? order by workflow='legacy', updated desc",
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
    for obj in data["objects"]:
        obj["dry_by_cutout"] = json.loads(obj["dry_by_cutout"])
    captions = {
        row["asset"]: row["caption"]
        for row in vectors.catalog(db, data["settings"])
        if row["caption"]
    }
    for table, field in (
        ("photos", "asset"),
        ("cutouts", "asset"),
        ("objects", "render"),
    ):
        for row in data[table]:
            row["vision_description"] = captions.get(row[field])
    return data
