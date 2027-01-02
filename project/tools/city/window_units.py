"""Fit inferred window units to drawn openings near Yi Hok. Depth and households are provisional."""
import hashlib
import json
import math
from collections import defaultdict

from shapely.geometry import LineString, Point, Polygon

from facade_clearance import columns, panels
from window_holes import FIRST, SIZE

# The four paintings in materials/facades, top row first. X is the box centre on a 337-pixel guide.
# These are registration marks on reconstruction artwork. They do not identify historical flats.
GUIDE = (
    [(),(111,),(111,282),(50,198),(111,),(187,),(282,)],
    [(),(195,),(),(27,196),(111,),(26,111,282),(27,111,)],
    [(),(24,196),(24,111,282),(111,282),(24,196),(196,),(26,)],
    [(),(28,282),(196,),(196,),(),(111,279),(27,190,282)],
)
PILOT = {"yi-hok","back-30","back-4","yi-hok-west-40"}
TABLES = ("walls","floors","pipes","balconies","finishes","leads","crossings")
WIDTH,HEIGHT,OUTSIDE,INSIDE = .67,.47,.48,.18
# Measured from the opening in facade.ts. Leave space for the tray under the box.
RAIL,JAMB,TRAY = .036,.038,.04
SEAT = RAIL+TRAY+.009
EDGE = JAMB+WIDTH/2+.029+.004


def seed(name):
    n = 17
    for char in name:
        n = (n*37+ord(char))%4
    return n


def pairs(xz):
    return list(zip(xz[::2],xz[1::2],strict=True))


def envelope(at,out,left,right,inside,outside):
    x,z = at
    nx,nz = out
    return Polygon([(x+nx*o-nz*u,z+nz*o+nx*u) for u,o in
                    ((left,-inside),(left,outside),(right,outside),(right,-inside))])


def reserve(row,access=True):
    width,_,outside,inside = row["size"]
    w = width/2
    return envelope(row["at"],row["out"],-w-.05,w+.05,inside+(.46 if access else .05),outside+.1)


def keepout(data,lot):
    for r in data["pipes"]:
        if r["lot"]==lot:
            yield Point(r["at"]).buffer(.49)
    for r in data["balconies"]:
        if r["lot"]==lot:
            yield LineString(pairs(r["at"])).buffer(.78)
    for r in data["leads"]:
        if r["lot"]==lot:
            yield LineString(zip(r["at"][::3],r["at"][2::3])).buffer(.09)
    for r in data["crossings"]:
        if r["id"].startswith("building/"+lot+"/") or r["id"].endswith("-"+lot):
            yield LineString(pairs(r["at"])).buffer(.58)


def candidates(data,wall,floor,extra):
    lot = wall["id"]
    h = floor["h"]
    for ax,az,bx,bz,base,top,*_ in wall["side"]:
        length = math.hypot(ax-bx,az-bz)
        if top!=h or base>3.25 or length<1.75:
            continue
        count = columns(length)
        pitch = length/count
        left = 4*FIRST[0]*pitch+EDGE
        right = 4*(FIRST[0]+SIZE[0])*pitch-EDGE
        if right<left:
            continue
        nx,nz = (bz-az)/length,(ax-bx)/length
        face = hashlib.sha256(json.dumps([ax,az,bx,bz]).encode()).hexdigest()[:8]
        for i,tile,new,bottom,ceiling in panels(floor,extra):
            if bottom+SEAT+HEIGHT+.024+RAIL>ceiling:
                continue
            paint = (seed(lot)+int(new))%4
            for j in range(count):
                for pixel in GUIDE[paint][tile]:
                    part = pixel*4/337
                    if int(part)!=j%4:
                        continue
                    u = pitch*j+max(left,min(right,pitch*(part%1)))
                    at = [round(ax-u*nz,4),round(az+u*nx,4)]
                    yield dict(id=f"building/{lot}/walls/window-ac-{face}-{i+1}-{j+1}",lot=lot,floor=i+1,
                               at=at,y=round(bottom+SEAT+HEIGHT/2,4),out=[round(nx,6),round(nz,6)],
                               size=[WIDTH,HEIGHT,OUTSIDE,INSIDE],paint=paint,tile=tile,bay=j+1,basis="inferred")


def units(data):
    floors = {r["lot"]:r for r in data["floors"]}
    extra = {r["lot"]:r["top"] for r in data["finishes"]}
    built = {k:Polygon(pairs(v["shape"][0]),[pairs(p) for p in v["shape"][1:]]) for k,v in floors.items()}
    for lot in sorted(PILOT):
        blocks = list(keepout(data,lot))
        inner = built[lot].buffer(.04)
        others = [p for k,p in built.items() if k!=lot and p.distance(inner)<1]
        seen = defaultdict(list)
        for wall in data["walls"]:
            if wall["kind"]!="wall" or wall["id"]!=lot:
                continue
            for row in candidates(data,wall,floors[lot],extra.get(lot,())):
                rect = reserve(row)
                if any(rect.intersects(block) for block in blocks+others+seen[row["floor"]]):
                    continue
                if not inner.covers(envelope(row["at"],row["out"],-.36,.36,.62,-.12)):
                    continue
                if inner.intersects(envelope(row["at"],row["out"],-.36,.36,-.14,.58)):
                    continue
                seen[row["floor"]].append(rect)
                yield row
