"""Reconcile overlapping inventories without discarding short descriptions or repeated IDs."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
import math

from shapely import STRtree
from shapely.geometry import box

from .stages import digest


def fingerprint(path):
    return sha256(path.read_bytes()).hexdigest()


def normalized(entry,tile,size):
    """Retain the original rectangle. Report rounding outside the tile separately."""
    x,y,w,h = entry["box"]
    if any(type(n) not in (float,int) or not math.isfinite(n) for n in (x,y,w,h)) or w<=0 or h<=0:
        raise ValueError("Malformed crop "+entry["id"])
    u,v,a,b = tile
    width,height = size
    pixel = [(u+x*a)/width,(v+y*b)/height,w*a/width,h*b/height]
    return [round(f,8) for f in pixel],x<0 or y<0 or x+w>1 or y+h>1


def inventory(folders,original):
    """Each distinct tile must have exactly one result, or byte-identical copies."""
    grids = {digest(g):g for d in folders for g in [json.loads((d/"grid.json").read_text("utf8"))]}
    if len(grids)!=1:
        raise ValueError("Reconcile the grids for "+original.name)
    grid = next(iter(grids.values()))
    if grid["photo"]!=original.name:
        raise ValueError("Wrong photo")
    from PIL import Image
    with Image.open(original) as im:
        if list(im.size)!=grid["size"]:
            raise ValueError("The original photo size changed")
    stamps,entries = {},{}
    if not grid["tiles"]:
        raise ValueError("No tiles for the original photo")
    for tile,coords in sorted(grid["tiles"].items()):
        if not tile or "/" in tile or "\\" in tile or tile in (".",".."):
            raise ValueError("Use a plain tile name")
        u,v,w,h = coords
        if not (0<=u<u+w<=grid["size"][0] and 0<=v<v+h<=grid["size"][1]):
            raise ValueError("Tile leaves the original image area")
        files = {fingerprint(p):p for d in folders if (p:=d/(tile+".json")).is_file()}
        if len(files)!=1:
            raise ValueError(f"Missing or conflicting results for {original.name} / {tile}")
        stamp,path = next(iter(files.items()))
        stamps[tile] = stamp
        rows = json.loads(path.read_text("utf8"))
        for row in rows:
            if not row.get("id") or not row.get("kind"):
                raise ValueError("Identify each candidate within "+tile)
            key = tile+"/"+row["id"]
            if key in entries:
                raise ValueError("Duplicate inventory ID in "+key)
            coords01,check = normalized(row,coords,grid["size"])
            entries[key] = dict(row,tile=tile,crop=coords01,checkBox=check)
    return dict(grid=grid,original=fingerprint(original),tiles=stamps,rows=entries)


def words(row):
    return set((row["id"]+" "+str(row.get("what",""))).lower().replace("-"," ").split())


def possible_twins(rows):
    """The old overlap heuristic is a question for a reviewer, not a deletion rule."""
    keys,rectangles,tags = [],[],[]
    for k,r in rows.items():
        keys.append(k)
        x,y,w,h = r["crop"]
        rectangles.append(box(x,y,x+w,y+h))
        tags.append(words(r))
    found = defaultdict(list)
    tree = STRtree(rectangles)
    for i,k in enumerate(keys):
        a = rows[k]
        x,y,w,h = a["crop"]
        for j in tree.query(rectangles[i]):
            if i>=j:
                continue
            b = rows[keys[j]]
            if a["tile"]==b["tile"] or a["kind"]!=b["kind"] or not tags[i]&tags[j]:
                continue
            u,v,m,n = b["crop"]
            overlap = max(0,min(x+w,u+m)-max(x,u))*max(0,min(y+h,v+n)-max(y,v))
            if overlap>.6*min(w*h,m*n):
                found[k].append(keys[j])
                found[keys[j]].append(k)
    return {k:sorted(v) for k,v in found.items()}


def batches(rows,limit=50):
    """List every candidate once. Leave room labels provisional until registration."""
    if not 1<=limit<=50:
        raise ValueError("Choose a group size from 1 to 50")
    rooms = defaultdict(list)
    for k,row in rows.items():
        rooms[str(row.get("room") or "unplaced")].append(k)
    packet = []
    for label in sorted(rooms,key=lambda s:(-len(rooms[s]),s)):
        group = sorted(rooms[label])
        for start in range(0,len(group),limit):
            part = group[start:start+limit]
            if len(packet)+len(part)>limit:
                yield packet
                packet = []
            packet.extend(part)
    if packet:
        yield packet


def build(folders,original):
    item = inventory(folders,original)
    item["overlaps"] = possible_twins(item["rows"])
    item["batches"] = list(batches(item["rows"]))
    check = Counter(k for group in item["batches"] for k in group)
    if check!=Counter(item["rows"].keys()):
        raise ValueError("Incomplete or duplicated review assignments")
    return item


def packet(item,number):
    if type(number) is not int or not 1<=number<=len(item["batches"]):
        raise ValueError("Choose a review batch from the inventory")
    result = []
    for key in item["batches"][number-1]:
        row = item["rows"][key]
        fields = {k:row[k] for k in ("room","kind","crop","what","detail") if row.get(k) is not None}
        if row["checkBox"]:
            fields["checkBox"] = True
        if key in item["overlaps"]:
            fields["compare"] = item["overlaps"][key]
        result.append(dict(key=key,**fields))
    return dict(photo=item["grid"]["photo"],original=item["original"],batch=number,
                review="Check on the source image. Room labels are provisional. Resolve overlap pairs before counting.",
                items=result)
