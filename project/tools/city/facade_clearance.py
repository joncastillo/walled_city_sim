"""Reconstruct the UV window rectangles in masonry.ts and test service clearances in metres."""
from collections import Counter, defaultdict
import json
import math

from plan import WORLD
from roof_clearance import reviewed
from services import OFF
from window_holes import FIRST, STEP, SIZE

DATA = WORLD/"ground/city/data"
BASE = 3.25
ROW = .123
V = .154


def columns(width):
    return max(1,math.floor(.5+width/2.5))


def panels(floor,extra):
    n,h = floor["rows"],floor["h"]
    pitch = (h-BASE)/n
    before = max(0,n-sum(int(v[0]) for v in extra))
    groups = [(0,before,False)]
    for amount,_ in extra:
        groups.append((max(before,n-int(amount)),n,True))
        n -= int(amount)
    for low,high,new in groups:
        for i in range(low,high):
            tile = 6-(i-low)%6
            v = V+(6-tile)*ROW
            y = BASE+i*pitch
            top = y+(1-FIRST[1]-tile*STEP[1]-v)/ROW*pitch
            yield i,tile,new,top-SIZE[1]*pitch/ROW,top


def point_on_face(row,faces):
    x,z = row["at"]
    nx,nz = row["out"]
    for ax,az,bx,bz in faces:
        length = math.hypot(ax-bx,az-bz)
        norm = math.hypot(nx,nz)
        along = ((bx-ax)*-nz+(bz-az)*nx)/norm
        if length<1.75 or abs(length-along)>.0009:
            continue
        gap = (x-ax)*nx+(z-az)*nz
        distance = ((x-ax)*-nz+(z-az)*nx)/norm
        if abs(gap-OFF)>.002 or not 0<distance<length:
            continue
        return distance,length,ax,az,bx,bz
    raise ValueError("Check stack support "+row["id"])


def check(data,previous=False):
    walls = defaultdict(list)
    for wall in data["walls"]:
        if wall["kind"]=="wall" and reviewed(wall["id"]):
            walls[wall["id"]].extend(f[:4] for f in wall["side"] if f[5]>=5 and f[4]<4)
    extra = {f["lot"]:f["top"] for f in data["finishes"]}
    counts,errors,min_clear = Counter(),[],None
    for row in data["pipes"]:
        k = row["lot"]
        if row["inside"] or not reviewed(k):
            continue
        counts["stacks"]+=1
        dist,width,*_ = point_on_face(row,walls[k])
        pitch = width/columns(width)
        middle = round(dist/pitch)*pitch
        left = middle-pitch*(1-(FIRST[0]+SIZE[0])/STEP[0])
        right = middle+pitch*FIRST[0]/STEP[0]
        supply = -.111 if row.get("downfeed") else -.09
        for name,dx,radius in (("soil",0,.07),("water",supply,.018),("rain",.10,.034),("fill",-.085,.019)):
            if (name=="rain" and not row["eave"]) or (name=="fill" and not row["tank"]):
                continue
            at = dist+dx*row["side"]
            gap = min(at-radius-left,right-at-radius)
            counts["lines"]+=1
            if gap<0:
                errors.append((row["id"],name,gap))
            if min_clear is None or gap<min_clear[0]:
                min_clear = (gap,row["id"],name)
        rise = (row["h"]-BASE)/row["rows"]
        for i,tile,new,lo,hi in panels(row,extra.get(k,())):
            y = 2.45+rise*i
            counts["branches"]+=1
            if y+.67>lo:
                errors.append((row["id"],"supply branch",i))
            # The vent sits between window rows. It follows storey height even when the facade tile restarts.
            ceiling = (y+rise if i+1<row["rows"] else row["h"])-.145
            top = y+2.6 if previous else ceiling
            bottom = y+2.38 if previous else max(hi+.035,top-.22)
            if top-bottom<.08:
                counts["omitted"]+=1
                continue
            if bottom<hi or top>ceiling+1e-6:
                errors.append((row["id"],"vent",i))
            counts["vents"]+=1
    return dict(counts=dict(counts),tightest=min_clear,errors=errors)


def load():
    return {name:json.loads((DATA/(name+".json")).read_text()) for name in ("walls","pipes","finishes","floors")}


if __name__=="__main__":
    result = check(load())
    print(result["counts"],"minimum gap %.1f mm"%(result["tightest"][0]*1000))
    if result["errors"]:
        print(result["errors"][:4])
        raise SystemExit("Check the remaining facade overlaps")
