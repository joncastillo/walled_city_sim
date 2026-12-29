"""Independent grading and bounded, evidence-backed follow-up attempts."""

import json
import math
import storage
import visual_reference

STRATEGIES = ("reference", "geometry", "materials", "blender", "rendering", "viewpoint")


def grade(value, cfg):
    criteria = cfg.get("quality_criteria", [])
    if not criteria:
        number = float(value)
        if not 0 <= number <= 100:
            raise ValueError("Invalid score")
        return number, None
    ratings = json.loads(value) if isinstance(value, str) else value
    if not isinstance(ratings, dict) or set(ratings) != set(criteria):
        raise ValueError("Supply checker grades for " + ", ".join(criteria))
    if not all(type(v) in (int, float) and 0 <= v <= 100 for v in ratings.values()):
        raise ValueError("Each grade must be between 0 and 100")
    return math.fsum(ratings.values()) / len(criteria), ratings


def issue(best, minimum, target):
    if target is None:
        return None
    if best is None or best < target:
        return f"Retained score {best} below {target}"
    if minimum is not None and minimum < 4:
        return f"Weakest criterion {minimum * 20}/100 below 80"
    return None


def limit(c, cfg):
    if cfg["retry_limit"] and c["tries"] >= cfg["retry_limit"]:
        return "Retry limit reached"
    if c["escalations"] >= cfg.get("escalation_limit", 0):
        return "Escalation limit reached"
    return None


def context(db, task, cfg):
    import review

    task["score_scale"] = 100
    if task["workflow"] == "motion" and task.get("kind") == "output":
        key = db.execute("select character from motions where id=?", (task["target"],)).fetchone()[0]
        task["character_profile"] = review.character_profile(db, key)
        task["guides"] = ["agentic_workflows/07_WORKFLOW_MOTION.md", "agentic_workflows/subtasks/character-profile.md"]
    if task["workflow"] == "characters" and task.get("kind") == "output":
        task.update(review.cast_context(db, task["target"]))
        task["guides"] = [
            "agentic_workflows/06_WORKFLOW_CHARACTERS.md",
            "agentic_workflows/subtasks/character-profile.md",
            "agentic_workflows/subtasks/_workflow_characters_people-and-animals.md",
            "agentic_workflows/subtasks/_workflow_characters_portrait-handoff.md",
        ]
        # Keep the chosen identity across handoffs. The independent checker
        # should not receive ordinary work notes or earlier verdicts.
        choice = db.execute(
            """select detail from progress where task=? and status='note'
            and detail like 'Design %' order by id desc limit 1""",
            (task["id"],),
        ).fetchone()
        task["design_note"] = choice[0] if choice else None
    if task.get("kind") in ("cutout", "integration"):
        camera = db.execute(
            "select camera,box from capture_views where cutout=?", (task["target"],)
        ).fetchone()
        if camera:
            task["view"] = dict(camera)
    if task.get("kind") == "integration":
        task["revision"] = review.assembly(db, task["run"])["revision"]
        task["quality_criteria"] = cfg.get("quality_criteria", [])
    if task.get("kind") != "cutout":
        return
    task["quality_criteria"] = cfg.get("quality_criteria", [])
    basis = visual_reference.baseline(db, task["target"])
    if basis:
        task["visual_reference"] = basis
    if task["phase"] == "check":
        submission = db.execute(
            "select note from submissions where cutout=? and render=?",
            (task["target"], task["candidate"]),
        ).fetchone()
        if submission:
            task["capture_note"] = submission[0]
    if task["phase"] in ("render", "diagnose"):
        feedback = db.execute(
            """select s.score,s.detail,s.render,g.grades from scores s
        left join checker_grades g on g.score_id=s.id where s.cutout=? and s.kind='checker'
        order by s.rowid desc limit 1""",
            (task["target"],),
        ).fetchone()
        if feedback:
            task["latest"] = dict(feedback)
            task["latest"]["grades"] = json.loads(feedback["grades"] or "{}")
            grades = task["latest"]["grades"]
            if grades:
                task["weakest"] = min(grades, key=grades.get)
        task["sample"] = db.execute(
            "select sample from cutouts where id=?", (task["target"],)
        ).fetchone()[0]
        defect = db.execute(
            "select detail from integrated_views where cutout=? and status='failed' order by rowid desc limit 1",
            (task["target"],),
        ).fetchone()
        if defect:
            task["integration_finding"] = defect[0]
    if task["phase"] == "render":
        finding = db.execute(
            """select evidence,detail,sample from color_findings
            where cutout=? order by id desc limit 1""",
            (task["target"],),
        ).fetchone()
        if finding:
            task["color_finding"] = dict(finding)
    if task["phase"] != "diagnose":
        return
    key = task["target"]
    row = db.execute(
        """select c.sample,g.grades,g.detail from cutouts c
        left join retained_grades g on g.cutout=c.id where c.id=?""",
        (key,),
    ).fetchone()
    used = [
        r[0]
        for r in db.execute("select strategy from escalations where cutout=?", (key,))
    ]
    grades = json.loads(row["grades"] or "{}")
    weakest = min(grades, key=grades.get) if grades else None
    preferred = {
        "scale": ("geometry", "viewpoint"),
        "construction": ("geometry", "blender"),
        "materials": ("materials", "rendering"),
        "color": ("reference", "materials"),
        "consistency": ("materials", "rendering"),
        "wear": ("materials", "reference"),
        "reflections": ("rendering", "viewpoint"),
        "likeness": ("reference", "viewpoint"),
    }.get(weakest, ())
    order = dict.fromkeys((*preferred, *STRATEGIES))
    task.update(
        sample=row["sample"],
        grades=grades,
        weakest=weakest,
        quality_target=cfg["quality_target"],
        finding=row["detail"],
        strategies=[s for s in order if s not in used],
        remaining=cfg["escalation_limit"] - len(used),
    )


def escalate(db, token, key, strategy, evidence, render, note):
    import jobs

    agent, r, worker_cfg = jobs.session(db, token)
    jobs.guard(db, r, worker_cfg)
    cfg = jobs.snapshot(db, r["id"])
    c = jobs.one(
        db,
        """select c.*,g.minimum,(select count(*) from escalations where cutout=c.id) escalations
        from cutouts c join discovered_tasks d on d.target=c.id and d.kind='cutout'
        join tasks t on t.id=d.task left join retained_grades g on g.cutout=c.id
        where c.id=? and c.status='processed' and d.phase='diagnose'
        and t.status='working' and t.agent=? and t.run=?""",
        (key, agent, r["id"]),
    )
    if limit(c, cfg) or not issue(c["best"], c["minimum"], cfg["quality_target"]):
        raise ValueError("No eligible escalation")
    if strategy not in STRATEGIES or not note.strip():
        raise ValueError("Supply a new strategy and a testable change")
    asset = jobs.one(
        db, "select * from assets where id=? and status='ready'", (evidence,)
    )
    if (
        strategy == "reference"
        and not db.execute(
            """select 1 from photos p join refinement_views v
        on p.target=v.object and p.scene=v.scene where v.cutout=? and p.origin='refine' and p.asset=?""",
            (key, evidence),
        ).fetchone()
    ):
        raise ValueError("Link the refinement reference to the object first")
    digest = asset["hash"]
    if storage.digest(storage.locate(asset["path"])) != digest:
        raise ValueError("Evidence changed")
    if db.execute(
        """select 1 from assets a join photos p on p.id=? where a.id in (p.asset,?) and a.hash=?
          union all select 1 from escalations where cutout=? and (strategy=? or evidence_hash=?)
          union all select 1 from submissions where cutout=? and hash=?
          union all select 1 from assets where id=? and hash=?""",
        (
            c["photo"],
            c["asset"],
            digest,
            key,
            strategy,
            digest,
            key,
            digest,
            render,
            digest,
        ),
    ).fetchone():
        raise ValueError(
            "Use a different strategy and new evidence distinct from the render"
        )
    # Submit inside the same transaction. A rejected render costs no escalation.
    db.execute("update cutouts set status='open',finish_reason=null where id=?", (key,))
    jobs.submit(db, token, key, render, note)
    db.execute(
        """insert into escalations(cutout,render,strategy,evidence,evidence_hash,baseline,best,tries,dry)
        values(?,?,?,?,?,?,?,?,?)""",
        (
            key,
            render,
            strategy,
            evidence,
            digest,
            c["sample"],
            c["best"],
            c["tries"],
            c["dry"],
        ),
    )


def color_defect(db, token, key, evidence, detail):
    """Invalidate an isolated comparison when scene evidence contradicts it."""
    import discovery
    import jobs

    agent, r, cfg = jobs.session(db, token)
    jobs.guard(db, r, cfg)
    if r["workflow"] != "refine" or not detail.strip():
        raise ValueError("Record a scene color defect in REFINE")
    c = jobs.one(
        db,
        """select c.*,s.maker,a.hash,a.path from cutouts c join photos p on p.id=c.photo
        left join submissions s on s.cutout=c.id and s.render=c.sample
        join assets a on a.id=? and a.status='ready'
        where c.id=? and c.status='processed' and c.best is not null
        and p.scene=? and p.origin='research'
        and not exists (select 1 from refinement_views v join objects o on o.id=v.object
            where v.cutout=c.id and o.agent=?)
        and not exists (
          select 1 from assets x where x.id in (c.sample,c.asset,p.asset) and x.hash=a.hash)
        and not exists (
          select 1 from refinement_views v join refinement_views other on v.object=other.object
          join discovered_tasks d on d.target=other.cutout and d.kind='cutout'
          join tasks t on t.id=d.task where v.cutout=c.id
          and (t.status='working' or other.candidate is not null))""",
        (evidence, key, r["scene"], agent),
    )
    if agent == c["maker"] or storage.digest(storage.locate(c["path"])) != c["hash"]:
        raise ValueError("Independent reviewer and current scene capture required")
    cap = jobs.snapshot(db, r["id"])["retry_limit"]
    status = "stalled" if cap and c["tries"] >= cap else "open"
    db.execute(
        """insert into color_findings(cutout,run,reviewer,evidence,digest,sample,best,tries,dry,detail)
        values(?,?,?,?,?,?,?,?,?,?)""",
        (
            key,
            r["id"],
            agent,
            evidence,
            c["hash"],
            c["sample"],
            c["best"],
            c["tries"],
            c["dry"],
            detail,
        ),
    )
    db.execute(
        """update cutouts set status=?,sample=null,best=null,checked=null,checker=null,
        dry=0,finish_reason=? where id=?""",
        (status, "Retry limit reached" if status == "stalled" else None, key),
    )
    db.execute(
        """update objects set status='draft' where id in
        (select object from refinement_views where cutout=?)""",
        (key,),
    )
    discovery.reconcile(db, r["id"])
    return status
