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
        for name in ("/toilet-","/meters","walk/","water/","power/","/window-ac-","/opening/","/ladder-"):
            self.assertTrue(any(name in s for s in found),name)

    def test_real_window_units(self):
        for r in inventory.data("window-units"):
            p,lo,hi = res.slab(r["lot"],r["floor"])
            x,z = r["at"]
            u,v = r["out"]
            portion = p.intersection(Point(x-.27*u,z-.27*v).buffer(.18))
            narrow = fit.volume("test",portion,lo,hi)
            self.assertIn(r["id"],{slot["id"] for slot in res.reserved(narrow)})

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
