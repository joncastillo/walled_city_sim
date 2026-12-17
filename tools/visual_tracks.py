"""Scope two independent edit processes and serialize only their main checkout work."""
from contextlib import closing, contextmanager
from pathlib import Path
import sqlite3
import subprocess
import sys

LANE = "world/kowloon/kwong-ming/workshop/"
SALON = "world/kowloon/studies/hairdresser/"
LAYOUT = [
    ("noodles", "Refine real machine construction, feet, belts and contact with the floor.",
     [LANE + name + ".ts" for name in ("factory", "factory-stock", "flour")]),
    ("fresh", "Refine shelves, open bins and produce. Check depth, edges, weight and physical support.",
     [LANE + name + ".ts" for name in ("provisions", "counter-stock", "fresh-stock", "stock")]),
    ("barber", "Improve the basin, workbench and steam hood against the salon photograph.",
     [SALON + name + ".ts" for name in ("fittings", "styling", "hood", "supplies")]),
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


def references(root, view, layout):
    folder = root / ".local" / "kwong"
    names = []
    if view in ("bedside", "home"):
        names.append("family.jpg")
    elif view in ("workshop", "noodles"):
        names.extend(["noodle.jpg", "flour.jpg"])
    elif view == "barber":
        names.append("hair.jpg")
    elif view in ("flat", "laundry", "outside"):
        names.append("south.png")
    elif view in ("postman", "passage", "alley", "bounce"):
        names.append("postman.jpg")
    return [folder / name for name in names if (folder / name).is_file()]
