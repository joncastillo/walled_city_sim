"""Fit small visible details to their own supporting roof, from one elevation.

The source describes an image of the front. Depth is always a separate
estimate. The game receives measured axes and simple sections in metres.
An item has one owner even when built from several different finishes.
"""
import math

from shapely.geometry import Point

from elevation import D, FRONTS, SCALE, frontage, position, reading
from oblique import DATA as OBLIQUE
from plan import local, read

SOURCE = read("south-details")
MODEL_ROOFS = read("sculpture-details")


def rounded(values):
    return [round(x,5) for x in values]


class Fixture:
    def __init__(self, item, building):
        self.item=item
        lot=item["lot"]
        front=self.front=FRONTS[lot]
        info=reading(lot)
        self.deck=building.h
        self.base=self.deck
        self.support=building.plan
        self.left,self.top,self.right,self.bottom=item["at"]
        self.near,self.far=item["depth"]
        self.start,self.end=frontage(front)
        self.id="building/"+lot+"/roof"
        self.rim=info["parapet"]
        support=item["support"]
        if support!="deck":
            self.id+="/"+support
        self.id+="/"+item["id"]
        self.y0=self.bottom
        if support=="parapet":
            self.base=info["crown"]
        elif support!="deck":
            head=next(e for e in info["additions"] if e["id"]==support)
            self.base=round(self.deck+head["rise"],4)
            self.y0=head["top"]
            if head["depth"][0]!=self.near and item["type"]=="window":
                raise ValueError("Window is off its support "+self.id)
            self.support=next(p for i,(_,_,_,p) in enumerate(building.plates)
                              if building.identities.get(i)==support)
        if not (self.start<=self.left<self.end and self.left<self.right<=self.end+5
                and self.top<self.bottom and 0<=self.near<=self.far):
            raise ValueError("Check feature bounds "+self.id)
        a,b=[local(*uv) for uv in front["uv"]]
        length=math.dist(a,b)
        self.axis=[(q-p)/length for p,q in zip(a,b)]
        self.pitch=length/(self.end-self.start)
        self.beams=[]

    def height(self,y):
        return self.base+(self.y0-y)/SCALE

    def metres(self,x,y,depth):
        px,pz=local(*position(self.front,x,depth))
        return rounded((px,y,pz))

    def contact(self,x,height,depth):
        p=self.metres(x,height,depth)
        if self.support.distance(Point(p[0],p[2]))>.003:
            raise ValueError("Off support "+self.id)
        return p

    def beam(self,finish,a,b,gauge,width=None):
        if math.dist(a,b)<.005 or gauge<=0:
            raise ValueError("Empty member "+self.id)
        self.beams.append([finish,*a,*b,round(gauge,4),round(width or gauge,4)])

    def rail(self):
        # A short rail can rest on the coping. Taller frames and masts
        # start behind it, down on the deck.
        posts=self.item["columns"]
        aerial=self.item["type"]=="antenna"
        foot=self.base if self.near<=.15 else self.deck
        for x in posts:
            self.beam("steel",self.contact(x,foot,self.near),
                      self.metres(x,self.height(self.top),self.near),.041 if aerial else .032)
        for row in self.item["bars"]:
            h=self.height(row)
            self.beam("steel",self.metres(self.left,h,self.near),
                      self.metres(self.right,h,self.near),.019 if aerial else .027)

    def window(self):
        z=self.near
        a,b=self.left,self.right
        lo,hi=self.height(self.bottom),self.height(self.top)
        if not self.deck<lo<hi<self.base:
            raise ValueError("Window above the wrong deck "+self.id)
        self.contact(a,lo,z)
        self.contact(b,hi,z)
        # Dark back panel in a closed placeholder. The side posts, rails
        # and sill project separately. Do not cut an imaginary room.
        def p(x,y,offset):
            return self.metres(x,y,z-offset)
        self.beam("dark",p(a,(lo+hi)/2,.01),p(b,(lo+hi)/2,.01),hi-lo,.026)
        for x in [a,b,*self.item["columns"]]:
            g=.086 if x in (a,b) else .039
            self.beam("sash",p(x,lo,.044),p(x,hi,.044),g,.09)
        for y in [lo,hi,*map(self.height,self.item["bars"])]:
            self.beam("sash",p(a,y,.045),p(b,y,.045),.072 if y in (lo,hi) else .028,.095)
        self.beam("trim",p(a,lo-.063,.073),p(b,lo-.063,.073),.086,.15)

    def sign(self):
        a,b=self.left,self.right
        z=self.near
        # Retain the observed slope in the record. The angle in a stitched
        # panorama does not establish an actual tilt.
        lo=self.base
        hi=self.height(self.top+self.item["slope"]/2)
        def p(x,y):
            return self.metres(x,y,z)
        self.contact(a,lo,z)
        self.contact(b,lo,z)
        self.beam("trim",p(a,(lo+hi)/2),p(b,(lo+hi)/2),hi-lo,.108)
        for x in (a,b):
            self.beam("steel",p(x,lo),p(x,hi),.045,.125)
        for y in (lo+.025,hi):
            self.beam("steel",p(a,y),p(b,y),.048,.138)

    def eave(self):
        top, bottom = self.height(self.top), self.height(self.bottom)
        if self.item["support"] in {"deck","parapet"} or self.near >= self.far or top > self.base:
            raise ValueError("Check eave support "+self.id)
        mid = (self.near+self.far)/2
        for x in (self.left,self.right):
            self.contact(x,top,self.far)
        self.beam("trim",self.metres(self.left,(top+bottom)/2,mid),
                  self.metres(self.right,(top+bottom)/2,mid),top-bottom,self.far-self.near)

    def canopy(self):
        a,b=self.left,self.right
        ridge=self.item["ridge"]
        west,east=map(self.height,self.item["eaves"])
        crown=self.height(self.top)
        mid=(self.near+self.far)/2
        if not (a<ridge<b and crown>max(west,east) and self.far>self.near):
            raise ValueError("Check gable "+self.id)
        for x,h in ((a,west),(b,east)):
            self.beam("sheet",self.metres(x,h,mid),self.metres(ridge,crown,mid),
                      .067,self.far-self.near)
        for d in [self.near+.08,self.far-.08]:
            for x,h in ((a,west),(b,east)):
                self.beam("steel",self.metres(x,h-.07,d),self.metres(ridge,crown-.07,d),.075)
            for x in self.item["columns"]:
                edge,h=(a,west) if x<ridge else (b,east)
                head=crown+(h-crown)*(x-ridge)/(edge-ridge)
                self.beam("sash",self.contact(x,self.deck,d),self.metres(x,head-.08,d),.064)
        for x,h in ((a,west),(ridge,crown),(b,east)):
            self.beam("steel",self.metres(x,h-.06,self.near),
                      self.metres(x,h-.06,self.far),.075)

    def make(self):
        kind=self.item["type"]
        if kind in {"antenna","rail","frame"}:
            self.rail()
        elif kind=="window":
            self.window()
        elif kind=="sign":
            self.sign()
        elif kind=="canopy":
            self.canopy()
        elif kind=="eave":
            self.eave()
        else:
            raise ValueError("Unknown feature "+kind)
        return dict(id=self.id,lot=self.item["lot"],type=kind,name=self.item["name"],
                    axis=rounded(self.axis),beams=self.beams)


def enclosure_panel(item, building):
    """Place a shallow visual panel on a supported face of an oblique roof room."""
    support = item["support"]
    index, = (i for i, owner in building.identities.items() if owner == support)
    _, base, top, shape = building.plates[index]
    ring = list(shape.exterior.coords)
    axis, outside_edge = {"west": (0, min), "south": (1, max)}[item["wall"]]
    a, b = outside_edge(zip(ring, ring[1:]), key=lambda edge: (edge[0][axis] + edge[1][axis]) / 2)
    a, b = sorted((a, b), key=lambda point: point[1 - axis])
    length = math.dist(a, b)
    ux, uz = ((end - start) / length for start, end in zip(a, b))
    left, right = item["span"]
    lower, upper = item["rise"]
    direction = (uz, ux)[axis]
    if not (0 < left < right < 1 and 0 < lower < upper < top - base and direction > .5):
        raise ValueError("Check enclosure panel " + item["id"])

    depth = .024
    centre = base + (lower + upper) / 2
    offset = depth / 2 - .003

    def position_at(fraction):
        return a[0] + length * fraction * ux - offset * uz, centre, a[1] + length * fraction * uz + offset * ux

    start, end = (position_at(fraction) for fraction in (left, right))
    key = f'building/{building.key}/roof/{support}/{item["id"]}'
    beam = ["dark", *rounded(start), *rounded(end), round(upper - lower, 4), depth]
    return dict(id=key, lot=building.key, type="panel", name=item["name"], axis=rounded((ux, uz)), beams=[beam])


def fixtures(model):
    if SOURCE["source"]!=D["id"] or SOURCE["date"]!=D["date"]:
        raise ValueError("Recheck calibration")
    seen=set()
    for row in SOURCE["items"]:
        f=Fixture(row,model.buildings[row["lot"]])
        if f.id in seen:
            raise ValueError("Duplicate "+f.id)
        seen.add(f.id)
        yield row,f.make()
    for row in OBLIQUE.get("enclosurePanels", []):
        panel = enclosure_panel(row, model.buildings[row["lot"]])
        if panel["id"] in seen:
            raise ValueError("Duplicate " + panel["id"])
        seen.add(panel["id"])
        yield row, panel
    for row in lids(model):
        lid = hatch_lid(row, model.buildings[row["lot"]])
        if lid["id"] in seen:
            raise ValueError("Duplicate " + lid["id"])
        seen.add(lid["id"])
        yield row, lid


def lids(model):
    """One board or sheet cover for each hatch traced from the park model."""
    for lot, items in MODEL_ROOFS["lots"].items():
        for item in items:
            if item["type"] in {"hatch", "hatch-box"}:
                yield dict(id=item["id"]+"-lid", lot=lot, type="lid", support=item["id"], name="Roof hatch lid",
                           at=item["xz"], sources=[MODEL_ROOFS["source"]],
                           note="Lid seen on Walled City hatches in Greg Girard's roof photographs. Size follows the traced frame.")


def hatch_lid(row, building):
    index, = (i for i, owner in building.identities.items() if owner == row["support"])
    _, _, top, shape = building.plates[index]
    x0, z0, x1, z1 = shape.bounds
    # Leave the concrete frame showing all round.
    edge = min(.14, (x1-x0)/5, (z1-z0)/5)
    y, z = top + .025, (z0+z1)/2
    beam = ["sheet", *rounded((x0+edge, y, z)), *rounded((x1-edge, y, z)), .06, round(z1-z0-2*edge, 4)]
    return dict(id=f'building/{building.key}/roof/{row["id"]}', lot=building.key, type="lid",
                name=row["name"], axis=[1.0, 0.0], beams=[beam])
