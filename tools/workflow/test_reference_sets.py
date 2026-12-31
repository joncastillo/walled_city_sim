import unittest

from reference_sets import catalogue, sort


class ReferenceSets(unittest.TestCase):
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


if __name__ == "__main__":
    unittest.main()
