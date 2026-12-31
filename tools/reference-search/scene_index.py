"""Join current records to immutable, content-addressed vectors."""

import re
import reference_sets
import vectors
import captions
import encoder

from storage import locate, digest


def words(text):
    return set(re.findall(r"\w+", text.casefold()))


def index(db, config, mode, text="", image=None, limit=10, which="primary"):
    # One set for each search, so a comparison picture never sits among pictures of the place itself.
    if which not in reference_sets.SETS:
        raise ValueError("Search one of " + ", ".join(reference_sets.SETS))
    scans = {}
    if mode in ("build", "rebuild", "image", "text"):
        import index_worker

        scans = index_worker.scan_before_build(db, config)
    rows = list(vectors.entries(db, config))
    limit = int(limit)
    if mode in ("labels", "search"):
        sets = reference_sets.catalogue(db.execute(reference_sets.QUERY))
        rows = [row for row in rows if sets.get(row["id"], "unsorted") == which]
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
    counts = {"ocr": scans} if scans else {}
    for kind in ["image", "text"]:
        build = mode in ("build", "rebuild", kind) or (mode == "image" and kind == "text" and bool(scans))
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
                    locate(r["path"], r["image"]) if kind == "image" else r["description"]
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
            set=which,
            description=r["description"],
            asset=r["asset"],
            score=sum(r["matches"]) / len(r["matches"]),
        )
        for r in rows
        if r["matches"]
    ]
    # A caption and a boxed reading can both find the same photograph.
    best = {}
    for hit in sorted(hits, key=lambda h: -h["score"]):
        best.setdefault(hit["id"], hit)
    return list(best.values())[:limit]
