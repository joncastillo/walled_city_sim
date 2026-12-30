"""Check the survey calculations and the separation between roofs and ground."""
import math
import unittest

from datum import level
from geodesy import metric
from oblique import A, B, DATA, reading
from shells import Model


class TestOblique(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()

    def test_two_projections(self):
        for key,(uv,a,b,*_) in DATA["fronts"].items():
            for camera,mark in ((A,a),(B,b)):
                height,error = camera.height(uv,mark)
                pd = level(*uv)+height
                proj = camera.project(uv,pd)
                self.assertAlmostEqual(proj[1],mark[1])
                self.assertAlmostEqual(proj[0]-mark[0],error)
                self.assertLess(math.dist(metric(*camera.plane(proj,pd)),metric(*uv)),.00001)
                self.assertTrue(12<height<40,key)
        r = reading("lung-chun-160")
        self.assertAlmostEqual(r["crown"],18.1)
        self.assertAlmostEqual(r["height"],17.38)
        self.assertEqual(len(r["records"]),2)
        self.assertNotIn("lung-chun-72", DATA["fronts"])

    def test_fitted_parts(self):
        for key in DATA["fronts"]:
            r = reading(key)
            b = self.model.buildings[key]
            self.assertEqual(b.kind,"two views")
            self.assertAlmostEqual(b.h,r["height"])
            self.assertLess(b.lo,b.h)
            self.assertGreater(b.hi,b.h)
            self.assertEqual(len([p for p in b.plates if p[0]=="enclosure"]),len(r["additions"]))
            for kind,y,top,part in b.plates:
                if kind=="wall":
                    self.assertLessEqual(top,b.h)
                else:
                    self.assertEqual(y,b.h)
                    self.assertGreater(top,b.h)
                    self.assertLess(part.difference(b.plan).area,.005,key)
                    if kind=="parapet":
                        self.assertAlmostEqual(top,r["crown"])
                        self.assertLess(part.area,b.plan.area*.25,key)


if __name__ == "__main__":
    unittest.main()
