"""Isolated tests for area stages, guarded writes and scope selection."""
from copy import deepcopy
import sqlite3
import sys
from pathlib import Path
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from areas import stages,store

BRIEF = dict(scene="city",area="one",kind="building",brief="Check one entrance",
             period="1989",view="survey/pin1",test="Reach the stair",inputs={"02":"book","03":"shell"})
PROOF = dict(checks=["location"],sources=["survey/pin1"],result="verified")


def approve(rec,block=None):
    s = stages.current(rec)
    return stages.decide(rec,s["stage"],s["version"],"reviewer","author",PROOF,block)


def start(db):
    db.install("city","game")
    h,rows = db.snapshot("city")
    after = {"one":dict(wave=1,priority=1,record=stages.refresh(BRIEF))}
    store.change(db,h,rows,after,"expand","one",1)
    return db.snapshot("city")


class Stages(unittest.TestCase):
    def test_routes(self):
        self.assertNotIn("05M",stages.plan(BRIEF))
        self.assertIn("05M",stages.plan(dict(BRIEF,needs=["materials"])))
        far = dict(BRIEF,kind="surrounding")
        self.assertNotIn("06",stages.plan(far))
        self.assertIn("skyline",stages.instruction(far,"11"))
        with self.assertRaises(ValueError):
            stages.plan(dict(far,needs=["cast"]))

    def test_reopen(self):
        r = stages.refresh(BRIEF)
        self.assertEqual(approve(r)["stage"],"03")
        self.assertEqual(approve(r)["stage"],"03B")
        r = stages.refresh(dict(BRIEF,inputs={"02":"book","03":"new"}),r)
        self.assertEqual(stages.current(r)["stage"],"03")
        r = stages.refresh(dict(BRIEF,inputs={"02":"new","03":"new"}),r)
        self.assertEqual(stages.current(r)["stage"],"02")

    def test_review(self):
        r = stages.refresh(BRIEF)
        step = stages.current(r)
        for version,checker,proof in (("wrong","r",PROOF),(step["version"],"a",PROOF),(step["version"],"r",{})):
            with self.assertRaises(ValueError):
                stages.decide(r,"02",version,checker,"a",proof)
        self.assertEqual(approve(r,"Unresolved address")["state"],"blocked")
        self.assertEqual(approve(r)["stage"],"03")

    def test_edges(self):
        edges = [dict(id=x,distance=n,gap=0) for n,x in enumerate("bcde")]
        index = {k:dict(kind="building",near=edges) for k in "abcd"}
        index["e"] = dict(kind="surrounding",near=[])
        self.assertEqual(stages.adjacent(index,set(),"a"),list("bcd"))
        self.assertEqual(stages.adjacent(index,{"a","b"},"a"),list("cd"))
        with self.assertRaises(ValueError):
            stages.adjacent(index,{"b"},"a")

    def test_combined_review(self):
        p = stages.refresh(BRIEF)
        child = stages.refresh(dict(BRIEF,parent="one",area="two",kind="wall"))
        rows = {"one":dict(record=p,wave=1),"two":dict(record=child,wave=1)}
        approve(child)
        self.assertIn("one",store.reason(child,rows))
        while stages.current(p)["stage"]!="09":
            approve(p)
        self.assertIn("two",store.reason(p,rows))
        self.assertIsNone(store.reason(child,rows))

    def test_commit(self):
        db = store.scratch()
        h,rows = start(db)
        next_rows = deepcopy(rows)
        approve(next_rows["one"]["record"])
        store.change(db,h,rows,next_rows,"accepted")
        self.assertEqual(db.rows("select count(*) n from tasks where status='done'")[0]["n"],1)
        self.assertEqual(db.rows("select count(*) n from area_steps where state='done'")[0]["n"],2)
        with self.assertRaises(sqlite3.IntegrityError):
            store.change(db,h,rows,next_rows,"stale")
        self.assertEqual(db.snapshot("city")[0]["revision"],2)

    def test_unrelated(self):
        db = store.scratch()
        h,rows = start(db)
        db.script("insert into scenes values('other','game');insert into tasks(id,scene,status) values('other-id','other','open')")
        db.script("update tasks set status='working' where scene='city'")
        changed = deepcopy(rows)
        approve(changed["one"]["record"])
        with self.assertRaises(sqlite3.IntegrityError):
            store.change(db,h,rows,changed,"accepted")
        self.assertEqual(db.snapshot("city")[0],h)
        self.assertEqual(db.rows("select status from tasks where scene='other'"),[{"status":"open"}])

    def test_reserved_ids(self):
        for area in ("../path","two/rooms","room*","room:all",""):
            with self.assertRaises(ValueError):
                stages.refresh(dict(BRIEF,area=area))


if __name__=="__main__":
    unittest.main()
