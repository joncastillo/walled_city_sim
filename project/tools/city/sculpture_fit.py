"""Measure roof levels on the park sculpture, one lot at a time.

Input is a private dense point cloud, already placed on the resident plan in
metres (see survey/city/README.md). Output is survey/city/sculpture.json. The
sculpture is an artist's model, so every value here is an estimate. A lot with
a height from period photographs keeps it. Rooms and hatches are traced by eye
into survey/city/sculpture-details.json.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import shapely as sh

import elevation
import oblique
from fit import DETAILED, ORIGINAL, RESTRICTED
from plan import WORLD, local, lots, ring
from shells import LEVEL, original

OUT = WORLD/"survey/city/sculpture.json"
SCALE = .806          # model floors are 3.40 m tall, survey floors 2.74 m
CELL = .5
BAND = 2.5            # one roof level
SEEN = .15            # least share of a lot that must be measured


def grid(cloud):
    """Median of the upper points in each half-metre cell, upward faces only."""
    points, normals = cloud["Y"].astype(float), cloud["N"]
    points[:,1] *= SCALE
    keep = (normals[:,1] > .8) & (points[:,1] > 3) & (points[:,1] < 55)
    points = points[keep]
    area = sh.union_all([ring(row["at"]) for row in lots.values()])
    x0, z0, x1, z1 = area.bounds
    shape = int((z1-z0)/CELL)+1, int((x1-x0)/CELL)+1
    i = np.floor((points[:,2]-z0)/CELL).astype(int)
    j = np.floor((points[:,0]-x0)/CELL).astype(int)
    ok = (i >= 0) & (i < shape[0]) & (j >= 0) & (j < shape[1])
    cell, y = (i*shape[1]+j)[ok], points[ok,1]
    order = np.lexsort((y,cell))
    cell, y = cell[order], y[order]
    start = np.r_[0, np.flatnonzero(np.diff(cell))+1]
    count = np.diff(np.r_[start,len(cell)])
    heights = np.full(shape,np.nan)
    heights.ravel()[cell[start]] = y[start+(count*.7).astype(int)]
    return heights, x0, z0


def band(values):
    """The fullest height band, as its median and the share of cells in it."""
    values = np.sort(values)
    ends = np.searchsorted(values,values+BAND,"right")
    n = ends-np.arange(len(values))
    at = int(np.argmax(n))
    return float(np.median(values[at:ends[at]])), n[at]/len(values)


def measure(key, heights, x0, z0):
    inside = ring(lots[key]["at"]).buffer(-.8)
    if inside.is_empty:
        return None
    a, b, c, d = inside.bounds
    rows = np.arange(max(0,int((b-z0)/CELL)),min(heights.shape[0],int((d-z0)/CELL)+1))
    cols = np.arange(max(0,int((a-x0)/CELL)),min(heights.shape[1],int((c-x0)/CELL)+1))
    gx, gz = np.meshgrid(x0+(cols+.5)*CELL, z0+(rows+.5)*CELL)
    part = heights[np.ix_(rows,cols)]
    mask = sh.contains_xy(inside,gx,gz)
    seen = mask & ~np.isnan(part)
    if seen.sum() < 8 or seen.sum()/max(1,mask.sum()) < SEEN:
        return None
    deck, share = band(part[seen])
    return dict(model=round(deck,1),seen=round(float(seen.sum()/mask.sum()),2),
                level=round(share,2))


def photo_height(key):
    source = oblique if key in oblique.DATA["fronts"] else elevation if key in elevation.FRONTS else None
    return source.reading(key)["height"] if source else None


def corrected(key, rows, anchors):
    """Step from nearby lots with photo heights: the weighted median of photo minus model."""
    here = ring(lots[key]["at"]).centroid
    pairs = sorted((anchors[k]-rows[k]["model"], 1/(here.distance(ring(lots[k]["at"]).centroid)+10))
                   for k in anchors if k != key)
    half, total = sum(w for _,w in pairs)/2, 0
    for difference, weight in pairs:
        total += weight
        if total >= half:
            return round(rows[key]["model"]+difference,2)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cloud",type=Path)
    parser.add_argument("--output",type=Path,default=OUT)
    args = parser.parse_args()
    surface = grid(np.load(args.cloud))
    rows = {}
    for key in sorted(lots):
        plan = ring(lots[key]["at"])
        if plan.intersects(RESTRICTED) or key in DETAILED or key in LEVEL["assign"]:
            continue
        found = measure(key,*surface)
        if found:
            rows[key] = found
    anchors = {k:photo_height(k) for k in rows if photo_height(k)}
    misses = sorted(abs(corrected(k,rows,anchors)-h) for k,h in anchors.items())
    for key,row in rows.items():
        row["height"] = corrected(key,rows,anchors)
    data = dict(
        units="metres above local street level",
        source="Bronze model in Kowloon Walled City Park, measured from public photographs",
        rule="height = model reading plus the weighted median of photo minus model at nearby lots. Photo readings win.",
        check=dict(lots=len(misses),medianMiss=round(misses[len(misses)//2],1),worstMiss=round(misses[-1],1),
                   method="each lot with a photo height hidden in turn"),
        lots=rows)
    args.output.write_text(json.dumps(data,indent=1)+"\n",encoding="ascii",newline="\n")
    fresh = [k for k in rows if original(k) not in ORIGINAL and k not in oblique.DATA["fronts"] and k not in elevation.FRONTS]
    print(len(rows),"lots measured,",len(fresh),"without a photo height.",data["check"])


if __name__ == "__main__":
    main()
