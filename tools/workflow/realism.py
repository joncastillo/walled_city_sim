"""Independent grading and bounded, evidence-backed follow-up attempts."""

import json
import math
import storage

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
    if not all(type(v) in (int, float) and 0 <= v <= 5 for v in ratings.values()):
        raise ValueError("Each grade must be between 0 and 5")
    return math.fsum(ratings.values()) * 20 / len(criteria), ratings


def issue(best, minimum, target):
    if best is None or best < target:
        return f"Retained score {best} below {target}"
    if minimum is not None and minimum < 4:
        return f"Weakest criterion {minimum}/5 below 4"
    return None


def limit(c, cfg):
    if cfg["retry_limit"] and c["tries"] >= cfg["retry_limit"]:
        return "Retry limit reached"
    if c["escalations"] >= cfg.get("escalation_limit", 0):
        return "Escalation limit reached"
    return None


def context(db, task, cfg):
    if task.get("kind") != "cutout":
        return
    task["quality_criteria"] = cfg.get("quality_criteria", [])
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
