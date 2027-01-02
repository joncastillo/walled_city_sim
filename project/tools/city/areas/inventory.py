"""Build the persistent map work list from the resident plan and fitted game geometry."""
from collections import defaultdict
from functools import lru_cache
import json
import math
from pathlib import Path

from shapely import STRtree
from shapely.geometry import box, LineString, Point, Polygon

from areas.stages import digest, key
from fit import RESTRICTED
from plan import PROJECT, WORLD, entrances, local, lots, ring
from roof_clearance import reviewed

SCENE = "kowloon-persistent"
PROJECT_ID = "walled_city_sim"
DATA = WORLD/"ground/city/data"
SOURCES = PROJECT.parent/".local/places"
MAP = "project/world/kowloon/survey/city"
OUTSIDE = "project/apps/walking-map/surroundings.json"
BASE = "project/world/kowloon/ground/city/data/"


@lru_cache(None)
def data(name):
    return json.loads((DATA/(name+".json")).read_text("utf8"))


def anchor():
    return data("settings")["roofStart"]["lot"]


def reports():
    # Use the checked 03B import. A repeated view may have several evidence roles.
    from packet import read
    _,rows,_ = read(SOURCES)
    result = defaultdict(list)
    for r in rows:
        result[r["task"]].append(r)
    return {k:digest(sorted(v,key=lambda r:r["source"])) for k,v in result.items()}


def subjects():
    """Keep the old lane fits, their named replacements and reserved work outside the pool."""
    return {k:ring(r["at"]) for k,r in lots.items() if reviewed(k) and
            not str(r.get("previous")).startswith("trace/") and not k.startswith("km-")}


def index():
    polygons = subjects()
    start = data("settings")["roofStart"]
    origin = Point(start["x"],start["z"])
    keys = list(polygons)
    tree = STRtree(list(polygons.values()))
    result = {}
    for k,shape in polygons.items():
        direct = []
        x,z,u,v = shape.bounds
        eye = origin if k==start["lot"] else shape.centroid
        for i in tree.query(box(x-3,z-3,u+3,v+3)):
            other = keys[i]
            p = polygons[other]
            gap = shape.distance(p)
            if k==other or gap>3:
                continue
            direct.append(dict(id=other,gap=round(gap,2),distance=round(eye.distance(p),2)))
        result[k] = dict(kind="building",near=sorted(direct,key=lambda r:r["id"]))
    return result


def outskirts():
    """Only area outlines belong here. Keep spot heights and label positions as evidence."""
    rows = json.loads((PROJECT.parent/OUTSIDE).read_text("utf8"))
    for r in rows:
        if r["kind"] not in {"row","building","hill","court","field","site","park","parcel"}:
            continue
        if len(r["path"])<6:
            continue
        shape = Polygon([local(*p) for p in zip(r["path"][::2],r["path"][1::2],strict=True)])
        if shape.intersects(RESTRICTED):
            continue
        # The source sheet and centre distinguish repeated labels and unnamed rows.
        code = digest([r["kind"],r["sheet"],r["at"]])[:12]
        yield "edge-"+r["kind"]+"-"+code,r


def scope(name,kind,ref,topics,fingerprints,source,geometry,parent=None):
    look = {f"city-04/{n}":fingerprints[f"city-04/{n}"] for n in topics}
    exterior = kind=="surrounding"
    brief = "Reconstruct the visible exterior from accessible viewpoints." if exterior else (
        "Match the assigned "+kind+" to evidence. Separate observed, inferred and fictional details.")
    return dict(scene=SCENE,area=key(name),kind=kind,parent=parent,period="Hong Kong, 1989",
                brief=brief,view=ref,test="Test the view and collision from the nearest public route." if exterior
                else "Approach at eye height. Check scale, access and clearance in both directions.",
                inputs={"02":dict(location=digest(source),groups=look),"03":digest(geometry)},
                references=list(look),map=data("settings")["map"])


@lru_cache(None)
def by_lot():
    result = defaultdict(lambda:defaultdict(list))
    tables = ("walls","floors","roof-life","meters","pipes","aerials","balconies","leads",
              "finishes","doors","window-units","window-drying","balcony-doors")
    for name in tables:
        for row in data(name):
            k = row["id"] if name=="walls" else row.get("lot")
            if k:
                result[k][name].append(row)
    for rows in ("decks","links"):
        for row in data("roof-walk")[rows]:
            for k in row.get("lots",[row.get("lot")]):
                result[k][rows].append(row)
    return result


def building_scope(k,fingerprints):
    lot = lots[k]
    ref = MAP+"/lots/"+lot["area"]+"/"+k+".json"
    readings = [entrances[e] for e in lot["entrances"]]
    topics = ["07-addresses","05-services","06-roofs"]
    if lot["area"]=="yamen":
        topics.append("03-yamen")
    rec = scope(k,"building",ref,topics,fingerprints,[lot,readings],by_lot()[k])
    rec.update(lot=k,entrances={r["id"]:r.get("access","unresolved") for r in readings},
               height=lot["level"])
    return rec


def child_scopes(k,fingerprints):
    """Register drawn surfaces, not invented rooms or a guessed number of households."""
    pieces = by_lot()[k]
    if pieces.get("decks"):
        sources = {"resident":lots[k],"access":"project/docs/research/roof-and-plot-audit.md"}
        roof = {name:pieces.get(name) for name in ("roof-life","links","decks","aerials","pipes","leads")}
        rec = scope("roof-"+k,"roof",BASE+"roof-walk.json#"+k,["06-roofs","05-services"],
                    fingerprints,sources,roof,k)
        rec.update(lot=k,placement="inferred",crossings=[r["id"] for r in roof["links"] or []])
        yield rec
    for wall in pieces.get("walls",[]):
        if wall["kind"]!="wall":
            continue
        for f in wall["side"]:
            x,z,u,v,y,h = f[:6]
            if math.hypot(x-u,z-v)<1.75 or h-y<2.0:
                continue
            code = digest([x,z,u,v,y])[:12]
            fittings = [f,pieces.get("pipes"),pieces.get("meters"),pieces.get("balconies"),pieces.get("window-units")]
            for table in ("window-drying","balcony-doors"):
                if pieces.get(table):
                    fittings.append(pieces[table])
            rec = scope("wall-"+k+"-"+code,"wall",BASE+"walls.json#"+k+"/"+code,
                        ["05-services","09-streets"],fingerprints,lots[k],
                        fittings,k)
            rec.update(lot=k,face=f)
            yield rec


def alley_scopes(active,fingerprints):
    links = subjects()
    for row in data("paths"):
        for i in range(0,len(row["at"])-2,2):
            part = row["at"][i:i+4]
            line = LineString([part[:2],part[2:]])
            if line.length<1 or line.distance(RESTRICTED)<3:
                continue
            nearby = sorted(k for k in active if line.distance(links[k])<=2.25)
            if not nearby:
                continue
            code = row["id"].lower()+"-"+str(i//2+1)
            rec = scope("alley-"+code,"alley",BASE+"paths.json#"+code,
                        ["09-streets","05-services"],fingerprints,row,part)
            rec.update(segment=part,route=row["id"],lots=nearby)
            yield rec


def exterior_scope(k,row,fingerprints):
    rec = scope(k,"surrounding",OUTSIDE+"#"+k,["08-outskirts"],fingerprints,row,row)
    rec.update(sheet=row["sheet"],name=row["name"],feature=row["kind"])
    return rec
