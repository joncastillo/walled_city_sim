"""Join current records to immutable, content-addressed vectors."""

import re
import vectors
import captions
import encoder

from storage import locate, digest


def words(text):
    return set(re.findall(r"\w+", text.casefold()))


def index(db, config, mode, text="", image=None, limit=10):
    rows = list(vectors.catalog(db, config))
    limit = int(limit)
    for row in rows:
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
        if build:
            with db:
                db.execute("insert or replace into index_versions values(?,?,?)", key)
        indexed = {
            d for d, in db.execute(
                "select digest from embeddings where kind=? and model=? and version=?",
                key,
            )
        }
        if build:
            missing = {
                r[kind]: r
                for r in rows
                if r[kind] and (mode == "rebuild" or r[kind] not in indexed)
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
                    for (digest_id, _), value in zip(batch, values, strict=True):
                        vectors.save(db, (kind, digest_id, model, version), value.tobytes())
        else:
            if not indexed:
                raise ValueError("Build " + kind + " vectors first")
            value = encode([query])[0]
            scores = vectors.search(db, key, value, max(20, limit * 3))
            for row in rows:
                if row[kind] in indexed and row[kind] in scores:
                    row["matches"].append(scores[row[kind]])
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
