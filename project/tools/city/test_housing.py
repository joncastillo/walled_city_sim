import math
import unittest

from shapely.geometry import Polygon

import estate
import housing
from plan import read


class Estate(unittest.TestCase):
    def test_independent_registration(self):
        controls=housing.check()
        self.assertLess(abs(controls["scale"]-1),.006)
        self.assertEqual(len(controls["heldOut"]),3)
        self.assertLess(max(controls["heldOut"]),1.31)
        self.assertTrue(set(housing.TIE["check"]).isdisjoint(housing.TIE["controls"]))
        for q in housing.outline("mei-tung-house")+housing.outline("mei-po-house"):
            self.assertLess(math.dist(q,housing.to_grid(housing.to_comparison(q))),1e-6)

    def test_mei_po(self):
        sheets=housing.PO
        self.assertEqual(sheets["sheet"],"11-NW-15B-10")
        self.assertEqual(sheets["check"],"11-NW-15B-9")
        old=read("estate")["mei-po"]["at"]
        self.assertEqual(len(old),27)
        record=housing.check()
        self.assertLess(max(record["separationM"]),.85)
        for sheet in (sheets["sheet"],sheets["check"]):
            points=housing.po_grid(sheet)
            self.assertEqual(len(points),18)
            self.assertTrue(Polygon(points).is_valid)
        for a,b in zip(*record["spansM"],strict=True):
            self.assertLess(abs(a/b-1),.02)
        current=Polygon(housing.outline("mei-po-house"))
        self.assertAlmostEqual(current.area,766.39,delta=.02)
        self.assertAlmostEqual(current.area,estate.po.area*record["scale"]**2,places=5)
        self.assertFalse(estate.po.intersects(estate.tung))
