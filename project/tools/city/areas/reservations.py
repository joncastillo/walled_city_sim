"""Read placement limits and obstacles from the game tables in local metres."""
from functools import lru_cache
import math

import shapely as sh
from shapely.geometry import LineString, Point, Polygon, box

from areas import boundary as fit
from areas.stages import digest
from inventory import by_lot, data, local, outskirts
from roof_clearance import footprint, tank
from window_units import pairs, reserve, envelope, openings, toilet_space
from window_drying import clearance as drying_clearance
from balcony_doors import reserve as balcony_access


def shape(rings):
    return Polygon(pairs(rings[0]),[pairs(r) for r in rings[1:]])


def levels(r):
    return [.03]+[2.45+(r["h"]-3.25)/r["rows"]*i for i in range(r["rows"])]


def slab(lot,level):
    floors = by_lot()[lot].get("floors",[])
    if len(floors)!=1 or type(level) is not int or not 0<=level<=floors[0]["rows"]:
        raise ValueError("Select a level with a drawn slab")
    row = floors[0]
    if not level and lot.startswith("over-"):
        raise ValueError("There is a lane below this floor")
    y = levels(row)+[row["h"]]
    return shape(row["shape"]),y[level],y[level+1]-.12


def area_limit(scope,request):
    """The host sets the outer limit. A request may narrow the floor area."""
    kind = scope["kind"]
    lot = scope.get("lot")
    if kind=="wall":
        x,z,u,v,lo,hi = scope["face"]
        return fit.wall_face((x,z),(u,v),lo,hi,request.get("depth",.25))
    if kind=="room":
        return scope["layout"]["limit"]
    if kind=="building":
        p,lo,hi = slab(lot,request["floor"])
    elif kind=="roof":
        deck, = by_lot()[lot]["decks"]
        p = sh.union_all([shape(r) for r in deck["polygons"]])
        lo,hi = deck["y"],deck["y"]+request["height"]
    elif kind=="alley":
        seg = LineString(pairs(scope["segment"]))
        region = seg.buffer(2.25,cap_style="flat")
        tiles = [shape(g) for r in data("ground") if
                 region.intersects(box(12*r["x"]-1,12*r["z"]-1,12*r["x"]+13,12*r["z"]+13))
                 for g in r["shapes"]]
        p = sh.union_all(tiles).intersection(region)
        lo,hi = 0,request["height"]
        for r in data("covers"):
            if p.intersects(shape(r["shape"])):
                hi = min(hi,r["y"]-.05)
    elif kind=="surrounding":
        row = dict(outskirts())[scope["area"]]
        p = Polygon([local(*pair) for pair in pairs(row["path"])])
        lo,hi = 0,request["height"]
    else:
        raise ValueError("Choose a registered placement area")
    if "outline" in request:
        part = fit.polygon(request["outline"])
        if not p.buffer(fit.EPS).covers(part):
            raise ValueError("The requested boundary crosses a hole or a site edge")
        p = part
    return fit.volume(scope["area"],p,lo,hi)


def windows(k,pieces):
    """The opening and the space needed to swing or reach it on either side."""
    if not pieces.get("floors"):
        return
    floor = pieces["floors"][0]
    added = next((r["top"] for r in pieces.get("finishes",[])),[])
    for shell in pieces.get("walls",[]):
        if shell["kind"]!="wall":
            continue
        for side in shell["side"]:
            key = "building/"+k+"/opening/"+digest(side)[:12]
            for level,bay,p,bottom,top in openings(side,floor,added):
                yield key+f"/{level}/{bay}",p,bottom,top


def fixtures(k,pieces):
    for shell in pieces.get("walls",[]):
        if shell["kind"] not in ("wall","enclosure","estate","cover","parapet"):
            continue
        for side in shell["side"]:
            x,z,u,v,lo,hi = side
            if hi-lo<.001 or math.hypot(u-x,v-z)<.001:
                continue
            face = fit.wall_face((x,z),(u,v),lo,hi,.12,-1)
            yield "building/"+k+"/fixed-wall/"+digest(side)[:12],fit.polygon(face["outline"]),lo,hi
    for r in pieces.get("window-drying",[]):
        yield r["id"],*drying_clearance(r)
    for r in pieces.get("window-units",[]):
        yield r["id"],reserve(r),r["y"]-.61,r["y"]+.3
    for r in pieces.get("pipes",[]):
        x,z = r["at"]
        u,v = r["out"]
        key = r["id"]
        yield key,Point(x,z).buffer(.24,quad_segs=4),-.2,r["h"]+1.04
        if r["tank"]:
            yield key.replace("soil-","tank-"),tank(r),r["h"],r["h"]+1.55
        for i,y in enumerate(levels(r)):
            yield key+f"/supply/{i}",envelope(r["at"],r["out"],-.19,.19,.47,.03),y+.45,y+.8
            if i:
                yield key.replace("soil-","toilet-")+f"/floor-{i}",toilet_space(r),y-.48,y+1
    for r in pieces.get("meters",[]):
        half = (.46+.17*r["columns"])/2
        for i,y in enumerate(levels(r)):
            yield r["id"]+f"/clear/{i}",envelope(r["at"],r["out"],-half,half,.75,.24),y,y+2.9 if not i else y+2
    for r in pieces.get("doors",[]):
        x,z,u,v,w,d,h = r["at"]
        yield "building/"+k+"/walls/"+r["id"],envelope((x,z),(v,-u),-w/2-.12,w/2+.12,w+d,.65),0,h+.05
    for r in pieces.get("floors",[]):
        if len(r["rail"])>3:
            p = LineString(pairs(r["rail"])).buffer(.09)
            for i,y in enumerate(levels(r)[1:],1):
                yield r["id"]+f"/guard/{i}",p,y,y+1
    fitted = {r["balcony"] for r in pieces.get("balcony-doors",[])}
    for r in pieces.get("balcony-doors",[]):
        foot = r["y"]-r["size"][1]/2
        yield r["id"],balcony_access(r),foot,foot+r["size"][1]
    for r in pieces.get("balconies",[]):
        # Balcony indices start at the first upper slab. This list also has the street at zero.
        line = LineString(pairs(r["at"]))
        x,z,u,v = r["at"]
        out = ((v-z)/line.length,(x-u)/line.length)
        for i in r["levels"]:
            key = r["id"]+"-"+str(i)
            y = levels(r)[i+1]
            if key in fitted:
                # The folded cover projects beyond the cage and rises at the wall.
                reach = envelope((x,z),out,-.025,line.length+.025,.02,.80)
                yield key,reach,y,y+(1.07 if i in r["open"] else 2.515)
            else:
                yield key,line.buffer(.78),y,y+2.36
    for r in pieces.get("leads",[]):
        path = list(zip(r["at"][::3],r["at"][1::3],r["at"][2::3],strict=True))
        for i,((x,y,z),(a,b,c)) in enumerate(zip(path,path[1:])):
            yield r["id"]+f"/{i}",LineString([(x,z),(a,c)]).buffer(.07),min(y,b)-.07,max(y,b)+.07
    for r in pieces.get("roof-life",[]):
        if r["kind"]!="weeds":
            yield r["id"],footprint(r),r["y"],r["y"]+r.get("rise",2.2)
    for r in pieces.get("aerials",[]):
        x,z = r["at"]
        u,v = r["lean"]
        yield r["id"],LineString([(x,z),(x+u,z+v)]).buffer(.165),r["y"],r["y"]+r["h"]+.2
    for r in pieces.get("links",[]):
        yield r["id"],LineString(pairs(r["at"])).buffer(.46),min(r["y"])-.12,max(r["y"])+2.15
    yield from windows(k,pieces)


@lru_cache(None)
def street():
    items = []
    for r in data("runs"):
        p = LineString(pairs(r["at"])).buffer(.21,quad_segs=3)
        lo = (2.17 if r["kind"]=="water" else 2.26) if r["indoor"] else r["y"]-.14
        items.append((r["id"],p,lo-.05,r["y"]+.10))
    for r in data("drains"):
        items.append((r["id"],shape(r["shape"]),-.5,.12))
    for r in data("paths"):
        items.append(("walk/"+r["id"],LineString(pairs(r["at"])).buffer(.27),-.04,2.11))
    return items


@lru_cache(None)
def nearby_lots():
    boxes = {}
    for k,pieces in by_lot().items():
        points = [p for r in pieces.get("walls",[]) for f in r["side"] for p in (f[:2],f[2:4])]
        if points:
            boxes[k] = sh.MultiPoint(points).envelope.buffer(2)
    return boxes


@lru_cache(maxsize=32)
def permanent(lot):
    return list(fixtures(lot,by_lot()[lot]))


def reserved(limit):
    p,low,high = fit.solid(limit)
    rows = {}
    def take(items):
        for name,part,lo,hi in items:
            if name not in rows and min(high,hi)>max(low,lo) and p.intersects(part):
                rows[name] = fit.volume(name,part,lo,hi)
    if low<4:
        take(street())
    for k,extent in nearby_lots().items():
        if p.intersects(extent):
            take(permanent(k))
    return [rows[k] for k in sorted(rows)]
