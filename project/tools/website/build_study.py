"""Draw the steps in How it is built. Run with Python, Pillow, NumPy, Numba and Shapely 2.1."""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps

from study_action import actions
from study_model import Study, plan, survey
from study_render import SIZE, VIEW, SCALE, project, render

OUT = Path(__file__).resolve().parents[2]/"progress/build-study"
PAPER = np.array([[-27,0,-15],[27,0,-15],[27,0,18],[-27,0,18]])
LOTS = survey["parcels"]


def save(name, image):
    image.save(OUT/(name+".webp"),quality=87,method=5)
    print(name,image.getbbox(),(OUT/(name+".webp")).stat().st_size)


def drawing():
    paper = Image.new("RGBA",(SIZE*2,SIZE*2))
    d = ImageDraw.Draw(paper)
    def xy(points):
        return [tuple(p) for p in project(points)*2]

    for offset in (7,5,3,1,0):
        d.polygon([(u,v+offset) for u,v in xy(PAPER)],fill="#e7d6b3" if not offset else "#907557",
                  outline="#c3a178" if offset else "#fbedd1",width=2)
    for x in range(-26,27):
        d.line(xy([(x,0,-14),(x,0,17)]),fill="#b0b397" if x % 5 else "#939288",width=1)
    for z in range(-14,18):
        d.line(xy([(-26,0,z),(26,0,z)]),fill="#b0b397" if z % 5 else "#939288",width=1)
    for lot in LOTS:
        ps = xy([plan(p) for p in lot["outline"]])
        d.polygon(ps,fill="#d3c9ad",outline="#554d43",width=5)
        for k,(x,y) in enumerate(ps):
            d.ellipse((x-3,y-3,x+3,y+3),fill="#383029")
            a,b = ps[k-1]
            d.line([(x+(a-x)*.05,y+(b-y)*.05),(a,b)],fill="#423a2e",width=2)
        for door in lot["doors"]:
            a = np.array(ps[door["edge"]])
            b = np.array(ps[(door["edge"]+1)%len(ps)])
            side = (b-a)/np.linalg.norm(b-a)
            out = np.array((side[1],-side[0]))
            p = np.array(xy([plan(door["point"])])[0])
            d.line([tuple(p),tuple(p+out*43)],fill="#ae3121",width=6)
            d.polygon([tuple(p),tuple(p+out*25+side*13),tuple(p+out*25-side*13)],fill="#ae3121")
    for z in (-13,12,13.5,15.7):
        d.line(xy([(-25,0,z),(25,0,z)]),fill="#918260",width=2)
    for x in range(-23,24):
        d.line(xy([(x,0,14),(x,0,14.8 if x%5 else 15.6)]),fill="#6e5f4c",width=2)
    return paper.resize((SIZE,SIZE), Image.Resampling.LANCZOS)


def grow():
    # Store projected metre vectors for smoothly extruding these actual polygons
    # on the sheet. Back-to-front order is stable from the fixed viewpoint.
    blocks = []
    for lot in LOTS:
        shape = [plan(p) for p in lot["outline"]]
        xy = project(shape)
        delta = VIEW[:2,1]*SCALE*lot["height"]
        sides = []
        for i,p in enumerate(shape):
            q = shape[(i+1)%len(shape)]
            normal = np.cross([0,1,0],q-p)/np.linalg.norm(q-p)
            if VIEW[2]@normal > 0:
                sides.append([i,round(146+53*np.dot(normal,[-.8,0,.25]))])
        blocks.append(dict(shape=xy.round(2).tolist(),rise=round(-delta[1],3),sides=sides))
    return [blocks[i] for i in [4,3,0,2,1]]


def main():
    OUT.mkdir(exist_ok=True,parents=True)
    paper = drawing()
    save("plan",paper)
    (OUT/"steps.json").write_text(json.dumps(grow(),separators=(",",":"))+"\n",encoding="ascii",newline="\n")
    scene = Study()
    scene.face(PAPER - [0,.012,0], "e1d3b6", 2)
    for i,lot in enumerate(LOTS):
        scene.building(i,lot)
    print(len(scene.triangles),"triangles")
    for layer, name in enumerate(("shells","openings","balconies","colour"),1):
        detail = render(*scene.contents(layer))
        merged = Image.alpha_composite(paper,detail)
        if layer==4:
            grey = ImageOps.grayscale(detail).convert("RGB")
            grey.putalpha(detail.getchannel("A"))
            save("texture",Image.alpha_composite(paper,grey))
        save(name,merged)
    motion = actions(scene,save)
    (OUT/"motion.json").write_text(json.dumps(motion,separators=(",",":"))+"\n",encoding="ascii",newline="\n")


if __name__ == "__main__":
    main()
