from collections import Counter
from copy import deepcopy
import math
import unittest

from fixtures import Fixture, SOURCE, fixtures
from shells import Model


class Fittings(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model=Model()
        cls.items=list(fixtures(cls.model))

    def test_sections(self):
        seen=set()
        for row,data in self.items:
            self.assertNotIn(data["id"],seen)
            seen.add(data["id"])
            self.assertIn("/"+row["lot"]+"/roof/",data["id"])
            self.assertAlmostEqual(math.hypot(*data["axis"]),1,places=4)
            self.assertTrue(row["note"] and data["beams"])
            for material,*vals in data["beams"]:
                self.assertIn(material,("dark","sash","trim","steel","sheet"))
                self.assertEqual(len(vals),8)
                self.assertTrue(all(math.isfinite(v) for v in vals))
                self.assertGreater(min(vals[6:]),.004)
                self.assertGreater(math.dist(vals[:3],vals[3:6]),.005)
                self.assertGreaterEqual(min(vals[1],vals[4])+1e-4,self.model.buildings[row["lot"]].h)

    def test_supports_and_recorded_depth(self):
        for row,data in self.items:
            b=self.model.buildings[row["lot"]]
            count=Counter(a[0] for a in data["beams"])
            if row["type"] in {"panel", "lid"}:
                continue
            f=Fixture(row,b)
            if row["type"]=="canopy":
                self.assertEqual(count["sheet"],2)
                for beam in data["beams"]:
                    if beam[0]=="sheet":
                        self.assertAlmostEqual(beam[-1],f.far-f.near)
                    if beam[0]=="sash":
                        self.assertAlmostEqual(beam[2],b.h)
            if row["type"]=="rail":
                foot=next(p for kind,y,top,p in b.plates if kind=="parapet")
                from shapely.geometry import Point
                for _,x,y,z,*_ in data["beams"][:len(row["columns"])]:
                    self.assertAlmostEqual(y,b.h+f.rim)
                    self.assertTrue(foot.covers(Point(x,z)))
            if row["type"]=="window":
                self.assertEqual(count["dark"],1)
                for _,x,y,z,u,h,v,*_ in data["beams"]:
                    self.assertGreater(min(y,h),b.h)
                    self.assertLess(max(y,h),f.base)

    def test_separate_jambs(self):
        groups={}
        for row,data in self.items:
            if row["type"]!="window":
                continue
            key=(row["lot"],row["support"])
            for kind,x,y,z,u,h,v,w,d in data["beams"]:
                if kind!="sash" or y==h:
                    continue
                for other,px,py,pz,ph,gauge in groups.get(key,[]):
                    if other!=data["id"] and min(ph,h)>max(py,y):
                        self.assertGreater(math.hypot(x-px,z-pz),(w+gauge)/2,other)
                groups.setdefault(key,[]).append((data["id"],x,y,z,h,w))

    def test_oblique_panels_contact_their_wall(self):
        panels = [(row, data) for row, data in self.items if row["type"] == "panel"]
        self.assertEqual(Counter(row["wall"] for row, _ in panels), {"west": 2, "south": 2})
        for row, data in panels:
            building = self.model.buildings[row["lot"]]
            index, = (i for i, owner in building.identities.items() if owner == row["support"])
            _, deck, top, shape = building.plates[index]
            _, x, y, z, u, _, v, height, depth = data["beams"][0]
            ux, uz = data["axis"]
            self.assertGreater(y - height / 2, deck)
            self.assertLess(y + height / 2, top)
            from shapely.geometry import Point
            for px, pz in ((x, z), (u, v)):
                self.assertFalse(shape.covers(Point(px, pz)))
                self.assertTrue(shape.covers(Point(px + uz * depth / 2, pz - ux * depth / 2)))

    def test_reject_displaced_support(self):
        row=deepcopy(next(r for r in SOURCE["items"] if r["type"]=="window"))
        row["depth"][0]+=1
        with self.assertRaisesRegex(ValueError,"support"):
            Fixture(row,self.model.buildings[row["lot"]]).make()


if __name__=="__main__":
    unittest.main()
