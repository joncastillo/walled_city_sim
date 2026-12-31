import json
import math
import unittest
from pathlib import Path

import shapely as sh
from shapely.geometry import LineString, Point

import rooftops
from fit import RESTRICTED
from services import facades
from shells import Model


class Rooftops(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = m = Model()
        cls.balconies = list(rooftops.balconies(m))
        cls.aerials = list(rooftops.aerials(m))
        cls.crossings = list(rooftops.crossings(m))

    def test_ids_are_unique_and_repeatable(self):
        rows = [*self.balconies,*self.aerials,*self.crossings]
        self.assertEqual(len(rows),len({r["id"] for r in rows}))
        self.assertEqual(self.aerials,list(rooftops.aerials(self.model)))

    def test_closed_zone_stays_empty(self):
        for r in self.aerials:
            self.assertFalse(Point(r["at"]).intersects(RESTRICTED),r["id"])
        for r in [*self.balconies,*self.crossings]:
            self.assertFalse(LineString([r["at"][:2],r["at"][2:]]).intersects(RESTRICTED),r["id"])

    def test_aerials_stand_on_their_roof(self):
        for r in self.aerials:
            self.assertTrue(self.model.roofs[r["lot"]].covers(Point(r["at"])),r["id"])
            self.assertEqual(r["y"],self.model.buildings[r["lot"]].h)

    def test_aerial_leads_hang_outside_and_end_in_a_flat(self):
        walls = Path(__file__).resolve().parents[2]/"world/kowloon/ground/city/data/walls.json"
        faces = facades(json.loads(walls.read_text()))
        rows = list(rooftops.leads(self.model,faces,self.aerials,self.balconies))
        self.assertGreater(len(rows),.8*len(self.aerials))
        for r in rows:
            roof,points = self.model.roofs[r["lot"]],list(zip(r["at"][::3],r["at"][1::3],r["at"][2::3]))
            self.assertTrue(all(not roof.buffer(-.01).covers(Point(x,z)) for x,_,z in points[2:-1]),r["id"])
            self.assertLess(points[-1][1],points[0][1])
            self.assertGreater(points[-1][1],3)

    def test_open_roof_edges_have_a_ledge(self):
        m,bare = self.model,[]
        for key,b in m.buildings.items():
            roof = m.roofs.get(key)
            if b.kind in ("estate","two views","street elevation") or b.h < 5 or roof is None or roof.is_empty or key in m.ledge:
                continue
            higher = [m.roofs[k].buffer(.25) for k,o in m.buildings.items()
                      if k != key and k in m.roofs and o.h > b.h-.3 and m.roofs[k].distance(roof) < .25]
            if roof.boundary.difference(sh.union_all(higher)).length > 2 and any(p[0] == "wall" and p[2] == b.h for p in b.plates):
                bare.append(key)
        self.assertEqual(bare,[])

    def test_crossings_are_short_and_walkable(self):
        for r in self.crossings:
            across,step = math.dist(r["at"][:2],r["at"][2:]),abs(r["y"][0]-r["y"][1])
            if r["kind"] == "ladder":
                self.assertTrue(1 <= step <= 4.5,r["id"])
            else:
                self.assertTrue(across < 3.2 and step <= 1,r["id"])

    def test_most_roofs_join_a_walkable_group(self):
        """Residents crossed much of the city by roof. Follow the ladders, planks and sheets."""
        up = {k:k for k,b in self.model.buildings.items()}
        def find(k):
            while up[k] != k:
                k = up[k]
            return k
        ends = set()
        for r in self.crossings:
            _,a,_,name = r["id"].split("/")
            c = name.split("-",1)[1]
            up[find(a)] = find(c)
            ends |= {a,c}
        self.assertGreater(len(ends),200)

    def test_balconies_stay_above_the_street_floor(self):
        for r in self.balconies:
            self.assertGreaterEqual(min(r["levels"]),1)
            self.assertLess(max(r["levels"]),r["rows"])


if __name__ == "__main__":
    unittest.main()
