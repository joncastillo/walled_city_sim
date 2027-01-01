import unittest

import references


class References(unittest.TestCase):
    def test_appearance_does_not_prove_placement(self):
        rows = list(references.gaps({("hut","a","look","read"),("hut","b","place","rule")}))
        self.assertEqual(rows[0]["missing"],["place"])

    @classmethod
    def setUpClass(cls):
        cls.links = references.city()

    def test_every_object_has_a_source(self):
        missing = set(references.ids())-{r[0] for r in self.links}
        self.assertFalse(missing,f"{len(missing)} missing, including {sorted(missing)[:4]}")

    def test_meter_and_fuse_details_are_comparisons(self):
        for suffix,photo in (("meters/0-1","meters-close"),("meters/main-fuse","fuse-board"),
                             ("fuse-box/0-1","fuse-board"),("fuse-box/stairs","fuse-board")):
            key = "building/back-10-19/"+suffix
            self.assertIn((key,references.BOOK+"047-P1/"+photo,"look","example"),self.links)
            self.assertIn((key,"rule/services","place","rule"),self.links)

    def test_each_rule_has_a_title(self):
        self.assertFalse({r[1] for r in self.links if r[1].startswith("rule/")}-{"rule/"+k for k in references.RULES})

    def test_estimates_are_not_called_readings(self):
        self.assertFalse([r for r in self.links if r[1].startswith("rule/") and r[3] != "rule"])
        colours = {r[3] for r in self.links if r[0] == "building/lung-chun-118/walls" and r[2] == "colour"}
        self.assertEqual(colours,{"read"})


if __name__ == "__main__":
    unittest.main()
