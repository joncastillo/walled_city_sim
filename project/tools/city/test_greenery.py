import unittest

from shapely.geometry import LineString, Point

import greenery
from fit import RESTRICTED
from shells import Model


class Greenery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()
        cls.rows = list(greenery.greenery(cls.model,None))

    def test_ids_are_unique(self):
        self.assertEqual(len({r["id"] for r in self.rows}),len(self.rows))

    def test_plants_stand_on_open_ground(self):
        routes = [LineString(p) for p in self.model.paths.values()]
        for r in self.rows:
            p = Point(r["at"])
            self.assertFalse(self.model.ground.contains(p),r["id"]+" is in a building")
            self.assertGreater(min(line.distance(p) for line in routes),.45,r["id"]+" blocks a path")
            self.assertGreater(RESTRICTED.distance(p),1,r["id"])


if __name__ == "__main__":
    unittest.main()
