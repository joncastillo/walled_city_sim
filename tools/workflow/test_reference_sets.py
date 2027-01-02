import unittest

import reference_frames
from reference_sets import catalogue, reviews, sort


class ReferenceSets(unittest.TestCase):
    def test_copy_and_detail_keep_one_rank(self):
        groups = [[["plate","a"*64],["scan","b"*64]]]
        rows = [("plate","a"*64,None,None), ("scan","b"*64,None,None),
                ("copy","b"*64,None,None), ("detail","c"*64,"scan",None),
                ("second","d"*64,None,None), ("crop","e"*64,None,"d"*64)]
        frames = reference_frames.frames(rows,groups)
        hits = [dict(id=k) for k in ["detail","scan","plate","copy","scan","second","crop","other"]]
        ranked = reference_frames.distinct(hits,frames,2)
        self.assertEqual([r["id"] for r in ranked],["detail","second"])
        self.assertEqual(ranked[0]["sameView"],["scan","plate","copy"])
        self.assertEqual(ranked[1]["sameView"],["crop"])
        self.assertEqual(ranked[0]["view"],"a"*16)
        self.assertNotIn("sameView",hits[0])
        fresh = reference_frames.frames([("scan","f"*64,None,None)],groups)
        self.assertNotEqual(fresh["scan"],frames["scan"])
        with self.assertRaises(ValueError):
            reference_frames.frames([("A","a","B",None),("B","b","A",None)],[])

    def test_two_visits_to_one_place(self):
        groups = reference_frames.reviewed()
        for g in groups:
            keys = {key for key,_ in g}
            self.assertFalse({"library/city-1993/038-P1","library/city-1993/180-P1"}<=keys)

    def test_sets(self):
        self.assertEqual(sort("library/city-1993/001-Bg","Street at night"),"primary")
        self.assertEqual(sort("library/photo/ab","Nathan Road",{"kind":"period"}),"comparison")
        self.assertEqual(sort("library/photo/ab","Roofline",{"kind":"site"}),"primary")
        self.assertEqual(sort("lane-20261220/period/stool/red-a-347","Stool"),"comparison")
        self.assertEqual(sort("lane-20261220/photo/x","Flickr NYCTCM, modern: chart"),"comparison")
        self.assertEqual(sort("astra-city-20261230/photo/x","Original in-game view before city work"),"ours")
        self.assertEqual(sort("lane-20261220/photo/x","Shop / AI resident recollection (weight 0.35)"),"generated")
        self.assertEqual(sort("library/city-1993/x","Shop",{"kind":"generated"}),"generated")
        self.assertEqual(sort("somewhere/new","A lamp"),"unsorted")

    def test_object_records_are_ours(self):
        self.assertEqual(catalogue([("lane-20261220/x","Lamp",None,"lane-20261220/x")]),{"lane-20261220/x":"ours"})

    def test_review_edition_and_period(self):
        for source in ("city-1993/","kowloon-views/v1/"):
            self.assertEqual(sort("library/"+source+"123-P0","Shop"),"comparison")
            self.assertEqual(sort("library/"+source+"046-P0","Meters"),"primary")
        self.assertEqual(sort("library/kowloon-chung-hwa/v1/model","Model"),"comparison")
        self.assertEqual(sort("library/kowloon-chung-hwa/v1/fuk-tak","Entrance"),"primary")
        key = "library/kowloon-views/v1/123-P0"
        with self.assertRaisesRegex(ValueError,"source review"):
            reviews([(key,"Note",'{"reviewOf":"unrelated"}',None)])
        self.assertFalse(reviews([(key.replace("v1","v0"),"Draft","{}",None)]))


if __name__ == "__main__":
    unittest.main()
