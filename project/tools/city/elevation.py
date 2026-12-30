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
from plan import SCALE as PLAN_SCALE, lots, pixel, read, ring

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


def frontage(item):
    left,*_,right=item["edge"]
    return item.get("span",[left[0],right[0]])


def position(item,x,depth=0):
    """Convert a column along this bay to the plan. Positive depth goes indoors."""
    start,end=frontage(item)
    t=(x-start)/(end-start)
    a,b=item["uv"]
    u,v=[p+t*(q-p) for p,q in zip(a,b)]
    du,dv=(q-p for p,q in zip(a,b))
    k=depth/(math.hypot(du,dv)*PLAN_SCALE)
    return [round(u+k*dv,5),round(v-k*du,5)]


def features(key,item):
    result=[]
    for f in D["features"]:
        if f["building"]!=key:
            continue
        near,far=f["depth"]
        a,b=f["edge"]
        lo,hi=frontage(item)
        h=round((f["base"]-f["top"])/SCALE,3)
        if not (lo<=a<b<=hi and 0<=near<far and f["range"][0]<=h<=f["range"][1]):
            raise ValueError("Roof addition outside source bounds "+f["id"])
        raw=[position(item,x,d) for x,d in [(a,near),(b,near),(b,far),(a,far)]]
        clipped=ring(raw).intersection(ring(lots[key]["at"]))
        if clipped.geom_type!="Polygon" or clipped.area<.5:
            raise ValueError("Check roof feature footprint "+f["id"])
        uv=[[round(v,5) for v in pixel(*p)] for p in clipped.exterior.coords[:-1]]
        result.append(dict(f,uv=uv,rise=h,source=D["id"],depthBasis="estimated",
                           trace=[[a,f["top"]],[b,f["top"]]]))
    return result


def open_items(key):
    return [dict(r,source=D["id"]) for r in D["ambiguities"].get(key,[])]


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
    lo,hi=frontage(record)
    if not lo<=left[0]<right[0]<=hi:
        raise ValueError("Edge outside facade "+key)
    errors=[column(p)-x for p,x in zip([a,b],[lo,hi])]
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
    records=[dict(source=D["id"],at=edge[-1 if end else 0],metres=round(rise,2),used=True,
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
        width=math.dist(*[A.project(p,ground+rise) for p in uv])
        residual=abs(dx)/width
        # Reject uncertain identities before combining independent heights.
        # Even a modest residual can span most of a narrow bay.
        used=possible["status"]!="occluded" and residual<=1/3 and abs(value-rise)<=2
        records.append(dict(source=A.source,at=at,metres=round(value,2),dx=round(dx,2),
                            width=round(width,3),fraction=round(residual,3),
                            status=possible["status"],used=used,
                            measuredRise=round(h,2),extra=round(offset,2)))
        # The panorama resolves the front more clearly. A is partly occluded.
        if used:
            top=(2*rise+value)/3
        limits.extend([value-rim-1.25,value-rim+1.25])
    if "deck" in item:
        # The bottom of the same slab can continue under different parapets.
        # It does not establish a route or a common owner.
        neighbour=FRONTS[item["deck"]]
        if neighbour.get("deck") or neighbour["uv"][-1]!=uv[0]:
            raise ValueError("Broken common coping "+key)
        tied=reading(item["deck"])
        tie=tied["height"]+tied["ground"]-ground+rim
        if abs(tie-top)>1.25:
            raise ValueError("Recheck sign continuity "+key)
        top=tie
    top=round(top,1)
    deck=round(top-rim,2)
    bounds=[math.floor(min(limits)*10)/10,math.ceil(max(limits)*10)/10]
    edgeUV=[position(item,x) for x,y in edge]
    return dict(height=deck,limits=bounds,crown=top,corner=ref,
                ground=round(ground,2),datum=round(ground+deck,2),storeys=count,
                parapet=rim,records=records,trace=edge,edgeUV=edgeUV,
                scope="front only",deck=item.get("deck"),note=item["note"],
                additions=features(key,item))
