"""Independent area checks on the generated exterior, including short party walls."""
import json
import math
import unittest

import shapely as sh
from shapely.geometry import LineString, Polygon, box

from faces import exterior
from plan import WORLD


def area(panel):
    return math.dist(panel[:2], panel[2:4]) * (panel[5]-panel[4])


class TestExterior(unittest.TestCase):
    def test_cut_at_steps(self):
        plates = [
            ("one", "wall", 0, 7, box(0, 0, 6, 2)),
            ("two", "wall", 1, 5, box(2, 2, 5, 3)),
            ("three", "wall", 7, 8, box(1, 0, 4, 2)),
        ]
        (first,top,_), (second,_,bottom), (third,_,base) = exterior(plates)
        self.assertAlmostEqual(sum(map(area,first)), 16*7 - 3*4)
        self.assertAlmostEqual(sum(map(area,second)), 8*4 - 3*4)
        self.assertAlmostEqual(sum(map(area,third)), 10)
        self.assertAlmostEqual(sum(p.area for p in top), 6)
        self.assertAlmostEqual(sum(p.area for p in bottom), 3)
        self.assertFalse(base)

    def test_shared_wall(self):
        plates = []
        for key,coords in [
            ("a", [(2,1),(6,3),(5,5),(1,3)]),
            ("b", [(6,3),(2,1),(2,0),(6,0)]),
        ]:
            plates.append((key,"wall",0,6,Polygon(coords)))
        skin = list(exterior(plates))
        outer = sh.union_all([p[-1] for p in plates]).length
        self.assertAlmostEqual(sum(area(v) for s,_,_ in skin for v in s), outer*6)

    def test_no_exported_party_wall(self):
        blocks = json.loads((WORLD/"ground/city/data/walls.json").read_text())
        sides = [(b["id"],s) for b in blocks for s in b["side"]]
        lines = [LineString([v[:2],v[2:4]]) for k,v in sides]
        for i,j in zip(*sh.STRtree(lines).query(lines,predicate="intersects")):
            if i >= j:
                continue
            k,s = sides[i]
            m,t = sides[j]
            if min(s[-1],t[-1]) <= max(s[-2],t[-2]):
                continue
            self.assertLess(lines[i].intersection(lines[j]).length, .0003, (k,m,s,t))


if __name__ == "__main__":
    unittest.main()
