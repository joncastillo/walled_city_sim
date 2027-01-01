"""Private side-by-side check of proposed roof rooms. No photo goes into the build."""
import argparse
from collections import Counter
from hashlib import sha256

from PIL import Image, ImageDraw

import cobb
from corner_sheets import INK, PALE, reserved_mask
from datum import level
from oblique import A, B
from place_audit import data
from places import CITY, PLAN
from plan import lots, pixel
from planes import DIGESTS
from review_index import OUT, check_sources, index, library, report, select
from roof_access import access
from roof_clearance import footprint, inventory, landing, reviewed
from roof_holds import CHECKED, NOTES, checked
from shells import Model

VIEWS = {"A":(A,DIGESTS["A"]), "C":(cobb.Native,cobb.DIGEST), "B":(B,DIGESTS["B"])}
TILE = 266,155
GOLD,BLUE,DOOR = "#ffd15b","#66d4f0","#dd9085"
PER_SHEET = 7


def photos():
    for tag,(camera,digest) in VIEWS.items():
        table = "photos" if tag=="B" else "library"
        rows = select(f"select a.path,a.hash from {table} r join assets a on a.id=r.asset "
                      f"where r.id='{camera.source}' and a.status='ready'")
        if len(rows)!=1 or rows[0][1]!=digest:
            raise ValueError("Missing the registered original for "+tag)
        source = library().storage.locate(*rows[0])
        if sha256(source.read_bytes()).hexdigest()!=digest:
            raise ValueError("Recheck "+tag)
        with Image.open(source) as original:
            photo = original.convert("RGB")
        ImageDraw.Draw(photo).polygon(reserved_mask(camera),fill=INK)
        yield tag,photo


def projection(r,b,camera):
    """Use current height and the full working range to show the uncertainty in a match."""
    uv = pixel(*r["at"])
    pd = level(*uv)
    low,mid,high = [camera.project(uv,pd+v+r["rise"]) for v in (b.lo,b.h,b.hi)]
    outline = [camera.project(p,pd+b.h) for p in lots[r["lot"]]["at"]]
    top = [camera.project(pixel(*p),pd+b.h+r["rise"]) for p in footprint(r).exterior.coords]
    return dict(deck=outline+[outline[0]],top=top,centre=mid,range=[low,high])


def transform(points,pad):
    xs,ys = zip(*points)
    dx,dy = max(xs)-min(xs),max(ys)-min(ys)
    w,h = TILE
    scale = min(w/(dx+pad*2),h/(dy+pad*2))
    x,y = (min(xs)+max(xs)-w/scale)/2,(min(ys)+max(ys)-h/scale)/2
    return (x,y,x+w/scale,y+h/scale),lambda p:((p[0]-x)*scale,(p[1]-y)*scale)


def crop(photo,projection):
    box,uv = transform(projection["top"]+projection["range"]+projection["deck"],6)
    l,t,r,b = box
    tile = photo.transform(TILE,Image.Transform.EXTENT,box,Image.Resampling.BICUBIC,fillcolor=INK)
    draw = ImageDraw.Draw(tile)
    for name,color in [("deck",BLUE),("top",GOLD)]:
        draw.line(list(map(uv,projection[name])),fill=color)
    for p in projection["range"]:
        x,y = uv(p)
        draw.line((x-3,y,x+3,y),fill=GOLD,width=2)
    return tile,[round(v,1) for v in (l,t,r,b)]


def deck(r,roof,items,links):
    tile = Image.new("RGB",TILE,INK)
    draw = ImageDraw.Draw(tile)
    _,uv = transform(roof.convex_hull.exterior.coords,1)
    def shape(p,fill,edge):
        if p.geom_type=="Polygon":
            draw.polygon(list(map(uv,p.exterior.coords)),fill=fill,outline=edge)
            for hole in p.interiors:
                draw.polygon(list(map(uv,hole.coords)),fill=INK)
        elif hasattr(p,"geoms"):
            for part in p.geoms:
                shape(part,fill,edge)
    shape(roof,"#27333c",BLUE)
    for _,kind,p in items:
        color = {"hut":GOLD,"tank":"#a998dd","head":"#6cb79d"}.get(kind,"#8b9da2")
        shape(p,color,color)
    for _,_,p in links:
        draw.line(list(map(uv,p.coords)),fill="white",width=2)
    shape(landing(r,r.get("opening",0))[1],DOOR,DOOR)
    return tile


def sheets(model,huts,items,links,positions,paths):
    pictures = []
    photos_by_tag = dict(photos())
    keys = sorted(huts)
    w,h = TILE
    for page,start in enumerate(range(0,len(keys),PER_SHEET),1):
        group = keys[start:start+PER_SHEET]
        image = Image.new("RGB",((w+6)*4+8,52+(h+30)*len(group)),INK)
        draw = ImageDraw.Draw(image)
        for j,title in enumerate(["Lambot 1989","Cobb 1989","Jidanni March 1989","Game layout"]):
            draw.text((8+j*(w+6),7),title,font_size=16,fill=PALE)
        draw.text((8,29),"Blue = proposed deck. Yellow = room and height limits. "
                  "Pink = door. Purple = tank. White = crossing. Green = hatch. Black masks the reserved column.",fill=PALE)
        for i,k in enumerate(group):
            r = huts[k]
            path = paths[k]["access"]
            label = "same deck" if len(path)==1 else f"{len(path)-1} crossing(s)" if path else "no clear route"
            y = 51+(h+30)*i
            draw.text((8,y),f"{k}   |   {label}   |   {r['id']}",fill=PALE,font_size=13)
            for j,(tag,photo) in enumerate(photos_by_tag.items()):
                p = positions[k][tag]
                tile,p["bounds"] = crop(photo,p)
                image.paste(tile,(8+j*(w+6),y+20))
            image.paste(deck(r,model.roofs[k],items[k],links[k]),(8+3*(w+6),y+20))
        name = f"roof-check-{page:02}.png"
        image.save(OUT/name)
        pictures.append((name,f"{group[0]} to {group[-1]}"))
    return pictures


def collect():
    m = Model()
    life,ways,pipes,poles = [data(name) for name in ("roof-life","crossings","pipes","aerials")]
    huts = {r["lot"]:r for r in life if r["kind"]=="hut" and reviewed(r["lot"])}
    items,links = inventory(m,life,ways,pipes)
    positions = {k:{tag:projection(r,m.buildings[k],cam) for tag,(cam,_) in VIEWS.items()} for k,r in huts.items()}
    return m,huts,items,links,positions,access(m,life,ways,pipes,poles)


def readings(model,huts):
    checked(model,huts)
    for k,r in sorted(huts.items()):
        category,reason = NOTES[k]
        yield dict(id=k,name="Proposed roof room at "+k,type=category,target=1989,
                   placement="hold",check=reason,proposal=r["id"],geometry=CHECKED,
                   sources=[PLAN,A.source,cobb.PHOTO,B.source],
                   appearanceOnly=[CITY+name for name in ("203-P0","205-P0","205-P4")])


def review(model,huts,positions,paths,pictures,publish):
    rows = list(readings(model,huts))
    counts = dict(Counter(r["type"] for r in rows))
    intro = (f"{len(rows)} proposals compared. {counts['lead']} possible nearby forms need a second wall or a "
             "supporting deck. None confirms a room or its material. Book pages 203 and 205 show sheet walls, "
             "grilles and roof openings elsewhere. Use them for appearance only. The diagrams show game "
             "geometry. A crossing chain measures possible standing space, without checking a climb or a door. "
             "Open Source data for projected original pixels, deck routes and tank access.")
    report("roofs","Roof rooms and access",rows,dict(counts=counts,projections=positions,paths=paths),intro,pictures)
    if publish:
        check_sources(rows[0]["appearanceOnly"])
        index("roofs",rows)
    print(counts)


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos",action="store_true")
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    m,huts,items,links,positions,paths = collect()
    OUT.mkdir(exist_ok=True,parents=True)
    pictures = sheets(m,huts,items,links,positions,paths["huts"]) if args.photos else []
    review(m,huts,positions,paths,pictures,args.publish)
    print(len(positions),"lots,",len(pictures),"sheets")
