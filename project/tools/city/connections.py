"""Check the persistent map's service graph. The old lane is available for comparison.

    python connections.py            build, check and count
    python connections.py --publish  sync the named map database
    python connections.py --verify   compare live records, ignoring the current switch states
    python connections.py --legacy   inspect the old map and its authored rooms

The drawn pipes and cables give the order. A switch, valve or pump that nobody has drawn yet is "estimated".
"""
import argparse
from collections import Counter, defaultdict
import json
import math
from pathlib import Path
import re
import sys

import shapely as sh
from shapely.geometry import LineString, Point, Polygon

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT/"tools/workflow"),str(Path(__file__).parent/"areas")]
from inventory import SCENE as MAP, PROJECT_ID
from plan import SURVEY, local, lots          # noqa: E402
from service_links import COLUMNS, Links      # noqa: E402
from services import levels, main_at, tap     # noqa: E402
from service_units import assignments         # noqa: E402

DATA = ROOT/"project/world/kowloon/ground/city/data"
SCENE = "lane-20261220"
MEI_TOP = 11          # the roof storey of Mei's building, "top" in its plan.ts
STREET = SCENE+"/street-board"

# Objects in the detailed buildings, by the last part of their name.
APPLIANCES = [
    ("lamp",r"wing lamp|(shop dentist )?lamp|(lane|shop) .*tube light|road shop tube|lane bulb|shop caged bulb",("power",)),
    ("street lamp",r"road lamp post",("power",)),
    ("fan",r"thing ceiling fan|shop (salon|box) fan|fan",("power",)),
    ("television",r"(home |home kitchen )?tv",("power",)),
    ("fridge",r"(home |shop drinks |shop wahsing )?fridge|shop meat freezer",("power",)),
    ("machine",r"shop noodle mixer|shop hood dryer|shop salon radio|shop radio cassette|radio",("power",)),
    ("toilet",r"wing toilet|home seated toilet|toilet",("water","sewage")),
    ("basin",r"wall basin|shop basin|(home kitchen )?sink",("water","sewage")),
    ("shower",r"shower",("water","sewage")),
    ("tap",r"tap|lane basin tap",("water",)),
    ("stove",r"(home kitchen )?stove",("gas",)),
]


class Net:
    def __init__(self, drawn):
        self.parts,self.feeds,self.flips,self.drawn,self.latest = {},set(),set(),drawn,[]
        self.slots = []

    def add(self, name, kind, home=None, action="none", stores=0, state=1, basis=None, **sources):
        """sources: the service, then one ID or a list of IDs that can each supply it."""
        self.parts.setdefault(name,dict(id=name,kind=kind,home=home,action=action,state=state,stores=stores,
                                        basis=basis or ("drawn" if name in self.drawn else "estimated")))
        # The feeds of the last part added, so a switch can join the circuit of its lamp.
        self.latest = [(name,service,source) for service,rows in sources.items()
                       for source in ([rows] if isinstance(rows,str) else rows)]
        for service,rows in sources.items():
            for source in [rows] if isinstance(rows,str) else rows:
                self.feeds.add((name,service,source))
        return name

    def feeds_of(self, name):
        return [f for f in self.latest if f[0] == name]

    def switch(self, lamp, *switches):
        """Wire the switches so the lamp starts on. One of any number is up."""
        supply = [source for part,service,source in self.feeds_of(lamp) if service == "power"]
        for n,name in enumerate(switches):
            self.add(name,"switch",self.parts[lamp]["home"],"flip",state=int(n == 0),power=supply)
            self.flips.add((lamp,name))


def table(name):
    return json.loads((DATA/(name+".json")).read_text(encoding="utf8"))


def mains(net, runs, kind):
    """Walk from the main road along touching pipes or cables. Each one is fed by the one before it."""
    rows = [r for r in runs if r["kind"] == kind]
    lines = [LineString(list(zip(r["at"][::2],r["at"][1::2]))) for r in rows]
    tree = sh.STRtree(lines)
    first = min((i for i,r in enumerate(rows) if "/link/" not in r["id"]),key=lambda i:lines[i].bounds[1])
    seen,queue,loose = {first:None},[first],[]
    while queue:
        i = queue.pop(0)
        for j in sorted(tree.query(lines[i].buffer(.03),predicate="intersects")):
            if j not in seen:
                seen[j] = i
                queue.append(j)
        if not queue:
            left = [j for j in range(len(rows)) if j not in seen]
            if left:
                # A gap in the drawing. Join across it at the shortest place and count it.
                done = list(seen)
                j,near = min(((j,min(done,key=lambda i:lines[i].distance(lines[j]))) for j in left),
                             key=lambda p:lines[p[0]].distance(lines[p[1]]))
                seen[j] = near
                loose.append(round(lines[j].distance(lines[near]),2))
                queue.append(j)
    for i,before in seen.items():
        name = rows[i]["id"]
        source = "supply/"+kind if before is None else rows[before]["id"]
        if kind == "water" and "/link/" not in name:
            source = net.add(name+"/valve","valve",action="cut",water=source)
        net.add(name,"main pipe" if kind == "water" else "main cable",**{kind:source})
    print(kind,"mains",len(rows),"gaps bridged, metres",loose)
    return lambda p:rows[int(tree.nearest(Point(p)))]["id"]


def delivery(net, lot, inlet):
    """An unresolved supplier link. Do not allocate a public tap or a neighbour's tank."""
    return net.add(lot + "/delivery", "unlocated delivery", water=inlet, basis="estimated")


def channels(net, rows):
    """Match the mouth drawn in services.ts to the actual channel bed, including holes."""
    beds, names = [], []
    for row in rows:
        rings = [list(zip(r[::2],r[1::2],strict=True)) for r in row["shape"]]
        bed = Polygon(rings[0],rings[1:])
        if not bed.is_valid or bed.is_empty:
            raise ValueError("Invalid channel bed " + row["id"])
        beds.append(bed)
        names.append(net.add(row["id"],"lane drain",rain="outfall/rain"))
    tree = sh.STRtree(beds)

    def outlet(p):
        (x,z),(nx,nz),side = p["at"],p["out"],p["side"]
        mouth = Point(x+nx*.07-nz*side*.1, z+nz*.07+nx*side*.1)
        near = tree.query(mouth, predicate="dwithin", distance=.034)
        if len(near) == 1:
            return names[near[0]]
        # Water can run along a lane, but its fall and destination are unverified.
        return net.add(p["id"].replace("soil-","runoff-"),"surface runoff",rain="outfall/rain")
    return outlet


def city(net):
    runs,pipes,boards = table("runs"),table("pipes"),table("meters")
    for name,kind in (("supply/power","power supply"), ("supply/water","private water supply"),
                      ("supply/sewer","sewer"), ("outfall/rain","unlocated rain outfall"), ("supply/air","broadcast")):
        net.add(name,kind)
    cable,pipe = mains(net,runs,"power"),mains(net,runs,"water")
    stairs = {}
    for b in boards:
        name,lot = b["id"],"building/"+b["lot"]
        main = net.add(name.replace("meters","main"),"building cable",power=cable(main_at(b)))
        fuse = net.add(name+"/main-fuse","main fuse",action="cut",power=main)
        for storey,homes in b["serves"]:
            for k in range(1,homes+1):
                meter = f"{name}/{storey}-{k}"
                net.add(meter,"meter",meter,"cut",power=fuse)
                net.add(meter.replace("/meters","/fuse-box"),"fuse box",meter,"cut",power=meter)
        if lot not in stairs:
            own = net.add(name+"/stairs","meter",lot+"/stairs","cut",power=fuse)
            stairs[lot] = net.add(lot+"/fuse-box/stairs","fuse box",lot+"/stairs","cut",power=own)
            for k in range(b["rows"]):
                lamp = net.add(f"{lot}/stair-lamp/{k}","lamp",lot+"/stairs",power=stairs[lot])
                net.switch(lamp,f"{lot}/stair-switch/{k}-below",f"{lot}/stair-switch/{k}-above")
    outlet = channels(net,table("drains"))
    tanks = {p["lot"]:p["id"].replace("soil-","tank-") for p in pipes if p["tank"]}
    branches = defaultdict(list)
    for p in pipes:
        lot = "building/"+p["lot"]
        part = lambda kind: p["id"].replace("soil-",kind+"-")
        tank_out = tanks.get(p["lot"])
        feed = tank_out+"/valve" if tank_out and not p["tank"] else pipe(tap(p))
        riser = net.add(part("water")+"/valve","valve",action="cut",water=feed)
        riser = net.add(part("water"),"water pipe",water=riser)
        if p["tank"]:
            if lot not in stairs:
                raise ValueError("Missing shared pump circuit for " + lot)
            power = stairs[lot]
            pump = net.add(part("pump"),"pump",lot+"/stairs",water=riser,power=power)
            tank = net.add(part("tank"),"roof tank",stores=1,water=pump)
            net.add(tank+"/valve","valve",action="cut",water=tank)
        # City of Darkness pp. 37-38 describes pumped storage and downfeeds.
        # The drawing has no evidence for a four-storey bypass from the street.
        source = riser if tank_out else delivery(net,part("water"),riser)
        if p["tank"]:
            source = net.add(part("water")+"/downfeed","water pipe",water=tank+"/valve")
        ground = net.add(part("water")+"/floor-0","valve",action="cut",water=source)
        branches[lot,0].append(ground)
        below = net.add(p["id"],"sewage pipe",sewage="supply/sewer")
        for k,_ in enumerate(levels(p["h"],p["rows"]),1):
            valve = net.add(f"{part('water')}/floor-{k}","valve",action="cut",water=source)
            branches[lot,k].append(valve)
            below = net.add(f"{p['id']}/floor-{k}","sewage pipe",sewage=below)
            net.add(f"{part('toilet')}/floor-{k}","toilet",water=valve,sewage=below)
        if p["eave"]:
            rain = net.add(part("rain"),"rain pipe",rain=outlet(p))
            net.add(part("gutter"),"gutter",rain=rain)
    # A board slot represents an estimated home, not a surveyed subdivision.
    # Share one isolation point per unit, not one meter per room.
    stops = defaultdict(list)
    banks = {b["id"]:b for b in boards}
    net.slots = list(assignments(boards))
    for slot in net.slots:
        b = banks[slot.board]
        unit = slot.meter
        net.add(unit+"/room-circuit","room circuit",unit,power=slot.box)
        lot = "building/"+slot.lot if slot.lot else None
        valves = branches.get((lot,slot.level))
        if valves:
            source = valves[(slot.number-1) % len(valves)]
        elif slot.lot in tanks:
            source = tanks[slot.lot]+"/valve"
        elif slot.lot!=b["lot"]:
            # A shared meter board gives no evidence of a shared water supply.
            source = delivery(net,lot or slot.board+"/unassigned","supply/water")
        else:
            main = net.add(lot+"/estimated-inlet","valve",action="cut",water=pipe(b["at"]))
            source = delivery(net,lot,main)
        stops[source].append(net.add(unit+"/stop-valve","valve",unit,"cut",water=source))
    # Where a floor stack has a matching unit, put the modelled fixture
    # downstream of exactly one stop. Unmatched stacks remain communal.
    for part,service,source in list(net.feeds):
        if service == "water" and net.parts[part]["kind"] == "toilet" and stops.get(source):
            stop = stops[source][0]
            net.feeds.remove((part,service,source))
            net.feeds.add((part,service,stop))
            net.parts[part]["home"] = net.parts[stop]["home"]
    aerials = {a["id"] for a in table("aerials")}
    for name in sorted(aerials):
        net.add(name,"aerial",signal="supply/air")
    for lead in table("leads"):
        source = lead["id"].replace("/aerial-lead/","/roof/aerial-")
        if source in aerials:
            net.add(lead["id"],"aerial lead",signal=source)
    return cable,pipe


def rooms(net, nodes, cable, pipe):
    """The detailed buildings: a meter, fuse box, switches and valves for each home and shop."""
    rows = {r[0]:r for r in nodes}
    def above(name, kinds):
        while name in rows and rows[name][2] not in kinds:
            name = rows[name][1]
        return name
    centres = {}
    for name,lot in (("meis-building","km-3A-4A"),("kwong-wing","km-3-1")):
        outline = lots[lot]["at"][0] if isinstance(lots[lot]["at"][0][0],list) else lots[lot]["at"]
        centres[SCENE+"/"+name] = local(*[sum(p[i] for p in outline)/len(outline) for i in (0,1)])
    net.add(STREET,"street board",action="cut",power="supply/power")
    # Reserve feeds independently of furniture. A dry room gets a circuit,
    # but only a wet fixture gets a branch beyond the home's stop valve.
    circuits, valves = {}, {}
    for name,parent,kind,_,level in sorted(nodes):
        if kind not in ("apartment","room","common"):
            continue
        home = above(name,("apartment","common"))
        if home not in rows:
            raise ValueError("Unowned room "+name)
        building = rows[home][1]
        if building not in centres and not home.startswith(SCENE+"/south-block/"):
            raise ValueError("Check building supply "+home)
        # The south facade studies have no surveyed street tie-in.
        feed = cable(centres[building]) if building in centres else "supply/power"
        inlet = pipe(centres[building]) if building in centres else "supply/water"
        board = net.add(building+"/main-fuse","main fuse",action="cut",power=feed)
        meter = net.add(home+"/meter","meter",home,"cut",power=board)
        box = net.add(home+"/fuse-box","fuse box",home,"cut",power=meter)
        circuits[name] = net.add(name+"/room-circuit","room circuit",home,power=box)
        if kind == "apartment":
            main = net.add(building+"/main-valve","valve",action="cut",water=inlet)
            riser = net.add(building+"/water-riser","water pipe",water=main)
            supply = riser
            if building in centres:
                # Both detailed roofs have modelled tanks. Their fill circuit
                # and downfeed are inferred. Keep pump loads off private meters.
                common = building+("/stair" if building.endswith("/meis-building") else "/ground-floor")
                shared = net.add(common+"/meter","meter",common,"cut",power=board)
                panel = net.add(common+"/fuse-box","fuse box",common,"cut",power=shared)
                pump = net.add(building+"/pump","pump",common,power=panel,water=riser)
                tank = net.add(building+"/header-tank","roof tank",stores=1,water=pump,basis="drawn")
                outlet = net.add(tank+"/valve","valve",action="cut",water=tank)
                supply = net.add(building+"/downfeed","water pipe",water=outlet)
            valves[home] = net.add(home+"/stop-valve","valve",home,"cut",water=supply)
    skipped = Counter()
    for name,_,kind,title,_ in sorted(nodes):
        leaf = re.sub(r"\s*\(.*","",(title or "").split(":")[-1]).strip().lower()
        leaf = re.sub(r"\s+\d+$","",leaf)
        found = next(((k,s) for k,pattern,s in APPLIANCES if re.fullmatch(pattern,leaf)),None)
        if kind not in ("object","fixture") or not found:
            continue
        what,services = found
        if what == "street lamp":
            net.add(name,what,power=STREET)
            net.switch(name,SCENE+"/street-lamp-switch")
            continue
        home = above(name,("apartment","common","area"))
        building = next((b for b in centres if name.startswith(b+"/")),None)
        if home not in rows:
            skipped[name.split("/")[1]] += 1
            continue
        room = above(name,("room","apartment","common","area"))
        sources = {}
        if "power" in services and room in circuits:
            sources["power"] = circuits[room]
        elif "power" in services:
            board = STREET
            if building:
                board = net.add(building+"/main-fuse","main fuse",action="cut",power=cable(centres[building]))
            meter = net.add(home+"/meter","meter",home,"cut",power=board)
            sources["power"] = net.add(home+"/fuse-box","fuse box",home,"cut",power=meter)
        if "water" in services and home in valves:
            sources["water"] = net.add(room+"/water-branch","water pipe",home,water=valves[home])
        elif "water" in services:
            main = "supply/water"
            if building:
                main = net.add(building+"/main-valve","valve",action="cut",water=pipe(centres[building]))
            sources["water"] = net.add(home+"/stop-valve","valve",home,"cut",water=main)
        if "sewage" in services:
            stack = net.add((building or home)+"/waste-pipe","sewage pipe",sewage="supply/sewer")
            sources["sewage"] = stack
        if "gas" in services:
            bottle = net.add(home+"/gas-bottle","gas bottle",home)
            sources["gas"] = net.add(home+"/gas-valve","valve",home,"cut",gas=bottle)
        ceiling = what == "lamp" or what == "fan" and "ceiling" in leaf
        if "power" in services and not ceiling:
            # A wall socket in Hong Kong has a switch of its own.
            sources["power"] = net.add(name+"/socket","socket",home,"cut",power=sources["power"])
        net.add(name,what,home,**sources)
        if what == "lamp":
            # A stair or passage lamp answers to a switch at each end.
            shared = rows[home][2] == "common" or re.search("landing|stair|passage|corridor",room)
            net.switch(name,*([room+"/light-switch-1",room+"/light-switch-2"] if shared else [room+"/light-switch"]))
        elif what == "fan" and "ceiling" in leaf:
            net.switch(name,room+"/fan-switch")
    mei_lamps(net,rows,above,circuits)
    print("without a home",dict(skipped))


def mei_lamps(net, rows, above,circuits):
    """The lamps that buildings/mei-building/lights.ts and lamps.ts draw. They have no records of their own.
    One for each room and washroom, and two for each storey of the stair."""
    building = SCENE+"/meis-building"
    for name in sorted(rows):
        if name.startswith(building+"/") and re.search(r"/(gf|\d+f)-(main|corner|attic|toilet(-\d)?)$",name):
            home = above(name,("apartment",))
            lamp = net.add(name+"/ceiling-lamp","lamp",home,basis="drawn",power=circuits[name])
            net.switch(lamp,name+"/light-switch")
    stair = building+"/stair"
    for level in range(MEI_TOP+1):
        for place in ("landing","half")[:1 if level == MEI_TOP else 2]:
            landing = stair+f"/{level}f-landing"
            lamp = net.add(f"{stair}/{place}-lamp-{level}","lamp",stair,basis="drawn",
                           power=circuits.get(landing,circuits[stair]))
            # One switch at the foot of the flight and one at its head.
            net.switch(lamp,f"{stair}/switch-{level}-{place}",f"{stair}/switch-{min(level+1,MEI_TOP)}-{place}-from-above")


def check(net):
    links = Links(net.parts.values(),net.feeds,net.flips)
    dead = set(net.parts)-links.working()
    assert not dead,f"{len(dead)} parts do not work with everything on: {sorted(dead)[:5]}"
    switched = {lamp for lamp,_ in net.flips}
    for name,part in net.parts.items():
        assert part["kind"] != "lamp" or name in switched,name+" has no switch"
    # With every meter off, nothing that uses power inside a home may run.
    off = links.working([p for p,row in net.parts.items() if row["kind"] == "meter"])
    wild = [p for p in off if "power" in links.needs.get(p,{}) and net.parts[p]["home"]]
    circuit = {"switch","socket"}
    bare = [p for p,row in net.parts.items() if row["kind"] in ("lamp","fan","television","fridge","machine","window unit") and p not in switched
            and not any(links.parts[s]["kind"] in circuit for s in links.needs[p]["power"])]
    assert not bare,f"{len(bare)} lamps or appliances have no switch: {bare[:5]}"
    assert not wild,f"{len(wild)} appliances have no meter: {wild[:5]}"
    for name,part in net.parts.items():
        if part["kind"] != "room circuit":
            continue
        parent = name
        for kind in ("fuse box","meter","main fuse"):
            supply = links.needs[parent]["power"]
            if len(supply) != 1:
                raise ValueError("Missing or parallel feed "+parent)
            parent, = supply
            if net.parts[parent]["kind"] != kind or (kind != "main fuse" and
                    net.parts[parent]["home"] != part["home"]):
                raise ValueError("Wrong owner or upstream protection "+name)
    dry = links.working(["supply/water"],stored=False)
    if any("water" in links.needs.get(name,{}) for name in dry):
        raise ValueError("A branch still has water without a source")
    return links


def appliances(net,units):
    """Temporary links within one storey. Room plans can identify the actual consumer later."""
    slots = defaultdict(list)
    for s in net.slots:
        if s.lot:
            slots[s.lot,s.level].append(s)
    used = Counter()
    for r in sorted(units,key=lambda r:r["id"]):
        k = r["lot"],r["floor"]
        choices = sorted(slots[k],key=lambda slot:slot.number)
        if not choices:
            raise ValueError("No local circuit at "+r["id"])
        meter = choices[used[k]%len(choices)].meter
        used[k] += 1
        socket = net.add(r["id"]+"/isolator","socket",meter,"cut",power=meter+"/room-circuit")
        net.add(r["id"],"window unit",meter,power=socket)


def build(legacy=False):
    drawn = {name for rows in json.loads((SURVEY/"objects.json").read_text(encoding="utf8"))["objects"].values() for name in rows}
    if legacy:
        import service
        nodes = service.query(f"select id,parent,kind,name,level from nodes where scene='{SCENE}' and id not like '%fable%'")[0]["rows"]
        drawn |= {r[0] for r in nodes}
    net = Net(drawn)
    cable,pipe = city(net)
    if legacy:
        rooms(net,nodes,cable,pipe)
    else:
        appliances(net,table("window-units"))
    return net,check(net)


def changes(net):
    import d1
    from source_links import literal
    if any(name.startswith(SCENE+"/") for name in net.parts):
        raise ValueError("The original lane is read-only")
    schema = (ROOT/"tools/workflow/021.sql").read_text(encoding="ascii")
    evidence = Path(__file__).with_name("utility_evidence.sql").read_text(encoding="ascii")
    units = Path(__file__).with_name("service_units.sql").read_text(encoding="ascii")
    def insert(table, values):
        return [f"insert into {table} values "+",".join("("+",".join(map(literal,v))+")" for v in values[at:at+500])
                for at in range(0,len(values),500)]
    # The scene server runs each script in a transaction. Keep switch states
    # inside that transaction so a concurrent flip survives a rebuild.
    return ";\n".join([
        "create temp table map_guard(ok integer not null check(ok=1))",
        d1.statement("insert into map_guard select count(*) from scenes where id=? and project=?",(MAP,PROJECT_ID)),
        "insert into map_guard select count(*) from scenes",
        schema,
        "create temp table previous_states as select id,state from service_parts",
        "create unique index previous_id on previous_states(id)",
        "delete from service_parts","delete from service_feeds","delete from service_flips",
        *insert("service_parts",[[p[c] for c in COLUMNS] for p in net.parts.values()]),
        "update service_parts set state=coalesce((select state from previous_states where id=service_parts.id),state)",
        *insert("service_feeds",sorted(net.feeds)),*insert("service_flips",sorted(net.flips)),
        evidence,units,"delete from kowloon_meter_slots",
        *insert("kowloon_meter_slots",[s.row() for s in net.slots]),
        "insert into map_guard select count(*)="+str(len(net.slots))+" from kowloon_unit_connections",
        "insert into map_guard select not exists(select 1 from kowloon_room_connections where location_basis='changed')",
        "drop table previous_states","drop table map_guard"])


def publish(net):
    import service
    service.query(changes(net),map_name=MAP)


def verify(net,legacy=False):
    """Compare the topology and ownership. A player can still change a switch."""
    import service

    def match(sql,expected):
        actual = service.query(sql,map_name=None if legacy else MAP)[0]["rows"]
        found = set(map(tuple,actual))
        if len(found)!=len(actual) or found!=expected:
            raise ValueError(f"Changed service data for {sql}: {len(expected-found)} missing, {len(found-expected)} extra")

    columns = [c for c in COLUMNS if c!="state"]
    match("select "+",".join(columns)+" from service_parts",
          {tuple(p[c] for c in columns) for p in net.parts.values()})
    match("select * from service_feeds",net.feeds)
    match("select * from service_flips",net.flips)
    match("select * from kowloon_meter_slots",{s.row() for s in net.slots})
    match("select meter from kowloon_unit_connections",{(s.meter,) for s in net.slots})
    if not legacy:
        match("select id,project from scenes",{(MAP,PROJECT_ID)})
        match("select area from kowloon_room_connections where location_basis='changed'",set())
    import d1
    examples = service.query("select distinct comparison from kowloon_service_evidence where comparison is not null",
                             map_name=None if legacy else MAP)[0]["rows"]
    values = ",".join("("+d1.literal(row[0])+")" for row in examples)
    missing = service.query("values "+values+" except select id from library")[0]["rows"]
    if missing:
        raise ValueError("Missing source "+str(missing))
    print("Verified all service rows and",len(net.slots),"meter slots")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    choice = parser.add_mutually_exclusive_group()
    choice.add_argument("--publish",action="store_true")
    choice.add_argument("--legacy",action="store_true")
    parser.add_argument("--verify",action="store_true")
    args = parser.parse_args()
    net,links = build(args.legacy)
    print("Scene",SCENE if args.legacy else MAP)
    print(len(net.parts),"parts",len(net.feeds),"feeds",len(net.flips),"lamp and switch pairs")
    print(dict(Counter((p["kind"],p["basis"]) for p in net.parts.values())))
    if args.publish:
        publish(net)
        print("published")
    if args.verify or args.publish:
        verify(net,args.legacy)
