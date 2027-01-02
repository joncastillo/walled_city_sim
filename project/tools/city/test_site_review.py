import unittest
from copy import deepcopy

import district_review
from geodesy import GRID
from place_audit import audit, data
from places import catalog, SHEET, HO
from review_index import CH, validate
from survey_review import compare, review, TRACES


class SiteReviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        places = catalog()
        paths = [dict(id=r["id"],sign=s,steps=1,status="clear") for r in data("paths") for s in (1,-1)]
        cls.gaps = audit(places,paths)["gaps"]
        cls.rows = review(cls.gaps)
        cls.details = compare(cls.rows,places["fuk-tak"])

    def test_new_route_requires_review(self):
        self.assertEqual(len(self.gaps),4)
        validate(self.rows)
        self.assertEqual({r["id"][6:] for r in self.rows if "trace" in r},set(TRACES))
        self.assertTrue(all(r["placement"]=="hold" for r in self.rows))
        for key,value in [("routes",["test"]),("neighbours",[]),("xz",[0,8])]:
            gaps = deepcopy(self.gaps)
            gaps[1][key] = value
            with self.assertRaises(ValueError):
                review(gaps)

    def test_sites_are_independent(self):
        f = next(r for r in self.rows if r["id"]=="fuk-tak-front")
        self.assertTrue({HO+"114-2",CH+"fuk-tak",SHEET}.issubset(f["sources"]))
        self.assertNotIn(HO+"114-1",f["sources"])
        positions = self.details["measurements"]
        self.assertEqual(positions["well-2a"]["nearest"],"tai-chang-2a-spur")
        self.assertEqual(positions["well-2a"]["touching"],[])
        self.assertGreater(len(positions["tin-hau"]["touching"]),1)
        self.assertEqual(positions["west-shrine"]["under"],["west-14a"])

    def test_probes_are_not_routes(self):
        samples = self.details["approaches"]
        self.assertEqual(len(samples),12)
        self.assertTrue(all(s["entrance"]=="unassigned" for s in samples))
        self.assertEqual({(s["route"],s["edge"]) for s in samples},
                         {(r,i) for r in ("east-cut","east-park","east-33") for i in range(4)})
        self.assertTrue(any(s["clear45cm"] for s in samples))
        self.assertTrue(any(s["clear24cm"] and not s["clear45cm"] for s in samples))
        self.assertTrue(all(s["shrineGap"]>=.45 for s in samples if s["clear45cm"]))
        blocks = self.details["districts"]
        self.assertEqual(sum(v["counts"]["building"] for v in blocks.values()),97)
        self.assertEqual(blocks["area-north"]["counts"]["height"],30)

    def test_outside_photos_are_comparisons(self):
        rows,details = district_review.review()
        validate(rows)
        for r in rows:
            self.assertEqual(r["placement"],"hold")
            self.assertTrue({details["views"][k] for k in r["views"]}<=set(r["sources"]))
            self.assertTrue(set(r["sheets"])<=GRID["sheets"].keys())
        cycling = next(r for r in rows if r["id"]=="cycling")
        self.assertEqual(set(cycling["pieces"]),{r["id"] for r in district_review.region() if r.get("view")})
        self.assertEqual(cycling["comparisonOnly"],[GRID["sourcePrefix"]+"11-NE-11A-15"])
        self.assertEqual(len(details["surveySpansMetres"]),3)
        self.assertEqual(details["counts"]["row"],83)
        market = next(r for r in rows if r["id"]=="market")
        self.assertEqual(set(market["sheets"]),{"11-NW-15B-9","11-NW-15B-10"})
        four = next(r for r in rows if r["id"]=="court-count")
        self.assertTrue(four["comparisonOnly"][0].endswith("/etnet-landsd"))
        self.assertNotIn("48242",four["sources"])
