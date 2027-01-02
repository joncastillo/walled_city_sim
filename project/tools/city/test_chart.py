import math
import json
from shapely.geometry import LineString, Polygon
from surroundings import region, PROJECT
import unittest

from cartography import chart, street_labels
from geodesy import GRID, PRIMARY, drawing, hk
from hillside import EAST_HILL, WEST_HILL
from survey_marks import marks, project
from plan import entrances, local, lots, pixel, stairs
from shells import Model


class WalkingMap(unittest.TestCase):
    def test_map_context(self):
        features = region()
        self.assertEqual(features,json.loads((PROJECT/"apps/walking-map/surroundings.json").read_text()))
        self.assertEqual(sum(r["kind"]=="field" for r in features),2)
        blocks = []
        for r in features:
            years = {GRID["sheets"][s][0][:4] for s in r["sheet"].split("+")}
            self.assertEqual(r["years"]," and ".join(sorted(years)))
            self.assertTrue(years.issubset({"1987","1989"}))
            if r["path"] and r["kind"] not in ("road","track","flight","terrace","ride","rim","flyover"):
                shape = Polygon(list(zip(r["path"][::2],r["path"][1::2])))
                self.assertTrue(shape.is_valid and shape.area>0)
                if r["kind"] in ("building","row"):
                    for other in blocks:
                        self.assertLess(shape.intersection(other).area,.02*min(shape.area,other.area))
                    blocks.append(shape)

    def test_park(self):
        def points(r):
            return [hk(p) for p in zip(r["path"][::2],r["path"][1::2],strict=True)]
        features = region()
        park = Polygon(points(next(r for r in features if r["kind"]=="park")))
        cycling = {r["id"]:r for r in features if r.get("view")}
        self.assertEqual(len(cycling),6)
        self.assertEqual(sum(r["name"]=="Cycling track" for r in cycling.values()),1)
        pad = Polygon(points(cycling.pop("carpenter-practice")))
        self.assertTrue(350<pad.area<450 and park.contains(pad))
        paths = {key:LineString(points(r)) for key,r in cycling.items()}
        for path in paths.values():
            self.assertTrue(path.is_simple and park.contains(path))
        bridge = paths["carpenter-bridge"]
        for key in ("carpenter-east","carpenter-bend"):
            self.assertTrue(bridge.crosses(paths[key]))
            self.assertFalse(set(bridge.coords) & set(paths[key].coords))

    def test_southern_blocks(self):
        features = region()
        def xy(r):
            return list(zip(r["path"][::2],r["path"][1::2],strict=True))
        site = Polygon(xy(next(r for r in features if r["kind"]=="parcel")))
        roads = [LineString(xy(r)) for r in features if r["kind"]=="road"]
        for r in features:
            if r["kind"] in ("building","row","park"):
                self.assertEqual(site.intersection(Polygon(xy(r))).area,0)
            if r["kind"] in ("building","row","parcel","field","court"):
                outline = Polygon(xy(r))
                self.assertFalse(any(p.intersects(outline) for p in roads),r["name"])
        self.assertIn("Kowloon City Market",[r["name"] for r in features if r["kind"]=="building"])

    def test_hill(self):
        features = region()
        hill = next(f for f in features if f["name"]=="New Kowloon Cemetery No. 1")
        self.assertEqual(set(hill["sheet"].split("+")),{WEST_HILL,EAST_HILL})
        self.assertEqual(sum(f["kind"]=="flight" for f in features),17)
        levels = [float(f["name"].split()[0]) for f in features if f["kind"]=="height"]
        self.assertEqual((len(levels),min(levels),max(levels)),(30,24.5,77.1))
        for f in features:
            if f["kind"]=="hill":
                for x,y in zip(f["path"][::2],f["path"][1::2]):
                    self.assertLess(max(abs(x-hill["at"][0]),abs(y-hill["at"][1])),855/2)

    def test_symbols_do_not_move_the_standpipe(self):
        sites = {f["id"]:f for f in region() if f["kind"]=="mark"}
        self.assertEqual(len(sites),8)
        self.assertEqual(sum(f["name"]=="Well" for f in sites.values()),2)
        self.assertNotIn("yamen-28",sites)
        for key,source,name,outline,point in marks():
            self.assertEqual(source,PRIMARY)
            f = sites[key]
            self.assertEqual(f["name"],name)
            self.assertEqual(f["path"],[n for p in outline for n in project(source,p)])
            if not outline:
                self.assertEqual(f["at"],project(source,point))
                self.assertGreater(math.dist(f["at"],self.drawing["tap"]),10)

    @classmethod
    def setUpClass(cls):
        cls.model = Model()
        cls.drawing = chart(cls.model)

    def test_traces(self):
        atlas = self.drawing
        self.assertEqual(set(atlas["lots"]),{k for k,b in self.model.buildings.items() if b.kind!="bridge"})
        for k,lot in lots.items():
            self.assertEqual(atlas["lots"][k],[v for p in lot["at"] for v in p])
        self.assertEqual(atlas["entries"],[r["arrow"]+r["tip"] for r in entrances.values()])
        self.assertEqual(atlas["stairs"],[r["at"] for r in stairs.values()])
        self.assertEqual(len(atlas["exits"]),16)
        self.assertEqual(len(atlas["uncertain"]),8)
        self.assertEqual(len(atlas["approaches"]),130)
        self.assertEqual(len(atlas["covers"]),9)

    def test_orientation(self):
        # Use a 1 m shift in grid north as a separate bearing check.
        p=(746,454)
        e,n=hk(p)
        u,v=drawing((e,n+1))
        east,north = local(u,v)
        bearing=math.atan2(east,8-north)-math.atan2(21,93)
        self.assertAlmostEqual(self.drawing["north"],bearing,6)
        self.assertEqual(pixel(0,8),p)
        for r in self.model.paths.values():
            for corner in r:
                self.assertLess(math.dist(local(*pixel(*corner)),corner),.0001)

    def test_public_and_uncertain(self):
        self.assertIn("tung-tau-26",self.model.paths)
        self.assertTrue(set(self.drawing["inferred"]).issubset(self.model.paths))
        self.assertEqual(self.drawing["tap"],[287,549])
        self.assertEqual(self.drawing["names"]["tai-chang"],"Tai Chang Street")

    def test_walking_names(self):
        names = street_labels()
        self.assertEqual(names["east-road"],"Lung Shing Road")
        self.assertEqual(names["sai-kung"],"Sz Kung Street")
        self.assertEqual(names["ttt-b-north"],"Tin Hau Temple Street")
        self.assertEqual(names["west-49"],"Tai Chang Street")
        routes = json.loads((PROJECT/"world/kowloon/ground/city/data/paths.json").read_text())
        for r in routes:
            self.assertEqual(r.get("street"),names.get(r["id"]))


if __name__=="__main__":
    unittest.main()
