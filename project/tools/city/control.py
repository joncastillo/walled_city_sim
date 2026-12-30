"""Check the grid registration against the May 1987 Lands Department survey.

Use the original sheet and world file. Nothing here changes the source traces.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares

from geodesy import GRID, PRIMARY, COLUMNS, distances, sheet
from plan import lots

# Initial alignment from matching road and court corners, in sheet pixels.
START = np.array([[4.387856, .939110, 770.536], [-.856392, 4.382329, 1744.821]])
FRAME = (700,800,5500,5000)
CORNERS = np.array([[0.,0.,1.],[0.,650.,1.],[840.,320.,1.]])


def sample():
    cells = []
    for lot in lots.values():
        ring = np.asarray(lot["at"])
        for a,b in zip(ring,np.roll(ring,-1,axis=0)):
            count = max(1,int(np.linalg.norm(b-a)/2.3))
            t = ((np.arange(count)+.5)/count)[:,None]
            cells.append(a*(1-t)+b*t)
    xy = np.concatenate(cells)
    return np.column_stack([xy,np.ones(len(xy))])


def offsets(points,field,mat):
    x,y = (points @ mat.T - FRAME[:2]).T
    if x.min()<0 or y.min()<0 or x.max()>=field.shape[1] or y.max()>=field.shape[0]:
        raise ValueError("Registration outside survey crop")
    return map_coordinates(field,[y,x],order=1,mode="nearest",output="float64")


def refine(points,field):
    def matrix(delta):
        return START+np.linalg.solve(CORNERS,delta.reshape(3,2)).T

    x = np.zeros(6)
    for sigma in (6,3,1,0):
        smooth = cv2.GaussianBlur(field,(0,0),sigma) if sigma else field
        def error(delta):
            return offsets(points,smooth,matrix(delta))
        solution = least_squares(error,x,loss="cauchy",f_scale=max(3,sigma+2),
                                 max_nfev=40,ftol=1e-7)
        x = solution.x
    return matrix(x)


def statistics(points,field,mat):
    d = offsets(points,field,mat)
    return dict(samples=len(points),medianPx=round(float(np.median(d)),3),
                p90Px=round(float(np.percentile(d,90)),3),
                within4Px=round(float(np.mean(d<=4)),4))


def overlay(crop,path):
    image = crop.convert("RGB")
    draw = ImageDraw.Draw(image,"RGBA")
    for lot in lots.values():
        points = [(x-FRAME[0],y-FRAME[1]) for x,y in map(sheet,lot["at"])]
        draw.line(points+points[:1],fill=(210,23,8,172),width=3)
    image.save(path)


def check(path,out):
    cv2.setNumThreads(1)
    # Verify the dimensions and the accompanying affine transform first.
    tfw = list(map(float,path.with_suffix(".tfw").read_text().split()))
    date,dx,dy,x,y = GRID["sheets"][PRIMARY]
    if tfw!=[dx,0,0,dy,x,y]:
        raise ValueError("Use the primary sheet and matching world file")
    Image.MAX_IMAGE_PIXELS = 160_000_000
    with Image.open(path) as image:
        if image.size!=(13228,11811):
            raise ValueError("Unexpected source dimensions")
        crop=image.crop(FRAME).convert("L")
    out.mkdir(parents=True,exist_ok=True)
    overlay(crop,out/"control.png")
    ink = cv2.distanceTransform((np.asarray(crop)>128).astype("uint8"),cv2.DIST_L2,3)
    points = sample()
    # Hold out spatial cells. Neighbouring lots often share a wall.
    test = ((points[:,0]//95 + 2*(points[:,1]//95))%5==0)
    fitted = refine(points[~test],ink)
    final = refine(points,ink)
    published = np.array(COLUMNS)
    movement = np.linalg.norm(CORNERS @ (final-published).T,axis=1)
    result = dict(source=GRID["sourcePrefix"]+PRIMARY,date=date,credit=GRID["credit"],
                  sha256=hashlib.sha256(path.read_bytes()).hexdigest(),frame=FRAME,
                  caveat="Nearest black ink, including text and grid. Not wall or door accuracy.",
                  train=statistics(points[~test],ink,fitted),test=statistics(points[test],ink,fitted),
                  published=statistics(points,ink,published),repeated=final.tolist(),
                  maxPixelChange=float(movement.max()),spans=list(distances()))
    (out/"registration.json").write_text(json.dumps(result,indent=2)+"\n",encoding="ascii")
    if movement.max()>1 or result["test"]["p90Px"]>16:
        raise ValueError("Check changed alignment or traces before updating grid.json")
    return result


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("out",type=Path)
    args=parser.parse_args()
    print(json.dumps(check(args.source,args.out)))
