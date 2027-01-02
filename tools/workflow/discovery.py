"""Reconcile registered work under the caller's BEGIN IMMEDIATE transaction."""

import json
import realism
from hashlib import sha256


RECOLLECTION = 'resident-recollection'
RECOLLECTION_GUIDANCE = (
    ' / AI resident recollection (weight 0.35; historical photo 1.0). '
    'Treat every angle from one recollection as a single source. Use details only when remembered or '
    'corroborated. Use historical evidence if it conflicts. '
    'Leave uncertain details unresolved.'
)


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

    def refine(self, cfg, run):
        import review

        merged = review.assembly(self.db, run)
        strict = cfg.get("strict_reviews")
        ready = 0
        unfinished = 0
        target = cfg["quality_target"] if cfg.get("require_target") else None
        for c in self.db.execute(
            """select c.*,p.purpose,s.maker,g.minimum,
            (select count(*) from escalations where cutout=c.id) escalations,a.status crop_status,a.version,pfile.version source_version,
            pfile.status original_status,exists(select 1 from refinement_views v where v.cutout=c.id) linked
            from cutouts c join photos p on c.photo=p.id left join assets a on a.id=c.asset
            join assets pfile on pfile.id=p.asset left join retained_grades g on g.cutout=c.id left join submissions s on s.cutout=c.id and s.render=c.candidate
            where p.scene=? and p.origin='research' order by c.id""",
            (self.scene,),
        ):
            route = self.db.execute(
                "select * from routing where cutout=?", (c["id"],)
            ).fetchone()
            if route and route["people"] == route["links"]:
                self.item("cutout", c["id"], "Routed to CHARACTERS", status="done")
                self.item("integration", c["id"], "Routed to CHARACTERS", status="done")
                continue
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
            elif strict and (route["links"] != route["classified"] or route["people"]):
                state, reason = (
                    "blocked",
                    "Classify objects and separate character crops",
                )
            elif (
                strict
                and not self.db.execute(
                    "select 1 from capture_views where cutout=?", (c["id"],)
                ).fetchone()
            ):
                state, reason = "blocked", "Save the scoring camera before the baseline"
            elif (
                strict
                and c["best"] is not None
                and not self.db.execute(
                    """select 1 from captures k
                join capture_views v using(cutout,camera,box) where k.cutout=? and k.render=?""",
                    (c["id"], c["sample"]),
                ).fetchone()
            ):
                state, reason = (
                    "blocked",
                    "Unmatched historical baseline. Use reset-view",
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
            if state == "done":
                ready += 1
            else:
                unfinished += 1
            if merged:
                prior = review.integration_state(self.db, merged, c["id"], c["sample"])
                needed = state == "done" and not prior
                maker = self.db.execute(
                    "select maker from submissions where cutout=? and render=?",
                    (c["id"], c["sample"]),
                ).fetchone()
                self.item(
                    "integration",
                    c["id"],
                    "Regrade merged / " + c["description"],
                    phase="integrate",
                    status="open" if needed else "done",
                    photo=c["photo"],
                    exclude=maker[0] if maker else None,
                    revision=[merged["id"], c["sample"]],
                )
            if not merged:
                self.item(
                    "integration", c["id"], "Awaiting merged build", status="done"
                )
            self.item(
                "cutout",
                c["id"],
                phase.capitalize() + " / " + c["description"] + (RECOLLECTION_GUIDANCE if c["purpose"] == RECOLLECTION else ""),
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
        if strict:
            self.item(
                "assembly",
                self.scene,
                "Benchmark and regrade the merged scene",
                status="open" if ready and not unfinished and not merged else "done",
                revision=run,
            )
        for obj in self.db.execute(
            "select * from object_refinement where scene=? and id not in (select object from inventory where kind='person')",
            (self.scene,),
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
            if research and p["purpose"] == RECOLLECTION:
                continue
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
                + p["description"] + (RECOLLECTION_GUIDANCE if p["purpose"] == RECOLLECTION else ""),
                status="done" if ready else "open",
                photo=p["id"],
                revision=[p["asset"], p["version"]],
            )
        if not research:
            for c in self.db.execute(
                """select c.*,p.purpose,a.status file_status,a.version,
                exists(select 1 from refinement_views v where v.cutout=c.id) linked
                from cutouts c join photos p on p.id=c.photo left join assets a on a.id=c.asset
                where p.scene=? and p.origin='research'""",
                (self.scene,),
            ):
                ready = (
                    c["linked"]
                    and (
                        not self.strict
                        or self.db.execute(
                            "select 1 from routing where cutout=? and classified=links and people in (0,links)",
                            (c["id"],),
                        ).fetchone()
                    )
                    and c["file_status"] == "ready"
                    and c["box"]
                    and c["id"] not in missing
                )
                self.item(
                    "crop",
                    c["id"],
                    "Check crop, link and index / " + c["description"] + (RECOLLECTION_GUIDANCE if c["purpose"] == RECOLLECTION else ""),
                    status="done" if ready else "open",
                    photo=c["photo"],
                    revision=[c["asset"], c["version"]],
                )

    def outputs(self):
        import verification

        for row in verification.outputs(self.db, self.scene, self.workflow):
            if (
                self.workflow == "motion"
                and not self.db.execute(
                    "select 1 from characters where id=? and status='verified' and length(trim(rig))>0",
                    (row["character"],),
                ).fetchone()
            ):
                self.item(
                    "output",
                    row["id"],
                    "Wait for character rig",
                    status="blocked",
                    reason="Verify rig in CHARACTERS",
                )
                continue
            if self.workflow == "characters" and self.strict:
                key = row["id"]
                last = self.db.execute(
                    "select * from cast_rounds where character=? order by id desc limit 1",
                    (key,),
                ).fetchone()
                pending = last and last["status"] == "pending"
                known = self.db.execute(
                    "select 1 from inventory where object=? and kind='person'", (key,)
                ).fetchone()
                done = (
                    last
                    and last["status"] == "passed"
                    and verification.verified(row, self.workflow)
                )
                phase = "judge" if pending else "present"
                state = "done" if done else "open" if known else "blocked"
                reason = None if known else "Register person and likeness in inventory"
                if known and not done and not pending:
                    import review

                    history = review.cast_history(self.db, key)
                    if (
                        self.cfg["retry_limit"]
                        and history["tries"] >= self.cfg["retry_limit"]
                    ):
                        state, reason = "stalled", "Character retry limit reached"
                    elif (
                        self.cfg["stall_limit"]
                        and history["dry"] >= self.cfg["stall_limit"]
                    ):
                        phase = "diagnose"
                        if (
                            history["dry"]
                            >= self.cfg["stall_limit"] + self.cfg["escalation_limit"]
                        ):
                            state, reason = (
                                "blocked",
                                "Character escalation limit reached",
                            )
                self.item(
                    "output",
                    key,
                    phase.title() + " / " + (row["description"] or key),
                    phase=phase,
                    status=state,
                    reason=reason,
                    exclude=last["maker"] if pending else None,
                    revision=[
                        last["id"] if last else None,
                        row["status"],
                        row["version"],
                    ],
                )
                continue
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
    scan.cfg = json.loads(r["config"])
    scan.strict = scan.cfg.get("strict_reviews")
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
        scan.refine(json.loads(r["config"]), run)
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
        "verification",
        w,
        "Check " + w + " / " + " ".join(verification.required_fields(db, run, w)),
        revision=run,
    )


def available(db, scene, workflow, agent, task=None, run=None):
    # An area lease also reserves its wall, fixtures and shared connections.
    # The area coordinator owns those leases. The regular task board shows progress.
    return db.execute(
        """select t.id from tasks t left join discovered_tasks d on d.task=t.id
        where t.scene=? and t.workflow=? and t.status='open' and d.exclude_agent is not ?
        and t.id not like 'area/%'
        and (? is null or t.id=?)
        and (d.phase is not 'judge' or not exists(select 1 from inventory i where i.object=d.target and i.owner=?))
        and (d.kind is not 'integration' or exists(select 1 from assemblies where run=? and valid=1))
        and ((d.kind is not 'integration' and d.phase is not 'check') or not exists(select 1 from inventory i join refinement_views v on i.object=v.object where v.cutout=d.target and i.owner=?))
        and (d.kind is not 'cutout' or d.phase='check' or not exists(
            select 1 from refinement_views v join refinement_views other on v.object=other.object
            where v.cutout=d.target and other.candidate is not null))
        and (d.kind is not 'cutout' or not exists(
            select 1 from refinement_views v join refinement_views other on v.object=other.object
            join discovered_tasks lock on lock.kind='cutout' and lock.target=other.cutout
            join tasks busy on busy.id=lock.task where v.cutout=d.target and busy.status='working'))
        order by coalesce(d.phase in ('check','judge'),0) desc,coalesce(d.phase='diagnose',0) desc,t.rowid limit 1""",
        (scene, workflow, agent, task, task, agent, run, agent),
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
