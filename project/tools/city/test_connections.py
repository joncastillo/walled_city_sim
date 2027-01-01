import sqlite3
import unittest
from pathlib import Path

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
        self.assertEqual(self.links.stops(meter),{meter.replace("/meters","/fuse-box"),meter+"/room-circuit"})

    def test_unit_stop_is_independent(self):
        storey,_ = self.board["serves"][0]
        meter = f"{self.board['id']}/{storey}-1"
        self.assertIn(meter+"/stop-valve",self.links.working([meter]))
        self.assertIn(meter+"/room-circuit",self.links.working([meter+"/stop-valve"]))

    def test_meter_destinations_and_valves(self):
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.executescript((connections.ROOT/"tools/workflow/021.sql").read_text())
        db.executescript(Path(connections.__file__).with_name("service_units.sql").read_text())
        db.executemany("insert into service_feeds values (?,?,?)",self.net.feeds)
        db.executemany("insert into kowloon_meter_slots values (?,?,?,?,?,?)",[s.row() for s in self.net.slots])
        slots = db.execute("select * from kowloon_unit_connections").fetchall()
        self.assertEqual(len(slots),sum(n for b in connections.table("meters") for _,n in b["serves"]))
        self.assertEqual(len(slots),len({s[5] for s in slots}))
        for lot,floor,number,board,slot,meter,basis,main,fuse,circuit,valve,feed in slots:
            self.assertEqual(main,board+"/main-fuse")
            self.assertEqual(fuse,meter.replace("/meters","/fuse-box"))
            self.assertEqual(circuit,meter+"/room-circuit")
            self.assertEqual(valve,meter+"/stop-valve")
            if lot is None:
                self.assertEqual((basis,floor,number),("unassigned",None,None))
                self.assertTrue(feed.endswith("/unassigned/delivery"))
            elif board.split("/")[1]!=lot:
                self.assertEqual(basis,"estimated")
                self.assertTrue(feed.startswith("building/"+lot+"/"),feed)
        # The tall building has its own eighth floor, though the host has one upper floor.
        high = next(s for s in slots if s[:2]==("over-north-12",8))
        self.assertEqual(high[3],"building/youth-centre/meters")
        self.assertTrue(high[-1].endswith("/delivery"))
        self.assertIn(high[9],self.links.stops(high[5]))
        self.assertNotIn(high[10],self.links.stops(high[5]))

    def test_empty_room_and_wet_room_share_one_meter(self):
        net = connections.Net(set())
        root = connections.SCENE+"/meis-building"
        home = root+"/flat"
        rooms = [home+"/dry",home+"/wet"]
        nodes = [(home,root,"apartment","Flat",1),(root+"/stair",root,"common","Stairs",1),
                 *((room,home,"room","Room",1) for room in rooms),
                 (rooms[1]+"/tap",rooms[1],"fixture","tap",1)]
        for s in ("power","water"):
            net.add("supply/"+s,s)
        connections.rooms(net,nodes,lambda p:"supply/power",lambda p:"supply/water")
        links = connections.check(net)
        stopped = links.stops(home+"/meter")
        self.assertTrue(all(room+"/room-circuit" in stopped for room in rooms))
        self.assertNotIn(root+"/stair/room-circuit",stopped)
        self.assertNotIn(rooms[0]+"/water-branch",net.parts)
        self.assertIn(rooms[1]+"/tap",links.stops(home+"/stop-valve"))
        self.assertNotIn(root+"/pump",stopped)
        self.assertIn(root+"/pump",links.stops(root+"/stair/meter"))
        self.assertIn(rooms[1]+"/tap",links.working([root+"/main-fuse"]))
        self.assertNotIn(rooms[1]+"/tap",links.working([root+"/main-fuse"],stored=False))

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

    def test_tank_supplies_ground_level_and_upper_floors(self):
        tanks = {p["lot"]:p["id"].replace("soil-","tank-") for p in connections.table("pipes") if p["tank"]}
        off = self.links.working(["supply/power"],stored=False)
        # Shared banks must not assign a neighbour the host's tank.
        for slot in self.net.slots:
            stop = slot.meter+"/stop-valve"
            self.assertEqual(stop not in off,slot.lot in tanks,slot.meter)
        self.assertTrue(any(p["kind"]=="unlocated delivery" for p in self.net.parts.values()))
        self.assertFalse([name for name,p in self.net.parts.items()
                          if p["kind"]=="water pipe" and not self.links.after.get(name)])

    def test_no_parallel_supply_past_the_tank(self):
        pipes = connections.table("pipes")
        tank = {p["lot"]:p["id"].replace("soil-","tank-") for p in pipes if p["tank"]}
        def needs(name):
            source, = self.links.needs[name]["water"]
            return source
        for p in pipes:
            pipe = p["id"].replace("soil-","water-")
            inlet = needs(pipe+"/valve")
            if p["lot"] not in tank:
                distribution = pipe+"/delivery"
            else:
                valve = tank[p["lot"]]+"/valve"
                if p["tank"]:
                    self.assertTrue(inlet.startswith("water/"),pipe)
                    distribution = pipe+"/downfeed"
                    self.assertEqual(needs(distribution),valve)
                else:
                    self.assertEqual(inlet,valve)
                    distribution = pipe
            for i in range(p["rows"]+1):
                self.assertEqual(needs(f"{pipe}/floor-{i}"),distribution)

    def test_rain_outlet_follows_the_mouth_and_preserves_channel_holes(self):
        net = connections.Net(set())
        outer = [-1,-1,1,-1,1,1,-1,1]
        hole = [-.2,-.2,-.2,.2,.2,.2,.2,-.2]
        target = connections.channels(net,[
            dict(id="far",shape=[[10,10,11,10,11,11,10,11]]),
            dict(id="here",shape=[outer,hole])])
        p = dict(id="test/soil-1",at=[-.07,-.1],out=[1,0],side=1)
        self.assertEqual(target(p),"test/runoff-1")
        self.assertEqual(target(dict(p,side=-1)),"here")
        self.assertEqual(target(dict(p,at=[10,10])),"far")

    def test_rain_and_waste_have_separate_outlets(self):
        rain = {name for name,p in self.net.parts.items() if p["kind"]=="rain pipe"}
        self.assertTrue(rain.issubset(self.links.stops("outfall/rain")))
        self.assertFalse(rain.intersection(self.links.stops("supply/sewer")))
        observed = {s for p,k,s in self.net.feeds if p in rain and s.startswith("drain/")}
        self.assertGreater(len(observed),1)
        self.assertTrue(any(p["kind"]=="surface runoff" for p in self.net.parts.values()))

    def test_refresh_comparison_without_replacing_services(self):
        root = connections.ROOT
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.executescript((root/"tools/workflow/021.sql").read_text())
        db.execute("insert into service_parts(id,kind,basis,action) values ('p','pump','estimated','none')")
        db.execute("insert into service_feeds values ('p','water','inlet')")
        db.execute("insert into service_parts(id,kind,basis,action) values ('t','roof tank','estimated','none')")
        db.execute("insert into service_feeds values ('t','water','p')")
        db.execute("create view kowloon_service_evidence as select 1")
        sql = Path(connections.__file__).with_name("utility_evidence.sql").read_text()
        for _ in range(2):
            db.executescript(sql)
            rows = db.execute("select comparison,connection_basis from kowloon_service_evidence").fetchall()
            self.assertEqual(rows,[("library/city-1993/topic-36","estimated")]*2)

    def test_valves_in_series(self):
        toilet = next(p for p in self.net.parts if p.endswith("/floor-1") and "/toilet-" in p and "tank" not in p)
        cuts = self.links.cuts(toilet)
        self.assertGreater(len([c for c in cuts if c.endswith(("/valve","/floor-1"))]),0)
        for valve in cuts:
            self.assertIn(toilet,self.links.stops(valve,stored=False))


if __name__ == "__main__":
    unittest.main()
