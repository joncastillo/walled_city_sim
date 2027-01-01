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

    def test_well_openings_have_carrying_clearance(self):
        from build import clear_ground
        from paths import public_ground
        from places import WELLS
        from geodesy import resident
        from plan import local
        walk = clear_ground(public_ground(self.model))
        for row in yards.YARDS["wells"]:
            centre = Point(local(*resident(WELLS[row["mark"]])))
            well = self.rows["well/"+row["id"]]
            self.assertTrue(centre.equals(Point(well["at"])))
            self.assertFalse(walk.contains(centre))
            self.assertGreater(centre.distance(walk),well["radius"])
            self.assertGreater(min(r.distance(centre) for r in self.routes),well["radius"]+.45)
        for key in ("tai-chang-well-recess","tai-chang-2a-spur"):
            self.assertTrue(walk.covers(LineString(self.model.paths[key]).buffer(.45)))

    def test_no_daylight_below_the_recess(self):
        import shapely as sh
        from fit import RESTRICTED
        from paths import bare_ground, paving, public_ground
        walk = public_ground(self.model)
        surfaces = paving(self.model,walk)
        ground = sh.union_all(list(surfaces.values()))
        soil = bare_ground(surfaces,walk)
        self.assertFalse(soil.intersects(RESTRICTED))
        self.assertAlmostEqual(soil.intersection(ground).area,0)
        self.assertAlmostEqual(soil.intersection(walk).area,0)
        for well in yards.wells():
            view = Point(well["at"]).buffer(2.7)
            self.assertLess(view.difference(ground.union(soil)).area,.001,well["id"])


if __name__ == "__main__":
    unittest.main()
