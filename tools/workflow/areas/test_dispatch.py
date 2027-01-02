"""No network, rental or real lease. Exercise two PCs against the same in-memory map."""
import sys
from pathlib import Path
import sqlite3
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from areas import dispatch, layout, materials, packets, stages, store
from areas.test_fit import room
from areas.test_stages import BRIEF, approve, start

PC = dict(worker="desk",capabilities=["cpu"],scene="city")
WORK = dict(scene="city",area="one",stage="02",sources=["book"],instructions="Check the address")


def respond(p,output=None):
    result = {k:p[k] for k in ("task","stamp","worker","ticket")}
    return dict(result,output=output or dict(sources=["book"],finding="No floor given",uncertainty="floor"))


def job(scene):
    p = dispatch.offer(scene,WORK,True)
    assert not p.get("ticket")
    return dispatch.claim(scene,"city",PC)


def issue():
    return dict(fit=True,shape=True,uv=True,resolution=True,light=True,defect="Missing metal relief",
                guide="guide",mask="mask",model="model",memoryGiB=11,views=["front","side"],maxPixels=65536,
                baseline="before",sources=["book"],maps=["height","normal"],material="tap",reliefMm=1,
                budgets={k:dict(p95Ms=ms,maxMiB=512,route="walk") for k,ms in (("desktop",20),("mobile",40))})


class Dispatch(unittest.TestCase):
    def setUp(self):
        self.d = store.scratch()
        start(self.d)

    def test_scope_and_return(self):
        for arg in (dict(WORK,scene="other"),dict(WORK,area="other"),dict(WORK,stage="03")):
            with self.assertRaises(ValueError):
                dispatch.offer(self.d,arg)
        dispatch.offer(self.d,WORK,True)
        self.assertIsNone(dispatch.claim(self.d,"city",dict(PC,scene="old")))
        self.assertIsNone(dispatch.claim(self.d,"city",PC,"lane/02"))
        p = job(self.d)
        self.assertIsNone(dispatch.claim(self.d,"city",dict(PC,worker="another")))
        for bad in (dict(worker="other"),dict(ticket="abc"),dict(stamp="old"),dict(files=["x"])):
            with self.assertRaises(ValueError):
                dispatch.receive(self.d,"city",dict(respond(p),**bad))
        reply = dispatch.receive(self.d,"city",respond(p))
        proof = dict(checks=["spot"],result=reply["result"],sources=["book"],integration="review/1")
        with self.assertRaises(ValueError):
            dispatch.review(self.d,"city",p["task"],"desk",proof,True)
        self.assertEqual(dispatch.review(self.d,"city",p["task"],"other",proof,True)["next"]["stage"],"03")
        self.assertEqual(self.d.rows("select status from tasks where id=?",p["task"])[0]["status"],"done")
        self.assertFalse(self.d.rows("select * from area_reservations"))

    def test_expiry(self):
        p = job(self.d)
        self.d.script("update area_packets set expires=0")
        with self.assertRaisesRegex(ValueError,"expired"):
            dispatch.receive(self.d,"city",respond(p))
        second = dispatch.claim(self.d,"city",dict(PC,worker="other"))
        self.assertNotEqual(p["ticket"],second["ticket"])
        with self.assertRaises(ValueError):
            dispatch.receive(self.d,"city",respond(p))
        self.assertEqual(dispatch.receive(self.d,"city",respond(second))["review"],p["task"])

    def test_retry(self):
        p = job(self.d)
        summary = dispatch.receive(self.d,"city",respond(p))
        proof = dict(checks=["Missing title"],result=summary["result"],sources=["book"])
        dispatch.review(self.d,"city",p["task"],"checker",proof,False)
        self.assertEqual(job(self.d)["task"],p["task"])
        self.assertEqual(len(self.d.rows("select * from area_history where action='rejected'")),1)

    def prepare_rooms(self):
        header,before = self.d.snapshot("city")
        after = {}
        for i,id in enumerate(("one","two")):
            rec = stages.refresh(dict(BRIEF,area=id,kind="room"))
            while stages.current(rec)["stage"]!="04P":
                approve(rec)
            after[id] = dict(record=rec,wave=1,priority=i+1)
        store.change(self.d,header,before,after,"fixture")
        for id in after:
            spec = dict(room(),area=id,kind="room",fixtureVersion="A",accessVersion="B",joints=["riser"])
            for obj in spec["objects"]:
                obj["id"] = id+"-"+obj["id"]
            dispatch.offer(self.d,dict(WORK,area=id,stage="04P",placement=spec,sources=["brief"]),True)

    def test_shared_and_placement(self):
        self.prepare_rooms()
        p = dispatch.claim(self.d,"city",PC)
        self.assertIsNone(dispatch.claim(self.d,"city",dict(PC,worker="other")))
        c = p["work"]["placement"]
        pose = layout.propose(c)[0]["poses"]
        with self.assertRaises(ValueError):
            dispatch.receive(self.d,"city",respond(p,dict(poses=pose[:-1],reason="Missing one")))
        summary = dispatch.receive(self.d,"city",respond(p,dict(poses=pose,reason="Usable window")))
        self.assertIsNone(dispatch.claim(self.d,"city",dict(PC,worker="other")))
        proof = dict(checks=["walk"],result=summary["result"],sources=["brief"],integration="test")
        with self.assertRaisesRegex(ValueError,"support"):
            dispatch.review(self.d,"city",p["task"],"checker",proof,True)
        proof.update(route="view",support="review",neighbours="checked")
        dispatch.review(self.d,"city",p["task"],"checker",proof,True)
        self.assertEqual(self.d.rows("select count(*) n from area_placements"),[{"n":3}])
        links = self.d.rows("select basis,source from area_object_sources")
        self.assertEqual(links,[dict(basis="fictional",source="brief")]*3)
        self.assertEqual(dispatch.claim(self.d,"city",PC)["area"],"two")

    def test_reopen_without_stealing_or_using_a_stale_proposal(self):
        p = job(self.d)
        with self.assertRaises(sqlite3.IntegrityError):
            dispatch.withdraw(self.d,"city",p["task"],"checker","changed")
        def stale(*args):
            raise ValueError("a fixture moved")
        with self.assertRaisesRegex(ValueError,"fixture moved"):
            dispatch.receive(self.d,"city",respond(p),stale)
        self.assertFalse(self.d.rows("select * from area_packets where state='returned'"))
        self.d.script("update area_packets set expires=0")
        dispatch.withdraw(self.d,"city",p["task"],"checker","a fixture moved")
        self.assertIsNone(dispatch.claim(self.d,"city",PC))
        self.assertNotEqual(p["ticket"],job(self.d)["ticket"])

    def test_expired_reservation_does_not_block_a_different_task(self):
        self.prepare_rooms()
        dispatch.claim(self.d,"city",PC)
        self.d.script("update area_packets set expires=0")
        other = self.d.rows("select task from area_packets where area='two'")[0]["task"]
        self.assertEqual(dispatch.claim(self.d,"city",PC,task=other)["task"],other)

    def test_image_worker(self):
        defect = issue()
        with self.assertRaisesRegex(ValueError,"budget"):
            materials.route(dict(defect,budgets={}))
        for k in ("shape","resolution","light"):
            self.assertFalse(materials.route(dict(defect,**{k:False}))["worker"])
        with self.assertRaises(ValueError):
            materials.route(dict(defect,maps=["reflection"]))
        req = materials.route(defect)
        packet = dict(requires=req,scene="city")
        self.assertFalse(packets.capable(packet,PC))
        system = dict(PC,models=["model"],capabilities=["cpu","image"])
        self.assertFalse(packets.capable(packet,dict(system,freeGpuGiB=10)))
        self.assertTrue(packets.capable(packet,dict(system,freeGpuGiB=12)))
        view = dict(before="frame 1",after="frame 2",baseline=82,candidate=85)
        checks = dict(mask=True,direction=True,neutralColour=True,movingLight=True,neighbours=True,review="checked",
                      views=dict(front=view,side=view),**defect["budgets"])
        self.assertTrue(materials.promote(defect,checks))
        checks["mobile"] = dict(checks["mobile"],p95Ms=60)
        self.assertFalse(materials.promote(defect,checks))

    def test_keep_baseline_after_a_loss(self):
        defect = issue()
        h,rows = self.d.snapshot("city")
        rec = stages.refresh(dict(BRIEF,needs=["materials"]))
        while stages.current(rec)["stage"]!="05M":
            approve(rec)
        revised = dict(one=dict(wave=1,priority=1,record=rec))
        store.change(self.d,h,rows,revised,"fixture")
        dispatch.offer(self.d,dict(WORK,stage="05M",material=defect),True)
        profile = dict(PC,models=["model"],capabilities=["image"],freeGpuGiB=12)
        p = dispatch.claim(self.d,"city",profile)
        result = dict(model="model",prompt="example",workflow="local",seed=7,guide="guide",mask="mask",
                      channels={k:dict(asset=k,space="linear",size=[64,64],hash=h*64)
                                for k,h in (("normal","a"),("height","b"))})
        received = dispatch.receive(self.d,"city",respond(p,result))
        view = dict(before="first",after="second",baseline=82,candidate=70)
        checks = dict(mask=True,direction=True,neutralColour=True,movingLight=True,neighbours=True,review="worse",
                      views=dict(front=view,side=view),**defect["budgets"])
        proof = dict(result=received["result"],checks=["light"],sources=["book"],
                     comparison=checks,integration="retained original")
        with self.assertRaisesRegex(ValueError,"previous"):
            dispatch.review(self.d,"city",p["task"],"review",proof,True)
        finished = dispatch.review(self.d,"city",p["task"],"review",dict(proof,keepBaseline=True),False)
        self.assertEqual(finished["verdict"],"rejected")
        self.assertEqual(finished["next"]["stage"],"09")
        self.assertFalse(self.d.rows("select * from area_reservations"))


if __name__=="__main__":
    unittest.main()
