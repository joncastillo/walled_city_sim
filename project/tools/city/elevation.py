"""Measure the street face, then look for the same level in the oblique.

D is a panorama. Do not treat all its pixels as rays from a single camera.
Only register distances along the exposed front line. A D edge alone gives
no information on roof depth or the position of the back wall.
"""
from functools import lru_cache
import math
from statistics import median

from datum import level
from geodesy import hk
from oblique import A
from plan import lots, read

D = read("south-elevation")
FRONTS = D["fronts"]
FIT = D["registration"]


def span(line):
    a,b = line
    return (b[2]-a[2])/math.dist(hk(a[:2]),hk(b[:2]))


SCALE = span(FIT["baseline"])
CHECK = span(FIT["check"])
START,END = FIT["baseline"]
ORIGIN = hk(START[:2])
AXIS = [x-y for x,y in zip(hk(END[:2]),ORIGIN)]
LENGTH = math.hypot(*AXIS)


def column(uv):
    run = sum((v-o)*d for v,o,d in zip(hk(uv),ORIGIN,AXIS))/LENGTH
    return START[2]+run*SCALE


def elevation(y,scale=SCALE):
    baseline,row = FIT["street"]
    return baseline+(row-y)/scale


def validate(key,record):
    a,b=record["uv"]
    ring=lots[key]["at"]
    if a not in ring or b not in ring:
        raise ValueError("Missing resident corner "+key)
    if abs(ring.index(a)-ring.index(b)) not in (1,len(ring)-1):
        raise ValueError("Not one street face "+key)
    left,*_,right=record["edge"]
    if left[0]>=right[0] or column(a)>=column(b):
        raise ValueError("Backwards match "+key)
    errors=[column(p)-x for p,(x,y) in zip([a,b],[left,right])]
    if max(map(abs,errors))>20:
        raise ValueError("Check panorama seams "+key)
    return [round(e,2) for e in errors]


@lru_cache(None)
def reading(key):
    item=FRONTS[key]
    errors=validate(key,item)
    edge=item["edge"]
    uv=item["uv"]
    possible=item.get("a")
    end=possible.get("end",0) if possible else 0
    ref=uv[end]
    ground=level(*ref)
    # A terrace coping and a pitched eave can differ. Use the centre
    # height for the initial cap and include both ends in its bounds.
    row=median(p[1] for p in edge)
    rise=elevation(row)-ground
    slabs=item["slabs"]
    pitch=median(b-a for a,b in zip(slabs,slabs[1:]))/SCALE
    pitch=round(pitch,3)
    count=item["levels"]
    rim=item["rim"]
    if not 2.35<pitch<3.25 or abs(rise-rim-count*pitch)>3.6:
        raise ValueError("Recheck visible levels "+key)
    err=FIT["groundError"]
    scale=FIT["scaleError"]
    limits=[
        elevation(max(y for x,y in edge)+err,SCALE*(1+scale))-ground-rim,
        elevation(min(y for x,y in edge)-err,SCALE*(1-scale))-ground-rim,
        count*2.6,count*2.95,
    ]
    records=[dict(source=D["id"],at=edge[-1 if end else 0],metres=round(rise,2),
                  dx=errors[end],seams=errors,scale=round(SCALE,4),check=round(CHECK,4),
                  slabRows=slabs,pitch=pitch)]
    top=rise
    if possible:
        at=possible["at"]
        h,dx=A.height(ref,at)
        offset=possible.get("extra",0)/SCALE
        value=h-offset
        if abs(dx)>14 or abs(value-rise)>5:
            raise ValueError("Check the oblique match "+key)
        records.append(dict(source=A.source,at=at,metres=round(value,2),dx=round(dx,2),
                            measuredRise=round(h,2),extra=round(offset,2)))
        # The panorama resolves the front more clearly. A is partly occluded.
        top=(2*rise+value)/3
        limits.extend([value-rim-1.25,value-rim+1.25])
    if "coping" in item:
        # A continuous sign across two bays gives a common street level.
        # It does not establish a route or a common owner.
        neighbour=FRONTS[item["coping"]]
        if neighbour.get("coping") or neighbour["uv"][-1]!=uv[0]:
            raise ValueError("Broken common coping "+key)
        tied=reading(item["coping"])
        tie=tied["crown"]+tied["ground"]-ground
        if abs(tie-top)>1.25:
            raise ValueError("Recheck sign continuity "+key)
        top=tie
    top=round(top,1)
    deck=round(top-rim,2)
    bounds=[math.floor(min(limits)*10)/10,math.ceil(max(limits)*10)/10]
    edgeUV=[]
    for x,y in edge:
        t=(x-edge[0][0])/(edge[-1][0]-edge[0][0])
        edgeUV.append([round(a+t*(b-a),3) for a,b in zip(*uv)])
    return dict(height=deck,limits=bounds,crown=top,corner=ref,
                ground=round(ground,2),datum=round(ground+deck,2),storeys=count,
                parapet=rim,records=records,trace=edge,edgeUV=edgeUV,
                scope="front only",coping=item.get("coping"),note=item["note"],additions=[])
