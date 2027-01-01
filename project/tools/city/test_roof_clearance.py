"""Test the rounded tables consumed by the game, including actual service and fascia positions."""
from collections import defaultdict
from itertools import combinations
import math
import unittest

import shapely as sh
from shapely.geometry import LineString, Point, box

from place_audit import data
from roof_access import access
from roof_clearance import WIDTH, crossing_lots, crossings_ok, inventory, landing, reviewed, seats, tank_site
from roof_wires import fitting_heights, keep_clear, pole_height, route
from shells import Model


class Clearance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()
        cls.life,cls.ways,cls.pipes = [data(k) for k in ("roof-life","crossings","pipes")]
        cls.occupied,cls.links = inventory(cls.model,cls.life,cls.ways,cls.pipes)
        cls.stands,cls.solids = keep_clear(cls.model,cls.life,cls.ways,cls.pipes)
        cls.poles = {r["id"]:r for r in data("aerials") if reviewed(r["lot"])}

    def test_fittings_clear_traces(self):
        for k,rows in self.occupied.items():
            for (a,_,left),(b,_,right) in combinations(rows,2):
                self.assertLess(left.intersection(right).area,.001,(k,a,b))
        for p in self.pipes:
            if p["tank"] and reviewed(p["lot"]):
                self.assertTrue(self.model.roofs[p["lot"]].covers(Point(tank_site(p)).buffer(.61)),p["id"])
                self.assertLessEqual(abs(p.get("tankOffset",0)),4.5)

    def test_open_hatches(self):
        for r in self.life:
            if r["kind"]!="head" or not r["open"] or not reviewed(r["lot"]):
                continue
            a,b,c,d = r["hole"]
            u,v = r["slide"]
            middle = Point((a+c)/2+u,(b+d)/2+v)
            self.assertTrue(box(*r["at"]).difference(box(*r["hole"])).covers(middle),r["id"])
            lid = box(a-.08+u,b-.08+v,c+.08+u,d+.08+v)
            self.assertTrue(self.model.roofs[r["lot"]].buffer(-.14).covers(lid),r["id"])

    def test_hut_access(self):
        huts = [r for r in self.life if r["kind"]=="hut" and reviewed(r["lot"])]
        self.assertEqual(len(huts),49)
        for r in huts:
            k = r["lot"]
            threshold,step = landing(r,r.get("opening",0))
            self.assertAlmostEqual(threshold.length,.75)
            self.assertAlmostEqual(step.area,.75*.65)
            self.assertTrue(self.model.roofs[k].buffer(-.15).covers(step),k)
            self.assertTrue(all(p.distance(step)>.06 for i,_,p in self.occupied[k] if i!=r["id"]),k)
            self.assertTrue(all(p.distance(step)>WIDTH[n]+.03 for _,n,p in self.links[k]),k)
            self.assertTrue(all(Point(p["at"]).distance(step)>.11 for p in self.poles.values() if p["lot"]==k),k)

    def test_both_crossing_ends(self):
        for r in self.ways:
            pair = crossing_lots(r)
            if not all(map(reviewed,pair)):
                continue
            path = LineString([r["at"][:2],r["at"][2:]])
            solid = sh.union_all([p for key in pair for _,_,p in self.occupied[key]])
            self.assertTrue(crossings_ok(path,seats(self.model,r),solid,r),r["id"])
        for k,links in self.links.items():
            for (_,a,p),(_,b,q) in combinations(links,2):
                self.assertFalse(p.buffer(WIDTH[a],cap_style="flat").intersects(q.buffer(WIDTH[b],cap_style="flat")),k)

    def test_masts_and_supports(self):
        pieces = dict(fitting_heights(self.model,self.life,self.ways,self.pipes))
        bases = defaultdict(list)
        for key,r in self.poles.items():
            k = r["lot"]
            base = Point(r["at"])
            self.assertTrue(all(not p.covers(base) for p in self.stands[k]),key)
            h = pole_height(r,r["at"],pieces.get(k,()))
            self.assertIsNotNone(h,key)
            self.assertLessEqual(h,r["h"]+.0003,key)
            self.assertTrue(all(p.distance(base)>.85 for p in bases[k]),key)
            bases[k].append(base)

    def test_deck_connections_stay_open(self):
        before,after = [access(self.model,self.life,self.ways,self.pipes,poles) for poles in ([],self.poles.values())]
        self.assertEqual(after["missing"],[])
        self.assertEqual(len(after["tanks"]),198)
        for result in [before,after]:
            self.assertEqual({k for k,row in result["huts"].items() if not row["access"]},
                             {"lung-chun-102a","lung-chun-122-120","nb-09","west-26-rear"})
        self.assertEqual({k for k,path in before["tanks"].items() if path},
                         {k for k,path in after["tanks"].items() if path})
        self.assertEqual(sum(bool(path) for path in after["tanks"].values()),175)
        self.assertNotIn("building/km-11-13/roof/ladder-north-12",{r["id"] for r in self.ways})

    def test_leads_follow_roof_or_pass_above_enclosure(self):
        for r in data("leads"):
            k = r["lot"]
            if not reviewed(k):
                continue
            p = self.poles[r["id"].replace("/aerial-lead/","/roof/aerial-")]
            pts = list(zip(r["at"][::3],r["at"][1::3],r["at"][2::3],strict=True))
            self.assertLess(math.dist(pts[0],(p["at"][0],p["y"]+.04,p["at"][1])),.001)
            edge = r.get("rim",1)
            self.assertLess(edge,len(pts)-2)
            for (x,y,z),(u,v,w) in zip(pts[:edge],pts[1:]):
                line = LineString([(x,z),(u,w)]) if (x,z)!=(u,w) else Point(x,z)
                self.assertTrue(self.model.roofs[k].buffer(.1).covers(line),r["id"])
                for s in self.solids[k]:
                    if line.distance(s)<.007:
                        top = next((h for n,_,h,q in self.model.buildings[k].plates if n=="enclosure" and q.equals(s)),math.inf)
                        self.assertGreater(min(y,v),top+.007,r["id"])

    def test_route_never_jumps_a_gap(self):
        room = box(0,0,6,4)
        self.assertIsNone(route(room.difference(box(2,0,3,4)),(1,1),(4,1)))
        detour = route(room.difference(box(2,0,3,2)),(1,1),(4,1))
        self.assertEqual(len(detour),4)
        self.assertFalse(LineString(detour).intersects(box(2.01,.1,2.99,1.99)))
