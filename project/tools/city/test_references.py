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

    def test_readings_keep_estimates_and_context_separate(self):
        high = "building/nb-14/roof"
        self.assertNotIn((high,"world/kowloon/survey/city/sculpture.json","height","read"),self.links)
        self.assertIn((high,"rule/levels","height","rule"),self.links)
        for _,photo,_,basis in self.links:
            if photo.endswith("/11-NW-15B-10"):
                self.assertNotEqual(basis,"read")
        tank = "building/back-10-19/pipes/tank-1"
        self.assertIn((tank,"lane-20261220/ground-15","look","example"),self.links)
        self.assertIn((tank,references.BOOK+"topic-36","place","example"),self.links)
        self.assertFalse(any(k==tank and s==references.BOOK+"196-P0" for k,s,_,_ in self.links))
        self.assertFalse(any("/pipes/" in k and s==references.BOOK+"048-P0" for k,s,_,_ in self.links))

    def test_alias_keeps_the_original_scope(self):
        scene = references.RESIDENT
        name = scene+"/building/nb-14/roof"
        parts = {"building/nb-14/roof":[("a","height","example")],
                 "building/yamen-hall/roof/tiles":[("b","place","read")]}
        self.assertEqual(references.resident_links(name,parts,{}),{(name,"a","height","example")})
        hall = scene+"/building/yamen-hall/roof"
        self.assertEqual(references.resident_links(hall,parts,{}),{(hall,"b","place","read")})
        self.assertFalse(references.resident_links(name+"-other",parts,{}))

    def test_legacy_studies_never_supply_an_address(self):
        see = references.detail_evidence.comparisons
        ref = "lane-20261220/noodle-workshop/noodle-bench/shop-noodle-roller-1"
        rows = see(ref,"world/kowloon/studies/shops/noodle-bench.ts")
        self.assertIn((ref,"lane-20261220/noodle-roller","look","example"),rows)
        self.assertFalse(any(r[-1]=="read" for r in rows))
        self.assertFalse(see(ref,"world/kowloon/studies/shops/another.ts"))

    def test_legacy_shell_needs_parent_module_and_piece(self):
        shell = references.detail_evidence.legacy_shell
        root = "lane-20261220/kwong-ming-street/build"
        path = "world/kowloon/kwong-ming/wing-on/build.ts"
        for end in ("","/wing-walls-99","/wing-walls","/wing-roof","/wing-street-door"):
            self.assertTrue(shell(root+end,path))
        for key in (root+"/wing-walls-other",root+"/wing-fan",root+"-2/wing-walls","shop/wing-roof"):
            self.assertFalse(shell(key,path))
        self.assertFalse(shell(root+"/wing-walls","build.ts"))

    def test_shop_studies_keep_their_site_separate(self):
        see = references.detail_evidence.comparisons
        clinic = "lane-20261220/north-block-views/original-shops/shop-dentist-casts"
        refs = see(clinic,"world/kowloon/north-block/original-shops.ts")
        self.assertIn((clinic,"lane-20261220/clinic-3","look","example"),refs)
        self.assertIn((clinic,"rule/north-shops","place","rule"),refs)
        hood = "north-block/north-block/hairdresser/shop-hood-dryer"
        refs = see(hood,"world/kowloon/studies/hairdresser/hood.ts")
        self.assertIn((hood,references.BOOK+"181-P0","look","example"),refs)
        self.assertFalse(any(r[-1]=="read" for r in refs))
        self.assertFalse(see(hood,"world/kowloon/studies/hairdresser/fable-zone/hood.ts"))
        repair = "lane-20261220/kwong-ming-street/repair-stall/shop-open-set"
        refs = see(repair,"world/kowloon/kwong-ming/workshop/repair-stall.ts")
        self.assertEqual({r[-1] for r in refs},{"rule"})

    def test_shared_module_needs_matching_room_and_part(self):
        def query(sql):
            if "from reference_sets" in sql:
                return [("photo","primary"),("crop","primary")]
            if "from object_references" in sql:
                return [("item/4f-main/ceiling","photo","crop")]
            if "from objects" in sql:
                return [("item/4f-main/ceiling","build.ts")]
            return [(k,None,"build.ts") for k in ("a/3f-main/ceiling","b/3f-main/west","c/3f-toilet/ceiling")]
        rows,_,missing,_ = references.detailed(query,set(),{})
        self.assertIn(("a/3f-main/ceiling","crop","look","example"),rows)
        self.assertEqual(missing,2)
        with self.assertRaises(ValueError):
            references.check_primary({("test","unknown","look","read")},query)

    def test_each_rule_has_a_title(self):
        self.assertFalse({r[1] for r in self.links if r[1].startswith("rule/")}-{"rule/"+k for k in references.RULES})

    def test_hedge_segments_are_not_individual_sightings(self):
        hedge = [r for r in self.links if r[0].startswith("shrub/lung-chun-")]
        self.assertTrue(hedge)
        self.assertFalse(any(r[3]=="read" for r in hedge))
        self.assertIn(("tree/lung-chun-1","library/blue0","look","read"),self.links)
        self.assertIn(("tree/lung-chun-1","rule/greenery","place","rule"),self.links)

    def test_estimates_are_not_called_readings(self):
        self.assertFalse([r for r in self.links if r[1].startswith("rule/") and r[3] != "rule"])
        colours = {r[3] for r in self.links if r[0] == "building/lung-chun-118/walls" and r[2] == "colour"}
        self.assertEqual(colours,{"read"})


if __name__ == "__main__":
    unittest.main()
