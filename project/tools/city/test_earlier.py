import math
import unittest

from datum import level
import earlier
from geodesy import metric
import oblique
from plan import lots


class Earlier(unittest.TestCase):
    def test_reproject(self):
        for key,item in earlier.EDGES.items():
            for index in item["indices"]:
                uv=lots[key]["at"][index]
                base=level(*uv)
                for h in (0,18,32,45):
                    xy=earlier.top_pixel(uv,h)
                    check=earlier.estimate(uv,xy)
                    self.assertAlmostEqual(check["height"],h,places=3)
                    self.assertLess(check["crossM"],.001)
                    result=earlier.on_plane(xy,base+h,base)
                    self.assertLess(math.dist(metric(*uv),metric(*result)),1e-6)

    def test_dated_cross_check(self):
        readings={}
        for k in earlier.EDGES:
            r=oblique.reading(k)
            result=earlier.check(k,r["crown"])
            self.assertFalse(result["usedForHeight"])
            for mark in result["ends"]:
                self.assertTrue(mark["withinLimit"])
                self.assertLess(abs(mark["differenceM"]),2.5)
            readings[k]=[t["height"] for t in result["ends"]]
        lo,hi=readings["lung-chun-156-154"]
        self.assertGreater(hi-lo,3.5)
        self.assertTrue(earlier.EDGES["lung-chun-156-154"]["unresolved"])
        self.assertEqual(oblique.reading("lung-chun-146-140")["height"],31.31)

    def test_wrong_projection(self):
        point=lots["lung-chun-152-150"]["at"][3]
        self.assertFalse(earlier.estimate(point,[1170,2440])["withinLimit"])
