"""Check the *readings*. Navigation and the built overlay are checked separately."""
import argparse
import json
import math
from collections import Counter
from pathlib import Path

import shapely as sh
from shapely.geometry import LineString, Point, Polygon

from plan import (SCALE, approaches, covers, entrances, local, lots, pixel, read,
                  routes, stairs, uncertain)


def span_checks():
    data = read("../control-points")
    bar = data["surveyScale"]
    start, *ends = data["points"]
    results = []
    for end in ends:
        a = math.dist(start["survey"], end["survey"]) * bar["metres"] / bar["pixels"]
        b = math.dist(local(*start["resident"]), local(*end["resident"]))
        results.append(dict(to=end["name"], surveyM=round(a, 3), planM=round(b, 3),
                            deltaPercent=round(100 * (b / a - 1), 2)))
    return results


def footprint_checks():
    assert math.dist(local(746, 454), (0, 8)) < 1e-8
    assert math.dist(local(725, 361), (0, -18)) < 1e-8
    keys = list(lots)
    polygons = [Polygon(lots[key]["at"]) for key in keys]
    tree = sh.STRtree(polygons)
    records = {}
    for i, (key, shape) in enumerate(zip(keys, polygons)):
        assert shape.is_valid and shape.area > 0, (key, sh.is_valid_reason(shape))
        assert all(math.dist(p, pixel(*local(*p))) < 1e-8 for p in lots[key]["at"])
        shared = []
        for j in tree.query(shape, predicate="intersects"):
            if j == i:
                continue
            common = shape.intersection(polygons[j])
            assert common.area < 1e-7, (key, keys[j], common.area)
            if common.length > .1:
                shared.append(keys[j])
        records[key] = dict(areaM2=round(shape.area * SCALE**2, 2),
                            shared=sorted(shared), **lots[key])
    paths = {}
    for key, route in routes.items():
        path = LineString(route["at"])
        nearest = tree.nearest(path)
        radius = path.distance(polygons[nearest]) * SCALE
        # 210 mm is the controller radius. Keep 30 mm for turns and rounding.
        assert radius >= .24, (key, keys[nearest], radius)
        paths[key] = dict(lengthM=round(path.length * SCALE, 3), nearest=keys[nearest],
                          clearanceM=round(radius, 3), **route)
    # Check the readings for stranded branches before measuring player clearance.
    network = {key: LineString(row["at"]) for key, row in routes.items()}
    pending = ["tai-chang-tap-to-lung-chun"]
    visited = set(pending)
    while pending:
        line = network[pending.pop()]
        for key, path in network.items():
            if key not in visited and line.intersects(path):
                pending.append(key)
                visited.add(key)
    assert set(network) == visited, ("Disconnected centre lines", set(network) - visited)
    for key, cover in covers.items():
        polygon = Polygon(cover["at"])
        assert polygon.is_valid, (key, sh.is_valid_reason(polygon))
    return records, paths


def door_checks():
    result = {}
    assert len(entrances) == 256
    for key, mark in entrances.items():
        lot, edge, at = mark["building"], mark["edge"], mark["at"]
        if lot:
            assert key in lots[lot]["entrances"]
        if at is None:
            assert edge is None and mark["access"] == "unresolved"
            result[key] = mark
            continue
        ring = lots[lot]["at"]
        wall = LineString((ring[edge], ring[(edge+1) % len(ring)]))
        assert wall.distance(Point(at)) < .01, (key, lot, edge, at)
        assert mark["route"] in {*routes, "kwong-ming", "south-street", "tung-tau-tsuen", None}
        delta = math.dist(mark["arrow"], at)
        tip = math.dist(mark["tip"], at)
        result[key] = dict(**mark, centreOffsetPx=round(delta, 3),
                           centreOffsetM=round(delta*SCALE, 3), tipOffsetPx=round(tip, 3),
                           tipOffsetM=round(tip*SCALE, 3))
    for key, lot in lots.items():
        for door in lot["entrances"]:
            assert entrances[door]["building"] == key
    return result


def approach_checks():
    assert len(stairs) == 89
    assert set(stairs) == {path["dot"] for path in approaches.values()}
    shapes = {key: Polygon(lot["at"]) for key, lot in lots.items()}

    def inside(at):
        return [key for key, shape in shapes.items() if shape.covers(Point(at))]

    results = {}
    for key, path in approaches.items():
        first, last = path["at"][0], path["at"][-1]
        assert last == stairs[path["dot"]]["at"], key
        line = LineString(path["at"])
        crossed = [k for k, shape in shapes.items() if shape.intersection(line).length > .2]
        results[key] = dict(**path, startLots=inside(first), endLots=inside(last),
                            crosses=crossed, startDoor=None, endDoor=None, endLevel=None)
    return results


def check():
    parcels, paths = footprint_checks()
    report = dict(scale=SCALE, spans=span_checks(), lots=parcels, routes=paths,
                  entrances=door_checks(), approaches=approach_checks(), stairs=stairs,
                  unresolved=uncertain, covers=covers)
    print("Readings", {k:len(v) for k,v in report.items() if isinstance(v,dict)})
    print("Arrows", dict(Counter(e["access"] for e in entrances.values())))
    print("Narrowest radius", min((v["clearanceM"], k) for k,v in paths.items()))
    print("Spans", report["spans"])
    return report


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--report", type=Path)
    options = args.parse_args()
    data = check()
    if options.report:
        options.report.parent.mkdir(parents=True, exist_ok=True)
        options.report.write_text(json.dumps(data, separators=(",", ":")), encoding="ascii")
