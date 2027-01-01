import math
import json
from shapely.geometry import Polygon
from surroundings import region, PROJECT
import unittest

from cartography import chart
from geodesy import drawing, hk
from plan import entrances, local, lots, pixel, stairs
from shells import Model


class WalkingMap(unittest.TestCase):
    def test_map_context(self):
        features = region()
        self.assertEqual(features,json.loads((PROJECT/"apps/walking-map/surroundings.json").read_text()))
        self.assertEqual(sum(r["kind"]=="field" for r in features),2)
        for r in features:
            if r["path"] and r["kind"]!="road":
                self.assertTrue(Polygon(list(zip(r["path"][::2],r["path"][1::2]))).is_valid)

    @classmethod
    def setUpClass(cls):
        cls.model = Model()
        cls.drawing = chart(cls.model)

    def test_traces(self):
        atlas = self.drawing
        self.assertEqual(set(atlas["lots"]),{k for k,b in self.model.buildings.items() if b.kind!="bridge"})
        for k,lot in lots.items():
            self.assertEqual(atlas["lots"][k],[v for p in lot["at"] for v in p])
        self.assertEqual(atlas["entries"],[r["arrow"]+r["tip"] for r in entrances.values()])
        self.assertEqual(atlas["stairs"],[r["at"] for r in stairs.values()])
        self.assertEqual(len(atlas["exits"]),16)
        self.assertEqual(len(atlas["uncertain"]),8)
        self.assertEqual(len(atlas["approaches"]),130)
        self.assertEqual(len(atlas["covers"]),9)

    def test_orientation(self):
        # Use a 1 m shift in grid north as a separate bearing check.
        p=(746,454)
        e,n=hk(p)
        u,v=drawing((e,n+1))
        east,north = local(u,v)
        bearing=math.atan2(east,8-north)-math.atan2(21,93)
        self.assertAlmostEqual(self.drawing["north"],bearing,6)
        self.assertEqual(pixel(0,8),p)
        for r in self.model.paths.values():
            for corner in r:
                self.assertLess(math.dist(local(*pixel(*corner)),corner),.0001)

    def test_public_and_uncertain(self):
        self.assertIn("tung-tau-26",self.model.paths)
        self.assertTrue(set(self.drawing["inferred"]).issubset(self.model.paths))
        self.assertEqual(self.drawing["tap"],[287,549])
        self.assertEqual(self.drawing["names"]["tai-chang"],"Tai Chang Street")


if __name__=="__main__":
    unittest.main()
