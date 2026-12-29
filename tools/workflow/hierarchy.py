"""Load, walk and register an ownership tree. See docs/DATABASE_how_to_manage.txt."""

import hashlib
import json
import jobs

WALK = """with recursive t(id,depth,path) as (
 select id,0,id from nodes where id=?
 union all select n.id,t.depth+1,t.path||' '||n.id from nodes n join t on n.parent=t.id)
 select n.*,t.depth from t join nodes n using(id) order by t.path"""
FIELDS = ("id", "parent", "kind", "name", "level", "module")


def tree(db, node):
    rows = jobs.rows(db, WALK, (node,))
    if not rows:
        raise ValueError("Unknown node " + node)
    return rows


def load(db, scene, nodes):
    """Replace the scene's tree. Object links survive for IDs that remain.

    The global, project and scene nodes above it are kept up to date too.
    """
    ids = [n["id"] for n in nodes]
    if not nodes or len(ids) != len(set(ids)):
        raise ValueError("Nodes need unique IDs")
    known = set(ids)
    if any(n.get("parent") and n["parent"] not in known for n in nodes):
        raise ValueError("Unknown parent")
    project = jobs.one(db, "select project from scenes where id=?", (scene,))["project"]
    above = [("global", None, "global", "Everything"), (project, "global", "project", project)]
    for key, parent, kind, name in above + [(scene, project, "scene", scene)]:
        db.execute(
            "insert or ignore into nodes(id,parent,kind,name) values(?,?,?,?)",
            (key, parent, kind, name),
        )
    for n in nodes:
        db.execute(
            """insert into nodes(id,scene,parent,kind,name,level,module) values(?,?,?,?,?,?,?)
 on conflict(id) do update set parent=excluded.parent,kind=excluded.kind,
 name=excluded.name,level=excluded.level,module=excluded.module""",
            (n["id"], scene, n.get("parent") or scene, *(n.get(k) for k in FIELDS[2:])),
        )
    for (old,) in db.execute(
        "select id from nodes where scene=? and id!=?", (scene, scene)
    ).fetchall():
        if old not in known:
            db.execute("delete from nodes where id=?", (old,))
    return len(nodes)


def register(db, node, scene):
    """Make a draft object, classified by owner, for every part under node."""
    count = 0
    jobs.one(db, "select id from scenes where id=?", (scene,))
    for n in tree(db, node):
        if n["kind"] in ("building", "apartment", "common", "room") or n["object"]:
            continue
        oid = scene + "/" + n["id"].split("/", 1)[1]
        kind = {"person": "person", "wall": "room", "floor": "room", "ceiling": "room"}.get(n["kind"], "prop")
        db.execute(
            "insert or ignore into objects(id,scene,description,component) values(?,?,?,?)",
            (oid, scene, n["name"], n["module"]),
        )
        db.execute("insert or ignore into inventory(object,kind,owner) values(?,?,?)", (oid, kind, node))
        db.execute("update nodes set object=? where id=?", (oid, n["id"]))
        count += 1
    return count


# Read from the migrated reviews table. Snapshot order follows rowid.
# A tie keeps the first best render and counts towards the three checks.
PROGRESS = """
with checks as (
 select rowid as seq, json_extract(detail,'$.node') as node,
 json_extract(detail,'$.view') as view, json_extract(detail,'$.render') as render,
 json_extract(detail,'$.score') as score
 from reviews where workflow='hierarchy' and status='checked'
), ranked as (
 select *, row_number() over (partition by node,view order by score desc,seq) as rank,
 count(*) over (partition by node,view order by seq desc)-1 as dry from checks
)
select node,view,render as sample,score as best,dry,dry>=? as cannot_improve
from ranked where rank=1
"""


def remaining(db, node, view):
    """Skip only the matched view that ran out of improvements."""
    scene = jobs.one(db, "select scene from nodes where id=?", (node,))["scene"]
    limit = jobs.config(db, scene, "refine")["stall_limit"]
    stopped = {r[0] for r in db.execute(
        PROGRESS + " and view=? and cannot_improve", (limit, view)
    )}
    return [r for r in tree(db, node) if r["id"] not in stopped]


def check(db, node, view, maker, checker, render, grades, finding):
    import realism
    import storage

    if not all(s.strip() for s in (maker, checker, view, finding)):
        raise ValueError("Name the view, maker, checker and visible difference")
    if maker.strip().casefold() == checker.strip().casefold():
        raise ValueError("Independent checker required")
    item = jobs.one(db, "select scene from nodes where id=?", (node,))
    asset = jobs.one(db, "select * from assets where id=? and status='ready'", (render,))
    if storage.digest(storage.locate(asset["path"], asset["hash"])) != asset["hash"]:
        raise ValueError("Render changed")
    cfg = jobs.config(db, item["scene"], "refine")
    query = PROGRESS + " and node=? and view=?"
    prior = db.execute(query, (cfg["stall_limit"], node, view)).fetchone()
    if prior and prior["cannot_improve"]:
        raise ValueError("No-gain limit reached. Keep the best render.")
    identity = json.dumps([node, view, asset["hash"]]).encode()
    key = "hierarchy-" + hashlib.sha256(identity).hexdigest()
    if db.execute("select 1 from reviews where id=?", (key,)).fetchone():
        raise ValueError("Render already checked")
    score, ratings = realism.grade(grades, cfg)
    detail = dict(node=node, view=view, maker=maker, render=render, digest=asset["hash"],
                  grades=ratings, scale=100, score=score, finding=finding)
    db.execute(
        """insert into reviews(id,scene,workflow,reviewer,status,detail)
        values(?,?,'hierarchy',?,'checked',?)""",
        (key, item["scene"], checker, json.dumps(detail)),
    )
    return dict(db.execute(query, (cfg["stall_limit"], node, view)).fetchone())
