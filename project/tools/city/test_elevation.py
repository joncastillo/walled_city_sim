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
        r=deepcopy(el.FRONTS["lung-chun-88"])
        r["edge"][0][0]-=80
        with self.assertRaisesRegex(ValueError,"seams"):
            el.validate("lung-chun-88",r)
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
                if "span" not in info:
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

    def test_partial_front(self):
        for key in ("lung-chun-100","back-13","lung-chun-84","lung-chun-76-74","lung-chun-72"):
            r=el.reading(key)
            d,a=r["records"]
            self.assertFalse(a["used"])
            self.assertAlmostEqual(d["metres"],r["crown"],delta=.055)
        self.assertTrue(el.reading("lung-chun-106-104")["records"][1]["used"])
        self.assertNotIn("lung-chun-86",el.FRONTS)
        self.assertEqual(el.open_items("lung-chun-86")[0]["type"],"fascia")
        self.assertEqual(el.open_items("lung-chun-102a")[0]["type"],"upper wall")

    def test_real_steps(self):
        for key,n in [("lung-chun-84",1),("lung-chun-82",0),("lung-chun-76-74",2)]:
            r=el.reading(key)
            b=self.model.buildings[key]
            tops=[p for p in b.plates if p[0]=="enclosure"]
            self.assertEqual(len(tops),n)
            self.assertEqual(len(r["additions"]),n)
            for feature,(_,y,h,part) in zip(r["additions"],tops,strict=True):
                self.assertEqual(y,b.h)
                self.assertAlmostEqual(h-b.h,feature["rise"])
                self.assertGreater(h,r["crown"])
                self.assertGreater(part.area,1)
                self.assertLess(part.difference(b.plan).area,.002)
                for kind,base,_,other in b.plates:
                    if base==y and part is not other:
                        self.assertLess(part.intersection(other).area,.002)
        terrace=el.reading("lung-chun-76-74")
        self.assertLess(terrace["edgeUV"][-1][0],818.5)
        self.assertEqual(terrace["additions"][-1]["top"],155)

    def test_continuous_deck(self):
        a,b=(el.reading("lung-chun-"+n) for n in ("84","82"))
        self.assertLess(abs(a["ground"]+a["height"]-b["ground"]-b["height"]),.06)
        self.assertGreater(a["crown"]-b["crown"],.2)
        self.assertGreater(b["height"]-el.reading("lung-chun-102a")["height"],12)


if __name__=="__main__":
    unittest.main()
