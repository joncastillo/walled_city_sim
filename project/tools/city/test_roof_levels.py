import json
import unittest

import roof_levels
from plan import lots
from shells import ROOFLINE, Model, photographed


class RoofLevels(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()
        cls.record = json.loads(roof_levels.OUT.read_text())

    def test_photographed_roofs_do_not_move(self):
        self.assertFalse([k for k in ROOFLINE if photographed(k)])

    def test_roofs_stay_in_range_and_near_their_reading(self):
        for key,row in ROOFLINE.items():
            b = self.model.buildings[key]
            self.assertIn(key,lots)
            self.assertEqual(b.h,row["height"])
            self.assertTrue(b.lo <= b.h <= b.hi,key)
            self.assertLessEqual(abs(row["height"]-row["was"]),roof_levels.MOST+.01,key)

    def test_levelling_brings_hidden_photo_heights_closer(self):
        for name,row in self.record["check"].items():
            self.assertLess(row["medianAfter"],row["medianBefore"],name)
            self.assertLess(row["meanAfter"],row["meanBefore"],name)

    def test_the_file_is_up_to_date(self):
        keys,rows,pairs = roof_levels.gather()
        self.assertEqual({k:r["was"] for k,r in ROOFLINE.items()},{k:round(rows[k][1],2) for k in ROOFLINE})


if __name__ == "__main__":
    unittest.main()
