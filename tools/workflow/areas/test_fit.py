"""Exercise ordinary PCs making and returning room, alley and wall placements."""
from copy import deepcopy
from pathlib import Path
import sys
import unittest
from shapely.geometry import box

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from areas import boundary as fit, evidence, layout


def room():
    parts = [fit.volume("toilet",box(.1,.1,.85,.88),0,1),
             fit.volume("window-unit",box(2.1,-.5,2.8,.32),1.25,1.78),
             fit.swing("door",(0,4),.85,90,90,0,2.04),
             fit.corridor("walk",[(0,3.55),(3.9,3.55)],.72,0,2.1)]
    items = [dict(id=name,size=dims,family=name,sources=["brief"],basis="fictional",mount="floor",
                  reason="No photograph inside",asset="draft-"+name+"/1")
             for name,dims in (("table",[1,.82,.5]),("cot",[1.8,.65,.7]),("shelf",[.8,1.8,.3]))]
    return dict(area="one",year=1989,use="home",useBasis="fictional",limit=fit.volume("room",box(0,0,4,4),0,2.7),
                walkChecked="test-route",fixturesChecked="test-scan",objects=items,fixed=parts,
                search=dict(primary="book",comparison="catalogue",gap="the movable furnishings"),
                evidence=[dict(id="brief",type="text",role="ours",locator="study/brief",hash=evidence.text_hash("A fictional home"),
                               extract="A fictional home",claim="Propose a plausible household")])


class Fit(unittest.TestCase):
    def test_geometry(self):
        r = room()
        r["objects"] = [r["objects"][2]]
        for x,z,reason in ((.36,.4,"leaves"),(.55,.4,"toilet"),(2.45,.18,"window-unit"),
                           (.52,3.50,"door"),(2.2,3.5,"walk"),(3.99,2.6,"leaves")):
            with self.assertRaisesRegex(ValueError,reason):
                fit.check(r,[dict(id="shelf",at=[x,0,z],yaw=0)])
        for obj in [dict(id="strange",at=[1,0,2],yaw=0),dict(id="shelf",at=[1,0,2],yaw=float("nan")),
                    dict(id="shelf",at=[1,0,2],yaw=0,size=[.1,.1,.1]),dict(id="shelf",at=[1,.11,2],yaw=0)]:
            with self.assertRaises(ValueError):
                fit.check(r,[obj])

    def test_wall(self):
        r = room()
        r.update(limit=fit.wall_face([0,0],[4,0],0,2.7,.29),fixed=[],
                 objects=[dict(r["objects"][0],size=[.5,.5,.16],mount="wall")])
        ok = [dict(id="table",at=[1,1,-.08],yaw=180)]
        fit.check(r,ok)
        for pose in [dict(ok[0],yaw=0),dict(ok[0],at=[1,1,.08]),dict(ok[0],at=[1,1,-.17])]:
            with self.assertRaises(ValueError):
                fit.check(r,[pose])
        self.assertEqual(len(layout.propose(r)),3)

    def test_alley(self):
        r = room()
        r.update(fixed=[fit.corridor("carrying",[(0,2),(4,2)],1,0,2.2)],
                 objects=[dict(r["objects"][0],mount="suspended",size=[1.2,.12,.1])])
        p = dict(id="table",at=[1.,2.4,2],yaw=0)
        fit.check(r,[p])
        with self.assertRaisesRegex(ValueError,"carrying"):
            fit.check(r,[dict(p,at=[1.,2.1,2])])

    def test_variety(self):
        r = room()
        drafts = layout.propose(r)
        self.assertEqual(drafts,layout.propose(r))
        self.assertEqual(len(drafts),3)
        r["nearby"] = [drafts[0]["signature"]]
        with self.assertRaisesRegex(ValueError,"repeats"):
            layout.validate(r,drafts[0]["poses"])
        self.assertEqual(len(layout.propose(r)),3)
        same = deepcopy(drafts[0]["poses"])
        same[0]["at"] = same[1]["at"]
        with self.assertRaises(ValueError):
            fit.check(r,same)

    def test_claim_scope(self):
        s = dict(room()["evidence"][0],role="primary",area="street",supports=["use"],
                 use="repair shop",start=1986,end=1991)
        self.assertIsNone(evidence.usage([s],"one",1989))
        self.assertEqual(evidence.usage([s],"street",1989),"repair shop")
        self.assertIsNone(evidence.usage([s],"street",1995))
        self.assertIsNone(evidence.usage([dict(s,disputed=True)],"street",1989))
        with self.assertRaisesRegex(ValueError,"Conflicting"):
            evidence.usage([s,dict(s,use="garage")],"street",1989)
        self.assertFalse(evidence.supports(s,"street","place/table",1989))

    def test_trace(self):
        r = room()
        with self.assertRaisesRegex(ValueError,"UTF-8"):
            evidence.sources([dict(r["evidence"][0],extract="Edited after submission")])
        r.update(guide="empty",place="Hong Kong",activity="Clothes are folded")
        r["evidence"].append(dict(id="empty",hash="2"*64,type="render",role="ours",camera="view1",
                                  locator="locked",claim="Empty draft"))
        studies = evidence.studies(r)
        self.assertEqual(len({s["seed"] for s in studies}),3)
        pic = dict(studies[0],type="image",locator="local",model="sample",asset="study.png",hash="3"*64,
                   id="study",claim="Imagined household",workflow="sample")
        r["evidence"].append(pic)
        r["objects"][0]["sources"].append("study")
        evidence.check_objects(r)
        r["objects"][0]["basis"] = "observed"
        with self.assertRaises(ValueError):
            evidence.check_objects(r)
        pic["inputs"] = ["empty"]
        with self.assertRaisesRegex(ValueError,"text"):
            evidence.sources(r["evidence"])

    def test_selector(self):
        v = evidence.choose_variant
        self.assertEqual(v("cup","tin","a",["known"],["1"],[])["source"],"known")
        trials = [v("cup","tin",str(i),[],["1","2"],["1"]) for i in range(1000)]
        self.assertTrue(600<sum(x["source"]=="2" for x in trials)<700)
        self.assertFalse(any(x["source"]=="1" for x in trials))


if __name__=="__main__":
    unittest.main()
