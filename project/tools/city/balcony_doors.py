"""Fit closed doors behind the trial balconies. City of Darkness, page 158."""
from shapely.geometry import LineString, Point, Polygon
from facade_clearance import columns
from services import levels
from window_holes import FIRST, SIZE
from window_units import PILOT, envelope, pairs

WIDTH, HEIGHT = .82, 2.09


def reserve(row):
    """Leave space for a person on either side and for inward opening."""
    half = row["size"][0]/2+.05
    return envelope(row["at"],row["out"],-half,half,.91,.69)


def places(cage,sides):
    edge = LineString(pairs(cage["at"]))
    for x,z,u,v,low,high in sides:
        wall = LineString([(x,z),(u,v)])
        if high!=cage["h"] or low>3.25 or max(wall.distance(Point(p)) for p in edge.coords)>.001:
            continue
        start,end = [wall.project(Point(p)) for p in edge.coords]
        count = columns(wall.length)
        pitch = wall.length/count
        for j in range(count):
            left = pitch*(j+FIRST[0]*4)
            right = left+pitch*SIZE[0]*4
            # A jamb by the edge of the sash leaves a useful window beside the door.
            for margin in (.042,.10,.18,.24,.31):
                for mid in (left+margin+WIDTH/2,right-margin-WIDTH/2):
                    if mid-WIDTH/2<max(left+.038,start+.1) or mid+WIDTH/2>min(right-.038,end-.1):
                        continue
                    at = [round(a,4) for a in wall.interpolate(mid).coords[0]]
                    out = [round(a/wall.length,6) for a in (v-z,x-u)]
                    yield (margin,abs(mid-(start+end)/2)),dict(at=at,out=out,bay=j+1,size=[WIDTH,HEIGHT])


def doors(data):
    floors = {r["lot"]:r for r in data["floors"]}
    for cage in data["balconies"]:
        lot = cage["lot"]
        if lot not in PILOT:
            continue
        walls = [s for w in data["walls"] if w["id"]==lot and w["kind"]=="wall" for s in w["side"]]
        outer,*holes = floors[lot]["shape"]
        inside = Polygon(pairs(outer),[pairs(p) for p in holes])
        avoid = [Point(r["at"]).buffer(.5) for r in data["pipes"] if r["lot"]==lot]
        for bank in data["meters"]:
            if bank["lot"]==lot:
                half = (.46+.17*bank["columns"])/2
                avoid.append(envelope(bank["at"],bank["out"],-half,half,.75,.24))
        heights = levels(cage["h"],cage["rows"])
        for wire in data["leads"]:
            if wire["lot"]!=lot:
                continue
            path = list(zip(wire["at"][::3],wire["at"][1::3],wire["at"][2::3],strict=True))
            for (x,y,z),(u,v,w) in zip(path,path[1:]):
                if any(max(y,v)+.07>heights[i] and min(y,v)-.07<heights[i]+HEIGHT for i in cage["levels"]):
                    avoid.append(LineString([(x,z),(u,w)]).buffer(.07))
        rail = floors[lot]["rail"]
        if len(rail)>3:
            avoid.append(LineString(pairs(rail)).buffer(.12))
        for _,place in sorted(places(cage,walls),key=lambda a:a[0]):
            if any(reserve(place).intersects(p) for p in avoid):
                continue
            # The room deck is inset .12 m. The threshold bridges this to the balcony.
            approach = envelope(place["at"],place["out"],-.46,.46,.91,-.125)
            if inside.covers(approach):
                break
        else:
            raise ValueError("Check balcony access "+cage["id"])
        n = cage["id"].split("/")[-1]
        for i in cage["levels"]:
            yield dict(id=f"building/{lot}/walls/balcony-door-{n}-{i}",lot=lot,
                       balcony=f'{cage["id"]}-{i}',floor=i+1,y=round(heights[i]+HEIGHT/2,5),
                       **place,basis="inferred",source="158-P0-2")
