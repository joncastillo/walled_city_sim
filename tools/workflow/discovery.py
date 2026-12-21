"""Reconcile registered work under the caller's BEGIN IMMEDIATE transaction."""

import json
import realism
from hashlib import sha256


def identity(scene, workflow, kind, target):
    return (
        "auto-"
        + sha256(json.dumps([scene, workflow, kind, target]).encode()).hexdigest()[:24]
    )


class Scan:
    def __init__(self, db, scene, workflow):
        self.db, self.scene, self.workflow = db, scene, workflow

    def item(
        self,
        kind,
        target,
        title,
        *,
        phase="work",
        status="open",
        reason=None,
        exclude=None,
        photo=None,
        revision=None,
    ):
        db = self.db
        key = identity(self.scene, self.workflow, kind, target)
        old = db.execute(
            """select t.status,d.fingerprint from tasks t
            left join discovered_tasks d on d.task=t.id where t.id=?""",
            (key,),
        ).fetchone()
        fingerprint = json.dumps([phase, status, reason, revision])
        if kind == "element" and old and old["fingerprint"] == fingerprint:
            return
        if not old:
            if status == "done":
                return
            db.execute(
                "insert into tasks(id,scene,workflow,description,status,blocker) values(?,?,?,?,?,?)",
                (key, self.scene, self.workflow, title, status, reason),
            )
        else:
            if old["fingerprint"] is None:
                raise ValueError("Reserved task ID collision")
            if old["status"] == "working":
                return
            if old["fingerprint"] == fingerprint and (
                old["status"] == status
                or old["status"] in ("blocked", "stalled")
                and status == "open"
            ):
                return
            db.execute(
                """update tasks set description=?,status=?,blocker=?,
                agent=case when ?='done' then agent end,run=case when ?='done' then run end,
                updated=CURRENT_TIMESTAMP where id=?""",
                (title, status, reason, status, status, key),
            )
        db.execute(
            "insert or replace into discovered_tasks values(?,?,?,?,?,?)",
            (key, kind, target, phase, exclude, fingerprint),
        )
        if photo:
            db.execute(
                "insert or ignore into task_photos(task,photo) values(?,?)",
                (key, photo),
            )

    def refine(self, cfg):
        target = cfg["quality_target"]
        for c in self.db.execute(
            """select c.*,s.maker,g.minimum,
            (select count(*) from escalations where cutout=c.id) escalations,a.status crop_status,a.version,pfile.version source_version,
            pfile.status original_status,exists(select 1 from refinement_views v where v.cutout=c.id) linked
            from cutouts c join photos p on c.photo=p.id left join assets a on a.id=c.asset
            join assets pfile on pfile.id=p.asset left join retained_grades g on g.cutout=c.id left join submissions s on s.cutout=c.id and s.render=c.candidate
            where p.scene=? and p.origin='research' order by c.id""",
            (self.scene,),
        ):
            state, reason = "open", None
            phase = "check" if c["candidate"] else "render"
            if (
                not c["linked"]
                or c["crop_status"] != "ready"
                or c["original_status"] != "ready"
                or not c["box"]
            ):
                state, reason = (
                    "blocked",
                    "Repair source, crop, box or object link in CUTOUTS",
                )
            elif c["status"] == "processed":
                issue = realism.issue(c["best"], c["minimum"], target)
                if issue:
                    phase = "diagnose"
                    cap = realism.limit(c, cfg)
                    if cap:
                        state, reason = "blocked", issue + ". " + cap
                else:
                    state = "done"
            elif c["status"] in ("stalled", "blocked"):
                state, reason = (
                    c["status"],
                    c["finish_reason"] or "Needs new evidence or retry decision",
                )
            self.item(
                "cutout",
                c["id"],
                phase.capitalize() + " / " + c["description"],
                phase=phase,
                status=state,
                reason=reason,
                exclude=c["maker"],
                photo=c["photo"],
                revision=[
                    c["tries"],
                    c["candidate"],
                    c["asset"],
                    c["version"],
                    c["source_version"],
                ],
            )
        for obj in self.db.execute(
            "select * from object_refinement where scene=?", (self.scene,)
        ).fetchall():
            complete = obj["views"] and obj["processed"] == obj["views"]
            passed = complete and not realism.issue(
                obj["score"], obj["weakest_grade"], target
            )
            if passed and obj["status"] != "refined":
                self.db.execute(
                    """update objects set status='refined',agent=coalesce(agent,(
                    select s.maker from refinement_views v join submissions s on s.cutout=v.cutout
                    and s.render=v.sample where v.object=objects.id order by s.rowid desc limit 1))
                    where id=?""",
                    (obj["id"],),
                )
            elif not passed and obj["status"] == "refined":
                self.db.execute(
                    "update objects set status='draft' where id=?", (obj["id"],)
                )
            reason = None
            if not obj["views"]:
                reason = "Link a research cutout in CUTOUTS"

            self.item(
                "quality",
                obj["id"],
                "Review / " + obj["description"],
                status="blocked" if reason else "done",
                reason=reason,
            )

    def references(self):
        import verification

        research = self.workflow == "research"
        missing = verification.index_gaps(self.db, self.scene, self.workflow)
        for p in self.db.execute(
            """select p.*,a.status file_status,a.version from photos p
            join assets a on p.asset=a.id where p.scene=? and p.origin='research'""",
            (self.scene,),
        ):
            ready = p["file_status"] == "ready"
            if research:
                ready = (
                    ready
                    and p["id"] not in missing
                    and all(
                        (p[k] or "").strip()
                        for k in ("source", "historical_date", "acquired", "confidence")
                    )
                )
            else:
                ready = ready and p["saturated"] == 1
            self.item(
                "photo",
                p["id"],
                ("Source and index" if research else "Inspect and saturate")
                + " / "
                + p["description"],
                status="done" if ready else "open",
                photo=p["id"],
                revision=[p["asset"], p["version"]],
            )
        if not research:
            for c in self.db.execute(
                """select c.*,a.status file_status,a.version,
                exists(select 1 from refinement_views v where v.cutout=c.id) linked
                from cutouts c join photos p on p.id=c.photo left join assets a on a.id=c.asset
                where p.scene=? and p.origin='research'""",
                (self.scene,),
            ):
                ready = (
                    c["linked"]
                    and c["file_status"] == "ready"
                    and c["box"]
                    and c["id"] not in missing
                )
                self.item(
                    "crop",
                    c["id"],
                    "Check crop, link and index / " + c["description"],
                    status="done" if ready else "open",
                    photo=c["photo"],
                    revision=[c["asset"], c["version"]],
                )

    def outputs(self):
        import verification

        for row in verification.outputs(self.db, self.scene, self.workflow):
            self.item(
                "output",
                row["id"],
                "Verify / " + (row["description"] or row["id"]),
                status="done" if verification.verified(row, self.workflow) else "open",
                revision=[
                    row["status"],
                    row["asset"],
                    row["version"],
                    row["file_status"],
                ],
            )


def reconcile(db, run, bootstrap=False):
    import verification

    r = db.execute(
        """select scene,workflow,config from runs join run_settings on id=run
        where id=? and agent='' and reason is null""",
        (run,),
    ).fetchone()
    if not r:
        raise ValueError("No active run")
    scene, w = r["scene"], r["workflow"]
    scan = Scan(db, scene, w)
    if w == "setup":
        for topic, row in verification.brief(db, scene).items():
            scan.item(
                "question",
                topic,
                "Resolve setup / " + topic,
                status="open" if row["kind"] == "open" else "done",
                revision=row["id"],
            )
    else:
        elements = verification.scene_fields(db, scene).get("elements", [])
        for item in elements if isinstance(elements, list) else []:
            if (
                isinstance(item, dict)
                and item.get("workflow") == w
                and item.get("name")
            ):
                scan.item(
                    "element",
                    item.get("id") or item["name"],
                    "Verify request / " + item["name"],
                    revision=item,
                )
    if w == "refine":
        scan.refine(json.loads(r["config"]))
    elif w in ("research", "cutouts"):
        scan.references()
    elif w in ("characters", "motion", "audio", "lighting"):
        scan.outputs()
    for row in db.execute(
        "select * from reviews where scene=? and workflow=?", (scene, w)
    ):
        failed = row["status"] in ("failed", "rejected", "regression")
        scan.item(
            "review",
            row["id"],
            "Resolve review / " + row["id"],
            status="open" if failed else "done",
            revision=row["status"],
        )
    if not bootstrap or w not in verification.CHECKS:
        return
    if db.execute(
        "select 1 from tasks where scene=? and workflow=? and status!='done'",
        (scene, w),
    ).fetchone():
        return
    if db.execute(
        "select 1 from progress where run=? and task is not null and status='done' and length(trim(detail))",
        (run,),
    ).fetchone():
        return
    scan.item(
        "verification", w, "Check " + w + " / " + verification.CHECKS[w], revision=run
    )


def available(db, scene, workflow, agent, task=None):
    return db.execute(
        """select t.id from tasks t left join discovered_tasks d on d.task=t.id
        where t.scene=? and t.workflow=? and t.status='open' and d.exclude_agent is not ?
        and (? is null or t.id=?)
        and (d.kind is not 'cutout' or d.phase='check' or not exists(
            select 1 from refinement_views v join refinement_views other on v.object=other.object
            where v.cutout=d.target and other.candidate is not null))
        and (d.kind is not 'cutout' or not exists(
            select 1 from refinement_views v join refinement_views other on v.object=other.object
            join discovered_tasks lock on lock.kind='cutout' and lock.target=other.cutout
            join tasks busy on busy.id=lock.task where v.cutout=d.target and busy.status='working'))
        order by coalesce(d.phase='check',0) desc,coalesce(d.phase='diagnose',0),t.rowid limit 1""",
        (scene, workflow, agent, task, task),
    ).fetchone()


def handoff(db, r, agent, key, detail):
    task = identity(r["scene"], "refine", "cutout", key)
    row = db.execute("select * from tasks where id=?", (task,)).fetchone()
    if row and row["status"] == "working" and row["agent"] != agent:
        raise ValueError("Claimed by another agent")
    if db.execute(
        """select 1 from refinement_views v join refinement_views other on v.object=other.object
        join discovered_tasks d on d.kind='cutout' and d.target=other.cutout join tasks t on t.id=d.task
        where v.cutout=? and t.status='working' and t.agent<>?""",
        (key, agent),
    ).fetchone():
        raise ValueError("Object claimed by another agent")
    if row and row["status"] in ("blocked", "stalled"):
        raise ValueError("Resolve the blocker first")
    if row:
        db.execute(
            "update tasks set status='open',agent=null,run=null where id=? and status='working'",
            (task,),
        )
    reconcile(db, r["id"])
    if db.execute("select 1 from tasks where id=?", (task,)).fetchone():
        db.execute(
            """insert into progress(scene,workflow,agent,run,task,status,detail)
          select scene,workflow,?,?,id,status,? from tasks where id=?""",
            (agent, r["id"], detail, task),
        )
