"""Join current records to immutable, content-addressed vectors."""

from hashlib import sha256
import numpy as np
import captions
import encoder
from retrieval import words
from storage import locate, digest


def index(db, config, mode, text="", image=None, limit=10):
    rows = [
        dict(row)
        for row in db.execute("""select c.*,a.path,a.hash,a.status from catalog c
 left join assets a on c.asset=a.id order by c.id""")
    ]
    for row in rows:
        row["text"] = sha256(row["description"].encode()).hexdigest()
        row["image"] = row["hash"] if row["status"] == "ready" else None
        row["matches"] = []
        if text:
            terms = words(text)
            row["matches"].append(
                len(terms & words(row["description"])) / max(1, len(terms))
            )
    if mode == "labels" and not text:
        raise ValueError("Supply search terms")
    if mode == "search" and not (text or image):
        raise ValueError("Supply text or image")
    counts = {}
    for kind in ["image", "text"]:
        build = mode in ("build", "rebuild", kind)
        query = image if kind == "image" else text
        if not build and (mode != "search" or not query):
            continue
        model = config[kind + "_model"]
        if kind == "image":
            if model != encoder.MODEL:
                raise ValueError("Use the pinned DINOv2 image model")
            version = encoder.ENCODER
        else:
            captions.TEXT = model
            version = captions.version()
        key = (kind, model, version)
        vectors = {
            d: np.frombuffer(v, dtype=np.float32)
            for d, v in db.execute(
                "select digest,vector from embeddings where kind=? and model=? and version=?",
                key,
            )
        }
        if build:
            missing = {
                r[kind]: r
                for r in rows
                if r[kind] and (mode == "rebuild" or r[kind] not in vectors)
            }
            counts[kind] = len(missing)
            if not missing:
                continue
        encode = encoder.Encoder().encode if kind == "image" else captions.embed
        if build:
            items = list(missing.items())
            for pos in range(0, len(items), 8):
                batch = items[pos : pos + 8]
                inputs = [
                    locate(r["path"]) if kind == "image" else r["description"]
                    for _, r in batch
                ]
                if kind == "image" and any(
                    digest(p) != d for p, (d, _) in zip(inputs, batch)
                ):
                    raise ValueError("Register changed assets first")
                values = encode(inputs)
                with db:
                    db.executemany(
                        "insert or replace into embeddings values(?,?,?,?,?)",
                        [
                            (kind, d, model, version, v.tobytes())
                            for (d, _), v in zip(batch, values, strict=True)
                        ],
                    )
        else:
            if not vectors:
                raise ValueError("Build " + kind + " vectors first")
            value = encode([query])[0]
            for r in rows:
                if r[kind] in vectors:
                    r["matches"].append(float(value @ vectors[r[kind]]))
    if counts:
        return counts
    hits = [
        dict(
            id=r["id"],
            description=r["description"],
            asset=r["asset"],
            score=sum(r["matches"]) / len(r["matches"]),
        )
        for r in rows
        if r["matches"]
    ]
    return sorted(hits, key=lambda h: -h["score"])[:limit]
