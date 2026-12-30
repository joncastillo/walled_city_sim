"""Two period estate outlines and the curved Tung Tau Tsuen Road.

Work west from the end of the existing paved street. The final 34 m of the
curve are a fit to that straight stage, not a second surveyed road edge.
"""
import math

from shapely.geometry import LineString, Polygon, box

import housing
import estate_roofs
import shapely as sh
from fit import GX, GZ, local, lots, read

SOURCE = read("estate")
JOIN = GX - 29
WEST = -320
SIDE = box(WEST, -250, JOIN, 0)
EXITS = {"west-north-exit", "tung-tau-26", "ttt-a", "ttt-b"}
# Shared pavement, including the west car parking bays in shops/plan.ts.
EXISTING = box(JOIN, GZ-22.5, GX-17.2, GZ)


def register(p):
    c, s = math.cos(SOURCE["radians"]), math.sin(SOURCE["radians"])
    dx, dz = (v-a for v,a in zip(p, SOURCE["atGate"]))
    return GX + c*dx - s*dz, GZ - 3.4 + s*dx + c*dz


def profile(pts, x):
    for (ax,az),(bx,bz) in zip(pts,pts[1:]):
        if ax <= x <= bx:
            return az+(bz-az)*(x-ax)/(bx-ax)
    return pts[-1][1] if x > pts[-1][0] else pts[0][1]


def curve(key, end):
    raw = [register(p) for p in SOURCE[key]]
    change = GZ+end-profile(raw, JOIN)
    points = [(x, z+change*max(0,1+(x-JOIN)/34)) for x,z in raw if x < JOIN]
    # Ease the turn into the retained straight. A bus spans about ten metres.
    if key in {"near","far"}:
        last = points[-1]
        start = points[-2]
        tangent = (last[1]-start[1])/(last[0]-start[0])
        dx = JOIN-start[0]
        for i in range(1,8):
            t=i/8
            z=start[1]+(GZ+end-start[1])*t*t*(3-2*t)+dx*tangent*t*(1-t)**2
            points.append((start[0]+dx*t,z))
    return points+[(JOIN,GZ+end)]


near = curve("near", -3.4)
far = curve("far", -15.4)
walk = curve("walk", -22.8)


def along(x, weight):
    a, b = profile(near, x), profile(far, x)
    return x, a+(b-a)*weight


# These are the original front and rear edges of the base. Blend only the
# eastern joint to the retained stair and shop modules. The podium broadens
# into a deck on the city side of the flats.
def close_base():
    raw = Polygon([register(p) for p in SOURCE["mei-tung"]["at"]]).intersection(SIDE)
    guide = LineString([(JOIN,-220), (JOIN,0)]).intersection(raw)
    end = guide.bounds
    vertices = []
    for x,z in raw.exterior.coords:
        t = max(0, 1+(x-JOIN)/34)
        change = (GZ-27.8-end[3]) * t
        vertices.append((x,z+change))
    return Polygon(vertices)


base = close_base()
po = Polygon([register(housing.to_comparison(q)) for q in housing.outline("mei-po-house")])
# Continue the deck 9 m back from the shopfront. Further west the frontage
# ends outside the resident frame. Keep the low extension west of the slab.
podium = Polygon([*walk, *((x,z-9) for x,z in reversed(walk))])
# The estimated rear line of the podium runs across a recess at the bend.
# Bridge only this fitting gap. Both source outlines are solid here.
support = podium.union(base)
for ring in support.interiors:
    if ring.bounds[0] > JOIN-34 and Polygon(ring).area < 6:
        support = support.union(Polygon(ring))


def fit_rear(body, tower):
    # At the retained end the stair projects behind the podium. Taper
    # only the last wing's rear wall. Keep the front and tower in place.
    x = tower.bounds[0]
    rear = body.intersection(LineString([(x,-220), (x,0)])).bounds[1]
    notch = Polygon([(x,rear),(JOIN,GZ-31.8),(JOIN,-220),(x,-220)])
    return body.difference(notch)


def contact():
    # The first podiumShops pier and fascia stop 4 and 5 mm short of the
    # front. Both podiumFront and the Low flat shell close the end bay.
    # The trim lip of the deck sits 2 mm below the high detail stair.
    shop = [(0,3.2,31.8,24.33), (0,2.5,24.3,22.804), (2.5,3.2,24.3,22.805)]
    flats = [(3.2,3.3,31.8,22.8), (3.3,6.2,31.8,22.8)]
    tower = [(6.19,6.23,31.82,22.8), (6.232,26.35,38.1,27.5)]
    for lo,hi,back,front in shop + flats + tower:
        yield ("retained", "existing", lo, hi, sh.set_precision(
            box(JOIN, GZ-back, JOIN+1, GZ-front),.0001))


lengths = list(estate_roofs.wings(register,support,SIDE,JOIN,GZ))
tung = fit_rear(support,next(p for key,h,p,j in lengths if key=="east"))
slab = sh.union_all([p for key,h,p,joint in lengths])
carriage = Polygon([*near,*reversed(far)])
far_walk = Polygon([*far,*reversed(walk)]).difference(tung)
# As the original street straightens, the north block turns away from the
# kerb. Follow the surveyed shop edge all the way to the display court.
front = [(x,z+4.4) for x,z in near if x < -87]
for k,i in [("nb-14",0),("nb-14",1),("nb-12",0),("nb-12",5),("nb-02",0),("nb-02",3),
            ("nb-01",0),("north-14-13",0),("north-14-13",1)]:
    x,z = local(*lots[k]["at"][i])
    front.append((x,z+.15))
near_walk = Polygon([*near,(JOIN,GZ),(front[-1][0],GZ),*reversed(front)])
paved = carriage.union(far_walk).union(near_walk)


def street_paths(paths):
    """Join all four west mouths to the existing straight road and the estate."""
    first = max(near[0][0],far[0][0])+1
    stations = {x for x,z in near+far+walk if first < x < JOIN}
    stations.update(paths[k][0][0] for k in EXITS)
    stations.update([first,JOIN])
    # Keep the road axis for the map. Mei walks the kerb at the active
    # traffic lanes and rejoins the city footway before the bend.
    turn = paths["ttt-a"][0][0]
    paths["tung-tau-tsuen-road"] = ([along(x,.5) for x in sorted(stations) if x<=turn]
        + [(turn,profile(near,turn)+1.4)]
        + [(x,profile(near,x)+1.4) for x in sorted(stations) if x>turn] + [(GX-16,GZ-2.65)])
    for name in sorted(EXITS):
        x,z = paths[name][0]
        # At the eastern mouth the footway is already the through route.
        # There is no crossing of the carriageway at this location.
        target = (x,profile(near,x)+1.4) if x>turn else along(x,.5)
        paths["road-to-"+name] = [(x,z),target]
    # Join the four mouths along the public pavement on the city side as well.
    paths["tung-tau-footway"] = [(x,profile(near,x)+1.4) for x in sorted(stations)]
    paths["tung-tau-footway"].append((GX-16,GZ-2.65))
    # The estate side footway and two crossings. Traffic remains live on the old stage.
    feet = []
    for x in sorted(stations):
        z = profile(far,x)*.7+profile(walk,x)*.3
        feet.append((x,z))
        if x in (paths["tung-tau-26"][0][0],paths["west-north-exit"][0][0]):
            paths["estate-cross-"+str(round(-x))] = [along(x,.5),(x,z)]
    paths["mei-tung-footway"] = feet+[(GX-16,GZ-18.5)]
