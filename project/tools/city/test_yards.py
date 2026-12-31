import unittest

from shapely.geometry import LineString, Point

import yards
from shells import Model


class Yards(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()
        cls.rows = {r["id"]:r for r in yards.yards(cls.model)}
        cls.routes = [LineString(p) for p in cls.model.paths.values()]

    def test_wall_stands_clear_of_the_fronts_and_the_path(self):
        at = self.rows["yard/west-wall"]["at"]
        line = LineString(list(zip(at[::2],at[1::2])))
        self.assertGreater(line.distance(self.model.ground),2)
        self.assertGreater(min(r.distance(line) for r in self.routes),.6)

    def test_sheds_leave_the_lane_open(self):
        for r in self.rows.values():
            if r["kind"] != "shed":
                continue
            (x,z),(ux,uz),(nx,nz) = r["at"],r["along"],r["out"]
            front = LineString([(x+nx*r["deep"]+ux*s,z+nz*r["deep"]+uz*s) for s in (-r["wide"]/2,r["wide"]/2)])
            self.assertGreater(r["deep"],.9,r["id"])
            self.assertGreater(min(p.distance(front) for p in self.routes),.4,r["id"])

    def test_well_is_in_the_open(self):
        well = Point(self.rows["well/tai-chang"]["at"])
        self.assertFalse(self.model.ground.contains(well))
        self.assertGreater(min(r.distance(well) for r in self.routes),.45)


if __name__ == "__main__":
    unittest.main()
