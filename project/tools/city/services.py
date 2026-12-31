"""Place drains, sewage pipes, water pipes and power cables on the mapped walls.

Films from 1988 and 1990 show how these look. No drawing of their routes is
known, so every position here is an estimate fitted to the walls and lanes.
"""
import math

import shapely as sh
from shapely.geometry import LineString, Point, Polygon

import elevation
import oblique
from fit import ORIGINAL, RESTRICTED
from plan import local, ring
from shells import LEVEL, MODEL_ROOFS, clean, original, photographed, pieces

FILM = ["https://www.youtube.com/watch?v=m9PZ05NLDww","https://www.youtube.com/watch?v=TmqlxjTSc8w"]
NOTE = "The kind of fitting is seen in films from 1988 and 1990. Its position is estimated."
PITCH = LEVEL["pitch"]
TAP = Point(local(287,549))
DRAIN = (.05,.24)     # near and far edge of the channel, from the wall
SOIL = .055           # pipe radius
OFF = .085            # pipe centre, from the wall
SPACING = 9           # one stack for each run of wall this long
TOILET = .10          # radius of the hole in a floor
RUNS = dict(water=(2.62,.045),power=(2.86,.06))     # height and distance from the wall


def storeys(key, b):
    """Counted on a photograph where possible, else from the height."""
    if photographed(key):
        count = (oblique if key in oblique.DATA["fronts"] else elevation).reading(key).get("storeys")
        if count:
            return count,"photo"
    if original(key) in ORIGINAL:
        return ORIGINAL[original(key)]["floors"],"earlier survey"
    return max(1,round(b.h/PITCH)),"height"


def section(m, y):
    return sh.union_all([p for b in m.buildings.values() for _,lo,hi,p in b.plates if lo <= y < hi])


def beside(m, sign, width=3.2):
    """The part of each lane on one side of its centre line."""
    return sh.union_all([LineString(p).buffer(sign*width,single_sided=True) for p in m.paths.values()])


def doorways(m, reach, side=.06):
    return sh.union_all([LineString([(x+v*reach,z-u*reach),(x-v*.1,z+u*.1)]).buffer(w/2+side,cap_style="flat")
                         for b in m.buildings.values() for _,x,z,u,v,w,*_ in b.panels])


def nearest(m, point):
    return min(m.paths,key=lambda k:LineString(m.paths[k]).distance(point))


def drains(m, lane, earth):
    # The open ground has a wall on one side only.
    near,far = DRAIN
    band = m.ground.buffer(far,join_style="mitre").difference(m.ground.buffer(near,join_style="mitre"))
    cut = band.intersection(lane.intersection(beside(m,1)).union(earth))
    cut = cut.difference(sh.union_all([doorways(m,.5),TAP.buffer(.6),RESTRICTED.buffer(.6)]))
    cut = cut.buffer(-.05,join_style="mitre").buffer(.05,join_style="mitre").intersection(lane.union(earth))
    out,seen = [],{}
    for p in sorted(pieces(clean(cut)),key=lambda p:p.bounds):
        if p.area < .12:
            continue
        name = nearest(m,p.representative_point())
        seen[name] = seen.get(name,0)+1
        out.append((f"drain/{name}/{seen[name]}",p.simplify(.01)))
    return out


def stacks(m, walk):
    """Sewage pipes on the outer walls that face a public lane."""
    solid = sh.union_all([p for b in m.buildings.values() for *_,p in b.plates])
    sh.prepare(solid)
    doors = doorways(m,.3,.42)     # room for the meter and cable beside a pipe
    closed = sh.union_all([RESTRICTED.buffer(1),TAP.buffer(.7)])
    for key,b in sorted(m.buildings.items()):
        roof = m.roofs.get(key)
        if b.h < 5 or b.kind == "estate" or roof is None or not any(k=="wall" and hi==b.h for k,_,hi,_ in b.plates):
            continue
        inner = roof.buffer(-.30)
        spots,length = [],0
        for part in pieces(roof):
            corners = list(sh.orient_polygons(part).exterior.coords)
            for (ax,az),(bx,bz) in zip(corners,corners[1:]):
                run = math.hypot(bx-ax,bz-az)
                if run < .9:
                    continue
                ux,uz = (bx-ax)/run,(bz-az)/run
                nx,nz = uz,-ux
                for i in range(int((run-.7)/.3)+1):
                    d = .35+i*.3
                    x,z = ax+ux*d+nx*OFF, az+uz*d+nz*OFF
                    at = Point(x,z)
                    if (solid.intersects(at.buffer(.07)) or not walk.covers(Point(x+nx*.35,z+nz*.35))
                            or doors.intersects(at) or closed.intersects(at)
                            or solid.intersects(LineString([(x+nx*.1,z+nz*.1),(x+nx*.7,z+nz*.7)]))):
                        continue
                    length += .3
                    side = 1 if d < run/2 else -1
                    tx,tz = x-nx*(OFF+.62)+ux*side*.30, z-nz*(OFF+.62)+uz*side*.30
                    if inner.covers(Point(tx,tz)):
                        # Pipes keep near the end of a wall, away from its windows.
                        spots.append((round(abs(min(d,run-d)-.65),3),x,z,nx,nz,side,tx,tz))
        chosen = []
        for spot in sorted(spots):
            if len(chosen) >= max(1,min(4,round(length/SPACING))):
                break
            if all(math.dist(spot[1:3],c[1:3]) > 4 for c in chosen):
                chosen.append(spot)
        count,_ = storeys(key,b)
        for n,(_,x,z,nx,nz,side,tx,tz) in enumerate(chosen,1):
            yield dict(id=f"building/{key}/pipes/soil-{n}",lot=key,at=[x,z],out=[nx,nz],side=side,
                       h=b.h,floors=count,toilet=[tx,tz])


def runs(m, lane):
    """Water pipes and power cables along the lane walls, opposite the drain."""
    open_side = beside(m,-1).intersection(lane.buffer(-.02)).difference(RESTRICTED.buffer(.6))
    covers = sh.union_all([shape for head,_,_,shape in m.covers.values() if head < 3.1]) if m.covers else Polygon()
    for kind,(y,off) in RUNS.items():
        line = section(m,y).buffer(off,join_style="mitre").boundary.intersection(open_side).difference(covers)
        seen = {}
        for part in sorted(sh.get_parts(sh.line_merge(sh.union_all([g for g in sh.get_parts(line) if g.geom_type=="LineString"]))),
                           key=lambda g:g.bounds):
            part = part.simplify(.02)
            if part.length < 1.5:
                continue
            name = nearest(m,part.interpolate(.5,normalized=True))
            seen[name] = seen.get(name,0)+1
            yield dict(id=f"{kind}/{name}/{seen[name]}",kind=kind,y=y,at=[v for p in part.coords for v in p])


def floors(m, pipes):
    """One slab outline per building, with a stair hole and a hole for each toilet."""
    toilets = {}
    for p in pipes:
        toilets.setdefault(p["lot"],[]).append(p["toilet"])
    for key,b in sorted(m.buildings.items()):
        roof = m.roofs.get(key)
        if b.kind == "estate" or roof is None or roof.is_empty or not any(k=="wall" and hi==b.h for k,_,hi,_ in b.plates):
            continue
        count,basis = storeys(key,b)
        inside = max(pieces(roof.buffer(-.12,join_style="mitre")),key=lambda p:p.area,default=None)
        if count < 2 or inside is None:
            continue
        shaft,why = stair(key,b,inside,toilets.get(key,[]))
        slab = inside.difference(shaft) if shaft else inside
        slab = slab.difference(sh.union_all([Point(t).buffer(TOILET,quad_segs=3) for t in toilets.get(key,[])]))
        yield dict(id=f"building/{key}/floors",lot=key,h=b.h,count=count,basis=basis,stair=why,
                   shape=max(pieces(slab),key=lambda p:p.area),shaft=shaft,toilets=toilets.get(key,[]))


def stair(key, b, inside, toilets):
    hatches = [Polygon(i["xz"]) for i in MODEL_ROOFS["lots"].get(key,[]) if i["type"] in {"hatch","hatch-box"}]
    if hatches:
        x0,z0,x1,z1 = max(hatches,key=lambda p:p.area).bounds
        return sh.box(x0,z0,x1,z1).intersection(inside),"under the traced roof hatch"
    wet = sh.union_all([Point(t).buffer(.35) for t in toilets])
    if not b.reserve.is_empty:
        p = max(pieces(b.reserve),key=lambda p:p.area).intersection(inside).difference(wet)
        if not p.is_empty and p.area > .8:
            return max(pieces(p),key=lambda p:p.area),"above the street door"
    c = inside.representative_point()
    hole = sh.box(c.x-.5,c.y-.9,c.x+.5,c.y+.9).intersection(inside).difference(wet)
    if hole.is_empty or hole.area < .8 or hole.area > .4*inside.area:
        return None,"none fits"
    return max(pieces(hole),key=lambda p:p.area),"estimated"
