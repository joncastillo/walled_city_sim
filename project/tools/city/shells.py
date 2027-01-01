"""Partition surveyed walls between retained scenery and new ground volumes."""
from dataclasses import dataclass, field
from random import Random

import shapely as sh
from shapely.geometry import LineString, Polygon, box

import estate
import estate_roofs
import elevation
import oblique
from fit import (APPROACH, DETAILED, ORIGINAL, RESTRICTED, UPPERS, groundOnly,
                 oldShells, traces, upper, walking_line)
from openings import HEIGHT, interior, recesses
from plan import covers, entrances, local, lots, read, ring

LEVEL = read("levels")
SCULPTURE = read("sculpture")["lots"]
MODEL_ROOFS = read("sculpture-details")
FILM = read("film")["lots"]
ROOFLINE = read("roof-levels")["lots"]
# Never let a noise sliver in a polygon boolean produce walls or a zero-length edge.
GRID = .0001
SPACE = 2.45
WALL = 3.25
SOFFIT = SPACE-.12     # underside of the first floor slab, the ceiling of a covered lane
RETAINED_UPPER = 3.47


def pieces(shape):
    if shape.geom_type == "Polygon":
        if shape.area > 1e-6:
            yield shape
    elif hasattr(shape,"geoms"):
        for part in shape.geoms:
            yield from pieces(part)


def clean(shape):
    return sh.set_precision(shape, GRID)


def original(k):
    prev = lots[k]["previous"] if k in lots else None
    return prev[6:] if prev and prev.startswith("trace/") else None


def photographed(k):
    return k in oblique.DATA["fronts"] or k in elevation.FRONTS


def class_height(k, plan):
    """A default by position and size, for a lot with no reading of its own."""
    name = LEVEL["assign"].get(k)
    if not name:
        if lots[k]["area"] == "perimeter":
            name = "shed"
        elif plan.area < 15:
            name = "small"
        elif lots[k]["area"] in {"west","northwest","southwest","lung-chun"}:
            name = "edge"
        else:
            name = "tower"
    return name,*LEVEL["classes"][name]


def height(k, plan):
    """The height to build: an estimated roof is drawn level with its neighbours by roof_levels.py."""
    kind,h,lo,hi = reading(k,plan)
    if k in ROOFLINE:
        h = ROOFLINE[k]["height"]
    return kind,h,lo,hi


def reading(k, plan):
    # The fitted roof levels stay in sync with the detailed versions.
    if original(k) in ORIGINAL:
        h = ORIGINAL[original(k)]["floors"]*LEVEL["pitch"]
        return "trace",h,max(2.4,h-5.48),h+5.48
    if k in oblique.DATA["fronts"]:
        observed = oblique.reading(k)
        return "two views",observed["height"],*observed["limits"]
    if k in elevation.FRONTS:
        observed = elevation.reading(k)
        return "street elevation",observed["height"],*observed["limits"]
    name,h,lo,hi = class_height(k,plan)
    if k in SCULPTURE and name in {"tower","edge","small"}:
        # Estimated from the park model, stepped from nearby photo heights.
        # Hidden in turn, the known lots miss by 3 m in the median.
        h = SCULPTURE[k]["height"]
        return "sculpture",h,min(lo,h),max(hi,h)
    if k in FILM:
        # Measured from the 1988 aerial film. The worst known miss is 6.4 m.
        h = FILM[k]["height"]
        return "film",h,max(2.4,round(h-6.4,2)),round(h+6.4,2)
    return name,h,lo,hi


def passage_cuts(paths):
    # Only where the two local fits disagree. All other public routes follow
    # the unmodified wall edges. Retain the storeys above a fitted passage.
    return sh.union_all([
        LineString(paths[k]).buffer(w,join_style="mitre",quad_segs=2)
        for k,w in [("km-west",.45),("back-road-east",.43),("south-spine",.44)]
    ])


@dataclass
class Building:
    key: str
    plan: Polygon
    kind: str
    h: float
    lo: float
    hi: float
    inherited: Polygon = field(default_factory=Polygon)
    plates: list = field(default_factory=list)
    panels: list = field(default_factory=list)
    reserve: Polygon = field(default_factory=Polygon)

    identities: dict = field(default_factory=dict)

    def add(self, name, base, top, shape, owner=None):
        if top <= base or shape.is_empty:
            return
        for part in pieces(clean(shape)):
            if owner:
                self.identities[len(self.plates)] = owner
            self.plates.append((name,base,top,part))

    def footprint(self):
        return sh.union_all([self.inherited] + [p for _,a,_,p in self.plates if a == 0])


# Height of a roof ledge in metres, and how common it is. The shares are an estimate.
LEDGES = [(.25,6),(.4,3),(.95,1)]


class Model:
    def __init__(self):
        # A detour around a street fixture never moves the road or its services.
        self.lanes = traces()
        estate.street_paths(self.lanes)
        self.paths = {k:walking_line(k,v) for k,v in self.lanes.items()}
        self.buildings = {}
        self.sides = {k:v["access"] for k,v in entrances.items()}
        self.overrides = {}
        self.roofs = {}
        self.ledge = {}
        self.covers = {}
        self.existing = {}
        self.cuts = passage_cuts(self.lanes).union(box(-5.5,-20.57,-1.86,-19.02))
        self.plan = {k:ring(r["at"]) for k,r in lots.items()}
        # The two unconfirmed gaps already have low closures on the approach.
        self.stops = sh.union_all([ring(ORIGINAL[k]["at"]).intersection(APPROACH)
                                   for k in ["gap 16-24","gap 42-46"]])
        self.solid = sh.union_all([*self.plan.values(),self.stops,oldShells,groundOnly])
        for k,p in self.plan.items():
            self.fit(k,p)
        self.background()
        self.ground = sh.union_all([self.stops, *[b.footprint() for b in self.buildings.values()]])
        self.overhangs()
        self.ledges()

    def fit(self,k,plan):
        b = self.buildings[k] = Building(k, plan, *height(k,plan))
        prev = original(k)
        if k in DETAILED:
            self.existing[k] = "occupied shell"
            for e in lots[k]["entrances"]:
                self.sides[e] = "occupied shell"
            return
        frame = plan.difference(oldShells)
        if prev and ring(ORIGINAL[prev]["at"]).intersection(APPROACH).area:
            # The middle of Kwong Ming already generates geometry and collision.
            # Feed the corrected corner list to both and remove only this band.
            b.inherited = plan.intersection(APPROACH)
            frame = frame.difference(APPROACH)
            self.existing[k] = "approach"
            if ORIGINAL[prev]["at"] != lots[k]["at"]:
                self.overrides[prev] = lots[k]["at"]
        elif prev in UPPERS:
            self.existing[k] = "fitted upper floors"
        frame = frame.difference(self.stops)
        street = frame.difference(groundOnly).difference(self.cuts)
        # The plate behind a door returns to the survey edge above its lintel.
        footing, b.panels = recesses(k, plan, street, self.solid, self.sides)
        b.reserve = clean(interior(footing))
        lower = footing.difference(b.reserve)
        high = frame.difference(upper)
        # Join equal sections into a single extrusion where possible.
        layers = [(0,HEIGHT,lower),(HEIGHT,SPACE,street.difference(b.reserve)),(SPACE,WALL,street),
                  (WALL,RETAINED_UPPER,frame),(RETAINED_UPPER,b.h,high)]
        grouped = []
        for y,end,section in layers:
            if y >= b.h:
                break
            section = clean(section)
            if grouped and grouped[-1][2].equals(section):
                grouped[-1][1] = min(b.h,end)
            else:
                grouped.append([y,min(b.h,end),section])
        for y,end,section in grouped:
            b.add("wall",y,end,section)
        if not b.plates and b.inherited.is_empty:
            self.existing.setdefault(k,"retained ground and upper")
        self.roofs[k] = high if b.h>RETAINED_UPPER else street
        if b.kind == "sculpture":
            self.model_roof(b,high)
        if b.kind in ("two views","street elevation"):
            evidence = (elevation if b.kind=="street elevation" else oblique).reading(k)
            if b.kind=="street elevation":
                # The panorama gives a visible front, not a back or side parapet.
                edge = LineString([local(*uv) for uv in evidence["edgeUV"]])
                rim = high.intersection(edge.buffer(.15,cap_style="flat"))
                for item in evidence["additions"]:
                    head = clean(high.intersection(ring(item["uv"])))
                    rim = rim.difference(head)
                    b.add("enclosure",b.h,round(b.h+item["rise"],4),head,item["id"])
                b.add("parapet",b.h,evidence["crown"],rim)
            else:
                self.upstand(b,high,b.h,evidence["parapet"])
                safe = high.buffer(-.20,join_style="mitre")
                for item in evidence["additions"]:
                    head = safe.intersection(ring(item["uv"]))
                    b.add("enclosure",b.h,b.h+item["rise"],head,item["id"])

    def model_roof(self,b,roof):
        # Rooms, hatches and party walls traced from the bronze park model.
        safe = roof.buffer(-.20,join_style="mitre")
        for item in MODEL_ROOFS["lots"].get(b.key,[]):
            whole = Polygon(item["xz"])
            shape = whole.intersection(safe)
            if shape.area < .7*whole.area:
                raise ValueError("Traced part is off its roof "+b.key+"/"+item["id"])
            b.add("enclosure",b.h,round(b.h+item["rise"],4),shape,item["id"])
        rim = MODEL_ROOFS["rim"]
        if b.key in rim["lots"]:
            self.upstand(b,roof,b.h,rim["rise"])

    @staticmethod
    def upstand(b,roof,deck,rise):
        if rise:
            # Width is an estimate. Inset both returns at re-entrant corners.
            rim = roof.difference(roof.buffer(-.15,join_style="mitre"))
            b.add("parapet",deck,round(deck+rise,4),rim)

    def ledges(self):
        """A concrete ledge round every roof that has no edge of its own.

        Book photographs (City of Darkness, pp. 202-207) show low ledges, a few waist-high walls and no railings.
        Which roof had which is not known. A neighbour at the same height or higher leaves no open edge.
        """
        keys = [k for k,p in self.roofs.items() if k in self.buildings and not p.is_empty]
        tree = sh.STRtree([self.roofs[k] for k in keys])
        for k in keys:
            b,roof = self.buildings[k],self.roofs[k]
            traced = [h-b.h for kind,_,h,_ in b.plates if kind=="parapet"]
            if traced:
                self.ledge[k] = round(max(traced),4)
            # A roof edge read from a photograph stays as it was read.
            if traced or b.kind in ("estate","two views","street elevation") or b.h<5 or not any(kind=="wall" and h==b.h for kind,_,h,_ in b.plates):
                continue
            beside = [self.roofs[keys[i]].buffer(.2) for i in tree.query(roof,predicate="dwithin",distance=.2)
                      if keys[i]!=k and self.buildings[keys[i]].h>b.h-.3]
            rim = roof.difference(roof.buffer(-.15,join_style="mitre")).difference(sh.union_all(beside))
            rim = sh.union_all([p for p in pieces(clean(rim)) if p.area>.05])
            if rim.is_empty:
                continue
            rise = Random(k).choices(*zip(*LEDGES))[0]
            self.ledge[k] = rise
            b.add("parapet",b.h,round(b.h+rise,4),rim)

    def background(self):
        deck=max(h for key,h,p,joint in estate.lengths)
        b = self.buildings["mei-tung-house"] = Building(
            "mei-tung-house", estate.tung, "estate",deck,*estate_roofs.ROOFS["range"])
        b.add("podium",0,6.2,estate.tung)
        for key,h,shape,joint in estate.lengths:
            b.add("estate",6.2,h,shape)
            if not joint:
                # The terminal edge continues into the retained tower.
                rim=shape.difference(shape.buffer(-.15,join_style="mitre"))
                rim=rim.intersection(box(estate.WEST,-250,estate.JOIN-.16,0))
                b.add("parapet",h,round(h+estate_roofs.ROOFS["rim"],3),rim)
        self.roofs[b.key] = estate.slab
        b = self.buildings["mei-po-house"] = Building(
            "mei-po-house", estate.po,"estate",estate.SOURCE["mei-po"]["height"],21.6,25.6)
        b.add("estate",0,b.h,estate.po)
        self.roofs[b.key] = estate.po

    def overhangs(self):
        occupied = sh.union_all([oldShells,groundOnly,self.ground,upper,RESTRICTED])
        for key,row in covers.items():
            head,lo,hi = LEVEL["cover"].get(key,LEVEL["cover"]["default"])
            raw = ring(row["at"])
            shape = clean(raw.difference(occupied))
            self.covers[key] = (head,lo,hi,shape)
            self.bridge(key,shape)

    def beside(self, name, without=()):
        """The building that shares the longest wall with these storeys. They look like part of it."""
        edge = self.roofs[name].boundary.buffer(.12)
        return max((k for k in self.roofs if k != name and k not in without and not k.startswith("over-")),key=lambda k:edge.intersection(self.roofs[k].boundary).length)

    def bridge(self,key,shape):
        """Storeys built over a lane. The rooms are entered from the building beside it.

        Both plans mark these lanes as covered. The bronze park model has roofs there at the height of the
        neighbours, and photographs show a low concrete ceiling. Heights come from the model, so allow 3 m.
        """
        if key not in LEVEL["over"]:
            return
        h,basis = LEVEL["over"][key]
        name = "over-"+key
        b = self.buildings[name] = Building(name,shape,"bridge",h,h-3,h+3)
        b.add("wall",SOFFIT,h,shape)
        self.existing[name] = basis
        self.roofs[name] = shape
        self.covers[key] = (SOFFIT,SOFFIT,SOFFIT,shape)
