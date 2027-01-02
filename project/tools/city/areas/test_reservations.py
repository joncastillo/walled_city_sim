"""Exercise bounded assignments on the four-building pilot. No live writes."""
import sys
from copy import deepcopy
from pathlib import Path
import unittest
from unittest.mock import patch

from shapely.geometry import Point, box, mapping

sys.path.insert(0,str(Path(__file__).resolve().parent))
import run
import inventory
import placement
import queue_map
import reservations as res
import room_plan
import room_services
from areas import boundary as fit, layout, stages, store
from areas.test_fit import room
from areas.test_stages import approve


class Limits(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = store.scratch()
        cls.addClassCleanup(cls.db.local.close)
        groups = ("03-yamen","05-services","06-roofs","07-addresses","08-outskirts","09-streets")
        cls.source = patch("queue_map.reports",return_value={"city-04/"+k:"a" for k in groups})
        cls.source.start()
        cls.addClassCleanup(cls.source.stop)
        queue_map.expand(cls.db,True)
        cls.h,cls.rows = cls.db.snapshot(inventory.SCENE)
        cls.scopes = [r["record"]["scope"] for r in cls.rows.values()]

    def active(self):
        return [r for r in self.scopes if r["kind"] in ("room","wall","roof","alley") or self.rows[r["area"]]["wave"]]

    def test_reservations_fit_all_pilot_surfaces(self):
        found = set()
        for r in self.active():
            limit = res.area_limit(r,dict(floor=2,height=3.25))
            fit.solid(limit)
            for part in res.reserved(limit):
                fit.solid(part)
                found.add(part["id"])
        for name in ("/toilet-","/meters","walk/","water/","power/","/window-ac-","/drying-","/opening/","/ladder-"):
            self.assertTrue(any(name in s for s in found),name)

    def test_real_window_units(self):
        for r in inventory.data("window-units"):
            p,lo,hi = res.slab(r["lot"],r["floor"])
            x,z = r["at"]
            u,v = r["out"]
            portion = p.intersection(Point(x-.27*u,z-.27*v).buffer(.18))
            narrow = fit.volume("test",portion,lo,hi)
            self.assertIn(r["id"],{slot["id"] for slot in res.reserved(narrow)})

    def test_ac_leaves_meter_access_and_facing_sashes_clear(self):
        for r in inventory.data("window-units"):
            limit = fit.volume("check",res.reserve(r),r["y"]-.61,r["y"]+.3)
            lot = "building/"+r["lot"]
            own = (lot+"/fixed-wall/",lot+"/opening/")
            hits = [s["id"] for s in res.reserved(limit) if not s["id"].startswith(own)]
            self.assertEqual(hits,[r["id"]])

    def test_drying_clearance_and_opposing_windows(self):
        for r in inventory.data("window-drying"):
            check = fit.volume("check",*res.drying_clearance(r))
            self.assertEqual([part["id"] for part in res.reserved(check)],[r["id"]])

    def test_balconies_and_their_doors_share_the_room_slab(self):
        from balcony_doors import doors
        from window_units import PILOT
        data = {name:inventory.data(name) for name in ("floors","walls","balconies","pipes","meters","leads")}
        drawn = inventory.data("balcony-doors")
        self.assertEqual(list(doors(data)),drawn)
        self.assertEqual({r["balcony"] for r in drawn},
                         {b["id"]+"-"+str(i) for b in data["balconies"] if b["lot"] in PILOT for i in b["levels"]})
        open_rails = {b["id"]+"-"+str(i) for b in data["balconies"] for i in b["open"]}
        for r in drawn:
            lot = r["lot"]
            inside,foot,_ = res.slab(lot,r["floor"])
            self.assertAlmostEqual(foot,r["y"]-r["size"][1]/2,places=4)
            slots = {key:(p,lo,hi) for key,p,lo,hi in res.permanent(lot)}
            self.assertAlmostEqual(foot,slots[r["balcony"]][1])
            x,z = r["at"]
            nx,nz = r["out"]
            balcony,_,top = slots[r["balcony"]]
            self.assertTrue(balcony.covers(Point(x+nx*.787,z+nz*.787)))
            self.assertGreater(top-foot,1.05 if r["balcony"] in open_rails else 2.503)
            space = Point(x-nx*.6,z-nz*.6).buffer(.24)
            self.assertTrue(inside.covers(space))
            self.assertTrue(slots[r["id"]][0].covers(space))
            self.assertEqual(r["basis"],"inferred")
            self.assertEqual(r["source"],"158-P0-2")
            check = fit.volume("door",res.balcony_access(r),foot+.05,foot+2)
            allow = ("building/"+lot+"/fixed-wall/","building/"+lot+"/opening/")
            hits = {p["id"] for p in res.reserved(check) if not p["id"].startswith(allow)}
            self.assertEqual(hits,{r["id"],r["balcony"]})

    def test_cpu_drafts(self):
        for kind in ("building","wall","alley","roof","surrounding"):
            s = next(s for s in self.scopes if s["kind"]==kind and
                     (s.get("lot")=="yi-hok" or kind=="alley" or s.get("name")=="Football field"))
            req = room()
            req.update(area=s["area"],bounds=dict(floor=2,height=3.25))
            req["objects"] = [dict(req["objects"][0],id=s["area"]+"/box",size=[.27,.39,.16],
                                   mount="wall" if kind=="wall" else "floor")]
            case = placement.contract(self.db,s,req)
            ideas = layout.propose(case)
            self.assertTrue(ideas,s["area"])
            for row in ideas:
                fit.check(case,row["poses"])
            self.assertTrue(case["territories"])
        with self.assertRaises(ValueError):
            res.area_limit(s,dict(height=4,outline=mapping(box(5000,5000,5005,5005))))

    def test_indoor_registration(self):
        lot = "yi-hok"
        slab,lo,hi = res.slab(lot,2)
        x,z = slab.buffer(-2.2).representative_point().coords[0]
        plan = dict(lot=lot,floor=2,area="room-yi-hok-example",outline=mapping(box(x-1,z-1,x+1,z+1)),
                    fixturesChecked="scan",routes=[dict(points=[[x-1,z],[x+.1,z]],width=.7)],doors=[],
                    serviceGap="Trace the floor's water branch",
                    basis="fictional",access="study door",gap="Study only",sources=["brief"],
                    author="designer",reviewer="reader",review="Test on local copy",
                    evidence=room()["evidence"],view="test view",brief="Test footprint",use="home")
        with self.assertRaisesRegex(ValueError,"shell"):
            room_plan.register(self.db,plan)
        with self.assertRaisesRegex(ValueError,"floor"):
            room_plan.measured(dict(plan,outline=mapping(box(100,110,101,112))))
        with self.assertRaisesRegex(ValueError,"observed"):
            room_plan.room_scope(self.rows[lot]["record"]["scope"],dict(plan,basis="observed"))
        local = store.scratch()
        self.addCleanup(local.local.close)
        local.install(inventory.SCENE,inventory.PROJECT_ID)
        seed,empty = local.snapshot(inventory.SCENE)
        rows = deepcopy(self.rows)
        record = rows[lot]["record"]
        for _ in range(3):
            approve(record)
        for row in rows.values():
            row.pop("stamp",None)
        store.change(local,seed,empty,rows,"test",lot,1)
        self.assertTrue(room_plan.register(local,plan,True)["saved"])
        with self.assertRaisesRegex(ValueError,"overlap"):
            room_plan.register(local,dict(plan,area=plan["area"]+"-two"))
        queue_map.expand(local,True)
        _,updated = local.snapshot(inventory.SCENE)
        new = updated[plan["area"]]
        self.assertEqual(stages.current(new["record"])["stage"],"02")
        self.assertEqual(new["record"]["scope"]["useBasis"],"fictional")
        self.assertEqual(stages.current(updated[lot]["record"])["stage"],"04")
        with self.assertRaisesRegex(ValueError,"Resolve"):
            room_services.verified(local,new["record"]["scope"])
        local.script("""create table service_feeds(part text,service text,source text);
            insert into service_feeds values ('m','power','main'),('f','power','m'),
            ('m/room-circuit','power','f'),('m/stop-valve','water','line');"""+
            Path(room_plan.__file__).parents[1].joinpath("service_units.sql").read_text("ascii")+
            "insert into kowloon_meter_slots values('m','board',1,'yi-hok',2,1)")
        link = dict(area=plan["area"],unit=1,meter="m",serviceReview="Followed lines to unit 1",
                    author="builder",reviewer="reviewer")
        for bad in (dict(link,unit=2),dict(link,meter="wrong"),dict(link,reviewer="builder")):
            with self.assertRaises(ValueError):
                room_services.bind(local,bad,True)
        room_services.bind(local,link,True)
        queue_map.expand(local,True)
        linked = local.snapshot(inventory.SCENE)[1][plan["area"]]["record"]
        self.assertEqual(linked["steps"][1],new["record"]["steps"][1])
        self.assertEqual(room_services.verified(local,linked["scope"])["meter"],"m")
        sql = "select location_basis from kowloon_room_connections"
        self.assertEqual(local.rows(sql),[dict(location_basis="estimated")])
        local.rows("update kowloon_meter_slots set floor=3")
        self.assertEqual(local.rows(sql),[dict(location_basis="changed")])
        with self.assertRaisesRegex(ValueError,"floor"):
            room_services.verified(local,linked["scope"])
