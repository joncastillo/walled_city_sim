"""Derive work from the current catalog. Only claims, failures and results need storage."""

from hashlib import sha256
import json

import picture_text


def versions(db, cfg):
    return {
        kind: version
        for kind, model, version in db.execute("select * from index_versions")
        if cfg[kind + "_model"] == model
    }


def catalog(db, cfg):
    current = versions(db, cfg)
    for raw in db.execute(
        """select c.*,a.path,a.hash,a.status,d.caption,o.caption as scan,n.caption as notes
        from catalog c left join assets a on c.asset=a.id
        left join image_descriptions d on d.digest=a.hash and a.status='ready'
        and d.model=? and d.version=?
        left join image_descriptions o on o.digest=a.hash and a.status='ready'
        and o.model=? and o.version=?
        left join image_descriptions n on n.digest=a.hash and a.status='ready'
        and n.model=? and n.version=? order by c.id""",
        (cfg["vision_model"], current.get("vision"), picture_text.MODEL,
         picture_text.VERSION, *picture_text.NOTES),
    ):
        row = dict(raw)
        row["image"] = row["hash"] if row["status"] == "ready" else None
        row["readings"] = picture_text.reading_text(
            json.loads(row["scan"]) if row["scan"] else None,
            json.loads(row["notes"]) if row["notes"] else [],
        )
        row["description"] = "\n".join(
            filter(None, [row["description"], row["caption"], *row["readings"]])
        )
        row["text"] = sha256(row["description"].encode()).hexdigest()
        yield row


def entries(db, cfg, assets=None):
    """Each checked sign or map callout is searchable even on a very busy page."""
    for row in catalog(db, cfg):
        if assets is not None and row["asset"] not in assets:
            continue
        yield row
        for text in row["readings"]:
            if text.startswith("Text examined."):
                continue
            if text.startswith("Unverified OCR.") and len(row["description"]) <= 1200:
                continue
            # Preserve neighboring words at the boundary of long OCR passages.
            for i in range(0, len(text), 1100):
                part = text[max(0, i-80):i+1100]
                if i and text.startswith("Unverified OCR."):
                    part = "Unverified OCR. " + part
                yield dict(row, description=part, image=None,
                           text=sha256(part.encode()).hexdigest())


def state(db, cfg, assets=None):
    current = versions(db, cfg)
    ready = {
        tuple(r)
        for r in db.execute(
            "select kind,digest,model,version from embeddings where length(vector)>0"
        )
    }
    jobs = {
        tuple(r[:4]): dict(r)
        for r in db.execute("select *,unixepoch() as now from index_jobs")
    }
    counts = {}
    pending = {}
    seen = set()
    for row in entries(db, cfg, assets):
        for kind in ("vision", "image", "ocr", "text"):
            if kind == "ocr" and not picture_text.eligible(row):
                continue
            model = picture_text.MODEL if kind == "ocr" else cfg[kind + "_model"]
            digest = row["text" if kind == "text" else "image"]
            if not model or not digest:
                continue
            version = picture_text.VERSION if kind == "ocr" else current.get(kind, "")
            key = (kind, digest, model, version)
            if key in seen:
                continue
            seen.add(key)
            group = counts.setdefault(
                kind, dict(ready=0, pending=0, working=0, retrying=0, failed=0)
            )
            job = jobs.get(key)
            if key in ready or (kind == "vision" and row["caption"]) or (kind == "ocr" and row["scan"]):
                status = "ready"
            elif job and job["token"] and job["until"] > job["now"]:
                status = "working"
            elif job and job["attempts"] >= 3:
                status = "failed"
            elif job and job["until"] > job["now"]:
                status = "retrying"
            else:
                status = "pending"
                pending[key] = {**row, "retry": bool(job)}
            group[status] += 1
            if job and job["error"] and status != "ready":
                group["error"] = job["error"]
    return counts, pending


def save(db, key, value):
    """Publish the vector before registering its searchable ID."""
    import service

    kind, digest, model, version = key
    if db.sandbox:
        db.sandbox.vectors[key] = value
    else:
        import numpy as np
        vector = np.frombuffer(value, dtype=np.float32)
        if len(vector) != {"image": 768, "text": 1024}[kind] or not np.isfinite(vector).all():
            raise ValueError("Wrong vector shape or non-finite value")
        service.upsert(kind, [(digest, vector.tolist())])
    db.execute("insert or replace into embeddings values(?,?,?,?,?)", (*key, digest))


def search(db, key, query, limit):
    import service

    kind, model, version = key
    if not db.sandbox:
        return service.nearest(kind, query.tolist(), limit)
    import numpy as np
    return {d: float(query @ np.frombuffer(value, dtype=np.float32))
            for (k, d, m, v), value in db.sandbox.vectors.items()
            if (k, m, v) == key}
