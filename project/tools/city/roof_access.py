"""Compare possible standing space on the current game roofs. No traversal or access rights are inferred."""
from collections import defaultdict, deque

import shapely as sh
from shapely.geometry import Point

from roof_clearance import RADIUS, crossing_lots, deck_space, inventory, landing, reviewed, seats
from shells import MODEL_ROOFS


def access(m,life,ways,pipes,poles,radius=RADIUS):
    """Connected deck areas at one body radius, linked by potential crossing endpoints."""
    items,_ = inventory(m,life,ways,pipes)
    supports = defaultdict(list)
    for r in poles:
        if reviewed(r["lot"]):
            supports[r["lot"]].append(Point(r["at"]).buffer(.025,quad_segs=5))
    areas = {}
    for k,roof in m.roofs.items():
        if not reviewed(k) or roof.is_empty or m.buildings[k].h<5 or m.buildings[k].kind=="estate":
            continue
        # Keep a margin at the edge, even on a roof without a full ledge.
        usable = deck_space(roof,items[k],supports[k],radius)
        areas[k] = {n:p for n,p in enumerate(sh.get_parts(usable)) if p.area>.005}
    def close(k,spot,extra):
        return [(k,n) for n,p in areas.get(k,{}).items() if p.distance(spot)<=radius+extra]

    network = defaultdict(list)
    missing = []
    for r in ways:
        a,b = crossing_lots(r)
        if not (reviewed(a) and reviewed(b)):
            continue
        lower,_,_ = seats(m,r)
        if lower is m.roofs[b]:
            a,b = b,a
        start,end = close(a,Point(r["at"][:2]),.25),close(b,Point(r["at"][2:]),.39)
        if not start or not end:
            missing.append(r["id"])
        for x in start:
            for y in end:
                network[x].append((y,r["id"]))
                network[y].append((x,r["id"]))

    paths,targets = {},{}
    for k,fixtures in items.items():
        if k not in areas:
            continue
        hatches = {r["id"] for r in MODEL_ROOFS["lots"].get(k,[]) if r["type"] in ("hatch","hatch-box")}
        for key,kind,p in fixtures:
            # The shaft itself may be closed. This is a target on the outside of the rim.
            if kind=="head" or (kind=="enclosure" and key in hatches):
                for n in close(k,p,.15):
                    paths[n] = [key if kind=="head" else "building/"+k+"/roof/"+key]
            if kind=="tank":
                targets[key] = close(k,p,.15)
    pending = deque(paths)
    while pending:
        key = pending.popleft()
        for neighbour,link in network[key]:
            if neighbour not in paths:
                paths[neighbour] = [link,*paths[key]]
                pending.append(neighbour)

    def links(nodes):
        options = [paths[n] for n in nodes if n in paths]
        return min(options,key=len,default=[])

    huts = {}
    for r in life:
        k = r["lot"]
        if r["kind"]!="hut" or not reviewed(k):
            continue
        _,step = landing(r,r.get("opening",0))
        here = [n for n in close(k,step.centroid,.02) if areas[k][n[1]].intersects(step)]
        huts[k] = dict(access=links(here),crossings=sorted({link for n in here for _,link in network[n]}),
                       standing=round(sum(areas[k][n[1]].area for n in here),2))
    return dict(huts=huts,tanks={key:links(pads) for key,pads in targets.items()},missing=missing,radius=radius)
