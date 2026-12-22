"""Adapt the private Kwong Wing inspection and detail archives to the shared gallery."""

import json
import re
from pathlib import Path

RESEARCH = Path("docs-project/research/photos")
STUDIES = Path("progress/data/studies/img")
REFERENCES = {
    "passage1": [
        (RESEARCH / "U19-corridor-fire.jpg", "U19 / Mosaic floor and high pipes only"),
        (STUDIES / "ba52cbdb0e2e3d1c.jpg", "P22 / Overhead services and bracket spacing"),
        (STUDIES / "75e1e4b872cd75e0.jpg", "P23 / Pipe and cable supports"),
    ],
    "stairs": [(STUDIES / "f5a4e1dae28bd088.jpg", "P38 / Mosaic nosings, steel rail and stair wall")],
    "flat": [(Path("public/references/study-6.jpg"), "Study 6 / Bed rails, checked fabric and storage bags")],
    "toilet": [
        (RESEARCH / "U15-toilet.jpg", "U15 / Pan and cistern"),
        (RESEARCH / "U16-fish-ball-vat.jpg", "U16 / Woven towel border only"),
    ],
}
PHASE = {
    "original": "Original", "intermediate": "First corrections", "after": "Layout corrected",
    "baked": "Earlier lighting", "detailed": "Geometry pass", "relit": "Lighting pass",
    "filtered": "Filtered lighting", "game": "Street check", "extension": "Upper extension",
    "prepaint": "Before paint variation", "second": "Second pass", "live": "First game pass",
    "physical": "Offline Cycles study",
}
# The original ground-floor archive displayed these review grades inline.
GROUND = {"entry": [1, 2, 3], "well": [2, 2, 3]}
STAGES = {
    "before": "Before pass 3", "draft": "Draft", "first": "Trial 1", "pass1": "Trial 1",
    "second": "Trial 2", "pass2": "Trial 2", "third": "Trial 3", "after": "Revised",
    "revision": "Revised",
}
HALL = ["From landing", "Return to stairs", "Door 1C", "Door 1B", "Door 1A", "Shelf and laundry", "End wall"]


def camera(src, label):
    """Keep individual camera sequences together even when the manifest leads with finals."""
    match = re.match(r"r3-(common|wet|flats)-(\w+)-(.+)\.jpg", src)
    if match:
        kind, stage, subject = match.groups()
        if kind == "wet":
            subject = subject.split("-")[-1]
            subject = "Room" if subject.isdigit() else subject
        if kind == "flats":
            subject = f"Interior {int(subject[-1]) + 1}"
        return subject.capitalize(), STAGES[stage]
    match = re.match(r"r3(before|new|sill|lit)(\d+)\.jpg", src)
    if match:
        phase, number = match.groups()
        n = int(number)
        if n < len(HALL):
            subject = HALL[n]
        elif n == 11:
            subject = "Street entrance in game"
        elif 8 <= n <= 10:
            subject = "Window 1" + "ABC"[n - 8]
        else:
            subject = label.split(" / ")[-1]
        return subject, dict(before="Before pass 3", new="Revised", lit="First bake", sill="In game")[phase]
    subject, _, stage = label.partition(" / ")
    return ("Cats" if "cats" in src else subject), stage.capitalize()


def archive(row, detail):
    key = row["key"]
    shots = []
    for n, frame in enumerate(row["frames"]):
        grade = frame.get("grade")
        if grade is None and key in GROUND and n < len(GROUND[key]):
            grade = GROUND[key][n]
        for i, src in enumerate(frame["files"]):
            if not src:
                continue
            view = "Area" if not i else f"Area {i + 1}"
            if key == "passage1" and i == 1:
                view = "Cats"
            shots.append(dict(src=src, view=view, stage=PHASE.get(frame["phase"], frame["phase"]),
                              score=grade, issues=frame.get("issues"), archive=True))
    views = []
    for src, label, *score in detail.get("views", []):
        view, stage = camera(src, label)
        views.append(dict(src=src, view=view, stage=stage, score=score[0] if score else None))
    order = ["Before pass 3", "Draft", "Trial 1", "Trial 2", "Trial 3", "Revised", "First bake", "In game"]
    shots.extend(sorted(views, key=lambda v: order.index(v["stage"]) if v["stage"] in order else 6))
    return shots


def load(folder, photo):
    def read(name, fallback):
        path = folder / (name + ".json")
        return json.loads(path.read_text(encoding="utf8")) if path.exists() else fallback

    details = read("detail", {})
    originals = read("objects", {}).get("original", {})
    for row in read("data", []):
        key = row["key"]
        detail = details.get(key, {})
        title = re.sub(r"^([ABC]) / ", rf"{row['level']}\1 / ", row["title"])
        group = {0: "Ground", 12: "Roof"}.get(row["level"], f"{row['level']}/F")
        ref = "stairs" if key in ("entry", "stair1") else key
        if key.startswith("1-"):
            ref = "flat"
        if key.startswith("toilet-1-"):
            ref = "toilet"
        objects = [r[:3] for r in originals.get(key, [])]
        link = None
        address = detail.get("address")
        if not address and key.startswith(("passage", "stair")):
            address = f"wingHall{row['level']}"
        if key == "roof":
            address = "wingRoof"
        if not address and re.match(r"^\d+[ABC] / ", title):
            unit, room = title.split(" / ", 1)
            address = "wing" + unit + (room if room in ("Kitchen", "Toilet") else "")
        if address and details.get("build") and (folder / "play.html").exists():
            link = f"play.html?area=lane&start={address}&v={details['build']}"
        yield dict(key=key, title=title, group=group, placement=row["status"],
                   status=detail.get("status", "Pending"), note=detail.get("note", ""),
                   shots=archive(row, detail), objects=objects, link=link,
                   pair=[v[0] for v in detail.get("pair", [])],
                   refs=[photo(path, label) for path, label in REFERENCES.get(ref, []) if detail])
