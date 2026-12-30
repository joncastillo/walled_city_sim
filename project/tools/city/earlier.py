"""Check displaced roof edges against a dated, ground-registered aerial.

Use one local pinhole approximation for the connected part of the image.
Do not extend it across a mosaic seam, infer a door or silently transfer
a feature between dates.
"""
from functools import lru_cache
import math

from datum import level
from estate_roofs import ROOFS, SECTIONS, corner, record
from geodesy import GRID, drawing, grid, hk, on_sheet
from oblique import A
from plan import lots, read

DATA = read("earlier-edges")
SHEET = DATA["sheet"]
SOURCE = GRID["sourcePrefix"]+SHEET
EDGES = DATA["edges"]


def rounded(p):
    return [round(v,4) for v in p]


@lru_cache(None)
def camera():
    assert ROOFS["sheet"]==SHEET and ROOFS["date"]==DATA["date"]
    i,band,j=ROOFS["anchors"][0]
    foot=on_sheet(corner(i),SHEET)
    roof=SECTIONS[band]["at"][j]
    k=ROOFS["scale"]-1
    point=[x-(y-x)/k for x,y in zip(foot,roof)]
    # Similar triangles. The observed radial growth is the object height
    # divided by the distance above the object's top.
    housing=record()
    top=housing["crownPD"]
    base=housing["sections"][band]["groundPD"]
    return point,top+(top-base)/k


def top_pixel(uv,height):
    point,alt=camera()
    k=height/(alt-level(*uv)-height)
    return [p+(p-o)*k for p,o in zip(on_sheet(hk(uv),SHEET),point)]


def on_plane(mark,pd,base):
    point,alt=camera()
    k=(alt-pd)/(alt-base)
    return drawing(grid([o+(x-o)*k for o,x in zip(point,mark)],SHEET))


def estimate(uv,mark):
    point,alt=camera()
    start=on_sheet(hk(uv),SHEET)
    ray=[p-o for p,o in zip(start,point)]
    shift=[x-p for x,p in zip(mark,start)]
    k=sum(d*v for d,v in zip(shift,ray))/sum(v*v for v in ray)
    height=k*(alt-level(*uv))/(1+k)
    predicted=top_pixel(uv,height)
    residual=math.dist(grid(mark,SHEET),grid(predicted,SHEET))
    return dict(uv=uv,xy=mark,height=round(height,3),crossM=round(residual,3),
                projected=rounded(predicted),withinLimit=0<height<55 and residual<1.5)


def check(key,crown):
    item=EDGES[key]
    trace=item["trace"]
    ring=lots[key]["at"]
    a,b=item["indices"]
    if (a-b)%len(ring)!=1:
        raise ValueError("Check the order of the road corners "+key)
    ends=[estimate(ring[i],p) for i,p in ((a,trace[0]),(b,trace[-1]))]
    for end in ends:
        end["differenceM"]=round(end["height"]-crown,3)
    return dict(item,source=SOURCE,ends=ends,year=1982,usedForHeight=False)


def questions(key,deckPD):
    for item in DATA["unresolved"].get(key,[]):
        if item["source"]!="A":
            raise ValueError("Missing comparison camera")
        shape=[rounded(A.plane(xy,deckPD+item["rise"])) for xy in item["at"]]
        yield dict(item,source=A.source,uv=shape)
    if key in EDGES and EDGES[key].get("unresolved"):
        item=EDGES[key]
        # Show both ends of the affected frontage without inventing a
        # boundary between the two addresses.
        uv=[lots[key]["at"][i] for i in item["indices"]]
        yield dict(type="earlier step",uv=uv,at=item["trace"],source=SOURCE,note=item["note"])
