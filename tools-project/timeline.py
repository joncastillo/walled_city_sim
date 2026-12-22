"""Export named game captures only. Keep the release history newest first."""
from pathlib import Path
import re
import shutil
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import claude_usage  # noqa: E402


VIEWS = ["alley", "repair", "water", "tap", "mother", "handoff", "passage", "road", "flat", "home", "bedside", "conversion", "barber", "workshop", "outside", "shop",
         "stair", "laundry", "flight", "threshold", "neighbours", "washroom", "rooftop",
         "postman", "boards", "shutter", "climb", "overlook", "drying", "line", "fourth", "fifth", "bar", "metal", "steps", "lips",
         "tea", "plumbing", "treatment", "herbs", "provisions", "clinic", "grocer", "bicycles", "meters", "lowerSteps", "shopWash", "fresh", "bounce", "accounts", "noodles", "streetWC", "barWC", "firstHall", "flats", "booths", "panFlat", "stock", "shared", "joined", "sinkCorner", "moon", "night", "keeper", "partition", "slider", "salon", "roadUp", "nightWindow", "northFeed", "southFeed", "kitchenette", "vent", "renter"]


def timeline(root: Path, out: Path):
    shots = root / "docs-project/progress/2026-12-17"
    entries = []

    def add(key, title, detail, images, date="2026-12-17"):
        views = {}
        for name, path in images.items():
            if name not in VIEWS or not path.is_file() or path.is_symlink():
                continue
            filename = f"{key}-{name}{path.suffix}"
            shutil.copyfile(path, out / filename)
            views[name] = filename
        if views:
            entries.append(dict(key=key, title=title, detail=detail, date=date, views=views, changes=[detail]))

    add("first", "First walk", "Mei enters the covered lane for the first time.",
        {"alley": shots / "01-first-alley.png"})
    add("fronts", "Shopfronts", "A recessed barber shop, washstand and grilles break up the lane.",
        {"alley": shots / "02-frontages.png"})
    add("light", "Light and rain", "Indoor rain gives way to occasional leaks and reflected light.",
        {"alley": shots / "03-lighting.png"})
    for key, title, detail in [
        ("15f9584", "First interiors", "Early layouts for the noodle workshop and barber shop."),
        ("86976ec", "Working spaces", "An open barber gate, mirror, stock and room to move around the chairs."),
        ("7b21a73", "Beyond the alley", "The north passage reaches Tung Tau Tsuen Road. Two upper floors open."),
    ]:
        add(key, title, detail, {name: shots / key / (name + ".jpg") for name in VIEWS})

    # Release captures are saved in the main checkout, also when releasing from a worktree.
    folder = claude_usage.PROJECT / ".local/releases"
    previous = "7b21a73"
    for release in sorted(folder.glob("*"), key=lambda p: p.stat().st_mtime):
        if not re.fullmatch("[a-f0-9]{40}", release.name) or release.is_symlink():
            continue
        date = subprocess.check_output(["git", "show", "-s", "--format=%as", release.name],
                                       text=True, cwd=root).strip()
        changes = subprocess.check_output(
            ["git", "log", "--first-parent", "--reverse", "--format=%s",
             f"{previous}..{release.name}"], text=True, cwd=root).splitlines()
        add(release.name[:8], "Build " + release.name[:7],
            "Fixed camera views of the city at this revision.",
            {name: release / (name + ".jpg") for name in VIEWS}, date)
        if entries and entries[-1]["key"] == release.name[:8]:
            entries[-1]["changes"] = changes
            previous = release.name
    return entries[::-1]
