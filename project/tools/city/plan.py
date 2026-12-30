"""Read the resident plan. Only the offline checks and city compiler need Shapely."""
import json
import math
from pathlib import Path

from shapely.geometry import Polygon

PROJECT = Path(__file__).resolve().parents[2]
WORLD = PROJECT / "world/kowloon"
SURVEY = WORLD / "survey/city"
IMAGE = PROJECT / "public/references/study-3.png"
SCALE = 26 / math.hypot(93, 21)


def local(x, y):
    """survey/map.ts, in metres, before the retained buildings' local fits."""
    u, v = x - 746, y - 454
    return ((93 * u - 21 * v) * 26 / 9090, 8 + (21 * u + 93 * v) * 26 / 9090)


def pixel(x, z):
    return (746 + (93 * x + 21 * (z - 8)) / 26, 454 + (-21 * x + 93 * (z - 8)) / 26)


GATE = local(592.4, 42)


def ring(points):
    return Polygon([local(*p) for p in points])


def read(name):
    return json.loads((SURVEY / (name + ".json")).read_text(encoding="ascii"))


def indexed(rows):
    index = {}
    for row in rows:
        key = row["id"]
        if key in index:
            raise ValueError("Duplicate ID: " + key)
        index[key] = row
    return index


def parcels():
    for path in sorted((SURVEY / "lots").glob("*/*.json")):
        row = json.loads(path.read_text(encoding="ascii"))
        if path.stem != row["id"]:
            raise ValueError("ID does not match its file: " + str(path))
        yield {**row, "area": path.parent.name}


lots = indexed(parcels())
entrances = indexed(read("entrances"))
stairs = indexed(read("stairs"))
approaches = indexed(read("approaches"))
routes = indexed(read("routes"))
uncertain = indexed(read("uncertain"))
covers = indexed(read("covers"))
