import unittest

import shapely as sh
from shapely.geometry import Point, box

import roof_life
import rooftops
import services
from fit import RESTRICTED
from shells import Model


class RoofLife(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = m = Model()
        cls.slabs = list(services.floors(m,[],[]))
        cls.crossings = list(rooftops.crossings(m))
        cls.rows = list(roof_life.life(m,cls.slabs,cls.crossings,[]))
        cls.taken = roof_life.taken(cls.rows)

    def test_ids_are_unique_and_repeatable(self):
        self.assertEqual(len(self.rows),len({r["id"] for r in self.rows}))
        self.assertEqual(self.rows,list(roof_life.life(self.model,self.slabs,self.crossings,[])))

    def test_everything_stands_on_its_roof(self):
        for key,shape in self.taken.items():
            self.assertTrue(self.model.roofs[key].buffer(.11).covers(shape),key)
            self.assertFalse(shape.intersects(RESTRICTED),key)

    def test_there_is_room_to_walk_and_to_cross(self):
        for key,shape in self.taken.items():
            self.assertLess(shape.area,.8*self.model.roofs[key].area,key)
        solid = sh.union_all(list(self.taken.values()))
        for r in self.crossings:
            for spot in (r["at"][:2],r["at"][2:]):
                self.assertGreater(solid.distance(Point(spot)),.4,r["id"])

    def test_every_stair_head_opens_over_its_stairs(self):
        shafts = {f["lot"]:f["shaft"] for f in self.slabs}
        heads = [r for r in self.rows if r["kind"] == "head"]
        self.assertGreater(len(heads),120)
        for r in heads:
            self.assertTrue(shafts[r["lot"]].buffer(.02).covers(box(*r["hole"])),r["id"])
            self.assertTrue(box(*r["at"]).buffer(-.1).covers(box(*r["hole"])),r["id"])

    def test_no_aerial_stands_in_a_hut(self):
        for r in rooftops.aerials(self.model,self.taken):
            if r["lot"] in self.taken:
                self.assertFalse(self.taken[r["lot"]].covers(Point(r["at"])),r["id"])


if __name__ == "__main__":
    unittest.main()
