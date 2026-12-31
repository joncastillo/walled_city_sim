import unittest

from service_links import Links


def part(name, action="none", stores=0, state=1):
    return dict(id=name,kind=name.split("-")[0],home=None,action=action,state=state,stores=stores,basis="drawn")


class ServiceLinks(unittest.TestCase):
    def chain(self):
        """Street, two valves in series, then a branch for each of two taps."""
        return Links([part("street"),part("valve-1","cut"),part("valve-2","cut"),part("branch-a","cut"),
                      part("branch-b","cut"),part("tap-a"),part("tap-b")],
                     [("valve-1","water","street"),("valve-2","water","valve-1"),("branch-a","water","valve-2"),
                      ("branch-b","water","valve-2"),("tap-a","water","branch-a"),("tap-b","water","branch-b")])

    def test_valves_in_series(self):
        links = self.chain()
        for valve in ("valve-1","valve-2"):
            self.assertLessEqual({"tap-a","tap-b"},links.stops(valve))
        self.assertEqual(links.stops("branch-a"),{"tap-a"})
        self.assertNotIn("tap-a",links.working(["valve-1","valve-2"]))
        self.assertEqual(links.cuts("tap-a"),["branch-a","valve-2","valve-1"])

    def test_either_switch_changes_the_lamp(self):
        links = Links([part("street"),part("meter","cut"),part("lamp"),part("up","flip"),part("down","flip",state=0)],
                      [("meter","power","street"),("lamp","power","meter")],[("lamp","up"),("lamp","down")])
        self.assertIn("lamp",links.working())
        self.assertNotIn("lamp",links.working(flipped=["up"]))
        self.assertNotIn("lamp",links.working(flipped=["down"]))
        self.assertIn("lamp",links.working(flipped=["up","down"]))
        self.assertNotIn("lamp",links.working(["meter"],flipped=["up","down"]))

    def test_tank_keeps_a_home_going_until_it_is_empty(self):
        links = Links([part("street"),part("supply"),part("pump"),part("tank",stores=1),part("tap")],
                      [("pump","water","street"),("pump","power","supply"),("tank","water","pump"),("tap","water","tank")])
        self.assertEqual(links.stops("supply"),{"pump"})
        self.assertEqual(links.stops("supply",stored=False),{"pump","tank","tap"})

    def test_blocked_drain_stops_the_toilets_above(self):
        links = Links([part("sewer")]+[part(f"pipe-{n}") for n in (1,2,3)]+[part(f"toilet-{n}") for n in (1,2,3)],
                      [("pipe-1","sewage","sewer"),("pipe-2","sewage","pipe-1"),("pipe-3","sewage","pipe-2")]
                      +[(f"toilet-{n}","sewage",f"pipe-{n}") for n in (1,2,3)])
        self.assertEqual({p for p in links.stops("pipe-2") if "toilet" in p},{"toilet-3","toilet-2"})

    def test_loop_does_not_feed_itself(self):
        links = Links([part("street"),part("a"),part("b")],
                      [("a","water","street"),("a","water","b"),("b","water","a")])
        self.assertEqual(links.stops("street"),{"a","b"})

    def test_tree_puts_a_lamp_under_its_switch(self):
        links = Links([part("meter","cut"),part("switch-1","flip"),part("lamp")],
                      [("switch-1","power","meter"),("lamp","power","meter")],[("lamp","switch-1")])
        self.assertEqual(links.tree("meter"),["meter: meter","  switch: switch-1","    lamp: lamp"])

    def test_unknown_part(self):
        with self.assertRaises(ValueError):
            Links([part("a")],[("a","water","nowhere")])


if __name__ == "__main__":
    unittest.main()
