"""Check pilot window units against both shells and the measured service bands."""
import json
import unittest
from collections import defaultdict

from shapely.geometry import LineString, Point, Polygon

import facade_clearance as facade
import window_units as ac


class Facades(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = {name:json.loads((facade.DATA/(name+".json")).read_text()) for name in ac.TABLES}
        cls.drawn = json.loads((facade.DATA/"window-units.json").read_text())

    def test_new_vents_clear_each_painted_row_and_slab(self):
        now = facade.check(self.data)
        self.assertEqual(now["errors"][:3],[])
        self.assertGreater(now["tightest"][0],0)
        self.assertGreater(now["counts"]["lines"],1000)
        self.assertEqual(now["counts"]["vents"]+now["counts"]["omitted"],now["counts"]["branches"])
        self.assertTrue(any(row[1]=="vent" for row in facade.check(self.data,True)["errors"]))

    def test_placement_uses_actual_wall_and_floor(self):
        self.assertEqual(self.drawn,list(ac.units(self.data)))
        self.assertEqual({r["lot"] for r in self.drawn},ac.PILOT)
        self.assertEqual(len({r["id"] for r in self.drawn}),len(self.drawn))
        floors = {r["lot"]:r for r in self.data["floors"]}
        walls = defaultdict(list)
        for row in self.data["walls"]:
            if row["id"] in ac.PILOT and row["kind"]=="wall":
                walls[row["id"]].extend(LineString(ac.pairs(f[:4])) for f in row["side"])
        seen = defaultdict(list)
        for r in self.drawn:
            k = r["lot"]
            f = floors[k]
            shape = Polygon(ac.pairs(f["shape"][0]),[ac.pairs(p) for p in f["shape"][1:]])
            x,z = r["at"]
            u,v = r["out"]
            self.assertEqual(r["basis"],"inferred")
            self.assertLess(min(edge.distance(Point(x,z)) for edge in walls[k]),.001)
            self.assertAlmostEqual(shape.boundary.distance(Point(x,z)),.12,places=3)
            self.assertTrue(shape.contains(Point(x-.18*u,z-.18*v)))
            self.assertFalse(shape.contains(Point(x+.48*u,z+.48*v)))
            slab = 2.45+(r["floor"]-1)*(f["h"]-3.25)/f["rows"]
            self.assertGreater(r["y"]-.60,slab)
            self.assertGreater(f["h"],r["y"]+.25)
            area = ac.reserve(r)
            key = k,r["floor"]
            self.assertFalse(any(area.intersects(other) for other in seen[key]))
            seen[key].append(area)
            self.assertFalse(any(area.intersects(shape) for shape in ac.keepout(self.data,k)))


if __name__=="__main__":
    unittest.main()
