"""Check in-game roof fittings in local metres. This does not identify a historical roof."""
from collections import defaultdict
from functools import lru_cache
import math

import shapely as sh
from shapely import affinity
from shapely.geometry import LineString, Point, box

from fit import RESTRICTED
from plan import lots, ring

DOOR = .75
STEP = .65
RADIUS = .21


@lru_cache(None)
def reviewed(key):
    return key not in lots or not ring(lots[key]["at"]).intersects(RESTRICTED)


def footprint(row):
    if row["kind"]=="head":
        shape = box(*row["at"])
        if row["open"] and "slide" in row:
            shape = shape.union(cover(row,*row["slide"]))
        return shape
    (x,z),(w,d) = row["at"],row["size"]
    rect = box(x-w/2,z-d/2,x+w/2,z+d/2)
    return affinity.rotate(rect,row["turn"],origin=(x,z),use_radians=True)


def tank_site(row):
    x,z = row["at"]
    u,v = row["out"]
    shift = row.get("tankOffset",0)*row["side"]
    return x-u*1.15-v*shift,z-v*1.15+u*shift


def tank(row):
    # The base and its two sleepers in services.ts. Include the inlet to the stack.
    x,z = row["at"]
    u,v = row["out"]
    cx,cz = tank_site(row)
    shape = box(cx-.5,cz-.5,cx+.5,cz+.5)
    square = affinity.rotate(shape,math.atan2(v,u),origin=(cx,cz),use_radians=True)
    return square.union(LineString([(x,z),(cx+u*1.15,cz+v*1.15),(cx,cz)]).buffer(.12))


def enclosures(b):
    return sh.union_all([p for kind,_,_,p in b.plates if kind=="enclosure"])


def tank_offsets(m,pipes):
    """Move the unrecorded tank along its own wall. Keep the street stack and the valves."""
    for r in pipes:
        k = r["lot"]
        if not r["tank"] or not reviewed(k):
            continue
        walls = enclosures(m.buildings[k])
        if walls.is_empty or tank(r).distance(walls)>.05:
            continue
        for i in range(1,31):
            for side in [1,-1]:
                r["tankOffset"] = round(i*side*.15,2)
                if m.roofs[k].covers(Point(tank_site(r)).buffer(.64)) and tank(r).distance(walls)>.05:
                    break
            else:
                continue
            break
        else:
            raise ValueError("Tank conflicts with a traced feature on "+k)


def landing(row,opening=0):
    """Return the door threshold and the standing space in front. Match roof-life.ts."""
    (x,z),(wide,deep),angle = row["at"],row["size"],row["turn"]
    c,s = math.cos(angle),math.sin(angle)
    corners = [(x+c*i*wide/2-s*j*deep/2,z+s*i*wide/2+c*j*deep/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    side = opening//2
    a,b = corners[side],corners[(side+1)%4]
    length = math.dist(a,b)
    u,v = (b[0]-a[0])/length,(b[1]-a[1])/length
    offset = length-DOOR if opening%2 else 0
    threshold = LineString([(a[0]+u*t,a[1]+v*t) for t in (offset,offset+DOOR)])
    return threshold,threshold.buffer(-STEP,cap_style="flat",single_sided=True)


def crossing_lots(r):
    _,one,_,tail = r["id"].split("/")
    return one,tail.split("-",1)[1]


def inventory(m,life,ways,pipes):
    """List obstacles on the same deck. A taller neighbour may own the same plan pixels."""
    obstacles = defaultdict(list)
    connections = defaultdict(list)
    for k,b in m.buildings.items():
        if k not in m.roofs or not reviewed(k):
            continue
        for i,(kind,low,high,p) in enumerate(b.plates):
            if kind=="enclosure":
                obstacles[k].append((b.identities[i],kind,p))
    for r in life:
        if r["kind"]!="weeds" and reviewed(r["lot"]):
            obstacles[r["lot"]].append((r["id"],r["kind"],footprint(r)))
    for r in pipes:
        k = r["lot"]
        if r["tank"] and reviewed(k):
            obstacles[k].append((r["id"].replace("/soil-","/tank-"),"tank",tank(r)))
    for r in ways:
        path = LineString([r["at"][:2],r["at"][2:]])
        for k in crossing_lots(r):
            if reviewed(k):
                connections[k].append((r["id"],r["kind"],path))
    return obstacles,connections


WIDTH = {"sheet":.63,"plank":.39,"ladder":.22}


def seats(m,r):
    """The initial point is on the lower roof for ladders and sloping sheets."""
    a,b = crossing_lots(r)
    gap = m.roofs[a].distance(m.roofs[b])
    step = m.buildings[b].h-m.buildings[a].h
    rising = gap<=.15 and abs(step)>=.15
    if rising and step<0:
        a,b = b,a
    return m.roofs[a],m.roofs[b],rising


def crossings_ok(path,span,solid,r):
    lower,upper,rising = span
    a,b = map(Point,path.coords)
    if not lower.covers(a) or path.length>=3.19:
        return False
    if rising:
        if b.distance(upper)>(.225 if r["kind"]=="ladder" else .16):
            return False
    elif not upper.covers(b):
        return False
    return solid.is_empty or path.distance(solid)>WIDTH[r["kind"]]+.02


def crossing_choices(path,span,solid,width):
    """Try the same crossing further along the edge. Then compare the closest supported ends."""
    a,b = path.coords
    u,v = (b[1]-a[1])/path.length,(a[0]-b[0])/path.length
    for i in range(1,41):
        for t in (i*.16,-i*.16):
            yield affinity.translate(path,u*t,v*t)
    lower,upper,rising = span
    if rising:
        candidates = []
        for part in sh.get_parts(sh.orient_polygons(upper)):
            if part.geom_type!="Polygon":
                continue
            points = list(sh.segmentize(part.exterior,.2).coords)
            for (x,z),(w,h) in zip(points,points[1:]):
                scale = path.length/math.dist((x,z),(w,h))
                if lower.distance(Point(x,z))<.15:
                    candidates.append(LineString([(x+(h-z)*scale,z+(x-w)*scale),(x,z)]))
        yield from sorted(candidates,key=lambda line:line.distance(path))
        return
    clearance = solid.buffer(width+.03)
    start,end = [s.buffer(-.22).difference(clearance) for s in (lower,upper)]
    if start.is_empty or end.is_empty:
        return
    yield sh.shortest_line(start,end)
    for shape,other,reverse in [(start,end,False),(end,start,True)]:
        points = [pt for part in sh.get_parts(shape) if part.geom_type=="Polygon"
                  for pt in sh.get_coordinates(sh.segmentize(part.exterior,.25))]
        for point in sorted(points,key=lambda pt:Point(pt).distance(path)):
            route = sh.shortest_line(Point(point),other)
            if route.length<3.19:
                yield sh.reverse(route) if reverse else route


def ladder_pads(m,r,span,path,spaces):
    if r["kind"]!="ladder":
        return True
    a,b = crossing_lots(r)
    if m.roofs[b] is span[0]:
        a,b = b,a
    foot,top = map(Point,path.coords)
    return spaces[a].distance(foot)<.45 and spaces[b].distance(top)<.59


def seat_crossings(m,ways,pipes,existing=()):
    # Keep the same fittings and stair heads when looking for a new landing.
    obstacles,_ = inventory(m,existing,[],pipes)
    pads = {k:deck_space(m.roofs[k],obstacles[k]) for r in ways if r["kind"]=="ladder"
            for k in crossing_lots(r) if reviewed(k)}
    omitted = set()
    shapes = [(k,s) for k,s in m.roofs.items() if k in m.buildings and not s.is_empty]
    index = sh.STRtree([s for _,s in shapes])
    for r in ways:
        a,b = crossing_lots(r)
        if not reviewed(a) or not reviewed(b):
            continue
        span = seats(m,r)
        path = LineString([r["at"][:2],r["at"][2:]])
        solid = sh.union_all([p for k in (a,b) for _,_,p in obstacles[k]])
        if not crossings_ok(path,span,solid,r) or not ladder_pads(m,r,span,path,pads):
            for trial in crossing_choices(path,span,solid,WIDTH[r["kind"]]):
                if not crossings_ok(trial,span,solid,r) or trial.distance(RESTRICTED)<1:
                    continue
                if not ladder_pads(m,r,span,trial,pads):
                    continue
                if any(m.buildings[shapes[i][0]].h>max(r["y"])+.1 for i in index.query(trial,predicate="intersects")):
                    continue
                path = trial
                r["at"] = [n for p in trial.coords for n in p]
                break
            else:
                if r["kind"]=="ladder" and pads[a].distance(pads[b])>path.length+.45+.59:
                    # Even the closest possible pair of landings is out of reach.
                    omitted.add(r["id"])
                    continue
                raise ValueError("No clear crossing for "+r["id"])
        for k in (a,b):
            obstacles[k].append((r["id"],r["kind"],path.buffer(WIDTH[r["kind"]],cap_style="flat")))
    ways[:] = [r for r in ways if r["id"] not in omitted]
    return omitted


def open_doors(m,life,ways,pipes):
    obstacles,links = inventory(m,life,ways,pipes)
    for r in life:
        k = r["lot"]
        if r["kind"]!="hut" or not reviewed(k):
            continue
        inside = m.roofs[k].buffer(-.16)
        other = sh.union_all([p for i,_,p in obstacles[k] if i!=r["id"]])
        paths = sh.union_all([p.buffer(WIDTH[n]+.04) for _,n,p in links[k]])
        space = deck_space(m.roofs[k],obstacles[k])
        choices = []
        for slot in range(8):
            _,apron = landing(r,slot)
            if inside.covers(apron) and (other.is_empty or other.distance(apron)>.07) and not paths.intersects(apron):
                # Prefer an opening into the main part of the deck over a trapped pocket.
                area = max((p.area for p in sh.get_parts(space) if p.covers(apron.centroid)),default=0)
                choices.append((area,-slot))
        if not choices:
            raise ValueError("No standing room at "+r["id"])
        slot = -max(choices)[1]
        if slot:
            r["opening"] = slot


def deck_space(roof,items,supports=(),radius=RADIUS):
    obstacles = sh.union_all([*supports,*(p for _,_,p in items)])
    return roof.buffer(-.15).difference(obstacles).buffer(-radius)


def cover(row,dx,dz):
    a,b,c,d = row["hole"]
    return box(a-.08+dx,b-.08+dz,c+.08+dx,d+.08+dz)


def fit_covers(m,life,ways,pipes):
    """Put the centre of the open cover over a supporting rim. Check the overhang too."""
    items,links = inventory(m,life,ways,pipes)
    for r in life:
        k = r["lot"]
        if r["kind"]=="hut" and reviewed(k):
            items[k].append((r["id"],"door",landing(r,r.get("opening",0))[1]))
    for r in life:
        k = r["lot"]
        if r["kind"]!="head" or not r["open"] or not reviewed(k):
            continue
        a,b,c,d = r["hole"]
        ax,az,bx,bz = r["at"]
        options = []
        for along,lips,span in [((1,0),(a-ax,bx-c),c-a),((0,1),(b-az,bz-d),d-b)]:
            for sign,lip in zip((-1,1),lips):
                distance = span/2+min(.21,lip*.5)
                slide = [sign*distance*t for t in along]
                lid = cover(r,*slide)
                if not m.roofs[k].buffer(-.15).covers(lid):
                    continue
                if any(i!=r["id"] and lid.distance(p)<(.25 if n=="hut" else .10) for i,n,p in items[k]):
                    continue
                if any(lid.distance(p)<WIDTH[n]+.06 for _,n,p in links[k]):
                    continue
                options.append((lip,distance,slide))
        if options:
            r["slide"] = max(options)[-1]
        else:
            r["open"] = False
