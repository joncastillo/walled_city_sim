"""Check the visible front separately from an inferred roof or a rear wing."""
from copy import deepcopy
import math
import unittest

import elevation as el
from geodesy import hk
from oblique import A,DATA
from shells import Model


class TestSouthElevation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model=Model()

    def test_scale_and_check(self):
        self.assertAlmostEqual(el.SCALE,12.794,3)
        self.assertAlmostEqual(el.CHECK,12.518,3)
        self.assertLess(abs(el.CHECK/el.SCALE-1),.03)
        for u,v,x in el.FIT["baseline"]:
            self.assertAlmostEqual(el.column((u,v)),x,6)
        self.assertAlmostEqual(el.elevation(642),8.6)
        self.assertGreater(el.elevation(300),el.elevation(400))
        self.assertFalse(set(el.FRONTS).intersection(DATA["fronts"]))

    def test_reject_wrong_site(self):
        r=deepcopy(el.FRONTS["lung-chun-86"])
        r["edge"][0][0]-=80
        with self.assertRaisesRegex(ValueError,"seams"):
            el.validate("lung-chun-86",r)
        with self.assertRaisesRegex(ValueError,"resident corner"):
            el.validate("lung-chun-84",r)

    def test_fronts(self):
        for key,info in el.FRONTS.items():
            with self.subTest(key=key):
                r=el.reading(key)
                b=self.model.buildings[key]
                self.assertEqual(b.kind,"street elevation")
                self.assertTrue(b.lo < b.h < b.hi)
                self.assertEqual(b.h,r["height"])
                self.assertEqual(r["edgeUV"][0],info["uv"][0])
                self.assertEqual(r["edgeUV"][-1],info["uv"][-1])
                self.assertAlmostEqual(b.h+r["parapet"],r["crown"])
                self.assertGreater(math.dist(*map(hk,info["uv"])),2)
                self.assertEqual(r["records"][0]["source"],"library/blue0")
                self.assertEqual(len(r["records"]),2 if "a" in info else 1)
                for record in r["records"]:
                    self.assertLessEqual(abs(record["dx"]),20)
                    if record["source"]==A.source:
                        y=r["ground"]+record["measuredRise"]
                        self.assertLess(abs(A.project(r["corner"],y)[1]-record["at"][1]),.1)
                for kind,base,top,polygon in b.plates:
                    if kind=="parapet":
                        self.assertEqual(base,b.h)
                        self.assertEqual(top,r["crown"])
                        self.assertLess(polygon.difference(b.plan).area,.005)

    def test_continuous_coping(self):
        a,b=(el.reading("lung-chun-"+n) for n in ("84","82"))
        self.assertLess(abs(a["ground"]+a["crown"]-b["ground"]-b["crown"]),.06)
        self.assertGreater(b["height"]-el.reading("lung-chun-102a")["height"],12)


if __name__=="__main__":
    unittest.main()
