"""Generate public ground, independent of the closed stair-approach layer."""
import shapely as sh
from shapely.geometry import LineString, Polygon, box

import estate
from fit import (BENDS, GX, GZ, RESTRICTED, ROAD, groundOnly, oldShells,
                 shop_strip, south, strip, studies, wing)
from plan import ring, routes
from shells import clean, pieces

# Add clearance shapes only in the existing openings where the controller
# already owns the floor on the other side. Never open a whole fitted room.
# A short overlap avoids an artificial radius gap at a transfer.
JOINS = {
    "east-16": box(-.92,-27.39,1.7,-26.33),
    "km-west": box(-6.14,-19.13,-4.84,-18.5),
    "back-road-east": box(-6.25,3.56,-4.31,8.49),
    "south-four-west": box(7.4,6.22,8.54,9.5),
    "south-four-east": box(11.10,7.05,12.34,10.24),
    "south-spine": shop_strip(23.74,6.02,24.31,9.3),
}
NEAR_ROAD = estate.EXISTING
APRON = ring([(421,281),(528,278),(550,461),(425,466)])
GREEN = ring([(728,124),(772,102),(784,118),(740,141)])
# Reserve parking at the end of the original kerb lanes and the display court.
# Values in shops/plan.ts, relative to the gate.
BAYS = [(-20.5,-4.9,3.7,1.7),(-19.5,-13.9,4.4,1.7)]
PARKED = sh.union_all([box(GX+x-w/2,GZ+z-d/2,GX+x+w/2,GZ+z+d/2) for x,z,w,d in BAYS])


def margin(k):
    if k == "lung-chun-road":
        return 5.8
    if k in {"west-bank","west-boundary","east-corner","east-road"}:
        return 2.4
    if k == "south-spine" or k.startswith("south-four"):
        return .82
    if k.startswith("road-to-"):
        return 1.35
    if k.startswith("tai-chang-") or k.startswith("yamen-"):
        return 1.5
    return 1.28


def public_ground(m):
    runs = sh.union_all([
        LineString(pts).buffer(margin(k),join_style="mitre",quad_segs=4)
        for k,pts in m.lanes.items() if k in routes or k.startswith("road-to-")
    ])
    terrain = sh.union_all([runs, estate.paved, NEAR_ROAD, APRON, GREEN])
    # Back to the edges of the facades, including the returns at closed doors.
    # Only extend toward the street in front of the panel. The solid backing
    # remains in the obstacle union, including the returns of every recess.
    lips = sh.union_all([LineString([(x+v*1.35,z-u*1.35),(x-v*d,z+u*d)]).buffer(w/2+.08,quad_segs=3)
                         for b in m.buildings.values() for _,x,z,u,v,w,d,_ in b.panels])
    terrain = terrain.union(lips.intersection(terrain.buffer(1.55,quad_segs=2)))
    # The shell of a footwell is cut on three sides. Keep the original detail
    # collision anywhere outside its narrow throat. Exclude the entire east reservation.
    original = oldShells.union(groundOnly).difference(sh.union_all(list(JOINS.values())))
    keep = sh.union_all([original, studies, wing, RESTRICTED, ROAD, PARKED])
    # Extend the pavement to meet roadsideAt slightly west of the last bay.
    walk = clean(terrain.difference(keep).difference(m.ground))
    # A disconnected pocket behind a return is not another way into the city.
    axes = sh.union_all([LineString(pts) for pts in m.paths.values()])
    return sh.union_all([p for p in pieces(walk) if p.intersects(axes)])


def paving(m, walk):
    # Fill between existing slabs, at a different elevation from the retained paving.
    # Lots and the retained road already have their own floor.
    # The drain screed is 1.13 m on each side at the approaches, 6 m in the
    # middle. Cut a slightly smaller mask and let it overlap the new paving.
    runs = sh.union_all([strip(BENDS,1.03), strip(BENDS[1:-1],5.95)])
    retained = sh.union_all([south.difference(sh.union_all(list(JOINS.values()))),runs,NEAR_ROAD])
    # Fill the clear width of every door, below the leaf. A little underlap
    # behind each wall prevents a hairline of daylight at the foot of a facade.
    filled = walk.buffer(.10,join_style="mitre",mitre_limit=2).difference(RESTRICTED)
    filled = filled.union(m.ground).difference(retained).difference(oldShells.difference(JOINS["east-16"]))
    surfaced = {}
    for key,region in [
        ("asphalt",estate.carriage),("paving",estate.paved),
        ("yard",APRON),("garden",GREEN),
        ("earth",sh.union_all([LineString(m.paths[k]).buffer(margin(k)+.2,quad_segs=3)
                               for k in ["lung-chun-road","west-bank","west-boundary"]]))
    ]:
        surfaced[key] = filled.intersection(region)
        filled = filled.difference(region)
    surfaced["lane"] = filled
    return surfaced


def bare_ground(surfaces,walk):
    """Surface between the edge of the playable paving and nearby walls.

    Do this before cutting the drain beds. Preserve the original lanes,
    collision, utilities, and gaps behind the retained scene.
    """
    paved = sh.union_all(list(surfaces.values()))
    keep = sh.union_all([oldShells,NEAR_ROAD,PARKED,south,groundOnly,RESTRICTED]).buffer(.005)
    edges = walk.buffer(.25)
    sh.prepare(keep)
    sh.prepare(edges)
    gaps = []
    for part in pieces(paved):
        for hole in part.interiors:
            patch = Polygon(hole)
            if patch.area>.0001 and not keep.intersects(patch) and edges.intersects(patch):
                gaps.append(patch)
    return sh.union_all(gaps).difference(paved)
