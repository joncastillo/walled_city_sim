"""An active coding session can caption local files without a second model server."""

import os
import secrets
import jobs
import storage
import vectors
from index_worker import check


def inputs(db, scene):
    cfg = jobs.config(db, scene)
    if cfg["vision_model"] != "agent":
        raise ValueError("Set vision_model to agent first")
    return cfg, {
        r[0]
        for r in db.execute(
            """select asset from photos where scene=?
        union select c.asset from cutouts c join photos p on c.photo=p.id where p.scene=?
        union select render from objects where scene=?
        """,
            (scene, scene, scene),
        )
    }


def claim(db, scene, author, limit="4", asset=None):
    if author not in ("codex", "claude-code") or not 1 <= int(limit) <= 12:
        raise ValueError("Use codex or claude-code and a batch of 1 to 12")
    db.execute("begin immediate")
    check(db, os.getenv("SCENE_LEASE"))
    cfg, assets = inputs(db, scene)
    _, pending = vectors.state(db, cfg)
    token = secrets.token_hex(16)
    items = []
    selected = set(asset.split(",")) if asset else None
    items_in_scene = assets.copy()
    assets.update(r[0] for r in db.execute("select asset from library"))
    for row in sorted(
        vectors.catalog(db, cfg), key=lambda r: r["asset"] not in items_in_scene
    ):
        if row["asset"] not in assets or (selected and row["asset"] not in selected):
            continue
        key = ("vision", row["image"], "agent", "agent-caption-v1")
        if not pending.pop(key, None):
            continue
        db.execute(
            """insert or replace into index_jobs(kind,digest,model,version,token,author,until)
            values(?,?,?,?,?,?,unixepoch()+600)""",
            (*key, token, author),
        )
        items.append(
            dict(
                asset=row["asset"],
                digest=row["image"],
                path=str(storage.locate(row["path"], row["image"])),
            )
        )
        if len(items) == int(limit):
            break
    return dict(token=token if items else None, items=items)


def save(db, scene, token, answers):
    if not isinstance(answers, dict):
        raise ValueError("Supply a JSON object mapping digests to captions")
    db.execute("begin immediate")
    cfg, assets = inputs(db, scene)
    assets.update(r[0] for r in db.execute("select asset from library"))
    claims = {
        r["digest"]: r
        for r in db.execute(
            """select * from index_jobs where token=?
        and author is not null and until>unixepoch()""",
            (token,),
        )
    }
    if not claims or not answers.keys() <= claims.keys():
        raise ValueError("Invalid or expired vision claim")
    paths = {
        r["image"]: r["path"] for r in vectors.catalog(db, cfg) if r["asset"] in assets
    }
    for digest, text in answers.items():
        if not isinstance(text, str) or not text.strip():
            raise ValueError("Empty visual description")
        if (
            digest not in paths
            or storage.digest(storage.locate(paths[digest], digest)) != digest
        ):
            raise ValueError("Image changed. Register the file and claim again")
        job = claims[digest]
        db.execute(
            """insert into image_descriptions(digest,model,version,author,caption)
             values(?,?,?,?,?)""",
            (digest, job["model"], job["version"], job["author"], text.strip()),
        )
    db.execute("delete from index_jobs where token=?", (token,))
    return len(answers)
