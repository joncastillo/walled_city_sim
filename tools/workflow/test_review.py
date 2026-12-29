import json
import unittest
from pathlib import Path

import storage
import test_realism
from review import CRITERIA, VIEWS
from scene import run


class Review(unittest.TestCase):
    put = test_realism.Realism.put
    asset = test_realism.Realism.asset
    crop = test_realism.Realism.crop
    start = test_realism.Realism.start
    check = test_realism.Realism.check
    key = "front-crop"

    def setUp(self):
        test_realism.Realism.setUp(self)
        run("set", "scene", "demo", "strict_reviews", "true")
        self.crop()

    def camera(self, render=None, rev="one"):
        with storage.connect() as db:
            db.execute(
                "insert or ignore into capture_views(cutout,camera,box) values(?,?,?)",
                (self.key, "{}", "[0,0,1,1]"),
            )
            if render:
                db.execute(
                    "insert into captures(cutout,render,camera,box,revision) select cutout,?,camera,box,? from capture_views where cutout=?",
                    (render, rev, self.key),
                )
        return render

    def test_room(self):
        self.room(False)

    def test_merged_regression(self):
        self.room(True)

    def room(self, regression):
        self.start()
        self.assertIn("Classify", run("scan", "run")[0]["blocker"])
        run("inventory", "o", "room", "maker")
        self.assertIn("camera", run("scan", "run")[0]["blocker"])
        self.camera()
        for i in range(4):
            task = run("claim", lease=self.maker)[0]
            self.assertEqual(task["owners"], "maker")
            if i:
                self.assertEqual(task["latest"]["detail"], "hinge shape")
                with self.assertRaises(storage.d1.Constraint), storage.connect() as db:
                    db.execute("update capture_views set camera='other'")
            render = self.asset(str(i))
            with self.assertRaises(ValueError):
                run("submit", self.key, render, "missing camera", lease=self.maker)
            self.camera(render)
            run("submit", self.key, render, "matched", lease=self.maker)
            self.check(render, 5)
        run(
            "verify",
            "run",
            '{"comparisons":"ok","scene_color":"wide","navigation":"clear","interactions":"working","lighting":"checked"}',
        )
        with self.assertRaisesRegex(ValueError, "merged"):
            run("stop", "run", "goal", "done")
        metrics = json.dumps([{"fps": 31, "p50": 32, "p95": 35, "worst": 56}] * 3)
        b = run("benchmark", "run", "mobile", "merged", "shop", "iPhone", metrics)
        run("assemble", "run", str(b["id"]), "750", "54000")
        self.assertFalse(run("claim", lease=self.maker))
        task = run("claim", lease=self.checker)[0]
        self.assertEqual(task["revision"], "merged")
        grades = json.dumps(dict.fromkeys(task["quality_criteria"], 100))
        with self.assertRaises(ValueError):
            run("integrate", self.key, render, grades, "old", lease=self.checker)
        final = self.camera(self.asset("assembled"), "merged")
        if regression:
            grades = json.dumps(dict.fromkeys(task["quality_criteria"], 80))
            run(
                "integrate",
                self.key,
                final,
                grades,
                "collar floats",
                lease=self.checker,
            )
            task = run("claim", lease=self.maker)[0]
            with storage.connect() as db:
                self.assertEqual(
                    db.execute("select valid from assemblies").fetchone()[0], 0
                )
            self.assertEqual(task["integration_finding"], "collar floats")
            self.assertIsNone(task["best"])
            report = run("report", "demo")
            self.assertEqual(report["counts"]["refined"], 0)
            self.assertEqual(report["run_views"][0]["agent"], "maker")
            with storage.connect() as db:
                db.execute("update agents set heartbeat=0 where id='maker'")
            self.assertNotIn("agent", run("report", "demo")["run_views"][0])
            return
        run("integrate", self.key, final, grades, "walk and color", lease=self.checker)
        self.assertEqual(run("report", "demo")["integrated"][0]["score"], 100)
        run(
            "verify",
            "run",
            '{"comparisons":"all","scene_color":"wide","navigation":"clear","interactions":"working","lighting":"checked"}',
        )
        run("stop", "run", "goal", "done")
        run("reset-view", self.key, "wrong field of view")
        self.assertIsNone(run("report", "demo")["cutouts"][0]["best"])

    def test_character(self):
        run("inventory", "o", "person", "maker", "fictional")
        run("start", "objects", "demo", "refine")
        self.assertFalse(run("report", "demo")["counts"]["objects"])
        self.assertFalse([t for t in run("scan", "objects") if t["kind"] == "cutout"])
        data = dict(role="barber", goal="finish a cut", interaction="return comb to tray", movement="short steps")
        profile = run("profile", "o", "maker", json.dumps(data))
        self.assertEqual(profile["disability"], "none")
        run("start", "cast", "demo", "characters")
        m = run("join", "cast", "maker", "tree")
        c = run("join", "cast", "checker", "other")
        with self.assertRaises(ValueError):
            run("patch", "characters", "o", '{"status":"verified"}')
        for i in range(5):
            task = run("claim", lease=m)[0]
            self.assertEqual(task["character_profile"], profile)
            self.assertEqual(task["likeness"], "fictional")
            self.assertEqual(task["design_note"], "Design portrait 3" if i else None)
            self.assertIn(
                "agentic_workflows/subtasks/_workflow_characters_portrait-handoff.md", task["guides"]
            )
            for guide in task["guides"]:
                self.assertTrue((Path(__file__).resolve().parents[2] / guide).is_file())
            if i:
                self.assertEqual(task["finding"], "fix neck")
            else:
                run("note", task["id"], "Design portrait 8", lease=m)
                run("note", task["id"], "Design portrait 3", lease=m)
            run("note", task["id"], "fitted landmarks", lease=m)
            model = self.asset("model" + str(i))
            with self.assertRaises(ValueError):
                run("present", "o", model, "rig", "{}", lease=m)
            views = {k: self.asset(k + str(i)) for k in VIEWS}
            run("present", "o", model, "rig", json.dumps(views), lease=m)
            self.assertFalse(run("claim", lease=m))
            check = run("claim", lease=c)[0]
            self.assertEqual(check["evidence"], views)
            self.assertEqual(check["design_note"], "Design portrait 3")
            self.assertEqual(check["guides"], task["guides"])
            self.assertNotIn("finding", check)
            grades = dict.fromkeys(CRITERIA, 100)
            if not i:
                grades["contacts"] = 60
            run("judge", "o", json.dumps(grades), "fix neck", lease=c)
        self.assertEqual(run("report", "demo")["characters"][0]["status"], "verified")
        run("verify", "cast", '{"likeness":"approved","rig":"tested","review":"good"}')
        run("stop", "cast", "goal", "motion")
        self.put("motions", id="cut", character="o", description="lift comb")
        run("start", "moves", "demo", "motion")
        animator = run("join", "moves", "animator", "work")
        self.assertEqual(run("claim", lease=animator)[0]["character_profile"], profile)
        run("profile", "o", "maker", json.dumps(dict(data, role="apprentice")))
        report = run("report", "demo")
        self.assertEqual(report["motions"][0]["status"], "stale")
        self.assertTrue(all(row["status"] == "superseded" for row in report["cast_rounds"]))

    def test_orphan(self):
        with self.assertRaises(storage.d1.Constraint), storage.connect() as db:
            db.execute("update cutouts set asset='missing'")
        self.assertEqual(run("audit")["foreign_keys"], [])
