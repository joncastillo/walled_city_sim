import json
import math
import unittest

from shapely.geometry import LineString, Polygon

import estate
import estate_roofs
import housing
from plan import WORLD, read


class Estate(unittest.TestCase):
    def test_independent_registration(self):
        controls=housing.check()
        self.assertLess(abs(controls["scale"]-1),.006)
        self.assertEqual(len(controls["heldOut"]),3)
        self.assertLess(max(controls["heldOut"]),1.31)
        self.assertTrue(set(housing.TIE["check"]).isdisjoint(housing.TIE["controls"]))
        for q in housing.outline("mei-tung-house")+housing.outline("mei-po-house"):
            self.assertLess(math.dist(q,housing.to_grid(housing.to_comparison(q))),1e-6)

    def test_tower_evidence(self):
        data=estate_roofs.record()
        self.assertLess(max(data["checksM"]),.3)
        self.assertEqual([c["corner"] for c in data["pairs"] if c["used"]],[8,9,30])
        self.assertAlmostEqual(data["deckPD"],49,delta=.03)
        self.assertEqual([s["height"] for s in data["sections"][:3]],[26.7,26.1,25.45])
        self.assertEqual([s["groundPD"] for s in data["sections"][:3]],[22.3,22.9,None])

    def test_tower_fits_podium(self):
        # One continuous slab with the two reduced stair bays. The far
        # western stretch is low. The last section joins the existing game.
        roof=estate.slab
        self.assertTrue(roof.is_valid and roof.geom_type=="Polygon")
        self.assertFalse(roof.interiors)
        self.assertFalse(estate.tung.interiors)
        self.assertGreater(roof.bounds[0]-estate.tung.bounds[0],80)
        self.assertLess(roof.difference(estate.support).area,.02)
        self.assertAlmostEqual(sum(p.area for k,h,p,j in estate.lengths),roof.area,places=4)
        self.assertEqual(sum(j for k,h,p,j in estate.lengths),2)
        x=round(estate.JOIN,4)
        edge=roof.intersection(LineString([(x,-250),(x,0)]))
        self.assertAlmostEqual(edge.length,10,places=3)
        self.assertAlmostEqual(edge.bounds[1],estate.GZ-37.8,places=3)
        self.assertAlmostEqual(edge.bounds[3],estate.GZ-27.8,places=3)

    def test_podium_rear(self):
        line=LineString([(estate.JOIN,-200),(estate.JOIN,0)])
        edge=estate.tung.intersection(line)
        self.assertAlmostEqual(edge.length,9,places=3)
        self.assertAlmostEqual(edge.bounds[1],estate.GZ-31.8,places=3)
        self.assertAlmostEqual(edge.bounds[3],estate.GZ-22.8,places=3)
        self.assertFalse(estate.tung.interiors)
        self.assertGreater(estate.support.difference(estate.tung).bounds[0],estate.JOIN-12.2)
        self.assertLess(estate.slab.difference(estate.tung).area,23)

    def test_retained_estate_walls_are_single(self):
        walls=json.loads((WORLD/'ground/city/data/walls.json').read_text())
        seam=[(b["kind"],min(z,v),max(z,v),lo,hi)
              for b in walls if b["id"]=="mei-tung-house"
              for x,z,u,v,lo,hi in b["side"] if max(abs(x-estate.JOIN),abs(u-estate.JOIN))<.0001]
        # Only the joint behind the first shop pier and the short returns
        # from its 4 and 5 mm recesses should remain on Low.
        self.assertTrue(seam)
        self.assertTrue(all(kind=="podium" and hi<=3.2 for kind,a,b,lo,hi in seam))
        area=sum((b-a)*(hi-lo) for _,a,b,lo,hi in seam)
        self.assertAlmostEqual(area,.03*3.2+.004*2.5+.005*.7,places=5)
        # The stair is raised on High. The first 4.02 m of the strip is
        # partly filled by 30 mm of deck trim.
        under=[s for b in walls for s in b.get("underScreen",[])]
        raised=sum(abs(z-v)*(hi-lo) for x,z,u,v,lo,hi in under)
        self.assertAlmostEqual(raised,10*.032-4.02*.03,places=5)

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
