"""Scope two independent edit processes and serialize only their main checkout work."""
from contextlib import closing, contextmanager
from pathlib import Path
import re
import sqlite3
import subprocess
import sys

LAYOUT = [
    ("laundry", "Continue connected upper landings toward the rooftop with collision and headroom."),
    ("flat", "Match room partitions, window openings and real sightlines into adjoining outdoor space."),
    ("passage", "Retain the compact north shortcut and avoid dead ends. Check entrances and daylight."),
    ("outside", "Align the walkable south exit with the upper floors and facade."),
    ("alley", "Connect documented rooms, stairs and shafts to the lanes."),
]


@contextmanager
def main_checkout(state):
    with closing(sqlite3.connect(state / "integration.db", timeout=420)) as db:
        db.execute("BEGIN IMMEDIATE")
        yield


def launch():
    children = [subprocess.Popen([sys.executable, sys.argv[0], "--continuous", "--" + name])
                for name in ("surfaces", "layout")]
    children.append(subprocess.Popen([sys.executable, str(Path(__file__).with_name("research.py")), "--continuous"]))
    results = [worker.wait() for worker in children]
    return max(results)


def layout_files():
    paths = subprocess.check_output(["git", "ls-files", "-mo", "--exclude-standard"],
                                    text=True).splitlines()
    if len(paths) > 6 or any(not re.fullmatch(
            r"world/kowloon/(?:[a-z0-9-]+/)*(?:[a-z0-9-]+\.ts|README\.md)", p) for p in paths):
        return []
    return paths


def references(root, view, layout):
    folder = root / ".local" / "kwong"
    names = ["resident.png"] if layout else []
    if view in ("bedside", "home"):
        names.append("family.jpg")
    elif view == "workshop":
        names.extend(["noodle.jpg", "flour.jpg"])
    elif view == "barber":
        names.append("hair.jpg")
    elif view in ("flat", "laundry", "outside"):
        names.append("south.png")
    elif view in ("postman", "passage"):
        names.append("postman.jpg")
    return [folder / name for name in names if (folder / name).is_file()]
