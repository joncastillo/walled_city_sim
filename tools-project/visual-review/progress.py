"""Build the private gallery. Keep new attempts separate from imported inspection files."""

import argparse
import hashlib
import json
import shutil
from pathlib import Path

from PIL import Image, ImageOps

import wing_history

TEMPLATE = Path("tools/visual-review/progress")
FOLDER = Path(".local/board")


def save(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, separators=(",", ":")), encoding="utf8")
    tmp.replace(path)


def copy_image(folder, path):
    # Only allow known raster formats. Keep immutable originals even if capture paths are reused.
    with Image.open(path) as im:
        ext = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}[im.format]
        im.verify()
    data = path.read_bytes()
    name = hashlib.sha256(data).hexdigest() + "." + ext
    dest = folder / "evidence" / name
    if not dest.exists():
        dest.write_bytes(data)
    return "evidence/" + name


def append(rows, event):
    key = event["key"]
    if key not in rows:
        rows[key] = dict(key=key, group=event["group"], title=event["title"],
                         status="Pending", shots=[], refs=[], objects=[], note="", pair=[])
    row = rows[key]
    if "status" in event:
        if event["status"] not in ("Pending", "Processing", "Done"):
            raise ValueError("Use Pending, Processing or Done")
        row["status"] = event["status"]
    if "note" in event:
        row["note"] = event["note"]
    if "shot" in event:
        shot = event["shot"]
        if not shot.get("view") or not shot.get("stage"):
            raise ValueError("Each shot needs a view and stage")
        if shot.get("score") is not None and not 0 <= shot["score"] <= shot.get("max", 5):
            raise ValueError("Score outside scale")
        row["shots"].append(shot.copy())
        same = [s for s in row["shots"] if s["view"] == shot["view"]]
        if len(same) > 1 or not row["pair"]:
            row["pair"] = [same[0]["src"], shot["src"]]
    for ref in event.get("refs", []):
        previous = next((r for r in row["refs"] if r["src"] == ref["src"]), None)
        if previous is None:
            row["refs"].append(ref.copy())
        else:
            detail = ref["stage"].split(" / ")[-1]
            if detail not in previous["stage"]:
                previous["stage"] += " / " + detail


def build(folder, record=None):
    (folder / "evidence").mkdir(parents=True, exist_ok=True)
    thumbs = folder / "small"
    thumbs.mkdir(exist_ok=True)

    def photo(path, label):
        return dict(src=copy_image(folder, path), stage=label)

    rows = {r["key"]: r for r in wing_history.load(folder, photo)}
    journal = folder / "attempts.json"
    events = json.loads(journal.read_text()) if journal.exists() else []
    if record:
        for event in json.loads(record.read_text(encoding="utf8")):
            for image in event.get("refs", []) + ([event["shot"]] if "shot" in event else []):
                image["src"] = copy_image(folder, Path(image["src"]))
            if event.get("id") and any(e.get("id") == event["id"] for e in events):
                if event not in events:
                    raise ValueError("Attempt ID already in use")
                continue
            events.append(event)
    for event in events:
        append(rows, event)
    for row in rows.values():
        for item in row["shots"] + row["refs"]:
            src = folder / item["src"]
            src.resolve().relative_to(folder.resolve())
            thumb = thumbs / (src.name + ".jpg")
            if not thumb.exists() or thumb.stat().st_mtime_ns < src.stat().st_mtime_ns:
                with Image.open(src) as im:
                    im.thumbnail((408, 300))
                    ImageOps.exif_transpose(im).convert("RGB").save(thumb, quality=84)
            item["thumb"] = "small/" + thumb.name
    if record:
        save(journal, events)
    save(folder / "gallery.json", list(rows.values()))
    for path in TEMPLATE.glob("review.*"):
        shutil.copyfile(path, folder / ("detail.html" if path.suffix == ".html" else path.name))
    print(f"{folder}/detail.html - {len(rows)} areas, {sum(len(r['shots']) for r in rows.values())} views")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", type=Path, help="A private JSON array of new review events")
    build(FOLDER, parser.parse_args().record)
