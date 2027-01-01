import unittest

from shapely.geometry import Polygon

from place_audit import audit, data, route_results
from places import catalog, normalize, SHEET
from plan import lots, ring


class PlaceTests(unittest.TestCase):
    def setUp(self):
        self.rows = catalog()

    def test_coverage(self):
        markers = [n for r in self.rows.values() for n in r["markers"]]
        self.assertEqual(sorted(markers), list(range(1,41)))
        for row in self.rows.values():
            self.assertTrue(row["sources"] and row["check"])
            self.assertEqual(set(row["confidence"]), {"existence","location","dimensions","period","appearance"})
            if "xz" in row:
                self.assertIn(SHEET,row["sources"])
            else:
                self.assertEqual(row["status"],"hold placement")

    def test_sites(self):
        temple = self.rows["fuk-tak"]
        self.assertEqual(temple["markers"],[12])
        shape = Polygon(temple["xz"])
        self.assertAlmostEqual(shape.area,7.55,places=2)
        for k in ("east-shrine","east-shrine-rear"):
            self.assertTrue(shape.disjoint(ring(lots[k]["at"])))
        self.assertNotEqual(self.rows["tai-shrine"]["uv"],self.rows["tai-well"]["uv"])
        self.assertNotIn("uv",self.rows["ho-shrine"])
        self.assertNotIn("uv",self.rows["map-28"])
        self.assertEqual(normalize("Fuk-Tak"),normalize("FUK TAK"))
        self.assertTrue(normalize(temple["aliases"][-1]))

    def test_require_both_directions(self):
        forward = dict(id="a",sign=1,steps=1,status="clear")
        backward = dict(forward,sign=-1)
        for invalid in ([forward],[forward,forward],[forward,dict(backward,status="blocked")]):
            with self.assertRaises(ValueError):
                route_results(invalid,{"a"})

    def test_layout(self):
        checks = [dict(id=p["id"],sign=s,steps=1,status="clear") for p in data("paths") for s in (1,-1)]
        report = audit(self.rows,checks)
        self.assertEqual(sum(map(len,report["areas"].values())),len(lots))
        self.assertTrue(all(not s["missing"] for s in report["streets"].values()))
        self.assertGreater(self.rows["fuk-tak"]["approach"]["metres"],9)
        self.assertEqual(self.rows["tai-well"]["approach"]["nearest"],"tai-chang-well-recess")
        self.rows["fuk-tak"]["xz"] = list(ring(lots["tai-chang-8"]["at"]).exterior.coords)
        with self.assertRaisesRegex(ValueError,"clashes"):
            audit(self.rows,checks)
