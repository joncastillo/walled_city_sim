"""Build reusable, compact metre rings for Three and Mei. Run from any directory."""
import argparse
import json
import math
from collections import Counter
from pathlib import Path

import shapely as sh
from shapely.geometry import LineString, Point, box

import compound
import estate
import greenery
from cartography import chart, street_labels
from faces import exterior
from fit import RESTRICTED
from fixtures import fixtures
from paths import JOINS, bare_ground, paving, public_ground
from plan import WORLD, entrances, lots, local
from finishes import finishes
import roof_clearance
import roof_life
import roof_walk
import roof_wires
import rooftops
import services
import window_units
import window_drying
import balcony_doors
from yards import yards, wells
from shells import Model, clean, pieces

OUT = WORLD/"ground/city/data"
TILE = 12
SKIRT = .82
TAP = local(287,549)


def rounded(value):
    if isinstance(value,float):
        a = round(value,4)
        return int(a) if a.is_integer() else a
    if isinstance(value,(list,tuple)):
        return [rounded(r) for r in value]
    return value


def flatten(coords):
    return rounded([v for pair in coords for v in pair])


def rings(polygon):
    # All exterior edges run counterclockwise in x,z. The left normal faces
    # into masonry. The same convention puts the void on the right of a hole.
    polygon = sh.orient_polygons(polygon)
    return [flatten(r.coords[:-1]) for r in [polygon.exterior,*polygon.interiors]]


def tiles(shape, skirt=0):
    a,b,c,d = shape.bounds
    for x in range(math.floor(a/TILE),math.ceil(c/TILE)):
        for z in range(math.floor(b/TILE),math.ceil(d/TILE)):
            clip = box(x*TILE-skirt,z*TILE-skirt,(x+1)*TILE+skirt,(z+1)*TILE+skirt)
            if shape.intersects(clip):
                yield x,z,shape.intersection(clip)


def compact(rows):
    return "[\n" + ",\n".join(json.dumps(row,separators=(",",":")) for row in rows) + "\n]\n"


def doorway(side, panel):
    """Whether a wall face is the closed back of a street door."""
    _,x,z,u,v,w,depth,_ = panel
    return all(abs(-(a-x)*v+(c-z)*u-depth) < .02 and abs((a-x)*u+(c-z)*v) < w/2+.02
               for a,c in (side[:2],side[2:4]))


def clear_ground(walk):
    cut = walk.difference(Point(TAP).buffer(.16,quad_segs=4))
    for well in wells():
        cut = cut.difference(Point(well["at"]).buffer(well["radius"]+.006,quad_segs=8))
    return cut


def encode(m, walk):
    output = {}
    cut = clear_ground(walk)
    plates, blocks, lintels, gates = [],[],[],[]
    owners = {}
    for b in m.buildings.values():
        for index,(kind,base,h,p) in enumerate(b.plates):
            plates.append((b.key,kind,base,h,p))
            if kind=="enclosure":
                owners[len(plates)-1]=b.identities[index]
        for item in b.panels:
            gates.append(dict(id=item[0],lot=b.key,at=rounded(item[1:])))
    for key,(head,_,_,shape) in m.covers.items():
        for p in pieces(shape):
            if "over-"+key not in m.buildings:
                plates.append((key,"cover",head,head+.22,p))
            lintels.append(dict(id=key,y=head,h=rounded(head+.22),shape=rings(p)))
    skin = list(exterior(plates,estate.contact()))
    faces = services.facades(dict(id=k,kind=kind,side=side) for (k,kind,*_),(side,_,_) in zip(plates,skin,strict=True))
    pipes = list(services.stacks(m,walk,faces))
    roof_clearance.tank_offsets(m,pipes)
    boards = list(services.meters(m,pipes))
    slabs = list(services.floors(m,pipes,boards))
    output["floors"] = compact([dict(id=f["id"],lot=f["lot"],h=rounded(f["h"]),count=f["count"],rows=f["rows"],basis=f["basis"],
                                     stair=f["stair"],shape=rings(f["shape"]),rail=rounded(f["rail"]))
                                for f in slabs])
    output["finishes"] = compact(list(finishes({f["lot"]:f["rows"] for f in slabs if not f["lot"].startswith("over-")})))
    hatches = {f["lot"]:f["shaft"] for f in slabs if f["hatch"]}
    ways = list(rooftops.crossings(m))
    life = list(roof_life.life(m,slabs,ways,pipes))
    held = roof_clearance.seat_crossings(m,ways,pipes,life)
    if held:
        print("No standing space for suggested roof links",sorted(held))
    roof_clearance.open_doors(m,life,ways,pipes)
    roof_clearance.fit_covers(m,life,ways,pipes)
    hatches |= {r["lot"]:box(*r["hole"]) for r in life if r["kind"] == "head"}
    services.downfeeds(m,pipes,hatches)
    output["roof-life"] = compact([{k:rounded(v) for k,v in r.items()} for r in life])
    for index,((key,kind,y,h,p),(side,top,base)) in enumerate(zip(plates,skin,strict=True)):
        if not side and not top and not base:
            continue
        # Leave the street doors open, and the roof open under a hatch or stair head.
        b = m.buildings.get(key)
        if y==0 and b:
            side = [s for s in side if not any(doorway(s,item) for item in b.panels)]
        if key in hatches and kind=="wall" and h==b.h:
            top = [q for p in top for q in pieces(p.difference(hatches[key]))]
        identity = dict(feature=owners[index]) if index in owners else {}
        if b and b.kind == "bridge":
            identity["like"] = m.beside(key)
        # Only the detailed stair screen has a raised foot. The flush Low
        # box fills the strip along that joint from podium level.
        if key=="mei-tung-house" and kind=="estate":
            strip = [s for s in side if s[5]<=6.232 and max(abs(s[i]-estate.JOIN) for i in [0,2])<.0001]
            if strip:
                identity["underScreen"]=rounded(strip)
                side=[s for s in side if s not in strip]
        blocks.append(dict(id=key,kind=kind,**identity,y=rounded(y),h=rounded(h),
                           at=flatten([p.centroid.coords[0]]),side=rounded(side),
                           top=[rings(poly) for poly in top],base=[rings(poly) for poly in base]))
    output["walls"] = compact(blocks)
    output["yards"] = compact([{k:rounded(v) for k,v in y.items()} for y in yards(m)])
    output["fixtures"] = compact([part for _,part in fixtures(m)])
    output["covers"] = compact(lintels)
    output["doors"] = compact(gates)
    output["joints"] = json.dumps(m.overrides,sort_keys=True,separators=(",",":"))+"\n"
    streets = street_labels()
    output["paths"] = compact([dict(id=k,at=flatten(pts),**({"street":streets[k]} if k in streets else {}))
                               for k,pts in m.paths.items()])
    output["ground"] = compact([dict(x=x,z=z,shapes=[rings(p) for p in pieces(pads)])
                               for x,z,pads in tiles(cut,SKIRT) if pads.area])
    pavement = []
    surfaced = paving(m,walk)
    gaps = bare_ground(surfaced,walk)
    channels = services.drains(m,surfaced["lane"],surfaced["earth"])
    sunk = sh.union_all([p for _,p in channels])
    for key in ("lane","earth"):
        surfaced[key] = surfaced[key].difference(sunk)
    output["drains"] = compact([dict(id=k,shape=rings(p)) for k,p in channels])
    cages,poles = list(rooftops.balconies(m)),list(rooftops.aerials(m,roof_life.taken(life)))
    leads = list(rooftops.leads(m,faces,poles,cages))
    roof_wires.move_aerials(m,life,ways,pipes,poles,leads)
    routes = roof_walk.encode(m,life,ways,pipes,poles,rings,rounded)
    output["roof-walk"] = '{"decks":'+compact(routes["decks"]).rstrip()+',"links":'+compact(routes["links"]).rstrip()+'}\n'
    for name,rows in (("balconies",cages),("aerials",poles),("leads",leads),("crossings",ways)):
        output[name] = compact([{k:rounded(v) for k,v in r.items()} for r in rows])
    output["compound"] = compact([{k:rounded(v) for k,v in r.items()} for r in compound.roofs(m)])
    output["greenery"] = compact([{k:rounded(v) for k,v in r.items()} for r in greenery.greenery(m,walk)])
    output["party"] = compact([{k:rounded(v) for k,v in w.items()} for w in services.party(m)])
    output["meters"] = compact([{k:rounded(v) for k,v in b.items()} for b in boards])
    output["pipes"] = compact([{k:rounded(v) for k,v in p.items() if k != "toilet"} for p in pipes])
    output["runs"] = compact([{k:rounded(v) for k,v in r.items()} for r in services.supply(m,surfaced["lane"],pipes,boards)])
    # Extra ground beyond the walking surface must not seed new drains or supply lines.
    for key in ("lane","earth"):
        patches = [p for p in pieces(gaps) if surfaced[key].intersects(p)]
        addition = sh.union_all(patches)
        surfaced[key] = surfaced[key].union(addition)
        gaps = gaps.difference(addition)
    assert gaps.area<.001, "Check the finish adjoining each uncovered recess"
    for key,shape in surfaced.items():
        # A cap can have several holes. Split wide polygons into small draw regions.
        for x,z,pads in tiles(clean(shape)):
            for p in pieces(pads):
                pavement.append(dict(id=f"ground/{key}/{x}_{z}",kind=key,shape=rings(p)))
    output["paving"] = compact(pavement)
    lines = sorted({x for x,z in estate.near+estate.far})
    settings = dict(map=json.loads((WORLD/"survey/city/revisions.json").read_text())["current"],size=TILE,overlap=SKIRT,tap=rounded(TAP),kerbs=rounded([
        [x,estate.profile(estate.near,x),estate.profile(estate.far,x)] for x in lines]))
    x,z = roof_walk.ENTRY
    settings["roofStart"] = dict(lot=roof_walk.START,x=x,z=z,y=rounded(m.buildings[roof_walk.START].h))
    output["settings"] = json.dumps(settings,separators=(",",":"))+"\n"
    output["chart"] = json.dumps(chart(m),separators=(",",":"))+"\n"
    drawn = {key:json.loads(output[key]) for key in window_units.TABLES}
    window_units.guide_drop(drawn)
    output["leads"] = compact(drawn["leads"])
    drawn["window-units"] = list(window_units.units(drawn))
    output["window-units"] = compact(drawn["window-units"])
    for key in window_drying.TABLES:
        if key not in drawn:
            drawn[key] = json.loads(output[key])
    output["window-drying"] = compact(list(window_drying.racks(drawn)))
    output["balcony-doors"] = compact(list(balcony_doors.doors(drawn)))
    return output


def report(m, walk):
    plan = {}
    for k,b in m.buildings.items():
        floor = b.footprint()
        plan[k] = dict(boundary=lots.get(k,{}).get("boundary","survey"),
                       drawingArea=round(b.plan.area,3),fittedArea=round(floor.area,3),
                       stairReserve=round(b.reserve.area,3),height=round(b.h,2),
                       heightRange=rounded([b.lo,b.hi]),levels=b.kind,
                       existing=m.existing.get(k),plates=len(b.plates))
    return dict(lots=plan,entrances=m.sides,area=round(walk.area,2),
                covers={k:dict(height=h,range=[a,b],area=round(p.area,2))
                        for k,(h,a,b,p) in m.covers.items()},
                routes={k:round(LineString(v).length,2) for k,v in m.paths.items()})


def check(m, walk):
    assert walk.is_valid
    assert not walk.intersects(RESTRICTED.buffer(-.001))
    assert set(entrances) == set(m.sides)
    for k,b in m.buildings.items():
        assert b.plates or b.inherited.area or m.existing[k], k
        assert b.lo <= b.h <= b.hi
        for _,base,top,p in b.plates:
            assert p.is_valid and base < top and p.area > 0, k
            assert not p.intersects(RESTRICTED.buffer(-.001)), k
    navigable = clear_ground(walk).buffer(-.212)
    street = max(pieces(navigable),key=lambda p:p.area)
    for b in m.buildings.values():
        for key,x,z,u,v,*_ in b.panels:
            assert street.covers(Point(x+.226*v,z-.226*u)), (b.key,key,"no standing room")
    for k,pts in m.paths.items():
        route = LineString(pts)
        if k not in {*JOINS,"tung-tau-tsuen-road","mei-tung-footway","tung-tau-footway"}:
            assert navigable.covers(route), (k,route.difference(navigable))
        assert route.distance(m.ground) > .212, k
        assert route.distance(Point(TAP)) > .42, k
    assert m.sides["e234"] == m.sides["e198"] == "closed recess"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--report",type=Path)
    args = parser.parse_args()
    m = Model()
    walk = public_ground(m)
    check(m, walk)
    data = encode(m, walk)
    if args.report:
        args.report.write_text(json.dumps(report(m,walk),indent=2)+"\n",encoding="ascii")
    if not args.check:
        OUT.mkdir(parents=True,exist_ok=True)
    for name,text in data.items():
        file = OUT/(name+".json")
        if args.check:
            if not file.exists() or file.read_text(encoding="ascii") != text:
                raise SystemExit("Rebuild "+str(file))
        else:
            file.write_text(text,encoding="ascii",newline="\n")
    print(len(lots),"mapped bases,",len(m.paths),"fitted routes,",len(m.covers),"covers")
    print(dict(Counter(m.sides.values())))
    print(sum(len(s) for s in data.values()),"bytes in",len(data),"tables")


if __name__ == "__main__":
    main()
