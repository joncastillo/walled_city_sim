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
    " and views>0 and processed=views and (? is null or (score>=? and coalesce(weakest_grade,4)>=4))"
)


def require_quality(db, scene, obj):
    cfg = refinement(db, scene)
    target = cfg["quality_target"] if cfg.get("require_target") else None
    if not db.execute(
        f"select 1 from object_refinement o where o.id=? and o.scene=? {QUALITY}",
        (obj, scene, target, target),
    ).fetchone():
        raise ValueError("Complete linked cutouts and check the retained versions first")


def counts(db, scene, run=None):
    cfg = refinement(db, scene, run)
    target = cfg["quality_target"] if cfg.get("require_target") else None
    result = one(
        db,
        """select count(*) photos,coalesce(sum(inspected),0) inspected,
 coalesce(sum(applicable),0) applicable,coalesce(sum(saturated),0) saturated
 from photos where scene=? and origin='research' and purpose!='resident-recollection'""",
        (scene,),
    )
    result.update(
        one(
            db,
            """select count(*) cutouts,count(*) filter(where status='processed') processed,
 count(*) filter(where status='stalled') stalled,round(avg(checked),1) quality,count(checked) graded
 from cutouts c join photos p on photo=p.id where p.scene=? and p.origin='research'
 and not exists(select 1 from routing k where k.cutout=c.id and k.people=k.links)""",
            (scene,),
        )
    )
    result.update(
        one(
            db,
            f"""select count(*) objects,count(*) filter(where status='refined'
 {QUALITY}) refined,
 count(*) filter(where exists(select 1 from reviews r where r.object=o.id and r.status='accepted'
 and r.reviewer<>o.agent)) accepted from object_refinement o where scene=? and o.id not in (select object from inventory where kind='person')""",
            (target, target, scene),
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
            "select c.id from cutouts c join photos p on c.photo=p.id where p.scene=? and p.origin='research' and c.status!='processed' and not exists(select 1 from routing k where k.cutout=c.id and k.people=k.links)",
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
        "cutouts": """select c.*,k.owners,k.people,p.origin,p.asset reference,p.description photoName,g.grades,
 (select t.status from discovered_tasks d join tasks t on d.task=t.id where d.kind='cutout' and d.target=c.id and d.phase='diagnose') diagnosis,
 (select count(*) from escalations where cutout=c.id) escalations,
 (select group_concat(object,'|') from object_references where cutout=c.id) objects,
 (select agent from scores where cutout=c.id order by rowid desc limit 1) agent
 from cutouts c left join routing k on k.cutout=c.id join photos p on p.id=c.photo left join retained_grades g on g.cutout=c.id where p.scene=?""",
        "pending_checks": """select s.* from submissions s join cutouts c on s.cutout=c.id and s.render=c.candidate
        join photos p on p.id=c.photo where p.scene=?""",
        "objects": """select o.*,i.owner,i.kind subject from object_refinement o left join inventory i on i.object=o.id
          where scene=? and i.kind is not 'person'""",
        "escalations": """select e.*,s.note,s.maker,s.run,r.score result,
        (select group_concat(object,'|') from refinement_views where cutout=e.cutout) objects from escalations e
        join submissions s using(cutout,render) join cutouts c on c.id=e.cutout join photos p on p.id=c.photo
        left join scores r on r.cutout=e.cutout and r.render=e.render and r.kind='checker'
        where p.scene=? order by e.id desc""",
        "scores": "select s.*,g.grades from scores s left join checker_grades g on g.score_id=s.id join cutouts c on s.cutout=c.id join photos p on p.id=c.photo where p.scene=? order by s.rowid desc",
        "color_findings": """select f.*,f.reviewer agent,f.sample baseline,f.evidence preview,
        (select group_concat(v.object,'|') from refinement_views v where v.cutout=f.cutout) objects
        from color_findings f join runs r on f.run=r.id where r.scene=? order by f.id desc""",
        "benchmarks": """select b.*,r.workflow from benchmarks b join runs r on r.id=b.run
        where r.scene=? order by b.id desc""",
        "cast_rounds": """select x.*,x.character object,x.maker agent,json_extract(x.evidence,'$.scene') preview
        from cast_rounds x join characters c on c.id=x.character where c.scene=? order by x.id desc""",
        "integrated": """select i.*,a.run,a.revision,a.valid,a.draws,a.triangles,i.checker agent,
        (select group_concat(object,'|') from refinement_views where cutout=i.cutout) objects
        from integrated_views i join assemblies a on a.id=i.assembly join runs r on r.id=a.run
        where r.scene=? order by i.rowid desc""",
        "inventory": "select i.* from inventory i join objects o on o.id=i.object where o.scene=?",
        "reviews": "select * from reviews where scene=?",
        "tasks": "select t.*,d.kind subject,d.target,d.phase from tasks t left join discovered_tasks d on d.task=t.id where scene=? order by workflow='legacy', updated desc",
        "agents": "select a.id,a.run,a.port,a.url,a.test,a.heartbeat,r.workflow from agents a join runs r on a.run=r.id where a.lease is not null and r.scene=?",
        "runs": "select id,id run,workflow,reason,next_action from runs where scene=? order by rowid desc",
        "characters": "select c.id,c.description,c.status,c.asset,c.rig,i.owner,i.likeness from characters c left join inventory i on c.id=i.object where c.scene=?",
        "motions": "select m.* from motions m join characters c on m.character=c.id where c.scene=?",
        "audio": "select * from audio where scene=?",
        "lighting": "select * from lighting where scene=?",
        "progress": "select * from progress where scene=? order by id desc",
    }
    for name, query in queries.items():
        data[name] = rows(db, query, (scene,))
    for obj in data["objects"]:
        if obj["weakest_grade"] is not None:
            obj["weakest_grade"] *= 20
    # Old criterion values used fifths. The stored mean identifies their scale even for a new score under five.
    for table in ("scores", "cutouts", "integrated", "cast_rounds"):
        for row in data[table]:
            raw = json.loads(row.get("grades") or "{}")
            total = row.get("best" if table == "cutouts" else "score")
            if raw and total and abs(sum(raw.values()) * 20 / len(raw) - total) < 1e-8:
                row["grades"] = json.dumps({name: value * 20 for name, value in raw.items()})
    import run_panel

    run_panel.attach(db, data)
    for obj in data["objects"]:
        obj["dry_by_cutout"] = json.loads(obj["dry_by_cutout"])
    captions, lettering = {}, {}
    for item in vectors.catalog(db, data["settings"]):
        if item["caption"]:
            captions[item["asset"]] = item["caption"]
        if item["readings"]:
            lettering[item["asset"]] = "\n".join(item["readings"])[:1800]
    for table, field in (
        ("photos", "asset"),
        ("cutouts", "asset"),
        ("objects", "render"),
    ):
        for row in data[table]:
            row["vision_description"] = captions.get(row[field])
            if row[field] in lettering:
                row["picture_text"] = lettering[row[field]]
    return data
