import unittest

import connections


class Connections(unittest.TestCase):
    """The mapped city alone. The detailed buildings need the scene database."""
    @classmethod
    def setUpClass(cls):
        cls.net = connections.Net(set())
        connections.city(cls.net)
        cls.links = connections.check(cls.net)
        cls.board = connections.table("meters")[0]

    def test_one_meter_cuts_one_home(self):
        storey,_ = self.board["serves"][0]
        meter = f"{self.board['id']}/{storey}-1"
        self.assertEqual(self.links.stops(meter),{meter.replace("/meters","/fuse-box")})

    def test_main_fuse_cuts_every_meter_after_it(self):
        off = self.links.stops(self.board["id"]+"/main-fuse")
        homes = sum(n for _,n in self.board["serves"])
        self.assertEqual(sum(self.links.parts[p]["kind"] == "meter" for p in off if "/stairs" not in p),homes)

    def test_street_mains_reach_everything(self):
        for service,kind in (("power","fuse box"),("water","toilet")):
            left = self.links.working(["supply/"+service],stored=False)
            self.assertFalse([p for p in left if self.links.parts[p]["kind"] == kind])

    def test_tanks_carry_on_without_power(self):
        off = self.links.stops("supply/power")
        self.assertFalse([p for p in off if self.links.parts[p]["kind"] == "toilet"])

    def test_valves_in_series(self):
        toilet = next(p for p in self.net.parts if p.endswith("/floor-1") and "/toilet-" in p and "tank" not in p)
        cuts = self.links.cuts(toilet)
        self.assertGreater(len([c for c in cuts if c.endswith(("/valve","/floor-1"))]),0)
        for valve in cuts:
            self.assertIn(toilet,self.links.stops(valve,stored=False))


if __name__ == "__main__":
    unittest.main()
