"""Build the private gallery. Keep new attempts separate from imported inspection files."""

import argparse
import hashlib
import json
import shutil
from pathlib import Path

from PIL import Image, ImageOps

import model
import wing_history

HOST = Path(__file__).resolve().parents[2]
TEMPLATE = HOST / "tools/visual-review/progress"
if not TEMPLATE.is_dir():
    TEMPLATE = HOST.parent / "tools/visual-review/progress"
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


def copy_model(folder, path):
    data = model.shrink(path.read_bytes())
    name = "evidence/" + hashlib.sha256(data).hexdigest() + ".glb"
    if not (folder / name).exists():
        (folder / name).write_bytes(data)
    return name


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
    if "stop" in event:
        row["stop"] = event["stop"]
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


def build_map(folder):
    refs = folder / "references"
    refs.mkdir(exist_ok=True)
    for name in ("study-3.png", "grand-panorama-1.jpg", "arranz.jpg"):
        source = Path("public/references") / name
        if not (refs / name).exists():
            shutil.copyfile(source, refs / name)
    guide = Path("progress/reconstruction/kwong-wing")
    shutil.copyfile(guide / "footprint.svg", folder / "footprint.svg")
    plan = (guide / "index.html").read_text().replace("../../../public/references/", "references/")
    plan = plan.replace("<!-- review links -->", (
        '<nav><a href="detail.html#entry">Back to review</a>'
        '<a href="play.html?area=lane&amp;start=wingDoor">Walk to the entrance</a></nav>'
    )).replace("<!-- inspection links -->", (
        '<nav><a href="detail.html#stair1">Inspect the stairs</a>'
        '<a href="detail.html#roof">Inspect the roof</a></nav>'
    ))
    sections = []
    for file, title in (("section", "Stair flights and shelter"), ("rooms", "Flats facing the lane"),
                        ("wet", "Services and ninth-floor link")):
        src = f"wing-{file}.jpg"
        if (folder / src).is_file():
            sections.append(f'<figure><a href="{src}"><img loading="lazy" src="{src}" alt="{title}"></a>'
                            f'<figcaption>{title} &middot; Walled City Sim model</figcaption></figure>')
    if sections:
        plan = plan.replace("<!-- model -->", '<p>Tap a section to enlarge it. '
                            'These cuts show Building 2 in isolation. The street and neighboring shops are hidden.</p>'
                            '<div class="grid cuts">' + "".join(sections) + '</div>')
    (folder / "wing-map.html").write_text(plan)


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
                if "glb" in image:
                    image["glb"] = copy_model(folder, Path(image["glb"]))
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
        import shared
        if folder == FOLDER and shared.service.login()[0]:
            ids = {e.get("id") for e in json.loads(record.read_text(encoding="utf8"))}
            shared.publish(folder, [e for e in events if e.get("id") in ids])
            print("Shared", len(ids), "events with the hosted review page")
    for key in ("entry", "stair1", "passage1", "roof"):
        if key in rows:
            rows[key]["plan"] = "wing-map.html"
    build_map(folder)
    build_id = folder / "revision.txt"
    for row in rows.values():
        if (folder / "reconstruction/index.html").exists():
            row["guide"] = "reconstruction/"
        if row.get("link") and build_id.exists():
            row["link"] = row["link"].split("&v=")[0] + "&v=" + build_id.read_text().strip()
    save(folder / "gallery.json", list(rows.values()))
    for path in TEMPLATE.glob("review.*"):
        shutil.copyfile(path, folder / ("detail.html" if path.suffix == ".html" else path.name))
    print(f"{folder}/detail.html - {len(rows)} areas, {sum(len(r['shots']) for r in rows.values())} views")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", type=Path, help="A private JSON array of new review events")
    build(FOLDER, parser.parse_args().record)
