"""Fit the proposed aerial bases and lead runs around the occupied roof, offline."""
from collections import defaultdict
from heapq import heappop, heappush
import math

import shapely as sh
from shapely.geometry import LineString, Point

from fit import RESTRICTED
from roof_clearance import RADIUS, WIDTH, deck_space, inventory, landing, reviewed, tank_site


def keep_clear(m,life,ways,pipes):
    """A lead can pass under a high pipe. A pole and its stays need the entire footprint."""
    items,links = inventory(m,life,ways,pipes)
    solids,stands = defaultdict(list),defaultdict(list)
    for k,rows in items.items():
        for _,kind,s in rows:
            if kind=="tank":
                stands[k].append(s.buffer(.12))
                continue
            # The hut roof projects past the walls.
            stands[k].append(s.buffer(.24 if kind=="hut" else .15,join_style="mitre"))
            solids[k].append(s)
    for r in pipes:
        if r["tank"] and reviewed(r["lot"]):
            cx,cz = tank_site(r)
            u,v = r["out"]
            solids[r["lot"]].append(sh.Polygon([(cx+(a*u-b*v)*.5,cz+(a*v+b*u)*.5)
                                                for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]))
    for r in life:
        if r["kind"]=="hut" and reviewed(r["lot"]):
            apron = landing(r,r.get("opening",0))[1]
            stands[r["lot"]].append(apron.buffer(.12))
            solids[r["lot"]].append(apron)
    for k,paths in links.items():
        stands[k].extend(path.buffer(WIDTH[kind]+.08) for _,kind,path in paths)
    return stands,solids


def free_area(roof,solids):
    # A small overlap with the coping lets the cable go over the edge.
    blocks = sh.union_all([p.buffer(.055,join_style="mitre") for p in solids])
    return roof.buffer(.022,join_style="mitre").difference(blocks)


def fitting_heights(m,life,ways,pipes):
    heights = {r["id"]:r.get("rise",2.28 if r["kind"]=="washing" else .5) for r in life}
    items,_ = inventory(m,life,ways,pipes)
    for k,rows in items.items():
        fittings = []
        for key,kind,p in rows:
            top = heights.get(key,1.2)
            if kind=="enclosure":
                top = max(y-base for part,base,y,shape in m.buildings[k].plates if part=="enclosure" and shape.equals(p))
            if kind=="hut":
                p = p.buffer(.19,join_style="mitre")
                top += .25
            fittings.append((p,top))
        yield k,fittings


def pole_height(p,point,parts,pad=0):
    """Leave room for both stays, the bent mast and the lowest set of horizontal rods."""
    x,z = point
    lx,lz = p["lean"]
    bend = p["bend"]
    knee = (x+.35*lx+bend,z+.35*lz-.6*bend)
    top = Point(x+lx,z+lz)
    line = LineString([point,knee,top])
    stays = [LineString([knee,(x+.42*math.cos(a),z+.42*math.sin(a))])
             for a in (p["turn"]+1.9,p["turn"]+4.2)]
    height = p["h"]
    for fixture,rise in parts:
        if fixture.distance(top)<.98+pad:
            height = max(height,rise+.18+(p["heads"]-1)*.7)
        if line.distance(fixture)<.04+pad or any(s.distance(fixture)<.03+pad for s in stays):
            return None
    return height


def route(room,a,b):
    """A shortest path round corners in one connected part of the deck."""
    if not room.covers(Point(a)) or not room.covers(Point(b)):
        return
    if room.covers(LineString([a,b])):
        return [a,b]
    for polygon in sh.get_parts(room):
        if polygon.geom_type=="Polygon" and polygon.covers(Point(a)) and polygon.covers(Point(b)):
            break
    else:
        return
    points = [b]+list(dict.fromkeys(map(tuple,sh.get_coordinates(polygon))))
    pending = [(math.dist(a,b),0,a)]
    best = {a:0}
    back = {}
    sh.prepare(polygon)
    while pending:
        _,cost,p = heappop(pending)
        if cost>best[p]:
            continue
        if p==b:
            path = [b]
            while path[-1]!=a:
                path.append(back[path[-1]])
            return path[::-1]
        for q in points:
            step = cost+math.dist(p,q)
            if step<best.get(q,math.inf) and polygon.covers(LineString([p,q])):
                best[q] = step
                back[q] = p
                heappush(pending,(step+math.dist(q,b),step,q))


def candidate_points(at,room,neighbours):
    def clear(p,gap):
        return room.covers(Point(p)) and all(math.dist(p,s)>gap for s in neighbours)
    if clear(at,1.1):
        yield at
    # The second pass can use a tighter group but the .42 m stay anchors
    # must fit between neighbouring bases.
    for divisions,steps,gap in [(16,32,1.1),(48,68,.86)]:
        for j in range(1,steps):
            for n in range(divisions):
                angle = 2*n*math.pi/divisions
                p = (at[0]+.23*j*math.cos(angle),at[1]+.23*j*math.sin(angle))
                if clear(p,gap):
                    yield p


def corner_choices(r):
    """Keep the facade drop and its destination. Move the rim attachment only along its wall."""
    _,_,_,x,y,z,u,v,w = r["at"][:9]
    yield (x,z),[]
    length = math.dist((x,z),(u,w))
    for i in range(1,13):
        for t in (i*.26,-i*.26):
            dx,dz = (w-z)*t/length,(x-u)*t/length
            yield (x+dx,z+dz),[u+dx,v,w+dz]


def over_wall(at,rim,deck,building,y,high):
    """A room can span the whole frontage. Follow its back, top and front."""
    span = LineString([at,rim])
    for kind,_,top,wall in building.plates:
        if kind!="enclosure" or top<=max(y,high) or not span.intersects(wall):
            continue
        across = span.intersection(wall.buffer(.08,join_style="mitre"))
        if across.geom_type!="LineString" or across.length<.1:
            continue
        entry,exit = across.coords[0],across.coords[-1]
        before,after = route(deck,at,entry),route(deck,exit,rim)
        if before and after:
            low = [v for x,z in before for v in (x,y,z)]
            cap = [v for x,z in (entry,exit) for v in (x,top+.04,z)]
            return low+cap+[v for x,z in after for v in (x,high,z)]


def fit_lead(at,lead,deck,roof,blocks,building):
    _,y,_,x,high,z,u,_,w = lead["at"][:9]
    for rim,extra in corner_choices(lead):
        if extra:
            out = (extra[0],extra[2])
            over = LineString([rim,out])
            if roof.intersects(LineString([out,(u,w)])) or roof.boundary.distance(Point(rim))>.13:
                continue
            if not blocks.is_empty and over.distance(blocks)<.03:
                continue
        points = route(deck,at,rim)
        if points:
            lead["at"] = [v for a,b in points[:-1] for v in (a,y,b)]+[rim[0],high,rim[1],*extra]+lead["at"][6:]
            if len(points)>2:
                lead["rim"] = len(points)-1
            return True
    over = over_wall(at,(x,z),deck,building,y,high)
    if over:
        lead["rim"] = len(over)//3-1
        lead["at"] = over+lead["at"][6:]
        return True
    return False


def move_aerials(m,life,ways,pipes,poles,leads):
    stands,solids = keep_clear(m,life,ways,pipes)
    fittings = dict(fitting_heights(m,life,ways,pipes))
    items,links = inventory(m,life,ways,pipes)
    wires = {r["id"].replace("/aerial-lead/","/roof/aerial-"):r for r in leads}
    groups = defaultdict(list)
    for one in poles:
        if reviewed(one["lot"]):
            groups[one["lot"]].append(one)
    for k,rows in groups.items():
        roof = m.roofs[k]
        safe = roof.buffer(-.449).difference(sh.union_all(stands[k])).difference(RESTRICTED.buffer(1))
        deck = free_area(roof,solids[k])
        blocks = sh.union_all(solids[k])
        sh.prepare(safe)
        sh.prepare(deck)
        occupied = deck_space(roof,items[k])
        parts = sum(g.area>.01 for g in sh.get_parts(occupied))
        for r in rows:
            others = [p["at"] for p in rows if p is not r]
            lead = wires.get(r["id"])
            for point in candidate_points(tuple(r["at"]),safe,others):
                # Leave a millimetre for rounded positions, rise and pole angle in the tables.
                height = pole_height(r,point,fittings.get(k,()),.001)
                if height is None:
                    continue
                # Do not split an existing route into two parts with the new post.
                room = occupied.difference(Point(point).buffer(RADIUS+.025))
                if len(items[k])+len(links[k])>1 and sum(g.area>.01 for g in sh.get_parts(room))>parts:
                    continue
                if not lead or fit_lead(point,lead,deck,roof,blocks,m.buildings[k]):
                    r["at"] = list(point)
                    r["h"] = height
                    break
            else:
                raise ValueError("No room for "+r["id"])
