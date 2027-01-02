"""Fit inferred window units to drawn openings near Yi Hok. Depth and households are provisional."""
import hashlib
import json
import math
from collections import defaultdict

from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

from facade_clearance import DATA, columns, panels
from window_holes import FIRST, SIZE

# The four paintings in materials/facades, top row first. X is the box centre on a 337-pixel guide.
# These are registration marks on reconstruction artwork. They do not identify historical flats.
# The game also uses these marks to remove the painted boxes and their shadows.
GUIDE = [guide["cases"] for guide in json.loads((DATA.parent/"window-guide.json").read_text("ascii"))]
LAUNDRY = json.loads((DATA.parent/"drying-guide.json").read_text("ascii"))
PILOT = {"yi-hok","back-30","back-4","yi-hok-west-40"}
TABLES = ("walls","floors","pipes","balconies","finishes","leads","crossings","meters")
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


def openings(side,floor,added):
    """Reserve room to reach or swing each painted sash on either side."""
    x,z,u,v,lo,hi = side
    length = math.hypot(u-x,v-z)
    if hi<5 or length<1.75:
        return
    count = columns(length)
    axis = ((v-z)/length,(x-u)/length)
    if hi!=floor["h"]:
        floor = dict(floor,h=hi,rows=max(1,math.floor(.5+(hi-3.25)/2.74)))
        added = []
    for i,_,_,bottom,top in panels(floor,added):
        if top<lo:
            continue
        for j in range(count):
            left,right = ((j+f)*length/count for f in (4*FIRST[0],4*(FIRST[0]+SIZE[0])))
            yield i+1,j+1,envelope((x,z),axis,left,right,.36,.36),bottom-.03,top+.09


def toilet_space(r):
    x,z = r["at"]
    u,v = r["out"]
    centre = (x-.705*u-.30*v*r["side"],z-.705*v+.30*u*r["side"])
    return envelope(centre,r["out"],-.38,.38,.67,.39)


def guide_drop(data):
    """Clip the west block's loose drop to the jamb beside the replacement units.

    Keep the aerial, roof crossing and destination. Dogleg over the solid
    band above 7/F and return under 6/F to the original 5/F window.
    """
    lot = "yi-hok-west-40"
    row = next(r for r in data["leads"] if r["id"]=="building/"+lot+"/aerial-lead/9")
    side = next(s for w in data["walls"] if w["id"]==lot and w["kind"]=="wall"
                for s in w["side"] if face_id(s)=="d1e245e7" and s[5]>20)
    x,z,u,v = side[:4]
    length = math.hypot(u-x,v-z)
    nx,nz = (v-z)/length,(x-u)/length
    floor = next(f for f in data["floors"] if f["lot"]==lot)
    added = next((r["top"] for r in data["finishes"] if r["lot"]==lot),[])
    panes = {i+1:(a,b) for i,_,_,a,b in panels(floor,added)}
    top = (panes[7][1]+panes[8][0])/2
    foot = (panes[5][1]+panes[6][0])/2
    path = list(zip(row["at"][::3],row["at"][1::3],row["at"][2::3],strict=True))
    above = [p for p in path if p[1]>top+.2]
    below = [p for p in path if p[1]<foot-.2]
    if not above or not below or math.dist((below[0][0],below[0][2]),(x,z))>length:
        raise ValueError("Review the west wall drop")
    def clip(y,offset):
        return round(x-nz*offset+nx*.07,4),round(y,4),round(z+nx*offset+nz*.07,4)
    jamb = 4*FIRST[0]*length/columns(length)-.055
    route = [clip(top+.11,jamb+.17),clip(top,jamb),clip(foot,jamb),clip(foot-.1,jamb+.14)]
    row["at"] = [a for p in above+route+below for a in p]


def keepout(data,lot,y=None):
    for r in data["pipes"]:
        if r["lot"]==lot:
            yield Point(r["at"]).buffer(.49)
    for r in data["balconies"]:
        if r["lot"]==lot:
            # A corrected balcony releases no new painted appliances at the old position.
            yield LineString(pairs(r.get("guideAt",r["at"]))).buffer(.78)
            if "guideAt" in r:
                yield LineString(pairs(r["at"])).buffer(.78,cap_style="flat")
    for r in data["leads"]:
        if r["lot"]!=lot:
            continue
        path = list(zip(r["at"][::3],r["at"][1::3],r["at"][2::3],strict=True))
        for (x,a,z),(u,b,v) in zip(path,path[1:]):
            if y is None or min(a,b)<y+.41 and max(a,b)>y-.72:
                yield LineString([(x,z),(u,v)]).buffer(.09)
    for r in data["crossings"]:
        if r["id"].startswith("building/"+lot+"/") or r["id"].endswith("-"+lot):
            yield LineString(pairs(r["at"])).buffer(.58)


def face_id(side):
    return hashlib.sha256(json.dumps(side[:4]).encode()).hexdigest()[:8]


def neighbours(data,floors,finishes,sides):
    """A narrow slot may lack a floor polygon and still have a facing wall."""
    for r in data["pipes"]:
        yield None,toilet_space(r),2.45,r["h"]
    for r in data["meters"]:
        half = (.46+.17*r["columns"])/2
        yield None,envelope(r["at"],r["out"],-half,half,.75,.24),0,r["h"]
    tree = STRtree([LineString(pairs(s[:4])) for s in sides])
    for wall in data["walls"]:
        lot = wall["id"]
        for side in wall["side"]:
            x,z,u,v,lo,hi = side
            length = math.hypot(u-x,v-z)
            if length<.001 or hi<=lo:
                continue
            line = LineString([(x,z),(u,v)])
            if not tree.query(line,predicate="dwithin",distance=2).size:
                continue
            owner = lot,face_id(side)
            if wall["kind"]=="wall" and lot in floors:
                for _,_,p,a,b in openings(side,floors[lot],finishes.get(lot,())):
                    yield owner,p,a,b
            axis = ((v-z)/length,(x-u)/length)
            yield owner,envelope((x,z),axis,0,length,.12,0),lo,hi


def candidates(wall,floor,extra):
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
        face = face_id([ax,az,bx,bz])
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
                    yield (lot,face),dict(id=f"building/{lot}/walls/window-ac-{face}-{i+1}-{j+1}",lot=lot,floor=i+1,
                               at=at,y=round(bottom+SEAT+HEIGHT/2,4),out=[round(nx,6),round(nz,6)],
                               size=[WIDTH,HEIGHT,OUTSIDE,INSIDE],paint=paint,tile=tile,bay=j+1,basis="inferred")


def alternatives(row,sides,home):
    """Try a lateral shift, then clear bays on this storey. Retain the object and circuit IDs."""
    choices = []
    for key,side in sides.items():
        if key[0]!=row["lot"]:
            continue
        x,z,u,v = side[:4]
        length = math.hypot(u-x,v-z)
        if length<1.75 or side[4]>3.25:
            continue
        n = columns(length)
        pitch = length/n
        left = 4*FIRST[0]*pitch+EDGE
        right = 4*(FIRST[0]+SIZE[0])*pitch-EDGE
        if right<left:
            continue
        nx,nz = (v-z)/length,(x-u)/length
        for j in range(n):
            origin = key==home and row["bay"]==j+1
            if not origin and [row["tile"],j%4] in LAUNDRY[row["paint"]]:
                continue
            for i in range(17):
                s = pitch*j+left+(right-left)*i/16
                at = [round(x-s*nz,4),round(z+s*nx,4)]
                distance = math.dist(at,row["at"])
                choices.append(((not origin,key!=home,distance),key,at,[round(nx,6),round(nz,6)],j+1))
    for _,key,at,out,bay in sorted(choices):
        other = dict(row,at=at,bay=bay,out=out,guideAt=row["at"])
        yield key,other


def units(data):
    floors = {r["lot"]:r for r in data["floors"]}
    extra = {r["lot"]:r["top"] for r in data["finishes"]}
    built = {k:Polygon(pairs(v["shape"][0]),[pairs(p) for p in v["shape"][1:]]) for k,v in floors.items()}
    walls = [w for w in data["walls"] if w["id"] in PILOT and w["kind"]=="wall"]
    sides = {(w["id"],face_id(side)):side for w in walls
             for side in w["side"] if side[5]==floors[w["id"]]["h"]}
    fixed = list(neighbours(data,floors,extra,sides.values()))
    tree = STRtree([p for _,p,_,_ in fixed])
    for lot in sorted(PILOT):
        inner = built[lot].buffer(.04)
        others = [p for k,p in built.items() if k!=lot and p.distance(inner)<1]
        blocked_at = {None:list(keepout(data,lot))+others}
        seen = defaultdict(list)
        occupied = set()

        def supported(r):
            rect = reserve(r)
            y = r["y"] if "guideAt" in r else None
            if y not in blocked_at:
                blocked_at[y] = list(keepout(data,lot,y))+others
            if any(rect.intersects(block) for block in blocked_at[y]+seen[r["floor"]]):
                return False
            return (inner.covers(envelope(r["at"],r["out"],-.36,.36,.62,-.12))
                    and not inner.intersects(envelope(r["at"],r["out"],-.36,.36,-.14,.58)))

        def accessible(r,key):
            rect = reserve(r)
            return all(fixed[i][0]==key or fixed[i][2]>=r["y"]+.3 or fixed[i][3]<=r["y"]-.61
                       for i in tree.query(rect,predicate="intersects"))

        # Secure the registered bays first. A moved case cannot displace another.
        rows = [(key,r) for w in walls if w["id"]==lot
                for key,r in candidates(w,floors[lot],extra.get(lot,()))]
        accepted,blocked = {},[]
        for key,r in rows:
            if not supported(r):
                continue
            if not accessible(r,key):
                blocked.append((key,r))
                continue
            seen[r["floor"]].append(reserve(r))
            occupied.add((key,r["floor"],r["bay"]))
            accepted[r["id"]] = r
        for home,row in blocked:
            for key,other in alternatives(row,sides,home):
                place = (key,row["floor"],other["bay"])
                if place in occupied or not accessible(other,key) or not supported(other):
                    continue
                occupied.add(place)
                seen[row["floor"]].append(reserve(other))
                accepted[row["id"]] = other
                break
        for _,row in rows:
            if row["id"] in accepted:
                yield accepted[row["id"]]
