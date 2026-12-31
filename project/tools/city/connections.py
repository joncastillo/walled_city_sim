"""List what supplies what across the city and the detailed buildings, for the scene database.

    python connections.py            build, check and count
    python connections.py --publish  also replace the records in the scene database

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
from shapely.geometry import LineString, Point

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT/"tools/workflow")]
from plan import SURVEY, local, lots          # noqa: E402
from service_links import COLUMNS, Links      # noqa: E402
from services import levels, main_at, tap     # noqa: E402

DATA = ROOT/"project/world/kowloon/ground/city/data"
PRESSURE = 4          # storeys the street main can reach without the pump, an estimate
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


def city(net):
    runs,pipes,boards = table("runs"),table("pipes"),table("meters")
    for name,kind in (("supply/power","power supply"),("supply/water","water supply"),("supply/sewer","sewer"),("supply/air","broadcast")):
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
    drains = [(LineString(list(zip(d["shape"][::2],d["shape"][1::2]))),d["id"]) for d in table("drains")]
    for _,name in drains:
        net.add(name,"lane drain",rain="supply/sewer")
    tanks = {p["lot"]:p["id"].replace("soil-","tank-") for p in pipes if p["tank"]}
    for p in pipes:
        lot = "building/"+p["lot"]
        part = lambda kind: p["id"].replace("soil-",kind+"-")
        riser = net.add(part("water")+"/valve","valve",action="cut",water=pipe(tap(p)))
        riser = net.add(part("water"),"water pipe",water=riser)
        if p["tank"]:
            # A building without its own board borrows the stair meter next door.
            power = stairs.get(lot) or stairs["building/"+min(boards,key=lambda b:math.dist(b["at"],p["at"]))["lot"]]
            pump = net.add(part("pump"),"pump",lot+"/stairs",water=riser,power=power)
            tank = net.add(part("tank"),"roof tank",stores=1,water=pump)
            net.add(tank+"/valve","valve",action="cut",water=tank)
        below = net.add(p["id"],"sewage pipe",sewage="supply/sewer")
        for k,_ in enumerate(levels(p["h"],p["rows"]),1):
            sources = [riser] if k <= PRESSURE or p["lot"] not in tanks else []
            sources += [tanks[p["lot"]]+"/valve"] if p["lot"] in tanks else []
            valve = net.add(f"{part('water')}/floor-{k}","valve",action="cut",water=sources)
            below = net.add(f"{p['id']}/floor-{k}","sewage pipe",sewage=below)
            net.add(f"{part('toilet')}/floor-{k}","toilet",water=valve,sewage=below)
        if p["eave"]:
            at = Point(p["at"])
            rain = net.add(part("rain"),"rain pipe",rain=min(drains,key=lambda d:d[0].distance(at))[1])
            net.add(part("gutter"),"gutter",rain=rain)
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
        if "power" in services:
            board = STREET
            if building:
                board = net.add(building+"/main-fuse","main fuse",action="cut",power=cable(centres[building]))
            meter = net.add(home+"/meter","meter",home,"cut",power=board)
            sources["power"] = net.add(home+"/fuse-box","fuse box",home,"cut",power=meter)
        if "water" in services:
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
    mei_lamps(net,rows,above)
    print("without a home",dict(skipped))


def mei_lamps(net, rows, above):
    """The lamps that buildings/mei-building/lights.ts and lamps.ts draw. They have no records of their own.
    One for each room and washroom, and two for each storey of the stair."""
    building = SCENE+"/meis-building"
    board = building+"/main-fuse"
    def circuit(home):
        meter = net.add(home+"/meter","meter",home,"cut",power=board)
        return net.add(home+"/fuse-box","fuse box",home,"cut",power=meter)
    for name in sorted(rows):
        if name.startswith(building+"/") and re.search(r"/(gf|\d+f)-(main|corner|attic|toilet(-\d)?)$",name):
            home = above(name,("apartment",))
            lamp = net.add(name+"/ceiling-lamp","lamp",home,basis="drawn",power=circuit(home))
            net.switch(lamp,name+"/light-switch")
    stair = building+"/stair"
    for level in range(MEI_TOP+1):
        for place in ("landing","half")[:1 if level == MEI_TOP else 2]:
            lamp = net.add(f"{stair}/{place}-lamp-{level}","lamp",stair,basis="drawn",power=circuit(stair))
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
    bare = [p for p,row in net.parts.items() if row["kind"] in ("lamp","fan","television","fridge","machine") and p not in switched
            and not any(links.parts[s]["kind"] in circuit for s in links.needs[p]["power"])]
    assert not bare,f"{len(bare)} lamps or appliances have no switch: {bare[:5]}"
    assert not wild,f"{len(wild)} appliances have no meter: {wild[:5]}"
    return links


def build():
    import service

    drawn = {name for rows in json.loads((SURVEY/"objects.json").read_text(encoding="utf8"))["objects"].values() for name in rows}
    nodes = service.query(f"select id,parent,kind,name,level from nodes where scene='{SCENE}' and id not like '%fable%'")[0]["rows"]
    drawn |= {r[0] for r in nodes}
    net = Net(drawn)
    rooms(net,nodes,*city(net))
    return net,check(net)


def publish(net):
    import d1
    import service

    sql = (ROOT/"tools/workflow/021.sql").read_text(encoding="ascii")
    service.query(sql)
    kept = dict(service.query("select id,state from service_parts")[0]["rows"])
    rows = [dict(p,state=kept.get(p["id"],p["state"])) for p in net.parts.values()]
    def insert(table, values):
        return [f"insert into {table} values "+",".join("("+",".join(map(d1.literal,v))+")" for v in values[at:at+500])
                for at in range(0,len(values),500)]
    # One script, so a reader never sees half of the network.
    service.query(";\n".join(["delete from service_parts","delete from service_feeds","delete from service_flips",
        *insert("service_parts",[[p[c] for c in COLUMNS] for p in rows]),
        *insert("service_feeds",sorted(net.feeds)),*insert("service_flips",sorted(net.flips))]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    net,links = build()
    print(len(net.parts),"parts",len(net.feeds),"feeds",len(net.flips),"lamp and switch pairs")
    print(dict(Counter((p["kind"],p["basis"]) for p in net.parts.values())))
    if args.publish:
        publish(net)
        print("published")
