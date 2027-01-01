"""Place what people built and left on the roofs: stair heads, raised slabs, huts, washing, castoffs and weeds.

Photographs of children on the roofs (City of Darkness, pp. 202-207) show concrete boxes from knee to waist
height, flat hatches left open, tin huts, washing lines, heaps of boards and weeds along the walls. Which roof
had which is not recorded. Every place and size here is an estimate from a fixed random seed for each lot.
"""
import math
import random

import shapely as sh
from shapely import affinity
from shapely.geometry import LineString, Point, box

from fit import RESTRICTED
from roof_clearance import enclosures, reviewed, tank_site
from rooftops import edges, hatch_shapes, lots

CLOSED = RESTRICTED.buffer(1)
SHARE = .4            # most of a roof that may be built on, so there is room to walk
CLOTHES = 7           # colours in ground/city/roof-life.ts
RISES = [.4,.5,.6,.85,1.05]


def ways(crossings, pipes):
    """Ground to keep clear: both ends of each crossing, and the water tanks."""
    lines = [LineString([r["at"][:2],r["at"][2:]]).buffer(.6) for r in crossings]
    tanks = [Point(tank_site(r)).buffer(.8) for r in pipes if r["tank"]]
    return sh.union_all(lines+tanks)


def stair_head(key, roof, shaft, clear, dice):
    """A raised concrete box with a hole over the stairs."""
    x0,z0,x1,z1 = shaft.bounds
    x,z = (x0+x1)/2,(z0+z1)/2
    w,d = min(x1-x0,1.1 if x1-x0 < z1-z0 else 1.9)/2,min(z1-z0,1.9 if x1-x0 < z1-z0 else 1.1)/2
    hole = box(x-w,z-d,x+w,z+d)
    if min(w,d) < .33 or not shaft.buffer(.01).covers(hole):
        return None
    for most in (.9,.5,.2):
        rim = [dice.uniform(.16,most) for _ in range(4)]
        shape = box(x-w-rim[0],z-d-rim[1],x+w+rim[2],z+d+rim[3])
        if roof.buffer(-.05).covers(shape) and not shape.intersects(clear):
            return dict(id=f"building/{key}/roof/stair-head",lot=key,kind="head",at=list(shape.bounds),hole=list(hole.bounds),
                        rise=dice.choice(RISES),open=dice.random() < .65)
    return None


def grain(roof):
    """Direction of the longest edge. Things on a roof line up with its walls."""
    return max(((run,ux,uz) for *_,ux,uz,run in edges(roof)),default=(0,1,0))[1:]


def put(room, wide, deep, turn, dice, tries=60):
    x0,z0,x1,z1 = room.bounds
    for _ in range(tries):
        x,z = dice.uniform(x0,x1),dice.uniform(z0,z1)
        shape = affinity.rotate(box(x-wide/2,z-deep/2,x+wide/2,z+deep/2),turn,use_radians=True,origin=(x,z))
        if room.covers(shape):
            return x,z,shape
    return None


def life(m, slabs, crossings, pipes):
    clear = sh.union_all([ways(crossings,pipes),CLOSED])
    shafts = {f["lot"]:f["shaft"] for f in slabs if f["shaft"] is not None and not f["hatch"]}
    for key,b,roof,_ in lots(m):
        dice = random.Random("life "+key)
        # Only what lies near this roof matters to it.
        near = sh.union_all([sh.clip_by_rect(clear,*roof.buffer(1).bounds),hatch_shapes(key)])
        if b.kind in ("street elevation","two views") and reviewed(key):
            near = near.union(enclosures(b).buffer(.06))
        free = roof.buffer(-.3).difference(near)
        head = stair_head(key,roof,shafts[key],near,dice) if key in shafts else None
        if head:
            yield dict(head,y=b.h)
            free = free.difference(box(*head["at"]).buffer(.5))
        ux,uz = grain(roof)
        turn,left = math.atan2(uz,ux),SHARE*roof.area
        wanted = [("raised",.55,14,lambda:(dice.uniform(1.3,2.8),dice.uniform(1,2))),
                  ("raised",.5,45,lambda:(dice.uniform(1.6,3.4),dice.uniform(1.2,2.4))),
                  ("hut",.42,38,lambda:(dice.uniform(1.9,3),dice.uniform(1.7,2.4))),
                  ("washing",.55,22,lambda:(dice.uniform(2.6,4.4),.7)),
                  ("castoffs",.6,16,lambda:(dice.uniform(1,2.4),dice.uniform(.8,1.5))),
                  ("castoffs",.5,60,lambda:(dice.uniform(1.4,3),dice.uniform(1,1.8)))]
        count = {}
        for kind,chance,least,size in wanted:
            if roof.area < least or free.is_empty or dice.random() > chance:
                continue
            wide,deep = size()
            angle = turn+(math.pi/2 if dice.random() < .5 else 0)
            found = wide*deep < left and put(free,wide,deep,angle,dice)
            if not found:
                continue
            x,z,shape = found
            left -= wide*deep
            free = free.difference(shape.buffer(.55))
            count[kind] = n = count.get(kind,0)+1
            row = dict(id=f"building/{key}/roof/{kind}-{n}",lot=key,kind=kind,y=b.h,at=[x,z],turn=angle,size=[wide,deep])
            if kind == "raised":
                row["rise"] = dice.choice(RISES)
            if kind == "hut":
                row["rise"] = dice.uniform(1.95,2.3)
            if kind == "washing":
                row["cloths"] = cloths(wide,dice)
            yield row
        plants = weeds(roof,free,dice) if dice.random() < .6 else []
        if plants:
            yield dict(id=f"building/{key}/roof/weeds",lot=key,kind="weeds",y=b.h,at=plants)


def cloths(wide, dice):
    """Place, width, length and colour of each thing on the line."""
    out,x = [],.25
    while True:
        w = dice.uniform(.35,.95)
        if x+w > wide-.2:
            return out
        if dice.random() < .85:
            out += [x,w,dice.uniform(.45,1.15),dice.randrange(CLOTHES)]
        x += w+dice.uniform(.05,.25)


def weeds(roof, free, dice):
    """Dirt gathers at the foot of the edge wall, and weeds root in it."""
    out = []
    for ax,az,ux,uz,run in edges(roof):
        t = dice.uniform(.4,4)
        while t < run-.3:
            for _ in range(dice.randrange(1,4)):
                x,z = ax+ux*(t+dice.gauss(0,.3))-uz*dice.uniform(.32,.6),az+uz*t+ux*dice.uniform(.32,.6)
                if free.covers(Point(x,z)):
                    out += [x,z,dice.uniform(.14,.38)]
            t += dice.expovariate(.3)+.6
    return out


def taken(rows):
    """Floor used on each roof, so no aerial stands in a hut or on a hatch."""
    out = {}
    for r in rows:
        if r["kind"] == "weeds":
            continue
        if r["kind"] == "head":
            shape = box(*r["at"])
        else:
            (x,z),(w,d) = r["at"],r["size"]
            shape = affinity.rotate(box(x-w/2,z-d/2,x+w/2,z+d/2),r["turn"],use_radians=True,origin=(x,z))
        out.setdefault(r["lot"],[]).append(shape.buffer(.15))
    return {k:sh.union_all(v) for k,v in out.items()}
