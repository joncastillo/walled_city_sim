"""Rehearse a real wave and worker return against a throwaway database."""
import hashlib
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from copy import deepcopy

from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parent))
import run
import assignments
import artifacts
import board
import controls
import inventory
import placement
import queue_map
from areas import dispatch, stages, store, worker
from areas.test_fit import room
from areas.test_stages import approve
from areas.test_dispatch import issue

MAP = inventory.SCENE
PROFILE = dict(worker="desk",scene=MAP,capabilities=["cpu"])


class Coordinator(unittest.TestCase):
    def setUp(self):
        self.db = store.scratch()
        self.addCleanup(self.db.local.close)
        keys = ("03-yamen","05-services","06-roofs","07-addresses","08-outskirts","09-streets")
        self.groups = {"city-04/"+k:"x" for k in keys}
        self.enterContext(patch("queue_map.reports",return_value=self.groups))
        self.enterContext(patch("assignments.handoff",return_value=(
            {t:dict(description="Check") for t in self.groups},[],{})))
        self.grow = queue_map.expand(self.db,True)
        self.area = inventory.anchor()

    def test_research_handoff_and_staleness(self):
        p = assignments.prepare(self.db,self.area)
        self.assertFalse(p["saved"])
        assignments.prepare(self.db,self.area,save=True)
        self.assertEqual(assignments.capacity(self.db,PROFILE)["independent"],1)
        self.assertIsNone(dispatch.claim(self.db,MAP,dict(PROFILE,scene="lane-20261220")))
        check = assignments.checks(self.db)
        job = dispatch.claim(self.db,MAP,PROFILE,verify=check)
        answer = worker.reply(job,dict(finding="Unresolved",sources=job["work"]["sources"],uncertainty="Entry"))
        self.groups["city-04/05-services"] = "changed"
        with self.assertRaisesRegex(ValueError,"Refresh changed"):
            dispatch.receive(self.db,MAP,answer,verify=check)
        self.groups["city-04/05-services"] = "x"
        summary = dispatch.receive(self.db,MAP,answer,verify=check)
        proof = dict(result=summary["result"],checks=["Compare"],integration="notes",sources=job["work"]["sources"])
        result = dispatch.review(self.db,MAP,p["task"],"verifier",proof,True,verify=check)
        self.assertEqual(result["next"]["stage"],"03")

    def test_private_board_keeps_tickets_off_the_page(self):
        assignments.prepare(self.db,self.area,save=True)
        job = dispatch.claim(self.db,MAP,PROFILE)
        state = board.snapshot(self.db,*self.db.snapshot(MAP))
        self.assertEqual(len(state["groups"]["Current progress"]),1)
        self.assertEqual(len(state["groups"]["Pending"]),3)
        self.assertEqual(state["counters"]["active"],4)
        state["groups"]["Pending"][0]["hold"] = "<untrusted>"
        with tempfile.TemporaryDirectory() as folder:
            page = board.draw(state,Path(folder))
        self.assertIn("&lt;untrusted&gt;",page)
        self.assertNotIn(job["ticket"],page)
        self.assertNotIn(stages.digest(job["ticket"]),page)
        self.assertNotIn("{{",page)

    def advance(self,until):
        h,current = self.db.snapshot(MAP)
        new = deepcopy(current)
        rec = new[self.area]["record"]
        while stages.current(rec)["stage"]!=until:
            approve(rec)
        store.change(self.db,h,current,new,"fixture")

    def test_fit_and_return(self):
        self.advance("04")
        h,rows = self.db.snapshot(MAP)
        req = room()
        req.update(area=self.area,bounds=dict(floor=2))
        req["objects"] = [dict(req["objects"][0],id=self.area+"/test",size=[.3,.4,.3])]
        req = {k:v for k,v in req.items() if k not in ("fixed","limit","year")}
        record = rows[self.area]["record"]
        step = stages.current(record)
        proof = dict(integration="drawing",sources=["brief"],checks=["01"],result="review",
                     placement=assignments.placement_hash(req))
        decision = dict(area=self.area,task=rows[self.area]["task"],author="author",reviewer="reviewer",
                        revision=step["version"],proof=proof)
        controls.record(self.db,decision,True)
        brief = dict(area=self.area,stage="04P",instructions="Fit a box",placement=req)
        with self.assertRaisesRegex(ValueError,"reviewed"):
            assignments.prepare(self.db,self.area,dict(brief,placement=dict(req,bounds=dict(floor=3))))
        assignments.prepare(self.db,self.area,brief,True)
        verify = assignments.checks(self.db)
        job = dispatch.claim(self.db,MAP,PROFILE,verify=verify)
        proposed = worker.draft(job,1)[0]
        proposed.update(reason="Beside an interior wall",designs={self.area+"/test":"Weathered pine"})
        reply = worker.reply(job,proposed)
        with patch("placement.reserved",return_value=[]):
            with self.assertRaisesRegex(ValueError,"fixtures"):
                dispatch.receive(self.db,MAP,reply,verify)
        checked = dispatch.receive(self.db,MAP,reply,verify)
        proof.update(result=checked["result"],support="flat",route="tested",neighbours="checked")
        review = dispatch.review(self.db,MAP,job["task"],"reviewer",proof,True,verify)
        self.assertEqual(review["next"]["stage"],"05")
        retained = self.db.rows("select basis,source,design from area_object_sources")
        self.assertEqual(retained,[dict(basis="fictional",source="brief",design="Weathered pine")])

    def test_optional_stages_survive_refresh(self):
        self.advance("09")
        problem = issue()
        self.assertFalse(controls.request(self.db,self.area,"05M",dict(problem,fit=False),True)["worker"])
        controls.request(self.db,self.area,"05M",problem,True)
        queue_map.expand(self.db,True)
        rec = self.db.snapshot(MAP)[1][self.area]["record"]
        self.assertEqual(stages.current(rec)["stage"],"05M")
        self.assertEqual(rec["scope"]["inputs"]["05M"],stages.digest(problem))
        target = dict(area=self.area,stage="05M",instructions="Inspect",material=problem)
        self.assertEqual(assignments.prepare(self.db,self.area,target)["profile"]["capability"],"image")

    def test_reopen_geometry_preserves_survey(self):
        self.advance("09")
        issue = dict(problem="Found an additional door")
        before = self.db.snapshot(MAP)[1][self.area]["record"]
        controls.request(self.db,self.area,"03",issue,True)
        queue_map.expand(self.db,True)
        after = self.db.snapshot(MAP)[1][self.area]["record"]
        self.assertEqual(before["scope"]["inputs"],after["scope"]["inputs"])
        self.assertEqual(stages.current(after)["stage"],"03")
        self.assertIsNotNone(assignments.approved(after,"02"))

    def test_generated_file_check(self):
        with tempfile.TemporaryDirectory() as tmp:
            name = Path(tmp)/"input.png"
            Image.new("RGB",(16,8),(101,59,12)).save(name)
            h = hashlib.sha256(name.read_bytes()).hexdigest()
            data = dict(hash=h,asset=MAP+"/image/"+h,size=[16,8])
            name.rename(Path(tmp)/(h+".png"))
            p = dict(work=dict(studies=dict(evidence=[])))
            rows = artifacts.confirm(self.db,p,dict(images=[data]),tmp)
            self.assertTrue(rows)
            with self.assertRaisesRegex(ValueError,"distinct"):
                artifacts.confirm(self.db,p,dict(images=[data,data]),tmp)
            with self.assertRaisesRegex(ValueError,"dimensions"):
                artifacts.confirm(self.db,p,dict(images=[dict(data,size=[8,16])]),tmp)
            with self.assertRaisesRegex(ValueError,"hash"):
                artifacts.confirm(self.db,p,dict(images=[dict(data,hash="a"*64,asset=MAP+"/image/"+"a"*64)]),tmp)

    def test_pinned_empty_view(self):
        self.advance("04")
        self.db.script("""create table assets(id text primary key,path text,hash text,status text);
          create table dependencies(input text references assets,output text references assets,primary key(input,output))""")
        with tempfile.TemporaryDirectory() as tmp:
            guide = Path(tmp)/"front.png"
            Image.new("RGB",(64,32),"white").save(guide)
            source = hashlib.sha256(guide.read_bytes()).hexdigest()
            study = room()
            study.update(area=self.area,guide="front",place="Hong Kong",activity="Preparing a meal")
            study["evidence"].append(dict(id="front",hash=source,type="render",role="ours",locator="test",
                                     claim="Empty",camera="A"))
            brief = dict(scene=MAP,area=self.area,stage="04",instructions="Render",model="local",
                         memoryGiB=10,studies=study)
            with self.assertRaisesRegex(ValueError,"--guide"):
                assignments.prepare(self.db,self.area,brief,True)
            self.assertFalse(self.db.rows("select 1 from area_packets"))
            assignments.prepare(self.db,self.area,brief,True,guide)
            verify = assignments.checks(self.db)
            profile = dict(PROFILE,models=["local"],freeGpuGiB=12,capabilities=["image"])
            p = dispatch.claim(self.db,MAP,profile,verify=verify)
            self.assertEqual(artifacts.guide(p)["asset"],MAP+"/guide/"+source)
            proposals = []
            for i,plan in enumerate(p["work"]["plans"]):
                path = Path(tmp)/f"study-{i}.png"
                Image.new("RGB",(64,32),(i+1,40,10)).save(path)
                h = hashlib.sha256(path.read_bytes()).hexdigest()
                path.rename(Path(tmp)/(h+".png"))
                proposals.append(dict(plan,size=[64,32],id="image-"+str(i),type="image",model="local",
                                      workflow="test",hash=h,locator="check",asset=MAP+"/image/"+h,claim="fictional"))
            dispatch.receive(self.db,MAP,worker.reply(p,dict(images=proposals)),assignments.checks(self.db,tmp))
            self.assertEqual(len(self.db.rows("select output from dependencies where input=?",MAP+"/guide/"+source)),3)
