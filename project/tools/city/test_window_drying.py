"""Check the inferred window fittings against the surveyed blocks."""
import json
import math
import unittest

from shapely.geometry import LineString, Point

import window_drying as drying
from window_units import PILOT, pairs


class Drying(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = {name:json.loads((drying.DATA/(name+".json")).read_text()) for name in drying.TABLES}
        cls.drawn = json.loads((drying.DATA/"window-drying.json").read_text())

    def test_registration(self):
        self.assertEqual(list(drying.racks(self.data)),self.drawn)
        self.assertEqual({r["lot"] for r in self.drawn},PILOT)
        self.assertEqual(len({r["id"] for r in self.drawn}),len(self.drawn))
        self.assertEqual({r["kind"] for r in self.drawn},{"rack","pole"})
        for r in self.drawn:
            self.assertEqual(r["basis"],"inferred")
            self.assertEqual(r["source"],"158-P0-2" if r["kind"]=="rack" else "013-P0")

    def test_anchored_below_windows_and_above_heads(self):
        extra = {r["lot"]:r["top"] for r in self.data["finishes"]}
        panes = {(f["lot"],i+1):(bottom,top) for f in self.data["floors"] if f["lot"] in PILOT
                 for i,_,_,bottom,top in drying.panels(f,extra.get(f["lot"],[]))}
        for row in self.drawn:
            lot,n = row["lot"],row["floor"]
            p,a,b = drying.clearance(row)
            self.assertTrue(p.is_valid)
            self.assertLess(b,panes[lot,n][0]-.03)
            self.assertGreater(a,panes.get((lot,n-1),(0,2.22))[1]+.12)
            self.assertGreater(a,2.34)
            nx,nz = row["out"]
            self.assertAlmostEqual(math.hypot(nx,nz),1,places=5)
            walls = [LineString(pairs(side[:4])) for w in self.data["walls"] if w["kind"]=="wall" and w["id"]==lot
                     for side in w["side"] if side[4]<a and side[5]>b]
            for edge in (-1,1):
                u = edge*(row["width"]/2-.075)
                pt = Point(row["at"][0]-nz*u,row["at"][1]+nx*u)
                self.assertLess(min(pt.distance(w) for w in walls),.001,row["id"])

    def test_opposite_window_stays_accessible(self):
        rack = next(r for r in self.drawn if r["depth"]==.45)
        x,z = rack["at"]
        nx,nz = rack["out"]
        # A wall just in front of the brackets blocks even a shortened pole.
        edge = [[x+nx*.31-nz*u,z+nz*.31+nx*u] for u in (-1,1)]
        blocker = dict(id="close-by",kind="wall",side=[edge[0]+edge[1]+[0,40]])
        data = dict(self.data,walls=self.data["walls"]+[blocker])
        self.assertNotIn(rack["id"],{r["id"] for r in drying.racks(data)})


if __name__=="__main__":
    unittest.main()
