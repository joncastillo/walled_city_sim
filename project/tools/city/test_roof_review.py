"""Keep the private evidence review separate from physical access and measured appearance."""
from copy import deepcopy
import unittest

from roof_review import collect, readings
from review_index import validate


class Comparisons(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.m,cls.huts,_,_,cls.locations,cls.paths = collect()

    def test_no_suggested_room_becomes_a_reading(self):
        rows = list(readings(self.m,self.huts))
        validate(rows)
        self.assertEqual({r["proposal"] for r in rows},{r["id"] for r in self.huts.values()})
        self.assertTrue(all(r["placement"]=="hold" and
                            not set(r["sources"]) & set(r["appearanceOnly"]) for r in rows))
        self.assertEqual(set(self.huts),set(self.paths["huts"]))

    def test_native_photo_coordinates(self):
        for key,views in self.locations.items():
            self.assertEqual(set(views),set("ACB"))
            for view in views.values():
                self.assertEqual(len(view["top"]),5)
                low,high = view["range"]
                self.assertLessEqual(high[1],view["centre"][1])
                self.assertLessEqual(view["centre"][1],low[1])
        u,v = self.locations["back-10-19"]["C"]["centre"]
        self.assertAlmostEqual(u,1944.927,places=2)
        self.assertAlmostEqual(v,635.189,places=2)

    def test_moved_proposal_invalidates_review(self):
        moved = deepcopy(self.huts)
        moved["west-15"]["at"][1] += .15
        with self.assertRaises(ValueError):
            list(readings(self.m,moved))


if __name__=="__main__":
    unittest.main()
