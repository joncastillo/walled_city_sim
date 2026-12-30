"""Read lettering locally. A proposed transcription is never a verified fact."""

import json
from pathlib import PureWindowsPath

MODEL = "rapidocr-onnxruntime"
VERSION = "1.4.4:original-pixels-v1"
NOTES = ("reading", "boxes-v1")
FORMATS = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff", ".avif", ".gif"}


def eligible(row):
    return bool(row["image"]) and PureWindowsPath(row["path"]).suffix.lower() in FORMATS


def patches(size):
    """Read the whole picture, then overlapping tiles for the small print."""
    w, h = size
    yield (0, 0, w, h)
    if max(size) < 1152:
        return
    # Always cover the far edge. Limit tile count on very large scans.
    side = max(960, (max(size) + 3) // 4)
    def offsets(extent):
        last = max(0, extent - side)
        return [*range(0, last, side - 128), last]

    for top in offsets(h):
        for left in offsets(w):
            yield (left, top, min(w, left + side), min(h, top + side))


def overlaps(a, b):
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    return w*h > .5 * min((p[2]-p[0])*(p[3]-p[1]) for p in (a,b))


def recognise(path, engine):
    import numpy as np
    from PIL import Image, ImageOps

    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
    found = {}
    for rect in patches(image.size):
        tile = image.crop(rect)
        scale = 1500 / max(tile.size)
        pixels = tile.resize(tuple(max(1, round(v*scale)) for v in tile.size), Image.Resampling.LANCZOS)
        lines, _ = engine(np.asarray(pixels)[:, :, ::-1].copy())
        for corners, string, score in lines or []:
            string = " ".join(string.split())
            if not string or not 0 <= score <= 1:
                continue
            x, y = zip(*corners)
            box = [round(rect[i%2] + v/scale) for i,v in enumerate([min(x),min(y),max(x),max(y)])]
            box = [min(rect[i%2+2], max(rect[i%2], v)) for i,v in enumerate(box)]
            if box[0] >= box[2] or box[1] >= box[3]:
                continue
            item = [box, string, round(float(score), 3)]
            # A repeated street number at another location is a separate reading.
            seen = found.setdefault(string.casefold(), [])
            duplicate = next((r for r in seen if overlaps(r[0], box)), None)
            if duplicate is None:
                seen.append(item)
            elif duplicate[2] < score:
                duplicate[:] = item
    regions = sorted((r for entries in found.values() for r in entries),
                     key=lambda r: (r[0][1], r[0][0]))
    return {"size": list(image.size), "regions": regions}


def scanner():
    from importlib.metadata import version
    if version(MODEL) != VERSION.split(":")[0]:
        raise ValueError("Install rapidocr-onnxruntime==1.4.4 for this index")
    from rapidocr_onnxruntime import RapidOCR
    return RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)


def pack(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def reading_text(scan, notes):
    """Keep exact reviewed spellings. Suppress overlapping machine alternatives."""
    checked = [r["text"] for r in notes]
    auto = []
    if scan:
        for box, string, score in scan["regions"]:
            if score < .72 or any(overlaps(box, r["box"]) for r in notes):
                continue
            if string not in auto:
                auto.append(string)
    if auto:
        checked.append("Unverified OCR. " + " | ".join(auto))
    if scan and not checked:
        checked.append("Text examined. No reliable machine reading.")
    return checked


def get(db, digest, source):
    row = db.execute(
        "select caption from image_descriptions where digest=? and model=? and version=?",
        (digest, *source),
    ).fetchone()
    return json.loads(row[0]) if row else None


def source(db, scene, asset):
    row = db.execute(
        """select path,hash from assets where id=? and status='ready' and id in (
        select asset from photos where scene=? union select render from objects where scene=?
        union select c.asset from cutouts c join photos p on p.id=c.photo where p.scene=?
        union select asset from library)""", (asset, scene, scene, scene),
    ).fetchone()
    if not row or not row[1]:
        raise ValueError("Unknown picture")
    return row[1]


def inspect(db, scene, asset):
    digest = source(db, scene, asset)
    return {"digest": digest, "scan": get(db, digest, (MODEL, VERSION)),
            "readings": get(db, digest, NOTES) or []}


def annotate(db, scene, asset, answers):
    """Add specific readings. They survive both a machine rescan and a new visual caption."""
    import index_worker
    import os
    db.execute("begin immediate")
    index_worker.check(db, os.getenv("SCENE_LEASE"))
    digest = source(db, scene, asset)
    if digest != answers.get("digest"):
        raise ValueError("Unknown asset or changed picture")
    scan = get(db, digest, (MODEL, VERSION))
    if not scan:
        raise ValueError("Run the picture text pass before checking readings")
    notes = get(db, digest, NOTES) or []
    for item in answers["readings"]:
        box, text = item["box"], item["text"]
        if (not isinstance(text, str) or not text.strip() or len(text) > 1600
                or len(box) != 4 or not all(type(v) is int for v in box)
                or not all(0 <= box[i] < box[i+2] <= scan["size"][i] for i in range(2))):
            raise ValueError("Supply a reading and its source pixel rectangle")
        note = {"box": box, "text": text.strip()}
        if note not in notes:
            notes.append(note)
    db.execute(
        """insert into image_descriptions(digest,model,version,author,caption)
        values(?,?,?,?,?) on conflict(digest,model,version) do update set
        caption=excluded.caption,author=excluded.author,created=CURRENT_TIMESTAMP""",
        (digest, *NOTES, "review", pack(notes)),
    )
    return len(notes)
