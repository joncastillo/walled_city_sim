"""Fit proposed doors to measured segments, and keep the stair runs empty.

An arrow is evidence for a location. A dot does not supply a landing height.
Reserve internal clearance behind a closed leaf. Never let an uncertain
through link connect two premises. Widths below are fit tests only.
"""
import math

import shapely as sh
from shapely.geometry import LineString, Point, Polygon

from plan import approaches, entrances, local, lots

# Based on the existing rectangular shutters in approach/traced-blocks.ts.
# The two historical frontages have a better-supported return. Keep the
# provisional shut leaf until the sill, stair and occupant pass review.
HEIGHT = 2.12
DEPTH = {"e234": .46, "e198": .38}
space = sh.union_all([
    LineString([local(*v) for v in row["at"]]).buffer(.48, join_style="mitre", quad_segs=2)
    for row in approaches.values()
])


def measure(door, plan, base, nearby):
    p = local(*door["at"])
    a, b = list(plan.exterior.coords)[door["edge"]:door["edge"]+2]
    length = math.dist(a,b)
    u,v = (b[0]-a[0])/length,(b[1]-a[1])/length
    if not plan.exterior.is_ccw:
        u,v = -u,-v
    x,z = LineString([a,b]).interpolate(LineString([a,b]).project(Point(p))).coords[0]
    # Preserve a pier either side. Do not slide a mapped opening around a corner.
    margin = min(math.dist((x,z),a),math.dist((x,z),b))
    width = min(1.08 if door["id"] in DEPTH else .91, 2*(margin-.08))
    depth = DEPTH.get(door["id"],.14)
    if width < .72:
        return "short return"

    def point(d,w):
        return x-v*d+u*w,z+u*d+v*w

    def slot(d1,d2):
        return Polygon([point(d1,-width/2),point(d1,width/2),
                        point(d2,width/2),point(d2,-width/2)])

    if not base.buffer(.002).covers(slot(0,depth+.12)):
        return "existing shell or corner"
    if nearby.intersection(slot(-.49,-.002)).area > .005:
        return "opposite wall"
    return slot(-.01,depth),[x,z,u,v,width,depth,HEIGHT]


def recesses(k, plan, base, neighbours, checks):
    fine = []
    taken = []
    for name in lots[k]["entrances"]:
        door = entrances[name]
        result = door["access"]
        if result == "candidate":
            fit = measure(door, plan, base, neighbours)
            if isinstance(fit,str):
                result = fit
            else:
                slot, panel = fit
                if any(s.distance(slot)<.1 for s in taken):
                    result = "adjacent leaf"
                else:
                    taken.append(slot)
                    fine.append([name,*panel])
                    result = "closed recess"
        checks[name] = result
    if not taken:
        return base, fine
    return base.difference(sh.union_all(taken)), fine


def interior(base):
    # Keep a 12 cm minimum skin to preserve party walls and closed thresholds.
    # Voids have a floor and a soffit. Their exact floor and end doors are open questions.
    return space.intersection(base.buffer(-.12,join_style="mitre"))
