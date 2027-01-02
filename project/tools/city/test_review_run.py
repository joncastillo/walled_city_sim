"""Check the private review command without connecting to the scene database."""
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

FOLDER = Path(__file__).resolve().parent/"review-places"
spec = importlib.util.spec_from_file_location("review_run",FOLDER/"run.py")
review = importlib.util.module_from_spec(spec)
with patch.object(sys,"path",[str(FOLDER),*sys.path]):
    spec.loader.exec_module(review)
    from packet import packet, read
    from find import search
from changes import changes, compare, fingerprint


class ReviewRun(unittest.TestCase):
    def test_title_search_stays_inside_the_role_and_task(self):
        rows,views,tasks = [],{},{}
        for i,(name,role,n) in enumerate([("Aerial","study",1),("TV","study",1),("Dusk","study",1),
                                          ("Aerial","compare",1),("Aerial","study",2)]):
            task = "city-04/"+str(n)
            tasks[task] = {}
            rows.append(dict(task=task,purpose=role,source=str(i),view=str(i),parent="page",review="note"))
            views[str(i)] = dict(id="plate"+str(i),name=str(i)+" / "+name)
        data = tasks,rows,views
        got = search(data,"aerial",task="city-04/1",related=True,rank=lambda *_:[.2,.8])
        self.assertEqual([r[0]["source"] for r in got["matches"]],["0"])
        self.assertEqual([r[0]["source"] for r in got["modelSuggestions"]],["2","1"])
        self.assertEqual(search(data,"aerial","compare")["total"],1)
        self.assertEqual(search(data,"plate2")["matches"][0][0]["name"],"Dusk")
        raw = search(data,"television")
        self.assertEqual(raw["wordSuggestions"][0][0]["name"],"TV")
        def offline(*args):
            raise OSError("offline")
        result = search(data,"television",related=True,rank=offline)
        self.assertEqual(result.pop("unavailable"),"OSError")
        self.assertEqual(result,raw)

    def test_one_task_keeps_roles_and_shared_images(self):
        task,other = "city-04/01","city-04/02"
        tasks = {k:dict(id=k,status="open") for k in (task,other)}
        def row(key,name,purpose,view):
            return dict(task=key,source=name,purpose=purpose,view=view,parent="spread",review="note")
        data = (tasks,[row(task,"a","study","one"),row(task,"b","study","one"),
                       row(other,"c","compare","one"),row(task,"d","study","two"),row(task,"map","map",None)],{})
        self.assertEqual(packet(data)["views"],2)
        first = packet(data,task,limit=1)
        self.assertEqual(first["nextOffset"],1)
        self.assertEqual(first["items"][0]["sameView"],[[other,"compare","c"]])
        self.assertEqual([r["source"] for r in first["items"][0]["records"]],["a","b"])
        self.assertEqual(packet(data,task,offset=1)["items"][0]["records"][0]["source"],"d")
        self.assertEqual(packet(data,task,"map")["groups"],1)
        self.assertEqual(packet(data,task,"compare")["groups"],0)
        with self.assertRaises(ValueError):
            packet(data,task,source="c")
        with self.assertRaises(ValueError):
            packet(data,"city-04/missing")

    def test_packet_rejects_unverified_or_changed_inputs(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            def save(key,entry):
                (root/(key+".json")).write_text(json.dumps(entry),encoding="ascii")
            save("review-status",dict(state="draft"))
            with self.assertRaisesRegex(ValueError,"verify"):
                read(root)
            save("review-status",dict(state="verified"))
            save("extraction",dict(sources=[],tasks={}))
            save("last-verified",dict(views={},tasks={},assignments={}))
            save("views",dict(records=[dict(id="changed")]))
            with self.assertRaisesRegex(ValueError,"View notes changed"):
                read(root)
            save("views",dict(records=[]))
            save("extraction",dict(sources=[dict(source="x",task="y")],tasks={}))
            with self.assertRaisesRegex(ValueError,"Assignments changed"):
                read(root)

    def test_checks_without_publish(self):
        draft = list(review.steps(True))
        full = list(review.steps(False))
        self.assertEqual(full[:len(draft)],draft)
        self.assertTrue(all(s[-1]=="--verify" for s in full[len(draft):]))
        self.assertTrue(all("--publish" not in s for s in full))
        self.assertEqual(full[-1][1:],("handoff.py","--verify"))

    def test_stable_keys(self):
        self.assertEqual(fingerprint({"one":1,"two":2}),fingerprint({"two":2,"one":1}))
        before = dict(places=dict(old=1,well=1,same=1))
        after = dict(places=dict(new=2,well=2,same=1))
        self.assertEqual(compare(before,after),dict(places=dict(added=["new"],removed=["old"],changed=["well"])))

    def test_only_verified_pass_changes_baseline(self):
        with tempfile.TemporaryDirectory() as root, patch("changes.readings",side_effect=lambda _: {"roofs":{"r":"v1"}}):
            path = Path(root)
            assignment = dict(task="cutouts",source="a1",view="first")
            task = dict(description="Read the photograph")
            def sample(rows):
                data = dict(tasks={"cutouts":task},sources=rows)
                (path/"extraction.json").write_text(json.dumps(data),encoding="ascii")
            sample([assignment])
            self.assertTrue(changes(path,True)["baseline"])
            baseline = (path/"last-verified.json").read_bytes()
            self.assertEqual(changes(path)["changes"],{})
            assignment["view"] = "second"
            sample([assignment,assignment])
            with self.assertRaises(ValueError):
                changes(path,True)
            self.assertEqual((path/"last-verified.json").read_bytes(),baseline)
            sample([assignment])
            delta = changes(path,True)["changes"]
            self.assertEqual(delta["assignments"]["changed"],["cutouts / a1"])
            self.assertEqual(changes(path,True)["changes"],{})

    def test_failure_is_visible_and_stops_early(self):
        with tempfile.TemporaryDirectory() as root, patch.object(review,"OUT",Path(root)):
            with patch.object(review.subprocess,"run") as check:
                check.return_value.returncode = 1
                with self.assertRaises(RuntimeError):
                    review.run(False)
                check.assert_called_once()
            status = json.loads((Path(root)/"review-status.json").read_text())
            self.assertEqual(status["state"],"incomplete")
            self.assertEqual(status["step"],"generated map")
            self.assertFalse((Path(root)/"last-verified.json").exists())
