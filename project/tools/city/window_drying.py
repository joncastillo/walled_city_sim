"""Register braced drying racks at windows on the active survey blocks."""
import hashlib
import math

from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

from facade_clearance import DATA, columns, panels
from window_units import LAUNDRY, PILOT, TABLES as SHELL, envelope, face_id, neighbours, pairs, reserve, seed

TABLES = SHELL+("window-units","runs","doors")
# Per painting, [tile, bay] on the window grid with the laundry drawn in.
# The marks register artwork, not historical addresses. Tile zero is cropped at the cornice.
BAYS = [set(map(tuple,marks)) for marks in LAUNDRY]


def clearance(row):
    """Reserve both braces and the outermost swinging hem, in metres."""
    half = row["width"]/2+.065
    # The folded cloth projects up to 95 mm. Leave 60 mm more for wind.
    outline = envelope(row["at"],row["out"],-half,half,-.001,row["depth"]+.155)
    return outline,row["y"]-row["drop"]-.045,row["y"]+.085


def obstacles(data):
    for f in data["floors"]:
        loop,*holes = f["shape"]
        yield Polygon(pairs(loop),[pairs(p) for p in holes]).buffer(.119),0,f["h"]+.8
    for r in data["window-units"]:
        yield reserve(r),r["y"]-.61,r["y"]+.3
    for r in data["pipes"]:
        yield Point(r["at"]).buffer(.51),0,r["h"]+1.04
    for r in data["balconies"]:
        cap = "flat" if "guideAt" in r else "round"
        yield LineString(pairs(r["at"])).buffer(.82,cap_style=cap),0,r["h"]
    for r in data["leads"]:
        path = list(zip(r["at"][::3],r["at"][1::3],r["at"][2::3],strict=True))
        for (x,y,z),(a,b,c) in zip(path,path[1:]):
            yield LineString([(x,z),(a,c)]).buffer(.11),min(y,b)-.09,max(y,b)+.09
    for r in data["crossings"]:
        yield LineString(pairs(r["at"])).buffer(.65),min(r["y"])-.2,max(r["y"])+2.2
    for r in data["runs"]:
        yield LineString(pairs(r["at"])).buffer(.23),r["y"]-.22,r["y"]+.15
    for r in data["doors"]:
        x,z,u,v,w,d,h = r["at"]
        yield envelope((x,z),(v,-u),-w/2-.12,w/2+.12,w+d,.65),0,h+.05


def candidates(wall,floor,extra):
    lot = wall["id"]
    for ax,az,bx,bz,base,top,*_ in wall["side"]:
        length = math.hypot(ax-bx,az-bz)
        if top!=floor["h"] or base>3.25 or length<1.75:
            continue
        face = face_id([ax,az,bx,bz])
        count = columns(length)
        pitch = length/count
        nx,nz = (bz-az)/length,(ax-bx)/length
        # A clear band below the sill. Leave the lintel of the window below and the walking route free.
        limit = 2.34
        for i,tile,new,bottom,head in sorted(panels(floor,extra)):
            paint = (seed(lot)+int(new))%4
            y = round(bottom-.128,4)
            drop = min(.98,round(y-limit-.07,4))
            limit = head+.12
            if drop<.70:
                continue
            for j in range(count):
                if (tile,j%4) not in BAYS[paint]:
                    continue
                u = pitch*(j+.484)
                key = f"building/{lot}/walls/drying-{face}-{i+1}-{j+1}"
                variation = int(hashlib.sha256(key.encode()).hexdigest()[:7],16)
                frame = variation%5<2
                yield dict(id=key,lot=lot,floor=i+1,bay=j+1,at=[round(ax-u*nz,4),round(az+u*nx,4)],y=y,
                           out=[round(nx,6),round(nz,6)],width=round(min(1.94,pitch*.71),4),
                           depth=round((.88 if frame else .58)+variation%13*.012,3),drop=drop,
                           kind="rack" if frame else "pole",seed=variation,basis="inferred",
                           source="158-P0-2" if frame else "013-P0")


def options(row):
    """Try the full frame first. A short pole can fit a narrower lane."""
    yield row
    if row["kind"]=="pole":
        yield dict(row,depth=.45)
        if row["width"]>1.39:
            yield dict(row,depth=.45,width=1.28)


def racks(data):
    floors = {r["lot"]:r for r in data["floors"]}
    finishes = {r["lot"]:r["top"] for r in data["finishes"]}
    pending = [r for w in data["walls"] if w["id"] in PILOT and w["kind"]=="wall"
               for r in candidates(w,floors[w["id"]],finishes.get(w["id"],()))]
    sides = [s for w in data["walls"] if w["kind"]=="wall" and w["id"] in PILOT for s in w["side"]]
    fixed = list(obstacles(data))+[(p,a,b) for _,p,a,b in neighbours(data,floors,finishes,sides)]
    tree = STRtree([p for p,_,_ in fixed])
    previous = []
    for candidate in pending:
        for row in options(candidate):
            p,low,high = clearance(row)
            if any(fixed[i][1]<high and fixed[i][2]>low for i in tree.query(p,predicate="intersects")):
                continue
            if any(a<high and b>low and p.intersects(q) for q,a,b in previous):
                continue
            previous.append((p,low,high))
            yield row
            break
