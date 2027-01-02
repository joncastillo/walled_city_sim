"""Link every object to the pictures, plans and rules it comes from. The records are in the scene database.

    python references.py            count the links and check that no object is left out
    python references.py --publish  sync only the persistent map
    python references.py --legacy   inspect detailed scenes in the archived catalog
    python references.py ID         the sources of one object
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT/"tools/workflow"),str(Path(__file__).parent/"areas")]
from inventory import SCENE as MAP, PROJECT_ID
import register                                # noqa: E402
import detail_evidence                         # noqa: E402
from plan import SURVEY, entrances             # noqa: E402

DATA = ROOT/"project/world/kowloon/ground/city/data"
SCENE = "lane-20261220"
PLAN = register.RESIDENT
SHEET = register.ESTATE[0]
BOOK = "library/city-1993/"
HO = "library/ho-1986/"
VIEWS = "library/kowloon-views/v1/"
RESIDENT = SCENE+"/resident"
FILM = "library/yt/m9PZ05NLDww/"
CODE = "project/tools/city/"

# Sources that are not in the picture library.
OTHER = {
    **detail_evidence.OTHER,
    "world/kowloon/survey/city/sculpture.json":("Heights from photographs of the bronze park model","project/world/kowloon/survey/city/sculpture.json","model"),
    "world/kowloon/survey/city/film.json":("Heights from the 1988 aerial film","https://www.youtube.com/watch?v=m9PZ05NLDww","film"),
    "world/kowloon/survey/trace.json":("Traced plan of Kwong Ming Street, with storey counts","https://github.com/hoeksemaa/kowloon-walled-city","data"),
    "world/kowloon/buildings/kwong-wing/plan.ts":("Our own building, made up for the game","project/world/kowloon/buildings/kwong-wing/plan.ts","rule"),
    "world/kowloon/buildings/mei-building/plan.ts":("Our own building, made up for the game","project/world/kowloon/buildings/mei-building/plan.ts","rule"),
    "https://www.nationalgeographic.com/history/article/kowloon-walled-city-history":("National Geographic, Kowloon Walled City history","https://www.nationalgeographic.com/history/article/kowloon-walled-city-history","picture"),
    "Bronze model in Kowloon Walled City Park, traced from a public photograph flattened at each roof":("Bronze model in Kowloon Walled City Park, traced from a public photograph",None,"model"),
}
RULES = {
    **detail_evidence.RULES,
    "levels":("Usual height for a building of this size and position","project/world/kowloon/survey/city/levels.json"),
    "finishes":("Wall colours and later storeys in the same proportions as the buildings we can see",CODE+"finishes.py"),
    "services":("Estimated positions for pipes, meter boards, floors and drains",CODE+"services.py"),
    "balcony-doors":("Inferred doors between rooms and existing balconies",CODE+"balcony_doors.py"),
    "window-drying":("Inferred racks and poles under window sills. The households are unknown",CODE+"window_drying.py"),
    "window-units":("Inferred window units fitted to the painted openings. The households are unknown",CODE+"window_units.py"),
    "distribution":("Provisional private supply, unit circuits and isolation points",CODE+"connections.py"),
    "roof-clearance":("Estimated landing space and clearance from other roof fittings",CODE+"roof_clearance.py"),
    "roof-wires":("Estimated positions and routing around occupied parts of the roof",CODE+"roof_wires.py"),
    "roof-holds":("The aerial comparisons do not verify the proposed hut",CODE+"roof_holds.py"),
    "fixtures":("Inferred fittings, depth and support from visible outlines",CODE+"fixtures.py"),
    "groups":("Map grouping for browsing, without independent geometry",CODE+"register.py"),
    "rooftops":("Aerials, cables, planks and ladders placed on the roofs",CODE+"rooftops.py"),
    "roof-life":("Stair heads, huts, washing and castoffs placed on the roofs",CODE+"roof_life.py"),
    "faces":("Balconies, doors and side walls fitted to each building",CODE+"faces.py"),
    "paths":("Ground between the buildings",CODE+"paths.py"),
    "standpipe":("Provisional public tap by 8 Tai Chang Street","project/world/kowloon/ground/city/street.ts"),
    "greenery":("Plants near the places where photographs show them",CODE+"greenery.py"),
    "own-building":("Our own building, made up for the game","project/world/kowloon/buildings"),
    "unrecorded":("Built for the game. Nobody recorded which reference was used",None),
    "compound":("Yamen roofs and windows",CODE+"compound.py"),
}

# The end of the ID, then pictures of the same sort of thing, then the rule that placed it.
KINDS = [
    (r"^street/tai-chang/standpipe$",[BOOK+"036-P0",BOOK+"039-P0-1/standpipe"],"standpipe"),
    (r"/fuse-box(-\d+)?/|/main-fuse$",[BOOK+"047-P1/fuse-board"],"services"),
    (r"/meters(-\d+)?/.+$",[BOOK+"047-P1/meters-close",BOOK+"047-P0/meter-rows"],"services"),
    (r"/meters(-\d+)?$",[BOOK+"046-P0/meter-bank",BOOK+"047-P0/meter-rows"],"services"),
    (r"/main(-\d+)?$|/house-cable(-\d+)?/",[BOOK+"047-P1",FILM+"t01281/power-tails"],"services"),
    (r"/pipes/soil-",[HO+"058-2","library/lane/girard-DTbaR0cEq4z-02/corner-pipe",FILM+"t00267/ground-pipe"],"services"),
    (r"/pipes/water-",[BOOK+"037-P0/wall-pipes"],"services"),
    (r"/pipes/tank-",[],"services"),
    (r"/pipes/(rain|gutter|vent)-",[],"services"),
    (r"/floors/|/stair-rail/",[BOOK+"048-P0"],"services"),
    (r"/party/",[],"faces"),
    (r"/balcony/",["library/blue6",BOOK+"158-P0-1"],"faces"),
    (r"/roof/aerial-|/aerial-lead/",[BOOK+"173-P0",BOOK+"206-P1"],"rooftops"),
    (r"/roof/(crossing|ladder|plank|step)",[],"rooftops"),
    (r"/roof/stair-head",[BOOK+"205-P4"],"roof-life"),
    (r"/roof/raised-",[BOOK+"198-P0",BOOK+"203-P0"],"roof-life"),
    (r"/roof/hut-",[BOOK+"203-P0",BOOK+"205-P0"],"roof-life"),
    (r"/roof/castoffs-",[BOOK+"205-P0"],"roof-life"),
    (r"/roof/washing-",[BOOK+"198-P0",BOOK+"202-P0"],"roof-life"),
    (r"/roof/weeds",[BOOK+"199-P0"],"roof-life"),
    (r"^water/",[HO+"059-2",BOOK+"041-P0/overhead-pipes"],"services"),
    (r"^power/",[HO+"059-2",FILM+"t01129/overhead-cables"],"services"),
    (r"^drain/",[HO+"058-1"],"services"),
    (r"/walls/balcony-door-",[BOOK+"158-P0-2"],"balcony-doors"),
    (r"/walls/window-ac-",[BOOK+"013-P0",BOOK+"118-P0","library/hk-period-minden-1993"],"window-units"),
    (r"/walls/window-\d+|/roof/tiles",[BOOK+"124-P0-1"],"compound"),
    (r"^ground/",[],"paths"),
]

# Comparisons for a particular scene object. They do not identify the address.
LANE = "library/yt/kLJoN37UmYI/t00261"
SEEN = [
    ("building/back-23-21/walls/e140",LANE+"/street-number","look","example"),
    ("building/back-23-21/walls",LANE,"look","example"),
    ("yard/west-awning-1","library/yt/CtI9Ehu_hQA/t00014/sheet-awning","look","example"),
    ("yard/west-awning-2","library/yt/CtI9Ehu_hQA/t00014/sheet-awning","look","example"),
]


def load(path):
    return json.loads(path.read_text(encoding="utf8"))


def ids():
    return [i for part in load(SURVEY/"objects.json")["objects"].values() for i in part]


def city(book=None):
    """Rows of object, source, what it tells, and basis."""
    if book is None:
        book = register.inventory(SCENE)
    fronts = load(SURVEY/"fronts.json")
    photo = {k:re.match(r"library/\w+",v)[0] for k,v in fronts["photos"].items()}
    trees = load(SURVEY/"trees.json")
    marks = load(SURVEY/"yards.json")
    fixture = {r["object"].partition("/resident/")[2]:r for r in book.values() if r["layer"] == "fixture"}
    drying = {r["id"]:r["source"] for r in load(DATA/"window-drying.json")}
    fitted = {r["balcony"] for r in load(DATA/"balcony-doors.json")}
    out = set(SEEN)

    def add(name, source, tells, basis):
        out.add((name,source,tells,basis))

    def height(name, lot):
        row = book.get("roof/"+lot)
        found = [s for s in (row["source"] if row else []) if s != register.elevation.D["id"] or row["readings"]]
        readings = (row or {}).get("readings") or {}
        used = {r["source"] for r in readings.get("records",[]) if r.get("used",True)}
        for pair in readings.get("pairs",[]):
            if pair.get("used"):
                used.update(v["source"] for v in pair["views"])
        for source in found:
            direct = row["observed"] and source in used
            add(name,source,"height","rule" if source.endswith("plan.ts") else "read" if direct else "example")
        if not used or not row["observed"]:
            add(name,"rule/levels","height","rule")

    def outline(name, lot):
        row = book.get("building/"+lot)
        out.update(location(name,row))

    def colour(name, lot):
        row = FRONTS.get(lot)
        add(name,*((photo[row[0]],"colour","read") if row else ("rule/finishes","colour","rule")))

    FRONTS = fronts["lots"]
    for name in ids():
        part = name.split("/")
        lot = part[1] if part[0] == "building" else None
        if name in drying:
            add(name,BOOK+drying[name],"look","example")
            add(name,"rule/window-drying","place","rule")
            continue
        if name in fixture:
            recorded = fixture[name]
            for source in recorded["source"]:
                if recorded["type"] not in ("panel","lid"):
                    add(name,source,"look","read")
                elif recorded["type"]=="lid":
                    add(name,BOOK+"205-P4","look","example")
                add(name,source,"place","example" if recorded["type"] in ("panel","lid") else "read")
            add(name,"rule/fixtures","look","rule")
            add(name,"rule/fixtures","place","rule")
            continue
        kind = next((k for k in KINDS if re.search(k[0],name)),None)
        if kind:
            _,pictures,rule = kind
            for picture in pictures:
                add(name,picture,"look","example")
            add(name,"rule/"+rule,"place","rule")
            if name in fitted:
                add(name,BOOK+"158-P0-2","look","example")
                add(name,"rule/balcony-doors","place","rule")
            if "/pipes/tank-" in name or name.endswith("/downfeed"):
                add(name,BOOK+"topic-36","place","example")
                add(name,"rule/distribution","place","rule")
            if re.search(r"/pipes/tank-\d+$",name):
                add(name,detail_evidence.LANE+"ground-15","look","example")
            if rule=="rooftops":
                if "/roof/aerial-" in name or "/aerial-lead/" in name:
                    add(name,"rule/roof-wires","place","rule")
                else:
                    add(name,BOOK+"topic-202","place","example")
                    add(name,"rule/roof-clearance","place","rule")
            if "/roof/hut-" in name:
                add(name,"rule/roof-holds","place","rule")
                add(name,"rule/roof-clearance","place","rule")
            if name.endswith("/roof/tiles"):
                outline(name,lot)
                height(name,lot)
            if part[0] == "ground":
                add(name,PLAN,"place","example")
                add(name,SHEET,"place","example")
            if "/floors/" in name:
                height(name,lot)
        elif lot and re.fullmatch(r"walls|roof|added-storeys",part[2]) and len(part) == 3:
            outline(name,lot)
            height(name,lot)
            if part[2] != "roof":
                colour(name,lot)
        elif lot and part[2] == "walls":
            if part[3] in entrances:
                add(name,PLAN,"place","read")
            add(name,"rule/faces","place","rule")
            add(name,"rule/faces","look","rule")
        elif lot and part[2] == "roof":
            height(name,lot)
            add(name,"library/park-model-3d/model","look","example")
            add(name,"rule/rooftops","place","rule")
        elif part[0] == "overhead":
            add(name,PLAN,"place","read")
            add(name,"rule/levels","height","rule")
        elif part[0] in ("tree","shrub"):
            south = part[1].startswith("lung-chun")
            # Only the individual tree columns appear in the panorama.
            # The hedge is divided at regular intervals for rendering.
            individual = south and part[0]=="tree"
            for source in (trees["south"]["source"],) if south else (BOOK+"124-P0-1",BOOK+"125-P0"):
                add(name,source,"look","read" if individual else "example")
                if individual:
                    add(name,source,"place","read")
            add(name,"rule/greenery","place","rule")
        elif part[0] == "yard":
            add(name,marks["wall" if "wall" in name else "sheds"]["source"],"place","read")
        elif part[0] == "well":
            well = next(w for w in marks["wells"] if w["id"]==part[1])
            add(name,well["source"],"place","read")
            add(name,well["look"],"look","example")
    return out


def location(name,row):
    """Trace the registered footprint without promoting a fitted or obscured edge."""
    if not row:
        return {(name,"rule/faces","place","rule")}
    traced = row.get("outline") in {"traced","survey with estimated registration"}
    links = set()
    for source in row["source"]:
        # 11-NW-15B-10 postdates the story. It is only a comparison.
        specific = traced and source in (PLAN,SHEET,"astra-city-20261230/photo/11-NW-15B-9")
        links.add((name,source,"place","read" if specific else "example"))
    if not traced:
        links.add((name,"rule/faces","place","rule"))
    return links


def resident_links(name, index, book):
    """An old scene node can group objects or alias an ID in the mesh registry."""
    if name in (RESIDENT,RESIDENT+"/street",RESIDENT+"/building",RESIDENT+"/overhead"):
        return {(name,"rule/groups","place","rule")}
    if not name.startswith(RESIDENT+"/"):
        return set()
    key = name[len(RESIDENT)+1:]
    saved = index.get(key)
    if not saved and key.endswith("/roof"):
        saved = index.get(key+"/tiles")
    if saved:
        return {(name,source,tells,basis) for source,tells,basis in saved}
    row = book.get(key)
    if not row:
        return set()
    if row["layer"]=="building":
        return location(name,row)
    if row["layer"]=="street":
        basis = "read" if row["status"]=="label" else "example"
        return {(name,src,"place",basis) for src in row["source"]} | {(name,"rule/paths","place","rule")}
    if row["layer"]=="overhead":
        return {(name,src,"place","example") for src in row["source"]} | {(name,"rule/levels","height","rule")}
    return set()


def role(name):
    """Compare the same opening, wall or fitting in the same kind of room."""
    match = re.search(r"/\d+f-([^/]+/.+)$",name)
    return match[1] if match else name.rsplit("/",1)[-1]


def detailed(query,mapped=None,book=None):
    """Keep exact references, shared comparisons and inherited map evidence separate."""
    if book is None:
        book = register.inventory(SCENE)
    index = defaultdict(set)
    for key,source,tells,basis in (city(book) if mapped is None else mapped):
        index[key].add((source,tells,basis))
    sets = dict(query("select id,name from reference_sets where id not like '%fable%'"))
    def basis(name,source):
        if "/meis-building/" in name or "/kwong-wing/" in name:
            return "example"
        return "read" if sets.get(source)=="primary" else "example"
    refs = defaultdict(set)
    for name,photo,cutout in query("select object,photo,cutout from object_references where object not like '%fable%'"):
        refs[name].update(v for v in (photo,cutout) if v)
    module = defaultdict(set)
    for name,file in query("select id,component from objects where component is not null and id not like '%fable%'"):
        module[file,None if "#" in file else role(name)].update(refs.get(name,()))
    out = {(name,s,"look",basis(name,s)) for name,own in refs.items() for s in own}
    without,fictional = 0,0
    nodes = query("select id,object,module from nodes where id not like '%fable%'")
    for name,obj,file in nodes:
        own = refs.get(obj or name,())
        shared = module.get((file,None if file and "#" in file else role(name)),())
        inherited = resident_links(name,index,book)
        if not inherited and not own and not shared:
            inherited = detail_evidence.comparisons(name,file)
        if own or shared:
            inherited = {r for r in inherited if r[2]!="look"}
            out |= {(name,s,"look",basis(name,s)) for s in own} or {(name,s,"look","example") for s in shared}
        out.update(inherited)
        if not own and not shared and not inherited:
            made_up = ("/meis-building" in name or "/kwong-wing" in name or
                       detail_evidence.legacy_shell(name,file))
            out.add((name,"rule/own-building" if made_up else "rule/unrecorded","look","rule"))
            without += not made_up
            fictional += made_up
    return out,len(nodes),without,fictional


def titles(used, query):
    """One row for each source: from the library, the scene photographs, or the lists above."""
    known = {i:d for i,d in query("select id,description from library union all select id,description from photos union all select id,description from cutouts")}
    rows,missing = [],[]
    for source in sorted(used):
        if source in OTHER:
            title,link,kind = OTHER[source]
        elif source.startswith("rule/"):
            (title,link),kind = RULES[source[5:]],"rule"
        elif source in known:
            review = known.get(VIEWS+source[len(BOOK):]) if source.startswith(BOOK) else None
            title,link = (review or known[source] or source)[:300],None
            if source.startswith(BOOK+"topic-"):
                kind = "data"
            elif source in (PLAN,*register.ESTATE,register.SOURCES["p"],BOOK+"214-P0",BOOK+"215-P0"):
                kind = "plan"
            else:
                kind = "model" if "park-model" in source else "picture"
        else:
            missing.append(source)
            continue
        rows.append((source,title,link,kind))
    assert not missing,missing
    return rows


def check_primary(links,query):
    """A later comparison or an image of the game cannot be a direct reading."""
    categories = dict(query("select id,name from reference_sets where id not like '%fable%'"))
    wrong = {s for _,s,_,basis in links if basis=="read" and categories.get(s)!="primary"}
    if wrong:
        raise ValueError(f"Review {len(wrong)} sources without a primary classification: {sorted(wrong)[:4]}")


def gaps(links):
    by_id = {}
    for key,source,tells,basis in links:
        if "fable" in key.lower():
            continue
        by_id.setdefault(key,{}).setdefault(tells,set()).add(basis)
    for key,row in sorted(by_id.items()):
        missing = [field for field in ("place","look") if "read" not in row.get(field,())]
        if missing:
            yield dict(object=key,missing=missing,
                       support={field:sorted(values) for field,values in row.items()})


def main():
    import service
    import d1
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("object",nargs="?")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--legacy",action="store_true")
    mode.add_argument("--publish",action="store_true")
    parser.add_argument("--gaps",action="store_true")
    args = parser.parse_args()
    query = lambda sql: service.query(sql)[0]["rows"]
    target = lambda sql: service.query(sql,map_name=MAP)
    mapped = lambda sql: target(sql)[0]["rows"]
    if args.object:
        if args.publish or args.gaps:
            parser.error("Use an object ID alone to look up its sources")
        lookup = query if args.legacy else mapped
        name = args.object if args.legacy else args.object.removeprefix(RESIDENT+"/").removeprefix(MAP+"/resident/")
        found = lookup(d1.statement("select tells,basis,title,coalesce(s.link,s.id) from object_sources o join sources s on s.id=o.source where object=? order by 1,2",(name,)))
        if not found:
            raise SystemExit("No source entry on this map")
        for tells,basis,title,link in found:
            print(f"{tells} ({basis}): {title[:90]} [{link}]")
        return
    book = register.inventory(SCENE if args.legacy else MAP)
    links,everything = city(book),ids()
    bare = set(everything)-{r[0] for r in links}
    assert not bare,f"{len(bare)} objects have no source: {sorted(bare)[:8]}"
    seen = {r[0] for r in links if r[3] == "read"}
    pictured = {r[0] for r in links if r[3] != "rule"}
    print(f"mapped city: {len(everything)} objects, {len(links)} links. {len(seen)} read from a source, "
          f"{len(pictured-seen)} from an example, {len(everything)-len(pictured)} from our own rule only")
    if args.legacy:
        more,count,without,fictional = detailed(query,links,book)
        print(f"detailed scenes: {count} objects, {len(more)} links, {fictional} in the two made-up buildings, {without} with no recorded reference")
        links |= more
    check_primary(links,query)
    if args.gaps:
        file = ROOT/".local/places"/("source-gaps.jsonl" if args.legacy else "persistent-gaps.jsonl")
        file.parent.mkdir(exist_ok=True,parents=True)
        counts = Counter()
        with file.open("w",encoding="ascii") as out:
            for row in gaps(links):
                out.write(json.dumps(row,sort_keys=True)+"\n")
                counts.update(row["missing"])
        print("Missing direct evidence",dict(counts),file.name)
    rows = titles({r[1] for r in links},query)
    print("sources",len(rows),dict(Counter(r[3] for r in rows)))
    if not args.publish:
        return
    from source_links import publish
    if mapped("select id,project from scenes") != [[MAP,PROJECT_ID]]:
        raise ValueError("Check the destination map database")
    print("published",MAP,publish(links,rows,mapped,target))


if __name__ == "__main__":
    main()
