import math
import unittest

import datum
from geodesy import (GRID, ORIGIN, distances, drawing, grid, hk, metric, on_sheet,
                     oriented, resident, sheet, unrotate)


class Survey(unittest.TestCase):
    def test_frame(self):
        self.assertEqual(metric(746,454),(0,8))
        self.assertAlmostEqual(metric(725,361)[0],0)
        self.assertAlmostEqual(metric(725,361)[1],-19.036,places=3)
        spans={r["name"]:r for r in distances()}
        self.assertEqual(spans["west"]["grid"],131.647)
        self.assertEqual(spans["north"]["grid"],194.779)

    def test_raw_and_metric_round_trips(self):
        for p in [(0,0),(850,0),(0,672),(850,672),(539.8,471.5),(-44,-51)]:
            self.assertLess(math.dist(resident(sheet(p)),p),1e-9)
            en=hk(p)
            self.assertLess(math.dist(drawing(en),p),1e-8)
            self.assertLess(math.dist(unrotate(oriented(en)),en),1e-8)
            self.assertAlmostEqual(math.dist(en,ORIGIN),math.dist(metric(*p),(0,8)))
            for name in GRID["sheets"]:
                self.assertLess(math.dist(grid(on_sheet(en,name),name),en),1e-8)

    def test_terrain_observations(self):
        self.assertEqual(len(datum.FIXES),18)
        for key,_,at,h in datum.FIXES:
            self.assertAlmostEqual(datum.ground(*at),h)
            self.assertLess(abs(datum.ground(*at,omit=key)-h),2.2)
        self.assertGreater(datum.level(10,218),datum.level(844,498.5)+14)
        self.assertEqual(datum.estimate((746,454))["type"],"estimated slope")

    def test_pixel_centre(self):
        for name,(_,step,dy,east,north) in GRID["sheets"].items():
            self.assertGreater(step,0)
            self.assertLess(dy,0)
            self.assertEqual(grid((0,0),name),(east,north))
        self.assertEqual(grid((0,0)),(837454.8098695884,821644.7350063649))


if __name__=="__main__":
    unittest.main()
