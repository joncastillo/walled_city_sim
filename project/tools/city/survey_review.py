"""Recheck historical sites, closed traces and empty spaces without changing any game routes."""
import argparse
from collections import Counter
import json
from math import atan2, degrees, hypot
from pathlib import Path
import subprocess

from shapely.geometry import Point, Polygon, LineString
from shapely.ops import nearest_points

from fit import RESTRICTED
from geodesy import GRID, PRIMARY, grid, hk, on_sheet, resident
from hillside import COMPARISONS, EAST_HILL, WEST_HILL
from place_audit import audit, coords, data
from places import CITY, HO, MARKS, PLAN, SHEET, catalog
from plan import IMAGE, local, lots, pixel, ring, uncertain
from review_index import CH, OUT, PRIOR, index, library, report, select
from survey_marks import EARLY, EAST, WEST, readings
from surroundings import region

SOURCES = [PLAN,SHEET,GRID["sourcePrefix"]+EARLY]
AERIAL = GRID["sourcePrefix"]+"T11-NE-11A-82"
GAPS = {
    "lung-chun-130-128": ((450,559), "Lung Chun behind Nos. 128 and 130",
        "Both sheets show a narrow strip extending west from No. 10 towards 132. Keep the recess unfilled."),
    "yi-hok-west-40": ((368,418), "Yi Hok west return",
        "The recess has return edges on both sheets. The resident arrow alone cannot establish a passage through it."),
    "back-61-59": ((157,523), "Behind 61 and 59 beside Sai 1",
        "A dead end opens west on both sheets. The resident outline closes it. Leave clear until the end wall is checked."),
    "km-42-rear": ((656,127), "Rear of Kwong Ming 40 and 42",
        "Neither sheet shows an enclosed void here. Possible seam between traces. Do not fill or add a new room."),
}
TRACES = {
    "back-50-cut": "A narrow slot beside 50 and 57-56 appears on both sheets. No exit at the far end is established.",
    "east-24-inner": "No crossing between streets beside 24 and 26-28 on either sheet. Keep the resident notch unresolved.",
    "east-46": "The recess from the west below 46-52 ends near No. 4. Do not extend it to the opposite street.",
    "west-22-dashes": "No. 22 has lanes around its walls. Neither sheet shows the dashed route through the building.",
    "tai-chang-9-dashes": "Stepped edges by 9 and 7 do not confirm the diagonal line on the resident plan.",
    "east-12": "There is a small wedge between 12 and 10. Width, stairs and through access are unverified.",
    "west-58-recess": "The trace is by 52 and 17-19 despite its ID. The narrow slot on both sheets has no verified exit.",
    "back-ii-recess": "Both sheets show a dead end below 18A, west of 6-8. Retain the recess without adding a link.",
}
LABELS = {
    "back-water-tower": "The resident text might be a building name. No tower symbol appears here on either survey.",
    "yi-hok": "Long footprint and resident building name. Keep the site separate from the historic school relics.",
    "youth-centre": "Youth Centre appears on the resident plan. Neither survey identifies the operator in 1989.",
}
SITES = [
    ("fuk-tak-front","Fuk Tak Temple frontage",[PRIOR+"fuk-tak",PRIOR+"ho-shrine",HO+"114-2",CH+"fuk-tak",
        CITY+"026-P1",CITY+"026-P2",CITY+"027-P1",AERIAL,SHEET,GRID["sourcePrefix"]+EARLY],
        "The lintel reads Fuk Tak. Lettered posts, offset altar, open side and street vehicles match Ho 114-2. "
        "This is one shrine. The 1982 roof and 1984 and 1987 outlines give context. Keep the entrance bearing open."),
    ("tin-hau-front","Tin Hau threshold",[PRIOR+"tin-hau",CH+"tin-hau",CH+"tin-hau-front",HO+"114-1",
        CITY+"138-P0",CITY+"139-P0",CITY+"139-P1",SHEET,PLAN],
        "Columns, lit doorway, text, grille, tiled roof and debris above. Check the Lo Yan approach. "
        "The temple label and the resident outline do not align exactly. No automatic cut through the adjacent lot."),
    ("cannons","Lung Chun Road cannon remains",[PRIOR+"cannons",CH+"cannons",HO+"113"],
        "Two barrels sit low beside the mesh wall. Verify the offset, support and ground slope. Exclude later park mounts."),
    ("yamen-yard","Old people's centre courtyard",[CH+"yamen",HO+"112",CITY+"124-P0-1",CITY+"125-P0",SHEET],
        "Compare covered walks, pitched roofs and courtyard planting with the view from above dated 1990. "
        "The photograph alone cannot identify a specific 1989 occupant."),
    ("yamen-relics","Objects to look for in the Yamen and old school",[CH+"plan",CH+"yamen",PRIOR+"yamen"],
        "The article lists an inscribed tablet in the old people's centre, school lintel, couplets and stone lions. "
        "Establish pre-clearance positions before modelling. Check the Tin Hau stones separately."),
    ("wells","Three historic wells named in the article",[CH+"plan",CH+"yamen",SHEET,CITY+"topic-36"],
        "Look for a well in the old people's centre, "
        "one in \u5927\u4e95\u8857 and one in \u9f8d\u6d25\u6a6b\u5df7. "
        "Do not equate this preservation list with the supplier count or pair it automatically to either W."),
    ("food-lane","Food production street and workshop details",[CH+"food-lane",CH+"dim-sum",CH+"tables"],
        "Compare the repeated grille panels, counter, ledges, bins, preparation tables and ladder. "
        "No common address or specific kitchen confirmed."),
]
DISTRICTS = [
    ("north","Cemetery and Pui Man Tsuen",[WEST_HILL,EAST_HILL],
     "Use the November 1989 western stairs. The July 1987 west sheet differs. "
     "East of E837500 use September 1987 checked against September 1991. Do not place graves from an extent."),
    ("south-east","South and east of the Walled City",[EAST],
     "Compare the 1989 park, estate, ball courts and football field with the 1987 construction area. "
     "The substation and transformer outlines do not identify a feeder. Facade and storey matches remain open."),
    ("west","Junction Road, village and school",[WEST],
     "November 1989. Keep Hau Wong Temple, pavilion, swimming pool, cottages and football field separate. "
     "No individual address or entrance inferred from contiguous outlines."),
]


def entry(key,name,kind,sources,check,**extras):
    return dict(id=key,name=name,type=kind,target=1989,placement="hold",sources=sources,check=check,**extras)


def review(gaps):
    remaining = set(GAPS)
    rows = []
    for gap in gaps:
        matches = set(gap["neighbours"]) & remaining
        if len(matches)!=1 or gap["routes"]:
            raise ValueError("Recheck gap and access "+str(gap))
        key = matches.pop()
        remaining.remove(key)
        uv,name,why = GAPS[key]
        if list(map(round,pixel(*gap["xz"])))!=list(uv):
            raise ValueError("Recheck shifted gap "+key)
        rows.append(entry("gap-"+key,name,"enclosed space",SOURCES,why,uv=uv))
    if remaining or TRACES.keys()!=uncertain.keys():
        raise ValueError("Repeat source comparison for the revised plan")
    for k,note in TRACES.items():
        points = uncertain[k]["at"]
        rows.append(entry("trace-"+k,k,"unresolved trace",SOURCES,note,trace=points,
                          uv=list(LineString(points).centroid.coords[0])))
    for k,note in LABELS.items():
        centre = Polygon(lots[k]["at"]).centroid
        rows.append(entry("label-"+k,k,"plan label",SOURCES+[PRIOR+k],note,uv=list(centre.coords[0])))
    for r in readings():
        if r["previous"]:
            r["sources"].append(PRIOR+r["previous"])
        r.update(type="survey mark",uv=resident(r["point"]))
        if r["ink"]=="FB":
            r["sources"].append(GRID["sourcePrefix"]+WEST)
            r["check"]="Footbridge. "+r["check"]
        rows.append(r)
    for k,name,sources,note in SITES:
        rows.append(entry(k,name,"source comparison",sources,note))
    for k,name,sheets,note in DISTRICTS:
        keys = sheets+([COMPARISONS[s] for s in sheets] if k=="north" else [PRIMARY] if k=="south-east" else [])
        rows.append(entry("area-"+k,name,"district survey",[GRID["sourcePrefix"]+s for s in keys],note,sheets=sheets))
    return rows


def access(temple,paths,blocks):
    """Test possible sight lines in plan. No navigability or doorway follows from a clear line."""
    poly = Polygon(temple["xz"])
    edges = list(poly.exterior.coords)
    tests = []
    for i,(a,b) in enumerate(zip(edges,edges[1:])):
        q,r = grid(MARKS["fuk-tak"][i]),grid(MARKS["fuk-tak"][(i+1)%4])
        azimuth = round(degrees(atan2(q[1]-r[1],r[0]-q[0]))%360)
        x,z = LineString([a,b]).interpolate(.5,normalized=True).coords[0]
        dx,dz = b[0]-a[0],b[1]-a[1]
        f = (.85 if poly.exterior.is_ccw else -.85)/hypot(dx,dz)
        stand = Point(x+dz*f,z-dx*f)
        if stand.distance(poly)<.84:
            raise ValueError("Bad outward normal")
        for key in ("east-cut","east-park","east-33"):
            start = nearest_points(stand,paths[key])[1]
            probe = LineString([start,stand])
            if probe.distance(RESTRICTED)<.45:
                raise ValueError("Outside review area")
            d,block = min((probe.distance(other),k) for k,other in blocks.items())
            clearance = min(probe.distance(poly),d)
            tests.append(dict(route=key,edge=i,outwardDegrees=azimuth,fromXZ=list(start.coords[0]),
                              toXZ=list(stand.coords[0]),length=round(probe.length,2),nearestLot=block,
                              lotGap=round(d,2),shrineGap=round(probe.distance(poly),2),
                              clear24cm=clearance>=.24,clear45cm=clearance>=.45,
                              floor="unchecked",visibility="unchecked",entrance="unassigned"))
    return tests


def compare(rows,temple):
    paths = {r["id"]:LineString(coords(r["at"])) for r in data("paths")}
    blocks = {k:ring(r["at"]) for k,r in lots.items() if not ring(r["at"]).intersects(RESTRICTED)}
    measurements = {}
    for r in rows:
        if "uv" not in r:
            continue
        p = Point(local(*r["uv"]))
        shape = LineString([local(*q) for q in r["trace"]]) if "trace" in r else p
        if r.get("outline"):
            shape = ring([resident(q) for q in r["outline"]])
        if shape.intersects(RESTRICTED):
            raise ValueError("Outside review area "+r["id"])
        distance,route = min((shape.distance(path),k) for k,path in paths.items())
        measurements[r["id"]] = dict(atXZ=list(p.coords[0]),under=[k for k,g in blocks.items() if g.covers(p)],
            nearest=route,metres=round(distance,2),touching=[k for k,g in blocks.items() if g.intersects(shape)])
    districts = {}
    for district in [r for r in rows if "sheets" in r]:
        sheets = set(district["sheets"])
        included = [f for f in region() if set(f["sheet"].split("+"))<=sheets]
        districts[district["id"]] = dict(features=included,counts=dict(Counter(f["kind"] for f in included)))
    return dict(measurements=measurements,approaches=access(temple,paths,blocks),districts=districts)


def local_files():
    keys = [SHEET,GRID["sourcePrefix"]+EARLY]
    rows = select("select p.id,a.path,a.hash from photos p join assets a on p.asset=a.id "
                  f"where p.id in ('{keys[0]}','{keys[1]}') and a.status='ready'")
    storage = library().storage
    paths = {None:IMAGE}
    for k,path,h in rows:
        f = storage.locate(path,h)
        if storage.digest(f)!=h:
            raise ValueError(k)
        paths[k.split("/")[-1]]=f
    if len(paths)!=3:
        raise ValueError("Missing surveys")
    return paths


def sheets(rows,paths):
    """Rectify the original sheets into the resident frame for comparison only."""
    from PIL import Image,ImageDraw
    w,h = 328,236
    series = [("gaps","Enclosed spaces"),("trace-a","Uncertain cuts"),("trace-b","Uncertain recesses"),
              ("labels","Labels and gate"),("temples","Shrine, temple, well and footbridge"),
              ("latrines","Latrines and courtyard"),("structures","Ruin and temporary structures")]
    by_key = {r["id"]:r for r in rows}
    gaps = [by_key["gap-"+k] for k in GAPS]
    traces = [by_key["trace-"+k] for k in TRACES]
    groups = [gaps,traces[:4],traces[4:],[by_key["label-"+k] for k in LABELS]+[by_key["yamen-28"]]]
    for names in [("west-shrine","tin-hau","well-2a","south-fb"),("back-latrine","km-latrine","yamen-fb","yamen-steps"),
                  ("tai-ruin","east-temporary-north","east-temporary-middle","east-temporary-south")]:
        groups.append([by_key[k] for k in names])
    if paths:
        pages = [Image.new("RGB",(w*3,(h+23)*len(g)),"white") for g in groups]
        limit = Image.MAX_IMAGE_PIXELS
        try:
            Image.MAX_IMAGE_PIXELS = 220000000
            for col,source in enumerate([None,PRIMARY,EARLY]):
                with Image.open(paths[source]) as im:
                    gray = im.convert("L")
                for page,items in zip(pages,groups,strict=True):
                    draw = ImageDraw.Draw(page)
                    for j,row in enumerate(items):
                        x,y = row["uv"]
                        def at(a,b):
                            p = x+(a-w/2)/4.2,y+(b-h/2)/4.2
                            return on_sheet(hk(p),source) if source else p
                        u,v = at(0,0)
                        m,n = at(1,0)
                        s,t = at(0,1)
                        view = gray.transform((w,h),Image.Transform.AFFINE,(m-u,s-u,u,n-v,t-v,v),
                                              Image.Resampling.BILINEAR,fillcolor="white")
                        left,top = col*w,j*(h+23)
                        page.paste(view,(left,top+23))
                        draw.text((left+4,top+3),str(source or "Plan")+" / "+row["id"],fill="black")
                        a,b = left+w//2,top+23+h//2
                        for sign in (-1,1):
                            draw.line([a+sign*15,b,a+sign*26,b],fill="#0077dd",width=2)
                            draw.line([a,b+sign*15,a,b+sign*26],fill="#0077dd",width=2)
                gray.close()
        finally:
            Image.MAX_IMAGE_PIXELS = limit
        for page,(key,_) in zip(pages,series,strict=True):
            page.save(OUT/(key+".png"))
    return [(key+".png",title) for key,title in series]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos",action="store_true")
    parser.add_argument("--probe",action="store_true",help="check current game geometry and carrying clearance")
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    places = catalog()
    audit_result = audit(places,json.loads((OUT/"routes.json").read_text()))
    rows = review(audit_result["gaps"])
    details = compare(rows,places["fuk-tak"])
    details["gaps"] = audit_result["gaps"]
    pictures = sheets(rows,local_files() if args.photos else None)
    intro = ("Compare the resident plan, May 1987 and November 1984. Thin gaps are held clear. "
             "Straight lines from three paths to four faces of Fuk Tak test horizontal space only. "
             "They do not establish a route, a floor or an entrance.")
    report("survey","Map and street evidence",rows,details,intro,pictures)
    if args.probe:
        mesh = OUT/"probe-mesh.json"
        subprocess.run(["node",str(Path(__file__).with_name("mesh-check.mjs")),str(mesh),str(OUT/"survey.json")],check=True)
        result = json.loads(mesh.read_text())["sites"]
        if len(result["stops"])!=len(details["approaches"]):
            raise ValueError("Missing approach check")
        details["probes"] = result
        text = []
        for key in ("approaches","carrying"):
            for r in result[key]:
                good = sum(v["status"]=="clear" for v in r["results"])
                text.append(f'{r["radius"]:.2f} m radius / {key}, {good} of {len(r["results"])} directions clear.')
        for well in result["wells"]:
            text.append(f'{well["route"]} passes both ways at {well["carryRadius"]:.2f} m. '
                        f'The rim is visible at {well["visible"]} of {well["samples"]} points within 4 m.')
        print(" ".join(text))
        report("survey","Map and street evidence",rows,details,intro+" "+" ".join(text),pictures)
    print(len(rows),"evidence notes,",len(details["measurements"]),"checks,",len(details["approaches"]),"probes")
    if args.publish:
        index("survey",rows)


if __name__=="__main__":
    main()
