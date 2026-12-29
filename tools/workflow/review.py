"""Inventory routing and independent, revision-specific review."""

import json

import discovery
import jobs
import realism
import storage

VIEWS = ["guide", "front", "profile", "three_quarter", "scene", "clearance", "motion"]
CRITERIA = ["scale", "likeness", "anatomy", "hair", "clothing", "contacts", "rig"]


def inventory(db, key, kind, owner, likeness=None):
    obj = jobs.one(db, "select * from objects where id=?", (key,))
    if kind == "person":
        if db.execute(
            "select 1 from characters where id=? and scene<>?", (key, obj["scene"])
        ).fetchone():
            raise ValueError("Character belongs to a different scene")
        if likeness not in ("fictional", "reference", "inferred"):
            raise ValueError("Choose fictional, reference or inferred likeness")
        db.execute(
            """insert or ignore into characters(id,scene,description,status)
        values(?,?,?,'draft')""",
            (key, obj["scene"], obj["description"]),
        )
        jobs.one(
            db, "select id from characters where id=? and scene=?", (key, obj["scene"])
        )
    elif likeness:
        raise ValueError("Likeness applies only to people")
    old = db.execute("select * from inventory where object=?", (key,)).fetchone()
    if old and (old["kind"], old["likeness"]) != (kind, likeness):
        raise ValueError("Identity already registered")
    db.execute(
        """insert into inventory values(?,?,?,?) on conflict(object)
        do update set owner=excluded.owner""",
        (key, kind, owner, likeness),
    )
    if kind == "person":
        if db.execute(
            """select 1 from refinement_views v left join discovered_tasks d on d.target=v.cutout and d.kind='cutout'
        left join tasks t on t.id=d.task where v.object=? and (v.candidate is not null or t.status='working')""",
            (key,),
        ).fetchone():
            raise ValueError("Resolve pending claims and grades before routing")
        db.execute("update objects set status='draft' where id=?", (key,))
        db.execute("""update tasks set status='done',description='Routed to CHARACTERS',blocker=null
         where id in (select task from discovered_tasks d join routing r on r.cutout=d.target
         where d.kind='cutout' and r.people=r.links)""")
    return key


def asset_hash(db, key):
    row = jobs.one(
        db, "select hash,path from assets where id=? and status='ready'", (key,)
    )
    if storage.digest(storage.locate(row["path"])) != row["hash"]:
        raise ValueError("Register changed evidence first")
    return row["hash"]


def check_capture(db, key, render, revision=None):
    row = db.execute(
        """select c.* from captures c join capture_views v using(cutout,camera,box)
        where c.cutout=? and c.render=? and (? is null or c.revision=?) order by c.rowid desc limit 1""",
        (key, render, revision, revision),
    ).fetchone()
    if not row:
        raise ValueError(
            "Capture with the saved camera and required revision before scoring"
        )
    db.execute(
        "insert or ignore into view_locks values(?,?,?)",
        (key, row["camera"], row["box"]),
    )
    jobs.one(
        db,
        "select * from view_locks where cutout=? and camera=? and box=?",
        (key, row["camera"], row["box"]),
    )


def reset(db, key, note):
    c = jobs.one(
        db,
        """select c.*,p.scene from cutouts c join photos p on p.id=c.photo where c.id=? and c.candidate is null""",
        (key,),
    )
    if (
        not note.strip()
        or db.execute(
            """select 1 from tasks t join discovered_tasks d on t.id=d.task
        where d.target=? and t.status='working' and d.kind in ('cutout','integration')""",
            (key,),
        ).fetchone()
    ):
        raise ValueError("Release claims and explain the camera correction")
    db.execute("delete from view_locks where cutout=?", (key,))
    db.execute("delete from capture_views where cutout=?", (key,))
    db.execute(
        """insert into progress(scene,workflow,status,detail) values(?,'refine','rebaseline',?)""",
        (c["scene"], key + " / " + note),
    )
    reopen(db, key)


def reopen(db, key):
    db.execute(
        """update cutouts set status='open',checked=null,best=null,sample=null,checker=null,dry=0,finish_reason=null where id=?""",
        (key,),
    )
    db.execute(
        "update objects set status='draft' where id in (select object from refinement_views where cutout=?)",
        (key,),
    )


def claimed(db, token, workflow, kind, key):
    agent, r, cfg = jobs.session(db, token)
    jobs.guard(db, r, cfg)
    if r["workflow"] != workflow:
        raise ValueError("Use a " + workflow + " run")
    task = jobs.one(
        db,
        """select t.id,d.phase from tasks t join discovered_tasks d on t.id=d.task
        where t.run=? and t.agent=? and t.status='working' and d.kind=? and d.target=?""",
        (r["id"], agent, kind, key),
    )
    return agent, r, jobs.snapshot(db, r["id"]), task


def release(db, agent, r, task, note):
    db.execute(
        "update tasks set status='open',agent=null,run=null where id=?", (task["id"],)
    )
    discovery.reconcile(db, r["id"])
    db.execute(
        """insert into progress(scene,workflow,agent,run,task,status,detail)
        select scene,workflow,?,?,id,status,? from tasks where id=?""",
        (agent, r["id"], note, task["id"]),
    )


def cast_history(db, key):
    best = None
    dry = tries = 0
    for row in db.execute(
        "select * from cast_rounds where character=? and status in ('passed','failed') order by id",
        (key,),
    ):
        tries += 1
        if not best or row["score"] > best["score"]:
            best = row
            dry = 0
        else:
            dry += 1
    return {
        "tries": tries,
        "dry": dry,
        "best": best["score"] if best else None,
        "sample": best["model"] if best else None,
    }


def character_profile(db, key):
    row = db.execute(
        "select detail from reviews where workflow='character-profile' and object=? order by rowid desc limit 1",
        (key,),
    ).fetchone()
    return json.loads(row[0]) if row else None


def profile(db, key, author, raw):
    from character_profile import profile as validate
    from uuid import uuid4

    person = jobs.one(db, """select scene,status from characters join inventory on characters.id=inventory.object
                     where characters.id=? and inventory.kind='person'""", (key,))
    if not author.strip() or person["status"] == "pending":
        raise ValueError("Name the author and finish any pending review first")
    data = validate(json.loads(raw))
    if character_profile(db, key) == data:
        return data
    db.execute(
        """insert into reviews(id,scene,object,workflow,reviewer,status,detail)
        values(?,?,?,'character-profile',?,'recorded',?)""",
        (uuid4().hex, person["scene"], key, author, json.dumps(data)),
    )
    # A different role or motion plan needs a fresh baseline. Preserve the earlier evidence.
    db.execute("update cast_rounds set status='superseded' where character=? and status in ('passed','failed')", (key,))
    db.execute("update characters set status='draft' where id=?", (key,))
    db.execute("update motions set status='stale' where character=?", (key,))
    return data


def cast_context(db, key):
    profile = db.execute(
        "select likeness,owner from inventory where object=? and kind='person'", (key,)
    ).fetchone()
    last = db.execute(
        "select * from cast_rounds where character=? order by id desc limit 1", (key,)
    ).fetchone()
    pending = last and last["status"] == "pending"
    data = dict(profile) if profile else {}
    if not pending:
        data.update(cast_history(db, key))
    data.update(
        character_profile=character_profile(db, key),
        criteria=CRITERIA,
        views=VIEWS,
        references=[
            x[0]
            for x in db.execute(
                "select cutout from refinement_views where object=?", (key,)
            )
        ],
    )
    if pending:
        data.update(
            evidence=json.loads(last["evidence"]), model=last["model"], rig=last["rig"]
        )
    elif last and last["status"] != "superseded":
        data.update(
            finding=last["detail"],
            grades=json.loads(last["grades"] or "{}"),
            score=last["score"],
        )
    return data


def present(db, token, key, model, rig, raw):
    maker, r, _cfg, t = claimed(db, token, "characters", "output", key)
    if (
        t["phase"] not in ("present", "diagnose")
        or not rig.strip()
        or not cast_context(db, key).get("likeness")
    ):
        raise ValueError("Register identity and rig first")
    if not character_profile(db, key):
        raise ValueError("Record the character profile before generation")
    views = json.loads(raw)
    if t["phase"] == "diagnose" and isinstance(views, dict):
        previous = jobs.one(
            db,
            "select evidence from cast_rounds where character=? order by id desc limit 1",
            (key,),
        )
        if views.get("guide") == json.loads(previous["evidence"])["guide"]:
            raise ValueError("Provide a new matched guide for diagnosis")
    if not isinstance(views, dict) or set(views) != set(VIEWS):
        raise ValueError("Supply " + ", ".join(VIEWS))
    hashes = [asset_hash(db, k) for k in [model] + [views[v] for v in VIEWS]]
    if len(set(hashes)) != len(hashes):
        raise ValueError("Supply distinct views")
    db.execute(
        """insert into cast_rounds(character,run,maker,model,rig,evidence,hashes)
      values(?,?,?,?,?,?,?)""",
        (key, r["id"], maker, model, rig, json.dumps(views), json.dumps(hashes)),
    )
    db.execute("update characters set status='pending' where id=?", (key,))
    release(db, maker, r, t, "Submitted character views")


def judge(db, token, key, raw, note):
    checker, r, cfg, t = claimed(db, token, "characters", "output", key)
    row = jobs.one(
        db, "select * from cast_rounds where character=? and status='pending'", (key,)
    )
    if (
        checker in (row["maker"], cast_context(db, key).get("owner"))
        or not note.strip()
    ):
        raise ValueError("Independent checker and next action required")
    views = json.loads(row["evidence"])
    if json.loads(row["hashes"]) != [
        asset_hash(db, k) for k in [row["model"]] + [views[v] for v in VIEWS]
    ]:
        raise ValueError("Character evidence changed")
    value, grades = realism.grade(raw, {"quality_criteria": CRITERIA})
    history = cast_history(db, key)
    if cfg.get("require_target"):
        passed = not realism.issue(value, min(grades.values()) / 20, cfg["quality_target"])
    else:
        passed = history["best"] is not None and value <= history["best"] and history["dry"] + 1 >= cfg["stall_limit"]
    db.execute(
        """update cast_rounds set checker=?,score=?,grades=?,detail=?,status=? where id=?""",
        (
            checker,
            value,
            json.dumps(grades),
            note,
            "passed" if passed else "failed",
            row["id"],
        ),
    )
    best = jobs.one(
        db,
        "select model,rig from cast_rounds where character=? and status in ('passed','failed') order by score desc,id limit 1",
        (key,),
    )
    db.execute(
        "update characters set status=?,asset=?,rig=? where id=?",
        (
            "verified" if passed else "draft",
            best["model"],
            best["rig"],
            key,
        ),
    )
    release(db, checker, r, t, note)
    return value


def assemble(db, run, benchmark, draws, triangles):
    row = jobs.one(
        db,
        """select b.* from benchmarks b join runs r on b.run=r.id
      where b.id=? and r.id=? and r.reason is null and r.workflow='refine' and b.platform='mobile'""",
        (benchmark, run),
    )
    if row["status"] != "passed":
        db.execute(
            """insert into reviews(id,scene,workflow,status,detail)
        select ?,scene,'optimize','regression',? from runs where id=? on conflict(id) do nothing""",
            (
                "phone-" + str(row["id"]),
                row["build"] + " / " + row["route"] + " / " + row["device"],
                run,
            ),
        )
    if int(draws) <= 0 or int(triangles) <= 0:
        raise ValueError("Supply measured draw calls and triangles")
    if db.execute(
        """select 1 from tasks t join discovered_tasks d on t.id=d.task where
        t.run=? and t.status='working' and d.kind='integration'""",
        (run,),
    ).fetchone():
        raise ValueError("Release integration claims first")
    db.execute("update assemblies set valid=0 where run=?", (run,))
    key = db.execute(
        "insert into assemblies(run,revision,benchmark,draws,triangles) values(?,?,?,?,?)",
        (run, row["build"], benchmark, int(draws), int(triangles)),
    ).lastrowid
    db.execute("delete from verification where run=?", (run,))
    discovery.reconcile(db, run)
    return key


def assembly(db, run):
    return db.execute(
        "select * from assemblies where run=? and valid=1 order by id desc limit 1",
        (run,),
    ).fetchone()


def integration_state(db, a, key, sample):
    return db.execute(
        """select i.status from integrated_views i join assets x on x.id=i.render
        where i.assembly=? and i.cutout=? and i.baseline=? and x.hash=i.hash and x.status='ready'""",
        (a["id"], key, sample),
    ).fetchone()


def integrate(db, token, key, render, raw, note):
    checker, r, cfg, t = claimed(db, token, "refine", "integration", key)
    a = assembly(db, r["id"])
    c = jobs.one(
        db,
        """select c.*,s.maker from cutouts c left join submissions s on s.cutout=c.id and s.render=c.sample
        where c.id=? and c.status='processed' and c.sample is not null""",
        (key,),
    )
    if (
        not a
        or checker == c["maker"]
        or not note.strip()
        or db.execute(
            """select 1 from inventory i join refinement_views v on v.object=i.object
        where v.cutout=? and i.owner=?""",
            (key, checker),
        ).fetchone()
    ):
        raise ValueError("Independent reviewer and finding required")
    check_capture(db, key, render, a["revision"])
    value, grades = realism.grade(raw, cfg)
    passed = value >= c["best"]
    if cfg.get("require_target"):
        passed = passed and not realism.issue(value, min(grades.values()) / 20 if grades else None, cfg["quality_target"])
    db.execute(
        """insert into integrated_views(assembly,cutout,render,hash,checker,baseline,grades,score,detail,status)
      values(?,?,?,?,?,?,?,?,?,?)""",
        (
            a["id"],
            key,
            render,
            asset_hash(db, render),
            checker,
            c["sample"],
            json.dumps(grades) if grades else None,
            value,
            note,
            "passed" if passed else "failed",
        ),
    )
    if not passed:
        reopen(db, key)
        if cfg["retry_limit"] and c["tries"] >= cfg["retry_limit"]:
            db.execute(
                "update cutouts set status='stalled',finish_reason='Retry limit reached' where id=?",
                (key,),
            )
    db.execute("delete from verification where run=?", (r["id"],))
    release(db, checker, r, t, note)
    return value


def complete(db, run, scene):
    a = assembly(db, run)
    if not a:
        raise ValueError("Regrade the merged revision and record a phone benchmark")
    latest = jobs.one(
        db,
        "select id,status from benchmarks where run=? and platform='mobile' order by id desc limit 1",
        (run,),
    )
    if latest["id"] != a["benchmark"] or latest["status"] != "passed":
        raise ValueError(
            "Use the latest passing mobile benchmark for the merged revision"
        )
    for c in db.execute(
        """select c.id,c.sample from cutouts c join photos p on p.id=c.photo
        join routing k on k.cutout=c.id where p.scene=? and p.origin='research' and coalesce(k.people,0)=0""",
        (scene,),
    ):
        state = integration_state(db, a, c["id"], c["sample"])
        if not state or state[0] != "passed":
            raise ValueError("Missing merged review for " + c["id"])
