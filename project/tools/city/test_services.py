import json
import math
import unittest
from pathlib import Path

import shapely as sh
from shapely.geometry import LineString, Point, Polygon

import services
from fit import RESTRICTED
from paths import paving, public_ground
from shells import Model


class Services(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = m = Model()
        cls.walk = public_ground(m)
        surfaced = paving(m,cls.walk)
        cls.lane = surfaced["lane"]
        cls.drains = services.drains(m,cls.lane,surfaced["earth"])
        walls = Path(__file__).resolve().parents[2]/"world/kowloon/ground/city/data/walls.json"
        cls.faces = services.facades(json.loads(walls.read_text()))
        cls.pipes = list(services.stacks(m,cls.walk,cls.faces))
        cls.boards = list(services.meters(m,cls.pipes))
        cls.mains = list(services.supply(m,cls.lane,cls.pipes,cls.boards))
        cls.floors = list(services.floors(m,cls.pipes,cls.boards))

    def test_ids_are_unique(self):
        ids = [k for k,_ in self.drains]+[r["id"] for r in [*self.pipes,*self.boards,*self.mains,*self.floors]]
        self.assertEqual(len(ids),len(set(ids)))

    def test_every_floor_has_enough_meters(self):
        """One meter for each home, on every storey. Storeys with no ground floor are on the board next door."""
        meters,hosts = {},{}
        for b in self.boards:
            for storey,n in b["serves"]:
                meters[b["lot"],storey] = meters.get((b["lot"],storey),0)+n
            hosts.update({guest:b["lot"] for guest in b["also"]})
        need = {}
        for f in self.floors:
            lot = hosts.get(f["lot"],f["lot"])
            top = max(s for l,s in meters if l == lot)
            for storey in range(1 if f["lot"] in hosts else 0,f["rows"]+1):
                key = lot,min(storey,top)
                need[key] = need.get(key,0)+max(1,round(f["shape"].area/services.FLAT))
        short = {k:(n,meters.get(k,0)) for k,n in need.items() if meters.get(k,0) < n}
        self.assertFalse(short)

    def test_closed_zone_stays_empty(self):
        for _,p in self.drains:
            self.assertFalse(p.intersects(RESTRICTED))
        for r in self.mains:
            self.assertFalse(LineString(list(zip(r["at"][::2],r["at"][1::2]))).intersects(RESTRICTED),r["id"])
        for r in [*self.pipes,*self.boards]:
            self.assertFalse(Point(r["at"]).intersects(RESTRICTED),r["id"])

    def test_pipes_clear_walls_and_doors(self):
        solid = sh.union_all([p for b in self.model.buildings.values() for *_,p in b.plates])
        doors = services.doorways(self.model,.3)
        for r in self.pipes:
            if r["inside"]:
                continue
            self.assertFalse(services.front(solid,*r["at"],*r["out"]),r["id"]+" on an open front")
            at = Point(r["at"]).buffer(services.SOIL)
            self.assertFalse(at.intersects(solid) or at.intersects(doors),r["id"])

    def test_pipes_stand_between_windows(self):
        # Photographs of the outer walls show no thick pipe across a window.
        walls = self.faces
        for p in self.pipes:
            if p["inside"]:
                continue
            x,z = p["at"]
            runs = []
            for ax,az,bx,bz in walls[p["lot"]]:
                run = math.hypot(bx-ax,bz-az)
                ux,uz = (bx-ax)/run,(bz-az)/run
                t,off = (x-ax)*ux+(z-az)*uz,abs((x-ax)*uz-(z-az)*ux)
                if 0 < t < run:
                    runs.append((off,t,run))
            _,t,run = min(runs)
            pitch = run/max(1,round(run/2.5))
            left = t/pitch%1*pitch
            # The window takes 5.9% to 90.9% of the pitch. The water and rain pipes stand 0.13 m either side.
            self.assertGreaterEqual(left-.13,.909*pitch-.01,p["id"])
            self.assertLessEqual(left+.13,1.059*pitch+.01,p["id"])

    def test_every_toilet_has_a_hole_and_a_near_pipe(self):
        floors = {f["lot"]:f for f in self.floors}
        for r in self.pipes:
            self.assertLess(math.dist(r["at"],r["toilet"]),.9)
            self.assertFalse(floors[r["lot"]]["shape"].contains(Point(r["toilet"])),r["id"])

    def test_slabs_leave_the_stairwell_open(self):
        for f in self.floors:
            if f["shaft"]:
                self.assertLess(f["shape"].intersection(f["shaft"]).area,.001,f["id"])
            levels = services.levels(f["h"],f["rows"])
            self.assertEqual(levels,sorted(levels))
            self.assertLess(levels[-1]+1.9,f["h"],f["id"])
            if f["basis"] != "height":
                self.assertEqual(f["rows"]+1,f["count"])

    def test_shared_walls_stand_between_two_lots(self):
        walls = list(services.party(self.model))
        self.assertGreater(len(walls),200)
        for w in walls:
            line = LineString(list(zip(w["at"][::2],w["at"][1::2])))
            _,one,_,other = w["id"].split("/")
            for k in (one,other.rsplit("-",1)[0]):
                self.assertLess(self.model.roofs[k].distance(line),.03,w["id"])
                self.assertLessEqual(w["h"],self.model.buildings[k].h)

    def test_every_home_has_one_meter(self):
        count = {}
        for b in self.boards:
            homes = sum(n for _,n in b["serves"])
            self.assertLessEqual(homes,b["columns"]*services.STACK,b["id"])
            for storey,n in b["serves"]:
                count[b["lot"],storey] = count.get((b["lot"],storey),0)+n
        for b in self.boards:
            storeys = {s for lot,s in count if lot == b["lot"]}
            self.assertEqual(storeys,set(range(b["rows"]+1)),b["id"])
            if not any(o["also"] for o in self.boards if o["lot"] == b["lot"]):
                self.assertEqual(len({count[b["lot"],s] for s in storeys}),1,b["id"])
        # 8,494 premises were counted in the whole city. The closed zone and the detailed buildings are not here.
        self.assertTrue(7600 < sum(count.values()) < 8500,sum(count.values()))

    def test_boards_clear_doors_and_each_other(self):
        doors = services.doorways(self.model,0,0)
        spans = {}
        for b in self.boards:
            (x,z),(nx,nz),half = b["at"],b["out"],services.bank(b["columns"])/2
            span = LineString([(x+nz*half,z-nx*half),(x-nz*half,z+nx*half)])
            self.assertFalse(span.intersects(doors),b["id"])
            for other in spans.get(b["lot"],[]):
                self.assertFalse(span.intersects(other),b["id"])
            spans.setdefault(b["lot"],[]).append(span)

    def test_ground_boards_have_a_wall_and_no_overhang(self):
        for b in self.boards:
            (x,z),(u,v),half = b["at"],b["out"],services.bank(b["columns"])/2
            foot = sh.union_all([p for _,lo,_,p in self.model.buildings[b["lot"]].plates if lo==0])
            def point(a,depth):
                return x-v*a-u*depth,z+u*a-v*depth
            for a in (half-.065,.065-half):
                self.assertLess(foot.boundary.distance(Point(point(a,-.09))),.001,b["id"])
            board = sh.Polygon([point(half,-.01),point(-half,-.01),point(-half,.102),point(half,.102)])
            self.assertTrue(foot.covers(board),b["id"])
            self.assertTrue(self.model.roofs[b["lot"]].covers(board),b["id"])

    def test_mains_clear_the_sewage_pipes(self):
        for kind,(_,off) in services.RUNS.items():
            thick = dict(water=.024,power=.022)[kind]
            self.assertGreater(off-thick,services.OFF+services.SOIL,kind)

    def test_downfeeds_fit_the_roof_and_keep_out_of_the_hatch(self):
        data = Path(__file__).resolve().parents[2]/"world/kowloon/ground/city/data"
        stacks = json.loads((data/"pipes.json").read_text())
        heads = json.loads((data/"roof-life.json").read_text())
        holes = {f["lot"]:f["shaft"] for f in self.floors if f["hatch"]}
        holes.update({r["lot"]:sh.box(*r["hole"]) for r in heads if r["kind"]=="head"})
        tanks = {p["lot"]:services.tank_site(p) for p in stacks if p["tank"]}
        inlets = {p["id"] for p in services.inlets(stacks)}
        for row in stacks:
            k,pipe = row["lot"],row["id"]
            self.assertEqual(pipe in inlets,row["tank"] or k not in tanks,pipe)
            self.assertEqual("downfeed" in row,k in tanks,pipe)
            if k not in tanks:
                continue
            pts = row["downfeed"]
            route = LineString(list(zip(pts[::2],pts[1::2],strict=True)))
            self.assertLess(math.dist(tanks[k],route.coords[0]),.001,pipe)
            self.assertTrue(self.model.roofs[k].covers(route.buffer(.02)),pipe)
            if k in holes:
                self.assertGreater(holes[k].distance(route),.02,pipe)

    def test_mains_reach_every_board_and_water_inlet(self):
        for kind,taps in (("power",[services.main_at(b) for b in self.boards]),
                          ("water",[services.tap(p) for p in services.inlets(self.pipes)])):
            lines = sh.union_all([LineString(list(zip(r["at"][::2],r["at"][1::2]))) for r in self.mains if r["kind"]==kind])
            self.assertLess(max(lines.distance(Point(t)) for t in taps),.05)
            # Everything hangs on one connected system.
            self.assertEqual(getattr(lines.buffer(.02),"geom_type"),"Polygon")


if __name__ == "__main__":
    unittest.main()
