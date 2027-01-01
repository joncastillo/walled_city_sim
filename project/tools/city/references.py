"""Link every object to the pictures, plans and rules it comes from. The records are in the scene database.

    python references.py            count the links and check that no object is left out
    python references.py --publish  also replace the records in the scene database
    python references.py ID         the sources of one object
"""
from collections import Counter
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT/"tools/workflow")]
import register                                # noqa: E402
from plan import SURVEY, entrances             # noqa: E402

DATA = ROOT/"project/world/kowloon/ground/city/data"
SCENE = "lane-20261220"
PLAN = register.RESIDENT
SHEET = register.ESTATE[0]
BOOK = "library/city-1993/"
FILM = "library/yt/m9PZ05NLDww/"
CODE = "project/tools/city/"

# Sources that are not in the picture library.
OTHER = {
    "world/kowloon/survey/city/sculpture.json":("Heights from photographs of the bronze park model","project/world/kowloon/survey/city/sculpture.json","model"),
    "world/kowloon/survey/city/film.json":("Heights from the 1988 aerial film","https://www.youtube.com/watch?v=m9PZ05NLDww","film"),
    "world/kowloon/survey/trace.json":("Traced plan of Kwong Ming Street, with storey counts","https://github.com/hoeksemaa/kowloon-walled-city","data"),
    "world/kowloon/buildings/kwong-wing/plan.ts":("Our own building, made up for the game","project/world/kowloon/buildings/kwong-wing/plan.ts","rule"),
    "world/kowloon/buildings/mei-building/plan.ts":("Our own building, made up for the game","project/world/kowloon/buildings/mei-building/plan.ts","rule"),
    "https://www.nationalgeographic.com/history/article/kowloon-walled-city-history":("National Geographic, Kowloon Walled City history","https://www.nationalgeographic.com/history/article/kowloon-walled-city-history","picture"),
    "Bronze model in Kowloon Walled City Park, traced from a public photograph flattened at each roof":("Bronze model in Kowloon Walled City Park, traced from a public photograph",None,"model"),
}
RULES = {
    "levels":("Usual height for a building of this size and position","project/world/kowloon/survey/city/levels.json"),
    "finishes":("Wall colours and later storeys in the same proportions as the buildings we can see",CODE+"finishes.py"),
    "services":("Pipes, meters, floors and drains placed the way a plumber and an electrician would",CODE+"services.py"),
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
    (r"/pipes/soil-",["library/lane/girard-DTbaR0cEq4z-02/corner-pipe",FILM+"t00267/ground-pipe"],"services"),
    (r"/pipes/water-",[BOOK+"037-P0/wall-pipes"],"services"),
    (r"/pipes/tank-",[BOOK+"196-P0"],"services"),
    (r"/pipes/",[BOOK+"048-P0"],"services"),
    (r"/floors/|/stair-rail/",[BOOK+"048-P0"],"services"),
    (r"/party/",[],"faces"),
    (r"/balcony/",["library/blue6",BOOK+"158-P0-1"],"faces"),
    (r"/roof/aerial-|/aerial-lead/",[BOOK+"173-P0",BOOK+"035-P0"],"rooftops"),
    (r"/roof/(crossing|ladder|plank|step)",["library/kwc-roofs/girard-kai-tak-view-1990"],"rooftops"),
    (r"/roof/stair-head",[BOOK+"205-P4",BOOK+"205-P2"],"roof-life"),
    (r"/roof/raised-",[BOOK+"205-P2",BOOK+"202-P0"],"roof-life"),
    (r"/roof/hut-",[BOOK+"203-P0",BOOK+"205-P0"],"roof-life"),
    (r"/roof/castoffs-",[BOOK+"205-P0"],"roof-life"),
    (r"/roof/washing-",[BOOK+"202-P0"],"roof-life"),
    (r"/roof/weeds",[BOOK+"204-P0"],"roof-life"),
    (r"^water/",[BOOK+"041-P0/overhead-pipes"],"services"),
    (r"^power/",[FILM+"t01129/overhead-cables"],"services"),
    (r"^drain/",[],"services"),
    (r"/walls/window-|/roof/tiles",[BOOK+"124-P0-1"],"compound"),
    (r"^ground/",[],"paths"),
]

# Single objects that a picture shows, or very likely shows.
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


def city():
    """Rows of object, source, what it tells, and basis."""
    book = register.inventory(SCENE)
    finishes = {r["lot"]:r for r in load(DATA/"finishes.json")}
    fronts = load(SURVEY/"fronts.json")
    photo = {k:re.match(r"library/\w+",v)[0] for k,v in fronts["photos"].items()}
    trees = load(SURVEY/"trees.json")
    marks = load(SURVEY/"yards.json")
    fixture = {r["object"].partition("/resident/")[2]:r for r in book.values() if r["layer"] == "fixture"}
    fit = {r["id"]:r for r in load(DATA/"walls.json") if r["kind"] not in ("parapet","enclosure")}
    out = set(SEEN)

    def add(name, source, tells, basis):
        out.add((name,source,tells,basis))

    def height(name, lot):
        row = book.get("roof/"+lot)
        found = [s for s in (row["source"] if row else []) if s != register.elevation.D["id"] or row["readings"]]
        for source in found:
            add(name,source,"height","rule" if source.endswith("plan.ts") else "read")
        if not found:
            add(name,"rule/levels","height","rule")

    def outline(name, lot):
        row = book.get("building/"+lot)
        for source in row["source"] if row else [PLAN]:
            add(name,source,"place","read")

    def colour(name, lot):
        row = FRONTS.get(lot)
        add(name,*((photo[row[0]],"colour","read") if row else ("rule/finishes","colour","rule")))

    FRONTS = fronts["lots"]
    for name in ids():
        part = name.split("/")
        lot = part[1] if part[0] == "building" else None
        if name in fixture:
            for source in fixture[name]["source"]:
                add(name,source,"look","read")
            outline(name,lot)
            continue
        kind = next((k for k in KINDS if re.search(k[0],name)),None)
        if kind:
            _,pictures,rule = kind
            for picture in pictures:
                add(name,picture,"look","example")
            add(name,"rule/"+rule,"place","rule")
            if part[0] == "ground":
                add(name,PLAN,"place","read")
                add(name,SHEET,"place","example")
            if "/floors/" in name:
                height(name,lot)
        elif lot and re.fullmatch(r"walls|roof|added-storeys",part[2]) and len(part) == 3:
            outline(name,lot)
            height(name,lot)
            if part[2] != "roof":
                colour(name,lot)
        elif lot and part[2] == "walls":
            add(name,PLAN,"place","read") if part[3] in entrances else add(name,"rule/faces","place","rule")
            add(name,"rule/faces","look","rule")
        elif lot and part[2] == "roof":
            height(name,lot)
            add(name,"library/park-model-3d/model","look","example")
            add(name,"rule/rooftops","place","rule")
        elif part[0] == "overhead":
            add(name,PLAN,"place","read")
            add(name,"rule/levels","height","rule")
        elif part[0] in ("tree","shrub"):
            yamen = "yamen" in name or not name.split("/")[1].startswith("lung-chun")
            for source in (BOOK+"124-P0-1",BOOK+"125-P0") if yamen else (trees_source(trees),):
                add(name,source,"look","example" if yamen else "read")
            add(name,"rule/greenery" if yamen else trees_source(trees),"place","rule" if yamen else "read")
        elif part[0] == "yard":
            add(name,marks["wall" if "wall" in name else "sheds"]["source"],"place","read")
        elif part[0] == "well":
            add(name,SHEET,"place","read")
            add(name,marks["wells"][0]["look"],"look","example")
    return out


def trees_source(trees):
    return re.search(r'"source": "(library/[\w]+)"',json.dumps(trees))[1]


def detailed(query):
    """Objects in the detailed scenes. Only references that somebody already recorded are used."""
    refs = {}
    for name,photo,cutout in query("select object,photo,cutout from object_references"):
        refs.setdefault(name,set()).add(photo or cutout)
    module = {}
    for name,file in query("select id,component from objects where component is not null"):
        module.setdefault(file,set()).update(refs.get(name,()))
    out,without,fictional = set(),0,0
    for name,own in refs.items():
        out |= {(name,s,"look","read") for s in own}
    nodes = query("select id,object,module from nodes")
    for name,obj,file in nodes:
        own,shared = refs.get(obj,()),module.get(file,())
        out |= {(name,s,"look","read") for s in own} or {(name,s,"look","example") for s in shared}
        if not own and not shared:
            made_up = "/meis-building" in name or "/kwong-wing" in name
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
            title,link = (known[source] or source)[:300],None
            kind = "plan" if source in (PLAN,*register.ESTATE,register.SOURCES["p"]) else "model" if "park-model" in source else "picture"
        else:
            missing.append(source)
            continue
        rows.append((source,title,link,kind))
    assert not missing,missing
    return rows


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
    query = lambda sql: service.query(sql)[0]["rows"]
    if len(sys.argv) > 1 and sys.argv[1] not in ("--publish","--gaps"):
        name = sys.argv[1].replace("'","''")
        for tells,basis,title,link in query(f"select tells,basis,title,coalesce(s.link,s.id) from object_sources o join sources s on s.id=o.source where object='{name}' order by 1,2"):
            print(f"{tells} ({basis}): {title[:90]} [{link}]")
        return
    links,everything = city(),ids()
    bare = set(everything)-{r[0] for r in links}
    assert not bare,f"{len(bare)} objects have no source: {sorted(bare)[:8]}"
    seen = {r[0] for r in links if r[3] == "read"}
    pictured = {r[0] for r in links if r[3] != "rule"}
    print(f"mapped city: {len(everything)} objects, {len(links)} links. {len(seen)} read from a source, "
          f"{len(pictured-seen)} from an example, {len(everything)-len(pictured)} from our own rule only")
    more,count,without,fictional = detailed(query)
    print(f"detailed scenes: {count} objects, {len(more)} links, {fictional} in the two made-up buildings, {without} with no recorded reference")
    links |= more
    if "--gaps" in sys.argv:
        target = ROOT/".local/places/source-gaps.jsonl"
        target.parent.mkdir(exist_ok=True,parents=True)
        counts = Counter()
        with target.open("w",encoding="ascii") as out:
            for row in gaps(links):
                out.write(json.dumps(row,sort_keys=True)+"\n")
                counts.update(row["missing"])
        print("Missing direct evidence",dict(counts),target.name)
    rows = titles({r[1] for r in links},query)
    print("sources",len(rows),dict(Counter(r[3] for r in rows)))
    if "--publish" not in sys.argv:
        return
    text = lambda v: "null" if v is None else "'"+str(v).replace("'","''")+"'"
    values = lambda rows: ",".join("("+",".join(map(text,r))+")" for r in rows)
    ordered = sorted(links)
    service.query("\n".join([(ROOT/"tools/workflow/023.sql").read_text(),"delete from object_sources;","delete from sources;",
        f"insert into sources values {values(rows)};",
        *(f"insert into object_sources values {values(ordered[n:n+400])};" for n in range(0,len(ordered),400))]))
    saved = query("select count(*),count(distinct object) from object_sources")[0]
    assert saved[0] == len(links),saved
    print("published",saved)


if __name__ == "__main__":
    main()
