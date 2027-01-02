import json
from concurrent.futures import ThreadPoolExecutor
import unittest
from scene import run
import storage
import test_workflow


class Discovery(unittest.TestCase):
    setUp = test_workflow.Workflow.setUp
    put = test_workflow.Workflow.put
    asset = test_workflow.Workflow.asset

    def start(self, w="refine"):
        run("set", "scene", "demo", "quality_criteria", "[]")
        run("start", w, "demo", w)
        return run("join", w, "maker", "tree"), run("join", w, "checker", "other")

    def crop(self, key="front", obj="o"):
        self.put(
            "photos",
            scene="demo",
            id=key,
            asset=self.asset(key + ".jpg"),
            origin="research",
            description="room",
            purpose="door",
        )
        self.put(
            "cutouts",
            photo=key,
            id=key + "-crop",
            description="door",
            asset=self.asset(key + ".png"),
            box=[0, 0, 1, 1],
        )
        self.put("objects", scene="demo", id=obj, description="door")
        self.put("object_references", object=obj, photo=key, cutout=key + "-crop")

    def test_short_scan_is_an_exact_view_of_discovery(self):
        self.crop()
        self.crop("side")
        self.start()
        full = run("scan", "refine")
        self.assertTrue(full)
        summary = run("scan", "refine", "--brief", "--limit", "1")
        self.assertEqual(summary["in_scope"],len(full))
        self.assertEqual(summary["remaining"],len(full)-1)
        task = summary["tasks"][0]
        expected = next(item for item in full if item["id"] == task["id"])
        self.assertEqual(task,{k:v for k,v in expected.items() if v is not None})
        self.assertEqual(run("scan","refine","--brief","--task",task["id"])["tasks"],[task])
        self.assertEqual(run("scan","refine","--brief","--target","missing")["tasks"],[])
        self.assertEqual(run("scan","refine"),full)

    def iterate(self, maker, checker, value):
        task = run("claim", lease=maker)[0]
        self.assertEqual(task["phase"], "render")
        key = task["target"]
        render = self.asset(key + str(task["tries"]))
        run("submit", key, render, "fixed camera", lease=maker)
        self.assertFalse(run("claim", lease=maker))
        review = run("claim", lease=checker)[0]
        self.assertEqual(review["candidate"], render)
        self.assertEqual(review["phase"], "check")
        run("score", key, str(value), render, "matched", lease=checker)

    def test_views(self):
        self.crop()
        self.crop("side")
        maker, checker = self.start()
        for value in [94, 93, 94, 92, 82, 82, 90]:
            self.iterate(maker, checker, value)
        obj = run("report", "demo")["objects"][0]
        self.assertEqual(obj["dry_by_cutout"], {"front-crop": 3, "side-crop": 0})
        self.assertEqual((obj["status"], obj["tries"], obj["score"]), ("draft", 7, 90))
        for value in [90, 89, 87]:
            self.iterate(maker, checker, value)
        obj = run("report", "demo")["objects"][0]
        self.assertEqual(
            (obj["status"], obj["tries"], obj["score"]), ("refined", 10, 90)
        )
        self.assertEqual(run("scan", "refine"), [])
        run(
            "verify",
            "refine",
            '{"comparisons":"Both views match","scene_color":"consistent finish"}',
        )
        run("stop", "refine", "goal", "next")
        self.assertEqual(run("snapshot", "demo")["demo"]["accepted"], 0)

    def test_low_score_and_changes(self):
        run("set", "scene", "demo", "escalation_limit", "0")
        self.crop()
        maker, checker = self.start()
        for value in [80, 79, 80, 79]:
            self.iterate(maker, checker, value)
        self.assertFalse(run("scan", "refine"))
        self.assertFalse(run("claim", lease=maker))
        obj = run("report", "demo")["objects"][0]
        self.assertEqual((obj["score"], obj["tries"], obj["dry"]), (80, 4, 3))
        path = self.home / "front.png"
        path.write_text("new crop")
        run("asset", str(path))
        task = run("claim", lease=maker)[0]
        self.assertEqual(
            (task["target"], task["best"], task["tries"], task["dry"]),
            ("front-crop", None, 4, 0),
        )

    def test_stale_sample(self):
        self.crop()
        maker, checker = self.start()
        for value in [91, 90, 90, 91]:
            self.iterate(maker, checker, value)
        cut = run("report", "demo")["cutouts"][0]
        self.put("dependencies", input=self.asset("material"), output=cut["sample"])
        path = self.home / "material"
        path.write_text("changed")
        run("asset", str(path))
        claim = run("claim", lease=maker)[0]
        self.assertEqual(
            (claim["target"], claim["tries"], claim["dry"]), ("front-crop", 4, 0)
        )
        self.assertEqual(run("report", "demo")["objects"][0]["status"], "draft")

    def test_finish_requires_evidence(self):
        self.put("audio", id="cue", scene="demo", status="stale")
        maker, _ = self.start("audio")
        task = run("claim", lease=maker)[0]
        with self.assertRaisesRegex(ValueError, "underlying evidence"):
            run("finish", task["id"], "done", "no file", lease=maker)
        self.assertEqual(run("scan", "audio")[0]["status"], "working")

    def test_concurrent(self):
        self.crop()
        self.crop("side")
        agents = self.start()
        with ThreadPoolExecutor(2) as pool:
            claims = list(pool.map(lambda token: run("claim", lease=token), agents))
        self.assertEqual(sum(map(len, claims)), 1)
        loser = agents[claims.index([])]
        task = next(c[0] for c in claims if c)
        with self.assertRaisesRegex(ValueError, "Claimed"):
            run("submit", task["target"], self.asset("other"), "camera", lease=loser)
        self.crop("new", "other")
        self.assertEqual(run("claim", lease=loser)[0]["target"], "new-crop")

    def test_targeted_claim(self):
        self.crop("other", "outside")
        self.crop("shop", "inside")
        maker, checker = self.start()
        task = next(
            t["id"] for t in run("scan", "refine") if t["target"] == "shop-crop"
        )
        self.assertFalse(run("claim", "unknown", lease=maker))
        self.assertEqual(run("claim", task, lease=maker)[0]["target"], "shop-crop")
        self.assertFalse(run("claim", task, lease=checker))
        run("submit", "shop-crop", self.asset("shop-render"), "matched", lease=maker)
        self.assertFalse(run("claim", task, lease=maker))
        self.assertEqual(run("claim", task, lease=checker)[0]["phase"], "check")
        self.assertEqual(run("claim", lease=maker)[0]["target"], "other-crop")

    def test_bootstrap(self):
        for w in storage.DEFAULTS["workflows"]:
            a, b = self.start(w)
            task = run("claim", lease=a)[0]
            self.assertEqual(task["kind"], "verification")
            self.assertEqual(run("claim", lease=b), [])
            run("finish", task["id"], "blocked", "waiting for inputs", lease=a)
            self.assertEqual(run("claim", lease=b), [])
            run("stop", w, "blocked", "collect inputs")

    def test_outputs(self):
        self.put("characters", id="mei", scene="demo", description="Mei")
        self.put("motions", id="walk", character="mei", description="Walk")
        for w, table, target in [
            ("characters", "characters", "mei"),
            ("motion", "motions", "walk"),
            ("audio", "audio", "cue"),
            ("lighting", "lighting", "bake"),
        ]:
            if w in ("audio", "lighting"):
                self.put(table, id=target, scene="demo", status="stale")
            if w == "motion":
                run("patch", "characters", "mei", '{"status":"verified"}')
            a, b = self.start(w)
            task = run("claim", lease=a)[0]
            self.assertEqual(task["target"], target)
            record = dict(asset=self.asset(w + ".out"), status="verified")
            if w == "characters":
                record["rig"] = "human"
            run("patch", table, target, json.dumps(record))
            run("finish", task["id"], "done", "checked", lease=a)
            self.assertEqual(run("scan", w), [])
            path = self.home / (w + ".out")
            path.write_text("revision")
            run("asset", str(path))
            self.assertEqual(run("claim", lease=b)[0]["id"], task["id"])
            run("stop", w, "pause", "retest")

    def test_sources(self):
        self.crop()
        self.put(
            "photos",
            id="support",
            scene="demo",
            origin="refine",
            target="o",
            asset=self.asset("support"),
            purpose="knob",
            description="knob",
        )
        for w in ("research", "cutouts"):
            self.start(w)
            self.assertEqual(run("scan", w), run("scan", w))
            self.assertEqual(
                [r["target"] for r in run("scan", w) if r["kind"] == "photo"], ["front"]
            )
            run("stop", w, "pause", "continue")

    def test_reviews_and_questions(self):
        a, _ = self.start("setup")
        run("answer", "setup", "open", '{"year":"When?"}')
        self.assertEqual(run("claim", lease=a)[0]["target"], "year")
        run(
            "answer",
            "setup",
            "user",
            '{"elements":[{"name":"Hall","basis":"historical","workflow":"layout"}]}',
        )
        run("stop", "setup", "pause", "continue")
        a, _ = self.start("layout")
        self.assertEqual(run("claim", lease=a)[0]["target"], "Hall")
        run("stop", "layout", "pause", "continue")
        self.put(
            "reviews", scene="demo", workflow="playtest", id="stairs", status="failed"
        )
        a, _ = self.start("playtest")
        self.assertEqual(run("claim", lease=a)[0]["target"], "stairs")
