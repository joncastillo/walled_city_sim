import unittest

from shapely.geometry import Point

import compound
from shells import Model


class Compound(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()
        cls.rows = list(compound.roofs(cls.model))

    def test_each_old_building_has_a_pitched_roof(self):
        self.assertEqual({r["lot"] for r in self.rows},set(compound.LOTS))
        for r in self.rows:
            tops = [y for s in r["slopes"] for y in s[1::3]]
            self.assertGreater(max(tops),r["eave"]+.8,r["id"])
            self.assertLess(max(tops),r["eave"]+5,r["id"])
            self.assertTrue(all(y >= r["eave"]-.001 for e in r["ends"] for y in (e[2],e[5])),r["id"])

    def test_windows_look_out(self):
        for r in self.rows:
            roof = self.model.roofs[r["lot"]]
            for x,_,z,nx,nz in r["windows"]:
                self.assertFalse(roof.contains(Point(x+nx*.1,z+nz*.1)),r["id"])


if __name__ == "__main__":
    unittest.main()
