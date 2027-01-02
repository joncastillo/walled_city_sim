"""Fit standing areas and two-way crossings to the rendered roof slabs and their obstacles."""
from collections import defaultdict
import math

import shapely as sh
from shapely.geometry import LineString, Point

from roof_clearance import crossing_lots, deck_space, inventory, reviewed, seats

RADIUS = .21
# Cover simplification, rounding and the distance between collision samples.
MARGIN = .016
START = "yi-hok"
ENTRY = (-86.34,-16.17)


def areas(m,life,ways,pipes,poles):
    items,_ = inventory(m,life,ways,pipes)
    posts = defaultdict(list)
    for r in poles:
        if reviewed(r["lot"]):
            posts[r["lot"]].append(Point(r["at"]).buffer(.032,quad_segs=4))
    for k,roof in sorted(m.roofs.items()):
        if not reviewed(k) or roof.is_empty or m.buildings[k].h<5 or m.buildings[k].kind=="estate":
            continue
        pad = deck_space(roof,items[k],posts[k],RADIUS+MARGIN)
        simple = pad.simplify(.012)
        if not simple.is_empty:
            yield k,simple


def landing(pad,a,b,reach):
    """Stay on the approach side of the rung. Do not send a walker past an obstruction."""
    dx,dz = a.x-b.x,a.y-b.y
    scale = math.hypot(dx,dz)
    u,v = dx/scale,dz/scale
    for d in (.4,.32,.24,.16,.08,0):
        if d>reach:
            continue
        at = Point(a.x+d*u,a.y+d*v)
        if pad.contains(at):
            return at
    edge = sh.shortest_line(a,pad)
    if edge.is_empty or edge.length>reach:
        return None
    return Point(edge.coords[-1])


def links(m,pads,ways,life,pipes,poles):
    items,_ = inventory(m,life,ways,pipes)
    for pole in poles:
        k = pole["lot"]
        if k in pads:
            items[k].append((pole["id"],"mast",Point(pole["at"]).buffer(.025,quad_segs=4)))
    for r in ways:
        a,b = crossing_lots(r)
        if a not in pads or b not in pads:
            continue
        if m.roofs[b] is seats(m,r)[0]:
            a,b = b,a
        point,end = Point(r["at"][:2]),Point(r["at"][2:])
        start = landing(pads[a],point,end,.48)
        finish = landing(pads[b],end,point,.69)
        if start is None or finish is None:
            continue
        path = LineString([start,point,end,finish])
        if any(p.distance(path)<RADIUS for k in (a,b) for _,_,p in items[k]):
            continue
        yield dict(id=r["id"],kind=r["kind"],lots=[a,b],at=[start.x,start.y,finish.x,finish.y],
                   y=[m.buildings[a].h,m.buildings[b].h])


def encode(m,life,ways,pipes,poles,rings,rounded):
    pads = dict(areas(m,life,ways,pipes,poles))
    # Inset the targets. A rounded coordinate right at a polygon edge can drop through.
    inside = {k:p.buffer(-.008,quad_segs=2) for k,p in pads.items()}
    paths = list(links(m,inside,ways,life,pipes,poles))
    if not inside[START].contains(Point(ENTRY)):
        raise ValueError("The viewpoint above the Yamen needs a clear landing")
    active = {k for p in paths for k in p["lots"]}
    rows = [dict(lot=k,y=rounded(m.buildings[k].h),bounds=rounded(list(p.bounds)),
                 polygons=[rings(q) for q in sh.get_parts(p) if q.area>.000001])
            for k,p in pads.items() if k in active]
    return dict(decks=rows,links=[{k:rounded(v) for k,v in r.items()} for r in paths])
