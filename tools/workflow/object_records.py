"""Immutable diagnostic comparisons. Only the normal checker can award grades."""
import json
from pathlib import Path
import re

import d1
from object_packet import check, digest, identifier
import service
import storage


def pack(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)


def read(db, sql, *args):
    if db is not None:
        return [dict(r) for r in db.execute(sql, args)]
    result = service.query(d1.statement(sql, args))[0]
    return [dict(zip(result["columns"], r)) for r in result["rows"]]


def first(db, sql, *args):
    rows = read(db, sql, *args)
    return rows[0] if rows else None


def lookup(db, scene, ref):
    row = first(db, """select c.id,substr(c.description,1,480) as title,a.id asset,a.hash
      from catalog c join assets a on a.id=c.asset and a.status='ready'
      where c.id=? and (exists(select 1 from library where id=c.id) or
      exists(select 1 from photos where id=c.id and scene=?) or
      exists(select 1 from cutouts k join photos p on p.id=k.photo where k.id=c.id and p.scene=?))
      and lower(a.path) not like '%fable-zone%'""", identifier(ref), scene, scene)
    check(row and row["hash"], "Unknown source. Use a photo, cutout or library ID.")
    return row


def matched(db, scene, subject, cutout):
    row = first(db, """select v.photo, v.cutout, c.camera, c.box, v.sample, v.candidate
      from refinement_views v left join capture_views c on c.cutout=v.cutout
      where v.scene=? and v.object=? and v.cutout=?""", scene, subject, cutout)
    check(row, "Cutout does not belong to this object")
    result = {"photo": row["photo"], "camera": row["camera"], "box": row["box"]}
    for side, key in [("before", "sample"), ("after", "candidate")]:
        if row[key]:
            # An older render may be from a different framing or an unknown build.
            result[side] = first(db, """select a.id asset,a.hash,c.revision from captures c
                join assets a on a.id=c.render and a.status='ready'
                where c.cutout=? and c.render=? and c.camera=? and c.box=?
                order by c.rowid desc limit 1""", cutout, row[key], row["camera"], row["box"])
    return result


def previous(db, scene, rid):
    check(re.fullmatch("object-review/[0-9a-f]{32}", identifier(rid)), "Unknown review ID")
    saved = first(db, "select detail,created from reviews where scene=? and id=?", scene, rid)
    check(saved, "Missing comparison")
    return dict(json.loads(saved["detail"]), id=rid, created=saved["created"])


def context(db, data):
    scene, subject = data["scene"], data["subject"]
    check(first(db, "select 1 from scenes where id=?", scene), "Scene not found")
    obj = first(db, """select id,scene,component from objects where id=?""", subject)
    if obj:
        check(obj["scene"] == scene and "fable-zone" not in (obj["component"] or "").lower(),
              "Wrong scene or reserved component")
    else:
        check(subject.startswith(scene + "/study/") or subject.startswith(scene + "/map/"),
              "Choose a registered object, map ID or a named study")
    if data["parent"]:
        source = previous(db, scene, data["parent"])
        check(source["subject"] == subject, "Saved version belongs to another object")
        check(source["files"]["after.glb"]["hash"] == data["files"]["before.glb"]["hash"],
              "The baseline no longer matches the saved model")
    if data["cutout"]:
        data["play"] = matched(db, scene, subject, data["cutout"])
    if data["reference"]:
        data["source"] = lookup(db, scene, data["reference"])
    return obj["id"] if obj else None


def save(db, packet):
    data, blobs = packet
    data = dict(data, files={name: {"hash": digest(raw)} for name,raw in blobs.items()})
    if data["parent"]:
        check("before.glb" in blobs, "Missing baseline")
    owner = context(db, data)
    rid = "object-review/" + digest(pack(data).encode())[:32]
    if first(db, "select 1 from reviews where id=?", rid):
        return {"id": rid, "created": False}
    folder = storage.HOME / "reviews" / rid
    folder.mkdir(parents=True, exist_ok=True)
    for name, raw in blobs.items():
        path = folder / name
        if not path.exists():
            path.write_bytes(raw)
        check(storage.digest(path) == data["files"][name]["hash"], "Different file at the same revision")
        aid = storage.asset(db, path)
        data["files"][name]["asset"] = aid
        if name.endswith(".png"):
            # Enter the shared text/OCR and picture queues without making the
            # render an initial historical photograph or creating cutout work.
            label = f"Object review render. {data['title']}. {Path(name).stem}. {data['note']}"
            db.execute("insert into library(id,description,asset,metadata) values(?,?,?,?)",
                       ("library/" + rid + "/" + name, label, aid,
                        pack(dict(review=rid, subject=data["subject"], kind="diagnostic"))))
    db.execute("""insert into reviews(id,scene,object,workflow,status,detail)
                  values(?,?,?,?, 'captured', ?)""",
               (rid, data["scene"], owner, data["stage"], pack(data)))
    return {"id": rid, "created": True}


def browse(db, args):
    scene = identifier(args["scene"])
    op = args["op"]
    if op == "archive":
        import reference_archive

        return reference_archive.browse(db, args["collection"])
    if op == "record":
        return previous(db, scene, args["id"])
    if op == "source":
        return lookup(db, scene, args["id"])
    if op == "views":
        return read(db, """select v.cutout id,v.photo,substr(c.description,1,160) title
          from refinement_views v join cutouts c on c.id=v.cutout where v.scene=? and v.object=?
          order by v.cutout""", scene, identifier(args["subject"]))
    if op == "play":
        return matched(db, scene, identifier(args["subject"]), identifier(args["id"]))
    if op == "list":
        return read(db, """select id,created,workflow,json_extract(detail,'$.title') title,
          json_extract(detail,'$.version') version,json_extract(detail,'$.subject') subject
          from reviews where scene=? and id glob 'object-review/*' and json_valid(detail)
          order by rowid desc limit 500""", scene)
    if op == "objects":
        return read(db, """select id,substr(description,1,160) as title from objects where scene=?
          and lower(coalesce(component,'')) not like '%fable-zone%' and lower(id) not like '%fable-zone%'
          order by id""", scene)
    raise ValueError("Unknown viewer action")
