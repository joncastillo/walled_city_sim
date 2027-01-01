"""Place drains, sewage pipes, water pipes and power cables on the mapped walls.

Films from 1988 and 1990 show how these look. No drawing of their routes is
known, so every position here is an estimate fitted to the walls and lanes.
"""
import math

import numpy as np
import shapely as sh
from shapely.geometry import LineString, Point, Polygon

import elevation
import oblique
from fit import ORIGINAL, RESTRICTED
from plan import local, ring
from roof_clearance import enclosures, reviewed, tank_site
from roof_wires import route
from shells import LEVEL, MODEL_ROOFS, SOFFIT, clean, original, photographed, pieces

FILM = ["https://www.youtube.com/watch?v=m9PZ05NLDww","https://www.youtube.com/watch?v=TmqlxjTSc8w"]
NOTE = "The kind of fitting is seen in films from 1988 and 1990. Its position is estimated."
PITCH = LEVEL["pitch"]
TAP = Point(local(287,549))
DRAIN = (.05,.24)     # near and far edge of the channel, from the wall
SOIL = .055           # pipe radius
OFF = .085            # pipe centre, from the wall
WALL, SILL = 3.25, .8
SPACING = 9           # one stack for each run of wall this long
TOILET = .10          # radius of the hole in a floor
LONGEST = 40          # metres, for one link between mains
FLAT = 19.8           # square metres of floor for each home or shop, walls and stairs included
METER = .17           # width of one meter on a board
STACK, COLUMNS = 7,12 # most meters up and across on one board
# Height and distance from the wall. The brackets hold both clear of the sewage pipes.
RUNS = dict(water=(2.62,.175),power=(2.86,.19))


def storeys(key, b):
    """Counted on a photograph where possible, else from the height."""
    if photographed(key):
        count = (oblique if key in oblique.DATA["fronts"] else elevation).reading(key).get("storeys")
        if count:
            return count,"photo"
    if original(key) in ORIGINAL:
        return ORIGINAL[original(key)]["floors"],"earlier survey"
    return max(1,round(b.h/PITCH)),"height"


def rows_of(key, b):
    """Window rows above the street storey. A recorded count wins over the height."""
    if b.h < 5:
        return 0
    count,basis = storeys(key,b)
    return max(1,count-1 if basis != "height" else int((b.h-WALL)/PITCH+.5))


def levels(h, rows):
    """Slab heights. The painted window rows start at WALL and repeat every storey,
    so a slab sits SILL below each row. masonry.ts uses the same spacing."""
    return [WALL-SILL+(h-WALL)/rows*i for i in range(rows)]


def section(m, y):
    return sh.union_all([p for b in m.buildings.values() for _,lo,hi,p in b.plates if lo <= y < hi])


def beside(m, sign, width=3.2):
    """The part of each lane on one side of its centre line."""
    return sh.union_all([LineString(p).buffer(sign*width,single_sided=True) for p in m.lanes.values()])


def doorways(m, reach, side=.06):
    return sh.union_all([LineString([(x+v*reach,z-u*reach),(x-v*.1,z+u*.1)]).buffer(w/2+side,cap_style="flat")
                         for b in m.buildings.values() for _,x,z,u,v,w,*_ in b.panels])


def nearest(m, point):
    return min(m.lanes,key=lambda k:LineString(m.lanes[k]).distance(point))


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


def solids(m):
    solid = sh.union_all([p for b in m.buildings.values() for *_,p in b.plates])
    sh.prepare(solid)
    return solid


def front(solid, x, z, nx, nz):
    """Whether a wall looks over open ground. Photographs show no thick pipes on these."""
    return not solid.intersects(LineString([(x+nx*.1,z+nz*.1),(x+nx*7,z+nz*7)]))


def indoors(roof, inner, solid):
    """A corner for the pipe inside a building that has open ground on every free side."""
    fronts,spots = [],[]
    for part in pieces(roof):
        c = list(sh.orient_polygons(part).exterior.coords)
        for (ax,az),(bx,bz) in zip(c,c[1:]):
            run = math.hypot(bx-ax,bz-az)
            if run < 1.2:
                continue
            ux,uz = (bx-ax)/run,(bz-az)/run
            nx,nz = uz,-ux
            if front(solid,(ax+bx)/2,(az+bz)/2,nx,nz):
                fronts.append(LineString([(ax,az),(bx,bz)]))
            for d,side in ((.45,1),(run-.45,-1)):
                x,z = ax+ux*d-nx*.22, az+uz*d-nz*.22
                tx,tz = x-nx*(OFF+.62)+ux*side*.30, z-nz*(OFF+.62)+uz*side*.30
                if inner.covers(Point(tx,tz)) and roof.buffer(-.15).covers(Point(x,z)):
                    spots.append((x,z,nx,nz,side,tx,tz))
    if not spots:
        return None
    # As far as possible from the street windows.
    return max(spots,key=lambda s:min([f.distance(Point(s[:2])) for f in fronts],default=0))


def strips(run):
    """Where a wall is plain between two painted windows. masonry.ts paints a window about every 2.5 m."""
    windows = max(1,round(run/2.5))
    pitch = run/windows
    # Room for a sewage, a water and a rain pipe. The plain strip is 15% of the pitch.
    return [pitch*(k+.984) for k in range(windows-1)] if pitch*.15 > .27 else []


def facades(walls):
    """Upper wall faces of each lot, as drawn. Takes rows of walls.json."""
    out = {}
    for w in walls:
        if w["kind"] == "wall":
            out.setdefault(w["id"],[]).extend(s[:4] for s in w["side"] if s[5] > 5 and s[4] < 4)
    return out


def stacks(m, walk, faces):
    """Sewage pipes on walls that face a lane or a gap, never on an open front."""
    solid = solids(m)
    doors = doorways(m,.3,.42)     # room for the meter and cable beside a pipe
    closed = sh.union_all([RESTRICTED.buffer(1),TAP.buffer(.7)])
    for key,b in sorted(m.buildings.items()):
        roof = m.roofs.get(key)
        if b.h < 5 or b.kind in ("estate","bridge") or roof is None or not any(k=="wall" and hi==b.h for k,_,hi,_ in b.plates):
            continue
        inner = roof.buffer(-.30)
        spots,length = [],0
        for ax,az,bx,bz in faces.get(key,[]):
                run = math.hypot(bx-ax,bz-az)
                if run < 1.75:
                    continue
                ux,uz = (bx-ax)/run,(bz-az)/run
                nx,nz = uz,-ux
                for d in strips(run):
                    x,z = ax+ux*d+nx*OFF, az+uz*d+nz*OFF
                    at = Point(x,z)
                    if (solid.intersects(at.buffer(.07)) or not walk.covers(Point(x+nx*.35,z+nz*.35))
                            or doors.intersects(at) or closed.intersects(at)
                            or solid.intersects(LineString([(x+nx*.1,z+nz*.1),(x+nx*.7,z+nz*.7)]))):
                        continue
                    if front(solid,ax+ux*d,az+uz*d,nx,nz):
                        continue
                    length += run/len(strips(run))
                    side = 1 if d < run/2 else -1
                    tx,tz = x-nx*(OFF+.62)+ux*side*.30, z-nz*(OFF+.62)+uz*side*.30
                    if inner.covers(Point(tx,tz)):
                        # Pipes keep near the end of a wall, away from its windows.
                        spots.append((round(min(d,run-d),3),x,z,nx,nz,side,tx,tz,[ax+nx*.07,az+nz*.07,bx+nx*.07,bz+nz*.07]))
        chosen = []
        for spot in sorted(spots):
            if len(chosen) >= max(1,min(4,round(length/SPACING))):
                break
            if all(math.dist(spot[1:3],c[1:3]) > 4 for c in chosen):
                chosen.append(spot)
        inside = not chosen
        if inside:
            spot = None if roof.intersects(RESTRICTED) else indoors(roof,inner,solid)
            if spot is None:
                continue
            chosen = [(0,*spot,[])]
        used = []
        for n,(_,x,z,nx,nz,side,tx,tz,eave) in enumerate(chosen,1):
            # One gutter for each wall, even when it has two pipes.
            if eave in used:
                eave = []
            used.append(eave)
            yield dict(id=f"building/{key}/pipes/soil-{n}",lot=key,at=[x,z],out=[nx,nz],side=side,
                       h=b.h,rows=rows_of(key,b),inside=inside,eave=eave,toilet=[tx,tz],
                       # One roof tank for each building, a step in from the edge.
                       tank=n == 1 and roof.covers(Point(x-nx*1.15,z-nz*1.15).buffer(.62)))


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
            yield dict(id=f"{kind}/{name}/{seen[name]}",kind=kind,y=y,indoor=False,at=[v for p in part.coords for v in p])


def flats(key, b, area):
    """Homes and shops on each storey, ground first. FLAT makes the city total match the count of 1991."""
    each = max(1,round(area/FLAT))
    return [each]*(rows_of(key,b)+1)


def bank(columns):
    """Width of a meter board: the main fuse, the meters, then the cables going up."""
    return .30+columns*METER+.16


def meters(m, pipes):
    """Meter boards on the ground floor, with one meter for each home or shop.
    A building with no ground floor of its own has its meters on the board next door."""
    def ground(b):
        return sh.union_all([p for _,lo,_,p in b.plates if lo == 0])
    upstairs = {k for k,b in m.buildings.items() if b.kind != "estate" and k in m.roofs and not m.roofs[k].is_empty and rows_of(k,b)
                and (ground(b).is_empty or ground(b).intersects(RESTRICTED))}
    # A neighbour can only take them in if it has a board of its own.
    full = upstairs|{k for k,b in m.buildings.items() if b.kind == "estate" or not rows_of(k,b)}
    guests = {}
    for k in sorted(upstairs):
        # The board needs wall space, so a small building cannot take in a larger one.
        small = {o for o,p in m.roofs.items() if p.area < m.roofs[k].area}
        guests.setdefault(m.beside(k,full|small),[]).append(k)
    for key,b in sorted(m.buildings.items()):
        foot = sh.union_all([p for k,lo,_,p in b.plates if lo == 0])
        roof = m.roofs.get(key)
        if b.kind == "estate" or foot.is_empty or not rows_of(key,b) or foot.intersects(RESTRICTED):
            continue
        # Room inside the outer wall, clear of the doors and the pipes.
        whole = foot if roof is None or roof.is_empty else sh.union_all([foot,roof])
        area = sum(p.area for p in pieces(whole.buffer(-.12,join_style="mitre")))
        homes = flats(key,b,area)
        for guest in guests.get(key,[]):
            up = flats(guest,m.buildings[guest],m.roofs[guest].area)
            for storey,n in enumerate(up[1:],1):
                homes[min(storey,len(homes)-1)] += n
        busy = [LineString([(x-u*(w/2+.1),z-v*(w/2+.1)),(x+u*(w/2+.1),z+v*(w/2+.1))]).buffer(.45,cap_style="flat")
                for _,x,z,u,v,w,*_ in b.panels]
        busy += [Point(p["at"]).buffer(.2) for p in pipes if p["lot"] == key and p["inside"]]
        busy += [Point(p["toilet"]).buffer(TOILET+.1) for p in pipes if p["lot"] == key]
        doors = [Point(x,z) for _,x,z,*_ in b.panels]
        lines = [LineString(p) for p in m.lanes.values()]
        walls = []
        # A cantilever adds homes above a lane. It supplies no ground-floor
        # wall for a board. Keep the entire case and risers inside both.
        for part in pieces(foot):
            c = list(sh.orient_polygons(part).exterior.coords)
            walls += [(p,q,math.dist(p,q)) for p,q in zip(c,c[1:]) if math.dist(p,q) > .75]
        wait = [i for i,n in enumerate(homes) for _ in range(n)]
        number = 0
        while wait:
            best = None
            for columns in range(min(COLUMNS,math.ceil(len(wait)/STACK)),0,-1):
                width = bank(columns)
                for (ax,az),(bx,bz),run in walls:
                    ux,uz = (bx-ax)/run,(bz-az)/run
                    nx,nz = uz,-ux
                    for step in range(int((run-width-.1)/.3)+1 if run > width+.1 else 0):
                        t = .05+width/2+step*.3
                        x,z = ax+ux*t-nx*.09,az+uz*t-nz*.09
                        room = LineString([(x-ux*width/2-nx*.05,z-uz*width/2-nz*.05),
                                           (x+ux*width/2-nx*.05,z+uz*width/2-nz*.05)]).buffer(.061,cap_style="flat")
                        if not foot.covers(room) or (roof is not None and not roof.covers(room)) or any(p.intersects(room) for p in busy):
                            continue
                        spot = Point(x,z)
                        far = min(p.distance(spot) for p in doors or lines)
                        if best is None or far < best[0]:
                            best = (far,x,z,nx,nz,room,columns)
                if best:
                    break
            if not best:
                print(f"no wall for {len(wait)} meters in {key}")
                break
            _,x,z,nx,nz,room,columns = best
            busy.append(room.buffer(.05))
            mine,wait = wait[:columns*STACK],wait[columns*STACK:]
            number += 1
            yield dict(id=f"building/{key}/meters"+(f"-{number}" if number > 1 else ""),lot=key,at=[x,z],out=[nx,nz],h=b.h,
                       columns=columns,rows=rows_of(key,b),serves=[[i,mine.count(i)] for i in sorted(set(mine))],
                       also=guests.get(key,[]) if number == 1 else [],
                       why="near the street door" if doors else "wall nearest a lane")


def main_at(p):
    """Centre of the incoming drop, just outside the ground-floor wall."""
    (x,z),(nx,nz) = p["at"],p["out"]
    return x+nx*.15,z+nz*.15


def network(m, kind, lines, taps):
    """Join every main and every tap with the shortest links. A link that crosses
    a building runs through its rooms, as the shared walls there allowed."""
    # Compare each link with the few buildings near it, not with the whole city.
    y = RUNS[kind][0]
    walls = sh.STRtree([p for b in m.buildings.values() for _,lo,hi,p in b.plates if lo <= y < hi])
    closed = RESTRICTED.buffer(0)
    sh.prepare(closed)
    loose = [("main",LineString(list(zip(r["at"][::2],r["at"][1::2])))) for r in lines]
    loose += [("tap",Point(p)) for p in taps]
    # The supply comes from the main road in the north. Start there.
    loose.sort(key=lambda g:(g[0]!="main",g[1].bounds[1]))
    joined,links = loose.pop(0)[1],[]

    def reach(geoms, target):
        """Cost and line from each shape to the target, all in one step."""
        lines = sh.shortest_line(geoms,target)
        inside = np.zeros(len(lines))
        i,j = walls.query(lines,predicate="intersects")
        np.add.at(inside,i,sh.length(sh.intersection(walls.geometries[j],lines[i])))
        # Prefer the open lane to a route through someone's home.
        cost = sh.length(lines)+2*inside
        cost[sh.intersects(closed,lines)] = math.inf
        return cost,lines

    kinds,geoms = np.array([k for k,_ in loose]),np.array([g for _,g in loose],dtype=object)
    cost,lines = np.full(len(geoms),math.inf),np.full(len(geoms),None,dtype=object)
    fresh = joined
    waiting = np.ones(len(geoms),bool)
    while waiting.any():
        # A longer link is never the best one, so do not weigh it.
        near = np.flatnonzero(waiting & (sh.distance(geoms,fresh) < np.minimum(cost,LONGEST)))
        if len(near):
            c,l = reach(geoms[near],fresh)
            better = c < cost[near]
            cost[near[better]],lines[near[better]] = c[better],l[better]
        i = int(np.argmin(np.where(waiting,cost,math.inf)))
        if not waiting[i] or math.isinf(cost[i]):
            break
        waiting[i] = False
        if lines[i].length > .01:
            links.append((kinds[i],lines[i]))
        fresh = sh.union_all([geoms[i],lines[i]])
    def inside(line):
        return any(line.intersection(walls.geometries[i]).length > .3 for i in walls.query(line,predicate="intersects"))

    # A link through a building drops under its ground floor ceiling.
    return [dict(id=f"{kind}/link/{n}",kind=kind,y=RUNS[kind][0],indoor=inside(line),at=[v for p in line.coords for v in p])
            for n,(_,line) in enumerate(links,1)],int(waiting.sum())


def junctions(links, taps):
    """Keep a tee at its branch height when a span sags or runs under a ceiling."""
    if not links:
        return
    points = [Point(p) for p in taps]
    for row in links:
        points.extend((Point(row["at"][:2]),Point(row["at"][-2:])))
    tree = sh.STRtree(points)
    for row in links:
        a = row["at"]
        span = LineString([a[:2],a[-2:]])
        cuts = sorted({span.project(points[i]) for i in tree.query(span,predicate="dwithin",distance=.001)})
        inner = [span.interpolate(d) for d in cuts if .001 < d < span.length-.001]
        if inner:
            row["at"] = a[:2]+[v for p in inner for v in (p.x,p.y)]+a[-2:]


def inlets(pipes):
    """A building with a tank has one fill pipe. Its other stacks start at the tank."""
    tanks = {p["lot"] for p in pipes if p["tank"]}
    return [p for p in pipes if p["tank"] or p["lot"] not in tanks]


def supply(m, lane, pipes, boards):
    """Each incoming supply joins a lane run. A downfeed is never a second inlet."""
    rows = list(runs(m,lane))
    for kind,taps in (("water",[tap(p) for p in inlets(pipes)]),
                      ("power",[main_at(p) for p in boards])):
        links,left = network(m,kind,[r for r in rows if r["kind"]==kind],taps)
        if left:
            print(f"{left} {kind} connections found no route outside the closed zone")
        yield from (r for r in rows if r["kind"]==kind)
        junctions(links,taps)
        yield from links


def tap(p):
    """The incoming pipe sits in front of the tank downfeed."""
    (x,z),(nx,nz) = p["at"],p["out"]
    if p["tank"]:
        return x+nz*p["side"]*.085+nx*.01, z-nx*p["side"]*.085+nz*.01
    return x+nz*p["side"]*.09-nx*.055, z-nx*p["side"]*.09-nz*.055


def downfeeds(m, pipes, hatches):
    """Follow the underside of the roof to each stack, avoiding hatch openings.

    These are fitted routes, not photographed pipe positions. Reuse the roof
    lead solver so a line cannot cut across an open court in a concave block.
    """
    tanks = {p["lot"]:tank_site(p) for p in pipes if p["tank"]}
    for p in pipes:
        key = p["lot"]
        if key not in tanks:
            continue
        (x,z),(u,v) = p["at"],p["out"]
        # Turn 60 mm inside the wall. The hatch at nb-14 leaves only a
        # narrow lip between the opening and the outer face.
        reach = OFF+.06
        target = (x+v*p["side"]*.111-u*reach,z-u*p["side"]*.111-v*reach)
        roof = m.roofs[key]
        if key in hatches:
            roof = roof.difference(hatches[key])
        path = route(roof.buffer(-.041,join_style="mitre"),tanks[key],target)
        if not path:
            raise ValueError("No downfeed clear of the roof openings for "+p["id"])
        p["downfeed"] = [value for pt in path for value in pt]


def floors(m, pipes, boards):
    """One slab outline per building, with a stair hole and a hole for each toilet."""
    toilets,risers = {},{}
    # The flat cables rise in a slot beside the wall above their meters.
    slots = {}
    for b in boards:
        (x,z),(nx,nz) = b["at"],b["out"]
        end = bank(b["columns"])/2
        slots.setdefault(b["lot"],[]).append(
            LineString([(x-nz*a-nx*.02,z+nx*a-nz*.02) for a in (end-.13,end-.03)]).buffer(.05,cap_style="square"))
    for p in pipes:
        if p["inside"]:
            risers[p["lot"]] = Point(p["at"]).buffer(.09,quad_segs=3)
        toilets.setdefault(p["lot"],[]).append(p["toilet"])
    for key,b in sorted(m.buildings.items()):
        roof = m.roofs.get(key)
        if b.kind == "estate" or roof is None or roof.is_empty or not any(k=="wall" and hi==b.h for k,_,hi,_ in b.plates):
            continue
        count,basis = storeys(key,b)
        inside = max(pieces(roof.buffer(-.12,join_style="mitre")),key=lambda p:p.area,default=None)
        if not rows_of(key,b) or inside is None:
            continue
        shaft,why = (None,"entered from next door") if b.kind == "bridge" else stair(key,b,inside,toilets.get(key,[]))
        slab = inside.difference(shaft) if shaft else inside
        slab = slab.difference(sh.union_all([Point(t).buffer(TOILET,quad_segs=3) for t in toilets.get(key,[])]))
        if key in slots:
            slab = slab.difference(sh.union_all(slots[key]))
        if key in risers:
            slab = slab.difference(risers[key])
        rail = []
        if shaft:
            c = list(shaft.exterior.coords)
            # Leave one short side open for the way in.
            i = min((k for k in range(len(c)-1) if math.dist(c[k],c[k+1]) > .6),
                    key=lambda k:math.dist(c[k],c[k+1]),default=0)
            rail = [v for p in c[i+1:-1]+c[:i+1] for v in p]
        yield dict(id=f"building/{key}/floors",lot=key,h=b.h,count=count,rows=rows_of(key,b),basis=basis,stair=why,
                   shape=max(pieces(slab),key=lambda p:p.area),
                   # Only a traced hatch opens the roof.
                   rail=rail,hatch=why.startswith("under"),shaft=shaft,toilets=toilets.get(key,[]))


def party(m):
    """Walls shared by two neighbours, up to the lower roof. faces.py leaves them out of the shell."""
    keys = [k for k in sorted(m.roofs) if k in m.buildings and m.buildings[k].h >= 5 and not m.roofs[k].is_empty]
    shapes = [m.roofs[k] for k in keys]
    for i,j in sorted(zip(*map(list,sh.STRtree(shapes).query(shapes,predicate="dwithin",distance=.02)))):
        if i >= j:
            continue
        line = shapes[i].boundary.intersection(shapes[j].boundary.buffer(.02,cap_style="flat"))
        lines = [g for g in sh.get_parts(line) if g.geom_type == "LineString"]
        merged = sh.get_parts(sh.line_merge(sh.union_all(lines))) if lines else []
        for n,part in enumerate((g.simplify(.01) for g in merged if g.length > .3),1):
            over = "bridge" in (m.buildings[keys[i]].kind,m.buildings[keys[j]].kind)
            yield dict(id=f"building/{keys[i]}/party/{keys[j]}-{n}",y=SOFFIT if over else 0,h=min(m.buildings[keys[i]].h,m.buildings[keys[j]].h),
                       at=[v for p in part.coords for v in p])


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
    if b.kind in ("two views","street elevation") and reviewed(key):
        walls = enclosures(b)
        if hole.intersects(walls):
            # Keep an estimated shaft and its lid out of rooms traced in photographs.
            space = inside.difference(walls).difference(wet)
            if not space.is_empty:
                x,z = sh.maximum_inscribed_circle(space,tolerance=.02).coords[0]
                hole = sh.box(x-.5,z-.9,x+.5,z+.9).intersection(space)
    if hole.is_empty or hole.area < .8 or hole.area > .4*inside.area:
        return None,"none fits"
    return max(pieces(hole),key=lambda p:p.area),"estimated"
