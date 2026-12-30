"""Estimate the 1989 roof above the long podium and fit only the missing lengths."""
from functools import lru_cache
import math
from statistics import median

import shapely as sh
from shapely.geometry import Polygon, LineString

from datum import level
from geodesy import GRID, drawing, grid, on_sheet
from housing import TIE, to_comparison
from oblique import A,B
from plan import read

ROOFS=read("estate-roofs")
SECTIONS=ROOFS["sections"]


def corner(i):
    return grid(TIE["marks"][str(i)],TIE["sheet"])


def ground_point(p):
    # A ground-referenced photo can still displace the tops of tall buildings.
    origin=SECTIONS[0]["at"][0]
    root=corner(ROOFS["anchors"][0][0])
    base=on_sheet(root,ROOFS["sheet"])
    corrected=[s+(q-p0)/ROOFS["scale"] for s,q,p0 in zip(base,p,origin)]
    return grid(corrected,ROOFS["sheet"])


def readings():
    if [A.source,B.source]!=ROOFS["source"]:
        raise ValueError("Check estate photo identities")
    for item in ROOFS["marks"]:
        uv=drawing(corner(item["corner"]))
        pair=[]
        for cam,name in [(A,"A"),(B,"B")]:
            mark=item[name]
            h,dx=cam.height(uv,mark)
            pair.append(dict(source=cam.source,xy=mark,dx=round(dx,2),topPD=round(level(*uv)+h,2)))
        a,b=pair
        use=(item["status"]=="candidate" and abs(a["dx"])<14 and abs(b["dx"])<5
             and abs(a["topPD"]-b["topPD"])<2)
        yield dict(corner=item["corner"],views=pair,used=use)


@lru_cache(None)
def record():
    checks=[round(math.dist(corner(i),ground_point(SECTIONS[band]["at"][j])),3)
            for i,band,j in ROOFS["anchors"]]
    pairs=list(readings())
    tops=[p["topPD"] for r in pairs if r["used"] for p in r["views"]]
    if len(tops)<4 or max(checks)>1:
        raise ValueError("Recheck tower identification")
    crown=round(median(tops),2)
    rim=ROOFS["rim"]
    deck=round(crown-rim,2)
    spots={k:h for k,x,y,h in GRID["spots"]}
    sections=[]
    for section in SECTIONS:
        key=section["grade"]
        upper=round(deck-spots[key],1) if key!="retained" else 25.45
        if section.get("joint"):
            upper=round(upper-.65,2)
        grid_ring=[ground_point(p) for p in section["at"]]
        sections.append(dict(id=section["id"],grid=[[round(v,4) for v in p] for p in grid_ring],
            joint=bool(section.get("joint")),grade=key,groundPD=spots.get(key),height=upper))
    return dict(pairs=pairs,crownPD=crown,deckPD=deck,checksM=checks,sections=sections)


def wings(register,podium,side,join,gz):
    # At the east seam meet the existing set-back ten-metre slab. Keep the
    # raw grid readings in record(), independent of the final game transition.
    sections=record()["sections"]
    all_raw=[Polygon([register(to_comparison(p)) for p in s["grid"]]) for s in sections]
    east=all_raw[2]
    _,rear,_,front=east.intersection(LineString([(join,-250),(join,0)])).bounds
    change=gz-27.8-front
    pivot=gz-37.8-rear
    def bend(x,z):
        fraction=max(0,1+(x-join)/34)
        line=front-.25*(x-join)
        depth=min(1,max(0,(line-z)/(front-rear)))
        return x,z+fraction*((1-depth)*change+depth*pivot)
    used=Polygon()
    for s,raw in zip(sections,all_raw,strict=True):
        cut=raw.intersection(side)
        fitted=Polygon([bend(x,z) for x,z in cut.exterior.coords])
        shape=sh.set_precision(fitted.intersection(podium).difference(used),.0001)
        if shape.is_empty or not shape.is_valid:
            raise ValueError("Recheck estate roof fit "+s["id"])
        used=used.union(shape)
        yield s["id"],s["height"],shape,s["joint"]
