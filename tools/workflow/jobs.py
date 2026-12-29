"""State transitions publish together under a revision check."""

import json
import discovery
import realism
import visual_reference
import storage
import time
import secrets
import math
from storage import DEFAULTS, MAIN, ROOT


def rows(db, sql, args=()):
    return [dict(r) for r in db.execute(sql, args)]


def one(db, sql, args=()):
    result = db.execute(sql, args).fetchone()
    if result is None:
        raise ValueError("No matching record")
    return dict(result)


def configure(db, scope, owner, name, value):
    if (
        scope not in "global project scene workflow agent run".split()
        or name not in DEFAULTS
    ):
        raise ValueError("Unknown scope or setting")
    default = DEFAULTS[name]
    if name == "spending_limit":
        if not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
            raise ValueError(name)
    elif type(value) != type(default) or isinstance(value, int) and value < 0:
        raise ValueError(name)
    if scope == "global" and owner != "*":
        raise ValueError("Use * for global")
    if name in ("agent_heartbeat_seconds", "stale_agent_timeout_seconds") and not value:
        raise ValueError(name)
    if name.endswith(("_fps", "_ms")) and not value:
        raise ValueError("Performance targets must be positive")
    if name == "escalation_limit" and value > len(realism.STRATEGIES):
        raise ValueError("At most one trial per strategy")
    if name == "quality_criteria" and (
        not all(isinstance(k, str) and k.strip() for k in value)
        or len(set(value)) != len(value)
    ):
        raise ValueError("Use distinct criterion names")
    if name == "voice" and any(
        k not in ("id", "language", "speed", "temperature", "pitch", "volume")
        for k in value
    ):
        raise ValueError("Unknown voice setting")
    db.execute(
        "insert into settings values(?,?,?,?) on conflict do update set value=excluded.value",
        (scope, owner, name, json.dumps(value)),
    )


def config(db, scene="", workflow="", agent="", run=""):
    project = (
        one(db, "select project from scenes where id=?", (scene,))["project"]
        if scene
        else ""
    )
    result = {}
    for level, key in zip(
        "global project scene workflow agent run".split(),
        ["*", project, scene, workflow, agent, run],
    ):
        if key:
            result.update(
                {
                    k: json.loads(v)
                    for k, v in db.execute(
                        "select name,value from settings where scope=? and owner=?",
                        (level, key),
                    )
                }
            )
    return result


def start(db, run, scene, workflow):
    cfg = config(db, scene, workflow, "", run)
    if workflow not in cfg["workflows"]:
        raise ValueError("Workflow disabled")
    db.execute(
        "insert into runs(id,scene,workflow) values(?,?,?)", (run, scene, workflow)
    )
    db.execute("insert into run_settings values(?,?,?)", (run, "", json.dumps(cfg)))
    discovery.reconcile(db, run)
    return cfg


def snapshot(db, run, agent=""):
    return json.loads(
        one(
            db, "select config from run_settings where run=? and agent=?", (run, agent)
        )["config"]
    )


def spent(db, scene):
    return db.execute(
        """select coalesce(sum(cost),0) from progress join scenes on scene=scenes.id
 where project=(select project from scenes where id=?)""",
        (scene,),
    ).fetchone()[0]


class BudgetReached(ValueError):
    pass


def guard(db, r, cfg, cost=0, saving=False):
    if r["reason"] or any((root / ".local/STOP").exists() for root in (MAIN, ROOT)):
        raise ValueError("Stopped")
    if saving:
        return
    if cfg["time_seconds"] and time.time() - r["started"] >= cfg["time_seconds"]:
        raise BudgetReached("Time limit")
    if not math.isfinite(cost) or cost < 0:
        raise ValueError("Invalid cost")
    for settings in (cfg, snapshot(db, r["id"]), config(db, r["scene"])):
        cap = settings["spending_limit"]
        if cap and (spent(db, r["scene"]) >= cap or spent(db, r["scene"]) + cost > cap):
            raise BudgetReached("Project budget reached")


def release(db, agent):
    db.execute(
        "update tasks set status='open',agent=null,run=null where agent=? and status='working'",
        (agent,),
    )
    db.execute("delete from queue where agent=?", (agent,))
    db.execute(
        "update agents set lease=null,port=null,url=null,worktree=null where id=?",
        (agent,),
    )


def recover(db):
    for a in rows(db, "select * from agents where lease is not null"):
        if (
            time.time() - a["heartbeat"]
            > snapshot(db, a["run"], a["id"])["stale_agent_timeout_seconds"]
        ):
            release(db, a["id"])


def register(db, run, agent, tree):
    recover(db)
    r = one(db, "select * from runs where id=?", (run,))
    cfg = config(db, r["scene"], r["workflow"], agent, run)
    guard(db, r, cfg)
    live = config(db, r["scene"], r["workflow"], "", run)
    if (
        db.execute("select count(*) from agents where lease is not null").fetchone()[0]
        >= live["max_agents"]
    ):
        raise ValueError("Agent capacity reached")
    token = secrets.token_hex(24)
    registration = db.execute(
        """insert into agents(id,run,lease,heartbeat,worktree) values(?,?,?,unixepoch(),?)
 on conflict(id) do update set run=excluded.run,lease=excluded.lease,heartbeat=unixepoch(),worktree=excluded.worktree,test=null where agents.lease is null""",
        (agent, run, token, tree),
    )
    if not registration.rowcount:
        raise ValueError("Agent already active")
    db.execute(
        "insert or ignore into run_settings values(?,?,?)",
        (run, agent, json.dumps(cfg)),
    )
    return token


def session(db, token):
    recover(db)
    a = db.execute("select * from agents where lease=?", (token,)).fetchone()
    if not a:
        raise ValueError(
            "Inactive lease. Rejoin and reclaim before retrying saved work."
        )
    db.execute("update agents set heartbeat=unixepoch() where id=?", (a["id"],))
    r = one(db, "select * from runs where id=?", (a["run"],))
    cfg = snapshot(db, a["run"], a["id"])
    return a["id"], r, cfg


def work(db, token, op, *args):
    agent, r, cfg = session(db, token)
    run = r["id"]
    if op == "leave":
        return release(db, agent)
    if op == "free":
        return db.execute(
            "delete from queue where agent=? and resource=?", (agent, args[0])
        ).rowcount
    guard(
        db,
        r,
        cfg,
        float(args[0]) if op == "charge" else 0,
        saving=op in ("test", "finish"),
    )
    db.execute("update agents set heartbeat=unixepoch() where id=?", (agent,))
    if op == "heartbeat":
        return min(
            cfg["agent_heartbeat_seconds"],
            max(1, cfg["stale_agent_timeout_seconds"] // 3),
        )
    if op == "claim":
        discovery.reconcile(db, run, bootstrap=True)
        if args and (
            len(args) != 1 or not isinstance(args[0], str) or not args[0].strip()
        ):
            raise ValueError("Supply one task ID or omit it")
        item = discovery.available(db, r["scene"], r["workflow"], agent, *args, run=run)
        if not item:
            return []
        db.execute(
            "update tasks set status='working',agent=?,run=?,updated=CURRENT_TIMESTAMP where id=?",
            (agent, run, item[0]),
        )
        claimed = rows(
            db,
            """select t.*,d.kind,d.target,d.phase,c.candidate,
            case when d.phase in ('render','diagnose') then c.best end best,
            case when d.phase in ('render','diagnose') then c.tries end tries,
            case when d.phase in ('render','diagnose') then c.dry end dry
            from tasks t left join discovered_tasks d on t.id=d.task
            left join cutouts c on d.kind='cutout' and c.id=d.target where t.id=?""",
            (item[0],),
        )
        realism.context(db, claimed[0], snapshot(db, run))
        if claimed[0]["kind"] in ("integration", "cutout"):
            routing = db.execute(
                "select owners from routing where cutout=?", (claimed[0]["target"],)
            ).fetchone()
            if routing:
                claimed[0]["owners"] = routing[0]
        return claimed
    if op == "acquire":
        (resource,) = args
        if resource not in ("gpu", "blender"):
            raise ValueError(resource)
        capacity = cfg["max_concurrent_" + resource + "_jobs"]
        if (
            resource == "gpu"
            and db.execute(
                "select 1 from index_jobs where author is null and token is not null and until>unixepoch()"
            ).fetchone()
        ):
            capacity = max(0, capacity - 1)
        db.execute(
            "insert or ignore into queue(resource,agent) values(?,?)", (resource, agent)
        )
        db.execute(
            "update queue set active=1 where agent=? and id in (select id from queue where resource=? order by id limit ?)",
            (agent, resource, capacity),
        )
        return bool(
            one(
                db,
                "select active from queue where resource=? and agent=?",
                (resource, agent),
            )["active"]
        )
    cost = 0
    task = None
    if op == "finish":
        task, status, detail = args
        if (
            status == "done"
            and db.execute(
                "select 1 from discovered_tasks where task=? and kind='cutout'", (task,)
            ).fetchone()
        ):
            raise ValueError("Use submit or score for a refinement task")
        if status not in ("done", "blocked", "stalled", "open"):
            raise ValueError(status)
        if not db.execute(
            """update tasks set status=?,blocker=?,updated=CURRENT_TIMESTAMP where id=? and agent=? and run=? and status='working'""",
            (
                status,
                detail if status in ("blocked", "stalled") else None,
                task,
                agent,
                run,
            ),
        ).rowcount:
            raise ValueError("Not claimed")
        if (
            status == "done"
            and db.execute(
                "select 1 from discovered_tasks where task=? and kind not in ('element','verification')",
                (task,),
            ).fetchone()
        ):
            discovery.reconcile(db, run)
            if (
                one(db, "select status from tasks where id=?", (task,))["status"]
                != "done"
            ):
                raise ValueError(
                    "Update the underlying evidence before finishing this task"
                )
    elif op == "charge":
        cost, detail = args
        status = op
    elif op == "note":
        task, detail = args
        one(
            db,
            "select id from tasks where id=? and run=? and status='working' and agent=?",
            (task, run, agent),
        )
        if not detail.strip():
            raise ValueError("Supply a progress note")
        status = "note"
    elif op == "test":
        (detail,) = args
        status = op
        db.execute("update agents set test=? where id=?", (detail, agent))
    else:
        raise ValueError(op)
    return db.execute(
        "insert into progress(scene,workflow,agent,run,task,status,detail,cost) values(?,?,?,?,?,?,?,?)",
        (r["scene"], r["workflow"], agent, run, task, status, detail, cost),
    ).lastrowid


def submit(db, token, key, render, note):
    maker, r, cfg = session(db, token)
    guard(db, r, cfg)
    if r["workflow"] != "refine":
        raise ValueError("Use a refinement run")
    discovery.reconcile(db, r["id"])
    if snapshot(db, r["id"]).get("strict_reviews"):
        import review

        _, _, _, claim = review.claimed(db, token, "refine", "cutout", key)
        if claim["phase"] not in ("render", "diagnose"):
            raise ValueError("Claim a render task first")
        review.check_capture(db, key, render)
        one(
            db,
            "select cutout from routing where cutout=? and classified=links and people=0",
            (key,),
        )
    row = one(
        db,
        """select a.hash,a.path from assets a,cutouts c join photos p on p.id=c.photo
     where c.id=? and p.scene=? and p.origin='research' and c.status='open' and c.candidate is null
     and a.id=? and a.status='ready'""",
        (key, r["scene"], render),
    )
    if storage.digest(storage.locate(row["path"])) != row["hash"]:
        raise ValueError("Render changed")
    if db.execute(
        "select 1 from submissions where cutout=? and hash=?", (key, row["hash"])
    ).fetchone():
        raise ValueError("Render already submitted")
    db.execute(
        "insert into submissions(cutout,render,hash,maker,run,note) values(?,?,?,?,?,?)",
        (key, render, row["hash"], maker, r["id"], note),
    )
    db.execute(
        "update cutouts set candidate=?,checked=null,status='pending' where id=?",
        (render, key),
    )
    discovery.handoff(db, r, maker, key, note)


def score(db, token, key, value, render, detail):
    agent, r, cfg = session(db, token)
    guard(db, r, cfg)
    c = one(
        db,
        """select c.*,s.maker,s.hash,a.path from cutouts c join submissions s on s.cutout=c.id and s.render=c.candidate
        join assets a on a.id=s.render join photos p on p.id=c.photo
        where c.id=? and c.candidate=? and p.scene=? and a.hash=s.hash and a.status='ready'""",
        (key, render, r["scene"]),
    )
    if snapshot(db, r["id"]).get("strict_reviews"):
        import review

        review.claimed(db, token, "refine", "cutout", key)
        review.check_capture(db, key, render)
    if (
        agent == c["maker"]
        or r["workflow"] != "refine"
        or db.execute(
            "select 1 from inventory i join refinement_views v on v.object=i.object where v.cutout=? and i.owner=?",
            (key, agent),
        ).fetchone()
    ):
        raise ValueError("Separate refinement checker required")
    if storage.digest(storage.locate(c["path"])) != c["hash"]:
        raise ValueError("Render changed")
    cfg = snapshot(db, r["id"])
    if not detail.strip():
        raise ValueError("Record the visible difference")
    value, grades, detail = visual_reference.cutout_grade(db, c, value, cfg, detail)
    best = c["best"]
    improved = best is None or value > best
    dry = 0 if improved else c["dry"] + 1
    tries = c["tries"] + 1
    status = "open"
    reason = None
    if cfg["stall_limit"] and dry >= cfg["stall_limit"]:
        status = "processed"
        reason = f"{dry} consecutive checker scores without improvement"
    elif cfg["retry_limit"] and tries >= cfg["retry_limit"]:
        status = "stalled"
    db.execute(
        """update cutouts set tries=?,dry=?,best=?,sample=?,status=?,candidate=null,
       checked=?,checker=?,finish_reason=? where id=?""",
        (
            tries,
            dry,
            value if improved else best,
            render if improved else c["sample"],
            status,
            value if improved else best,
            agent if improved else c["checker"],
            reason,
            key,
        ),
    )
    score_id = secrets.token_hex(12)
    db.execute(
        """insert into scores(id,cutout,score,render,detail,agent,kind,run)
       values(?,?,?,?,?,?,'checker',?)""",
        (score_id, key, value, render, detail, agent, r["id"]),
    )
    if grades:
        # The legacy minimum index has a 0..5 constraint. All recorded grades and scores are 0..100.
        db.execute(
            "insert into checker_grades values(?,?,?)",
            (score_id, json.dumps(grades), min(grades.values()) / 20),
        )
    discovery.handoff(db, r, agent, key, detail)
    return status
