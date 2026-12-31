import unittest

from shapely.geometry import Polygon

import elevation
import oblique
from fit import RESTRICTED
from fixtures import fixtures
from plan import lots
from shells import LEVEL, MODEL_ROOFS, ROOFLINE, SCULPTURE, Model


class ParkModel(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()

    def test_photo_heights_win(self):
        for key,b in self.model.buildings.items():
            if key in oblique.DATA["fronts"] or key in elevation.FRONTS:
                self.assertNotEqual(b.kind,"sculpture",key)
            if b.kind == "sculpture":
                self.assertEqual(ROOFLINE[key]["was"],round(SCULPTURE[key]["height"],2))
                self.assertEqual(b.h,ROOFLINE[key]["height"])
                self.assertTrue(b.lo <= b.h <= b.hi)
                self.assertNotIn(key,LEVEL["assign"])
                self.assertFalse(b.plan.intersects(RESTRICTED))

    def test_traced_parts_stand_on_their_roof(self):
        for key,items in MODEL_ROOFS["lots"].items():
            self.assertIn(key,lots)
            b = self.model.buildings[key]
            self.assertEqual(b.kind,"sculpture")
            self.assertEqual(len({i["id"] for i in items}),len(items))
            built = {owner:b.plates[i] for i,owner in b.identities.items()}
            for item in items:
                kind,base,top,shape = built[item["id"]]
                self.assertEqual((kind,base),("enclosure",b.h))
                self.assertAlmostEqual(top-base,item["rise"],places=3)
                self.assertGreater(shape.area,.7*Polygon(item["xz"]).area)
                self.assertTrue(self.model.roofs[key].buffer(.001).covers(shape))

    def test_every_hatch_has_one_lid(self):
        hatches = {(k,i["id"]) for k,v in MODEL_ROOFS["lots"].items() for i in v if i["type"].startswith("hatch")}
        lids = [(row["lot"],row["support"]) for row,_ in fixtures(self.model) if row["type"] == "lid"]
        self.assertEqual(sorted(hatches),sorted(lids))


if __name__ == "__main__":
    unittest.main()
