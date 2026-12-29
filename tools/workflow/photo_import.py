"""Import manually inspected comparison photos and searchable detail crops."""

import hashlib
import io
import json
from urllib.parse import urlsplit

from PIL import Image

import storage
from visual_reference import FIRST_YEAR, LAST_YEAR


def prepare(folder, item):
    fields = ("file", "source", "creator", "license", "location", "caption", "acquired")
    if not all(isinstance(item.get(k), str) and item[k].strip() for k in fields):
        raise ValueError("Record file, source, creator, license, location, caption and acquisition date")
    if item.get("kind") not in ("period", "site") or item.get("reviewed") is not True:
        raise ValueError("Review the photo and classify as period or site")
    year = item.get("year")
    if type(year) is not int or not FIRST_YEAR <= year <= LAST_YEAR:
        raise ValueError("Use a verified 1987-1992 capture year")
    if item.get("rights") != "library-and-crops" or not urlsplit(item["source"]).hostname:
        raise ValueError("Verify library and crop rights and supply a source URL")
    path = (folder / item["file"]).resolve()
    if not path.is_relative_to(folder):
        raise ValueError("Keep the photo beside the manifest")
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if item.get("sha256") != digest:
        raise ValueError("Photo differs from the reviewed file")
    info = {k: item[k] for k in (*fields[1:], "kind", "year", "rights")}
    info["original"] = digest
    with Image.open(io.BytesIO(data)) as image:
        if image.format not in ("JPEG", "PNG") or image.width * image.height > 50000000:
            raise ValueError("Use JPEG or PNG up to 50 megapixels")
        image.load()
        parts = [(data, info, ".jpg" if image.format == "JPEG" else ".png")]
        for crop in item.get("crops", []):
            box = crop.get("box")
            if not isinstance(box, list) or len(box) != 4 or any(type(n) is not int for n in box):
                raise ValueError("Use four integer pixel coordinates")
            x, y, right, bottom = box
            if not (0 <= x < right <= image.width and 0 <= y < bottom <= image.height):
                raise ValueError("Invalid crop bounds")
            caption = crop.get("caption")
            if not isinstance(caption, str) or not caption.strip():
                raise ValueError("Caption each crop")
            buffer = io.BytesIO()
            image.crop(box).convert("RGB").save(buffer, "PNG")
            parts.append((buffer.getvalue(), dict(info, box=box, caption=caption), ".png"))
        return parts


def register(db, data, info, extension, apply):
    digest = hashlib.sha256(data).hexdigest()
    key = "library/photo/" + digest
    existing = db.execute(
        """select a.id,l.id from assets a left join library l on l.asset=a.id
        where a.hash=? and a.status='ready' order by l.id is null limit 1""", (digest,)
    ).fetchone()
    if existing and existing[1]:
        return dict(status="existing", asset=existing[0], id=existing[1])
    if not apply:
        return dict(status="reuse asset" if existing else "new", id=key)
    if existing:
        asset = existing[0]
    else:
        path = storage.HOME / "references" / "research" / (digest + extension)
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists():
            path.write_bytes(data)
        if storage.digest(path) != digest:
            raise ValueError("Local research asset changed")
        asset = storage.asset(db, path)
    label = f"{info['location']}, {info['year']} ({info['kind']}). {info['caption']}"
    db.execute("insert into library(id,description,asset,metadata) values(?,?,?,?)", (key, label, asset, json.dumps(info)))
    if "parent" in info and info["parent"] != asset:
        db.execute("insert or ignore into dependencies(input,output) values(?,?)", (info["parent"], asset))
    return dict(status="added", asset=asset, id=key)


def inspect_batch(db, manifest, apply):
    items = json.loads(manifest.read_text(encoding="utf-8-sig"))
    if not isinstance(items, list) or not 1 <= len(items) <= 20:
        raise ValueError("Use a batch of 1-20 photos")
    results = []
    for item in items:
        original, *crops = prepare(manifest.resolve().parent, item)
        info = original[1]
        known = db.execute(
            """select a.hash from library l join assets a on a.id=l.asset
            where json_extract(case when json_valid(l.metadata) then l.metadata end,'$.source')=?
            and json_extract(case when json_valid(l.metadata) then l.metadata end,'$.parent') is null limit 1""",
            (info["source"],),
        ).fetchone()
        if known and known[0] != info["original"]:
            raise ValueError("Source already registered with another scan. Review manually")
        photo = register(db, *original, apply)
        details = []
        for data, meta, extension in crops:
            if apply:
                meta["parent"] = photo["asset"]
            details.append(register(db, data, meta, extension, apply))
        results.append(dict(source=info["source"], photo=photo, crops=details))
    return results
