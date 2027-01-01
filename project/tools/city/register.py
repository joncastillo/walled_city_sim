"""Compile a coordinate register. Redrawing and querying it needs no source image."""
import argparse
from collections import Counter
from functools import lru_cache
import json
import math
from pathlib import Path
import subprocess

from shapely.geometry import LineString, Point, Polygon

import datum
import estate
import estate_roofs
import earlier
import elevation
import geodesy
import places
import survey_marks
import fixtures
import housing
import oblique
from fit import BENDS, DETAILED, RESTRICTED
from plan import (SCALE, approaches, covers, entrances, local, lots, pixel, read,
                  routes, stairs, uncertain)
from shells import Model, clean, pieces

LABELS = read("streets")
SOURCES = LABELS["sources"]
RESIDENT = SOURCES["r"]
ESTATE = [geodesy.GRID["sourcePrefix"]+s for s in ["11-NE-11A-11", "11-NW-15B-9", "11-NW-15B-10"]]
TOWER = [geodesy.GRID["sourcePrefix"]+s for s in ["T11-NE-11A-82","T11-NW-15B-82"]]
NAMES = {
    "yi-hok":"Yi Hok Building", "old-peoples-centre":"Old People's Centre",
    "youth-centre":"Youth Centre", "yamen-hall":"Yamen hall",
    "mei-po-house":"Mei Po House", "mei-tung-house":"Mei Tung House",
    "back-latrine":"Latrine off the back road", "km-latrine":"Latrine near Kwong Ming Street",
    "back-water-tower":"Unverified label off the back road", "km-3-1":"Kwong Wing", "km-3A-4A":"Mei's building",
    "tai-chang-8":"8 Tai Chang Street", "tai-chang-10":"10 Tai Chang Street",
    "tai-chang-12":"12 Tai Chang Street", "ttt-26":"26 Tung Tau Tsuen Road"
}
ALIASES = {"yi-hok":["Lung Chun Free School Building","Longjin Free School site"],
           "tai-chang-12":["Lee Pui Yuen's general store, probable frontage"],
           "tai-chang-10":["Ho Chi Kam's barber shop, provisional"]}
OWNERS = {"km-3-1":"kwong-wing","km-3A-4A":"meis-building"}


def point(p):
    return [round(float(v),5) for v in p]


def points(seq):
    return [point(p) for p in seq]


def xy(seq):
    return points(pixel(*p) for p in seq)


def xyz(seq):
    return points(local(*p) for p in seq)


def polygons(geometry):
    return [[points(r.coords[:-1]) for r in [p.exterior,*p.interiors]] for p in pieces(clean(geometry))]


@lru_cache(None)
def occupied():
    program = Path(__file__).with_name("retained.mjs")
    return json.loads(subprocess.check_output(["node",str(program)],text=True))


def dimension(a,b):
    return round(math.dist(a,b),4)


def footprint(key,b,scene):
    row = lots.get(key)
    if b.kind == "bridge":
        # Storeys over a lane take the traced outline of the covered passage.
        row = dict(at=covers[key[5:]]["at"],area="over a lane",entrances=[],boundary="traced")
    plan = b.plan
    if key in DETAILED:
        actual = Polygon(occupied()[key]["footprint"])
    else:
        actual = b.footprint()
    if row:
        px = row["at"]
    else:
        # Unshifted Lands Department silhouette in addition to the actual fitted podium.
        block = estate.SOURCE["mei-tung" if key=="mei-tung-house" else "mei-po"]
        px = points(geodesy.drawing(q) for q in housing.outline(key))
        plan = Polygon(xyz(px))
    if not actual.is_empty:
        assert not actual.intersects(RESTRICTED.buffer(-.001)),key
    xz = xyz(px)
    name = NAMES.get(key)
    inside = plan.representative_point().coords[0]
    info = dict(name=name,aliases=ALIASES.get(key,[]),
                nameBasis="scene" if key in OWNERS else "map or address" if name else "unresolved",
                area=row["area"] if row else "estate",
                owner=scene+"/"+OWNERS[key] if key in OWNERS else None,
                previous=row.get("previous") if row else block["id"],
                source=[RESIDENT] if row else ESTATE, uv=px,xz=xz,
                inside=point(inside),bounds=point(plan.bounds),
                lengths=[dimension(p,xz[(i+1)%len(xz)]) for i,p in enumerate(xz)],
                areaM2=round(plan.area,3),groundM=0,datum=datum.estimate(pixel(*inside)),
                grid=points(geodesy.hk(p) for p in px),
                perimeterM=round(Polygon([geodesy.hk(p) for p in px]).length,3),
                outline=row["boundary"] if row else "survey with estimated registration",
                fitted=polygons(actual),doors=row["entrances"] if row else [],
                stairReserve=polygons(b.reserve),roof="roof/"+key,
                volumes=[dict(kind=kind,base=lo,top=hi,xz=polygons(p),
                              **(dict(feature=b.identities[i]) if i in b.identities else {}))
                         for i,(kind,lo,hi,p) in enumerate(b.plates)])
    if not row:
        info["registration"] = "Period grid first. The playable geometry is fitted separately at the gate."
        info["grid"] = points(housing.outline(key))
    if key in DETAILED:
        info["sceneGeometry"] = occupied()[key]
    if key == "yi-hok":
        info["source"].append(SOURCES["p"])
        info["note"]="Earlier school site. No evidence here of school use in the plot year."
    return info


def roof(model,key,b):
    # Geometry may be retained, based on two views, or a provisional extrusion.
    # Do not count a match to a frontage as a survey of the back of its roof.
    src = []
    rise = b.h
    outline = "provisional extrusion"
    access = "unverified"
    shape = polygons(model.roofs[key]) if key in model.roofs else []
    evidence = None
    additions = None
    matched = False
    if key in DETAILED:
        saved = occupied()[key]
        rise = saved["floors"][-1]
        src = [saved["source"]]
        shape = [[points(saved["footprint"])]]
        outline = "retained scene envelope"
        access = "retained stair to level " + str(len(saved["floors"])-1)
    elif b.kind == "estate":
        src = ESTATE
        outline = "1989 surveyed base, estimated roof"
        if key=="mei-tung-house":
            src = [*src,*TOWER,*estate_roofs.ROOFS["source"]]
            info = estate_roofs.record()
            sections = []
            for item,(name,h,p,joint) in zip(info["sections"],estate.lengths,strict=True):
                assert name==item["id"]
                sections.append(dict(item,xz=polygons(p),uv=points(geodesy.drawing(q) for q in item["grid"])))
            evidence = dict(info,sections=sections,edgeUV=sections[0]["uv"],
                            scope="upper lengths west of retained slab",heightBasis="highest fitted deck",
                            fit="Rear podium tapers to retained shop depth. Stair overhang and rear supports unresolved.",
                            rearBeforeFit=polygons(estate.support))
            matched = sum(r["used"] for r in info["pairs"])>=2
            outline = "1982 upper lengths, 1989 oblique checks, estimated joints"
    elif b.kind in ("two views","street elevation"):
        evidence = (elevation if b.kind=="street elevation" else oblique).reading(key)
        src = [r["source"] for r in evidence["records"]]
        matched = len({r["source"] for r in evidence["records"] if r.get("used",True)})>=2
        outline = "traced front, estimated returns" if matched else "single elevation, estimated returns"
        additions = evidence["additions"] or None
    elif b.kind == "trace":
        src = ["world/kowloon/survey/trace.json"]
    elif b.kind == "sculpture":
        src = ["world/kowloon/survey/city/sculpture.json"]
        outline = "estimate from the bronze park model"
    elif b.kind == "film":
        src = ["world/kowloon/survey/city/film.json"]
        outline = "estimate from the 1988 aerial film"
    unresolved = elevation.open_items(key)
    if key in earlier.EDGES:
        compare=earlier.check(key,evidence["crown"])
        evidence=dict(evidence,earlier=compare)
        src.append(earlier.SOURCE)
        unresolved.extend(earlier.questions(key,evidence["datum"]))
    if unresolved and not src:
        src = [elevation.D["id"]]
        outline = "unresolved upper wall, provisional extrusion"
    return dict(building=key,height=round(rise,4),limits=point([min(rise,b.lo),max(rise,b.hi)]),
                basis="existing scene" if key in DETAILED else b.kind,
                observed=matched,verified=False,outline=outline,unresolved=unresolved,
                xz=shape,readings=evidence,additions=additions,access=access,source=src)


def match_streets():
    groups = {}
    for street in LABELS["streets"]:
        for key in street["segments"]:
            assert key not in groups,key
            groups[key] = street["id"]
    return groups


def inventory(scene):
    model = Model()
    out = {}
    def add(kind,key,**values):
        name = kind+"/"+key
        if name in out:
            raise ValueError("Repeated map record "+name)
        out[name] = dict(id=name,layer=kind,key=key,**values)
    add("sheet","resident",version=2,scene=scene,size=[850,672],source=SOURCES,
        registration=dict(origin=[746,454],target=[0,8],scale=SCALE,
                          matrix=[[93*26/9090,-21*26/9090],[21*26/9090,93*26/9090]],
                          units="uv = plan pixels right/down. xz = metres in the game. y up.",
                          precision="Ink and local fits are estimates. 0.5 px is about 0.14 m.",
                          controls=read("../control-points"),grid=geodesy.GRID,
                          spans=list(geodesy.distances())),
        basis=dict(uv="Drawing readings. Some boundaries are obscured or cropped.",
                   xz="Playable transform before individual fits. Lengths and areas use this frame.",
                   fitted="Metres in the original game. Volumes use these coordinates.",
                   grid="Estimated HK1980 eastings and northings in metres. perimeterM uses this frame.",
                   datum="Interpolated ground mPD at inside. No surveyed thresholds.",
                   height="Provisional roof deck above local grade, or retained scene level. Check limits.",
                   openings="Unknown widths and thresholds remain null. Panel sizes are estimates."),
        obliques={k:v for k,v in oblique.DATA.items() if k not in ("fronts","additions")},
        earlier=dict(earlier.DATA,localFit=earlier.camera()),
        elevation={k:v for k,v in elevation.D.items() if k not in ("fronts","features")},
        rings="Join last vertex to first. Polygon sets use exterior then inner rings.",
        lines="Open lines, in reading order. A contact in plan does not prove vertical access.",
        estate=estate.SOURCE,estateControl=housing.CONTROL,estateCheck=housing.check(),estateRoofs=estate_roofs.ROOFS)
    panels = {}
    for k,b in model.buildings.items():
        add("building",k,**footprint(k,b,scene),retained=model.existing.get(k))
        for e,x,z,u,v,w,d,h in b.panels:
            panels[e]=dict(xz=point([x,z]),direction=point([u,v]),width=w,depth=d,head=h,
                           threshold=0,status="open leaf, interior reserved, dimensions estimated")
        add("roof",k,**roof(model,k,b))
    for row,part in fixtures.fixtures(model):
        lot = row["lot"]
        if row["type"] == "panel":
            _, x, _, z, u, _, v, _, _ = part["beams"][0]
            uv = [pixel(x, z), pixel(u, v)]
            sources = row["sources"]
            status = "Provisional face placement on a closed enclosure."
        elif row["type"] == "lid":
            uv = [pixel(*p) for p in [*row["at"],row["at"][0]]]
            sources = row["sources"]
            status = "Traced from the park model. The lid is typical, not recorded here."
        else:
            item = elevation.FRONTS[lot]
            x1,_,x2,_ = row["at"]
            uv = [elevation.position(item,x,d) for x in (x1,x2) for d in row["depth"]]
            uv = [uv[0],uv[1],uv[3],uv[2],uv[0]] if uv[0]!=uv[1] else [uv[0],uv[2]]
            sources = [fixtures.SOURCE["source"]]
            status = fixtures.SOURCE["status"]
        node = scene+"/resident/"+part["id"]
        add("fixture",lot+"/"+row["id"],object=node,owner=node.rpartition("/")[0],
            name=part["name"],building=lot,type=row["type"],uv=uv,xz=xyz(uv),
            grid=points(geodesy.hk(p) for p in uv),source=sources,
            status=status,reading=row,geometry=part)
    add("link","workshop",**occupied()["crossing"])
    for key,r in entrances.items():
        anchor = r["at"]
        add("entrance",key,building=r["building"],edge=r["edge"],side=r["side"],
            uv=r["arrow"],tip=r["tip"],wall=anchor,xz=point(local(*r["arrow"])),
            tipXZ=point(local(*r["tip"])),wallXZ=point(local(*anchor)) if anchor else None,
            route=r["route"],width=r["width"],threshold=r["threshold"],
            grid=point(geodesy.hk(r["arrow"])),wallGrid=point(geodesy.hk(anchor)) if anchor else None,
            reading=r["access"],status=model.sides[key],fitted=panels.get(key),source=[RESIDENT])
    for key,r in stairs.items():
        add("stair",key,uv=r["at"],xz=point(local(*r["at"])),floor=r["level"],source=[RESIDENT])
    for family,records in [("walkway",approaches),("uncertain",uncertain)]:
        for key,r in records.items():
            line = LineString(xyz(r["at"]))
            crossed = [k for k,b in model.buildings.items() if b.plan.intersection(line).length>.05]
            add(family,key,uv=r["at"],xz=xyz(r["at"]),floor=r["floor"],dot=r.get("dot"),
                through=crossed,farDoor=None,open=False,source=[RESIDENT])
    for key,r in covers.items():
        head,lo,hi,shape=model.covers[key]
        add("overhead",key,uv=r["at"],xz=xyz(r["at"]),clearance=r["clearance"],
            headEstimate=head,limits=[lo,hi],fitted=polygons(shape),upperPassage=False,source=[RESIDENT])
    for key,pts in LABELS["edges"].items():
        add("line",key,uv=pts,xz=xyz(pts),source=[RESIDENT],status="estimated")
    for key,a,b,path,verdict in LABELS["blue"]:
        add("exit",key,uv=[a,b],xz=xyz([a,b]),route=path,status=verdict,source=[RESIDENT])
    groups = match_streets()
    paths = dict(model.paths)
    paths["kwong-ming"] = [(0,8),(0,-18),*BENDS]
    paths["tung-tsing"] = []
    for key,pts in paths.items():
        row = routes.get(key)
        source = [RESIDENT]
        if row:
            uv = row["at"]
            status = row["evidence"]
            if status=="park":
                source.append(SOURCES["p"])
        elif key in {"kwong-ming","tung-tsing"}:
            uv = LABELS["edges"][key+"-centre"]
            status = "retained" if pts else "partial, outside survey"
        else:
            status = "fit"
            source = ESTATE
            if key=="tung-tau-tsuen-road":
                stations=sorted({x for x,_ in estate.near+estate.far})
                uv=xy(estate.along(x,.5) for x in stations)
            else:
                uv = xy(pts)
        add("route",key,street=groups.get(key),uv=uv,xz=xyz(uv),fitted=points(pts),
            grid=points(geodesy.hk(p) for p in uv),
            status=status,source=source,level=0,length=round(LineString(xyz(uv)).length,3))
    for row in LABELS["streets"]:
        paths=[out["route/"+s] for s in row["segments"]]
        add("street",row["id"],name=row["name"],status=row["status"],segments=row["segments"],
            source=[SOURCES[row["source"]]],uv=[r["uv"] for r in paths],xz=[r["xz"] for r in paths],
            grid=[r["grid"] for r in paths],fitted=[r["fitted"] for r in paths])
    tap = read("../tai-chang")["tap"]["at"]
    add("place","standpipe",uv=tap,xz=point(local(*tap)),building="tai-chang-8",
        status="provisional, original working tap retained",source=[RESIDENT])
    for key, feature in places.catalog().items():
        if key == "standpipe":
            out["place/standpipe"].update(source=feature["sources"], evidence=feature)
        if "uv" not in feature:
            continue
        uv = feature["uv"]
        add("place",key,name=feature["name"],source=feature["sources"],status=feature["status"],
            uv=uv[0],xz=feature["xz"][0],outlineUV=uv if len(uv)>1 else [],evidence=feature)
    for row in survey_marks.readings():
        uv = point(geodesy.resident(row["point"]))
        outline = points(geodesy.resident(p) for p in row["outline"])
        add("place",row["id"],name=row["name"],source=row["sources"],status="survey reading, hold placement",
            uv=uv,xz=point(local(*uv)),outlineUV=outline,evidence=row)
    return out


def verify(data):
    counts=Counter(row["layer"] for row in data.values())
    assert counts["building"]==counts["roof"]==len(lots)+2+len(covers)
    assert counts["entrance"]==len(entrances)
    assert counts["stair"]==len(stairs)
    assert counts["walkway"]==len(approaches)
    assert set(r["dot"] for r in data.values() if r["layer"]=="walkway")==set(stairs)
    assert counts["street"]==len(LABELS["streets"])
    assert counts["exit"]==len(LABELS["blue"])
    assert counts["link"]==1
    for id,row in data.items():
        assert row["id"]==id
        kind = row["layer"]
        if kind=="place":
            assert math.dist(pixel(*row["xz"]),row["uv"])<.00005,id
            assert not RESTRICTED.covers(Point(row["xz"])),id
        if kind in {"building","line","route","walkway","overhead","uncertain","exit"}:
            for p,q in zip(row["uv"],row["xz"],strict=True):
                assert math.dist(pixel(*q),p)<.00005,(id,p,q)
        if kind=="building":
            assert row["roof"] in data
            for door in row["doors"]:
                assert data["entrance/"+door]["building"]==row["key"]
            for p,q in zip(row["uv"],row["grid"],strict=True):
                assert math.dist(geodesy.drawing(q),p)<.00005,id
            assert all(item["top"]>item["base"] for item in row["volumes"])
            assert row["volumes"] or row["retained"],id
        if kind=="roof":
            lo,hi = row["limits"]
            assert 0<lo<=row["height"]<=hi,id
            if row["observed"]:
                assert len(set(row["source"]))>=2 and row["readings"]
            if row["readings"]:
                assert row["source"] and len(row["readings"]["edgeUV"])>=2
                assert row["observed"] or row["basis"]=="street elevation"
        if kind=="fixture":
            assert row["object"].startswith(row["owner"]+"/")
            assert row["geometry"]["lot"]==row["building"]
            assert "roof/"+row["building"] in data
            assert row["geometry"]["beams"] and (row["reading"].get("at") or row["reading"].get("span"))
        if kind=="link":
            ends = row["ends"]
            assert len(ends)==2 and ends[0]["building"]!=ends[1]["building"]
            assert ends[0]["y"]==ends[1]["y"]
            for end in ends:
                floors=data["building/"+end["building"]]["sceneGeometry"]["floors"]
                assert abs(floors[end["floor"]]-end["y"])<.001
        if kind=="street":
            for key in row["segments"]:
                assert data["route/"+key]["street"]==row["key"]
        if kind=="entrance" and row["building"]:
            assert "building/"+row["building"] in data
        if kind in {"entrance","exit"} and row["route"]:
            assert "route/"+row["route"] in data or "street/"+row["route"] in data,row["route"]
    return dict(counts)


def save(scene, destination):
    """Include the live data, not a dependency on a compiler or on the source scans."""
    from build import OUT
    from replay import save_bundle
    data = inventory(scene)
    counts = verify(data)
    save_bundle(destination, scene, data, OUT)
    return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path",type=Path,help="New private map bundle (.zip)")
    parser.add_argument("--scene",default="lane-20261220")
    args = parser.parse_args()
    print(save(args.scene,args.path))
