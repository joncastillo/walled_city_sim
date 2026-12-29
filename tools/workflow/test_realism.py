import json
import unittest
import test_workflow
import test_discovery
from scene import run
from storage import DEFAULTS


class Realism(unittest.TestCase):
    setUp = test_workflow.Workflow.setUp
    put = test_workflow.Workflow.put
    asset = test_workflow.Workflow.asset
    crop = test_discovery.Discovery.crop
    key = "front-crop"

    def start(self, name="run"):
        run("set", "scene", "demo", "require_target", "true")
        run("start", name, "demo", "refine")
        self.maker = run("join", name, "maker", "tree")
        self.checker = run("join", name, "checker", "other")

    def check(self, render, number, weak=None):
        task = run("claim", lease=self.checker)[0]
        self.assertEqual(task["phase"], "check")
        self.assertIsNone(task["best"])
        grades = dict.fromkeys(task["quality_criteria"], number * 20)
        if weak is not None:
            grades["construction"] = weak * 20
        return run(
            "score",
            self.key,
            json.dumps(grades),
            render,
            "hinge shape",
            lease=self.checker,
        )

    def plateau(self, number=4, weak=None):
        for i in range(4):
            t = run("claim", lease=self.maker)[0]
            self.assertEqual(t["phase"], "render")
            render = self.asset("render" + str(i))
            run("submit", self.key, render, "fixed", lease=self.maker)
            self.check(render, number, weak)

    def trial(self, strategy, evidence, render):
        run(
            "escalate",
            self.key,
            strategy,
            evidence,
            render,
            "Round the hinge profile",
            lease=self.maker,
        )

    def test_scene_color(self):
        self.crop()
        self.start()
        self.plateau(5)
        with self.assertRaises(ValueError):
            run("verify", "run", '{"comparisons":"door"}')
        run("verify", "run", '{"comparisons":"door","scene_color":"lane"}')
        evidence = self.asset("wide")
        defect = ("color-defect", self.key, evidence, "paint has a blue cast")
        with self.assertRaises(ValueError):
            run(*defect, lease=self.maker)
        self.assertEqual(run(*defect, lease=self.checker), "open")
        data = run("report", "demo")
        self.assertEqual(data["objects"][0]["status"], "draft")
        self.assertEqual(data["color_findings"][0]["best"], 100)
        self.assertEqual(len(data["scores"]), 4)
        import storage

        with storage.connect() as db:
            self.assertFalse(db.execute("select * from verification").fetchall())
        task = run("claim", lease=self.maker)[0]
        self.assertEqual(task["color_finding"]["evidence"], evidence)
        self.assertEqual(task["tries"], 4)
        self.assertIsNone(task["best"])
        render = self.asset("corrected")
        run("submit", self.key, render, "neutral paint", lease=self.maker)
        task = run("claim", lease=self.checker)[0]
        grades = dict.fromkeys(task["quality_criteria"], 100)
        self.assertIn("color", grades)
        self.assertIn("consistency", grades)
        grades["consistency"] = 60
        run("score", self.key, json.dumps(grades), render, "cast", lease=self.checker)
        for i in range(3):
            run("claim", lease=self.maker)
            other = self.asset("revision" + str(i))
            run("submit", self.key, other, "paint", lease=self.maker)
            self.check(other, 4)
        self.assertEqual(run("claim", lease=self.maker)[0]["weakest"], "consistency")

    def test_improvement(self):
        self.crop()
        self.start()
        self.plateau()
        task = run("claim", lease=self.maker)[0]
        self.assertEqual(
            (task["phase"], task["best"], task["remaining"]), ("diagnose", 80, 2)
        )
        self.assertEqual(task["finding"], "hinge shape")
        with self.assertRaises(ValueError):
            run("patch", "cutouts", self.key, '{"status":"open"}')
        render = self.asset("new")
        evidence = self.asset("hinge")
        with self.assertRaises(ValueError):
            self.trial("geometry", render, render)
        with self.assertRaises(ValueError):
            self.trial("reference", evidence, render)
        self.put(
            "photos",
            id="extra",
            asset=evidence,
            scene="demo",
            origin="refine",
            target="o",
            purpose="hinge",
            description="profile",
        )
        self.trial("reference", evidence, render)
        self.assertEqual(self.check(render, 5), "open")
        row = run("report", "demo")["cutouts"][0]
        self.assertEqual(
            (row["dry"], row["tries"], row["best"], row["escalations"]), (0, 5, 100, 1)
        )
        for i in range(3):
            run("claim", lease=self.maker)
            rival = self.asset("rival" + str(i))
            run("submit", self.key, rival, "fixed", lease=self.maker)
            self.check(rival, 4)
        data = run("report", "demo")
        self.assertEqual(data["objects"][0]["status"], "refined")
        self.assertEqual(data["escalations"][0]["result"], 100)
        self.assertEqual(data["counts"]["photos"], 1)
        self.assertFalse(run("scan", "run"))

    def test_cap_and_resume(self):
        self.crop()
        self.start()
        self.plateau(5, 3)
        task = run("claim", lease=self.maker)[0]
        self.assertGreater(task["best"], 90)
        self.assertEqual(task["grades"]["construction"], 60)
        self.assertEqual(task["weakest"], "construction")
        self.assertEqual(task["strategies"][:2], ["geometry", "blender"])
        with self.assertRaises(ValueError):
            run("patch", "cutouts", self.key, '{"sample":null}')
        with self.assertRaises(ValueError):
            run("patch", "objects", "o", '{"status":"refined"}')
        self.assertEqual(run("snapshot", "demo")["demo"]["refined"], 0)
        evidence = self.asset("side")
        first = self.asset("trial")
        self.trial("geometry", evidence, first)
        self.check(first, 4)
        run("stop", "run", "pause", "try a new method")
        self.start("resume")
        next_task = run("claim", lease=self.maker)[0]
        self.assertEqual(next_task["remaining"], 1)
        self.assertNotIn("geometry", next_task["strategies"])
        second = self.asset("other")
        with self.assertRaises(ValueError):
            self.trial("materials", evidence, second)
        with self.assertRaises(ValueError):
            self.trial("geometry", self.asset("test"), second)
        self.trial("blender", self.asset("master"), second)
        self.check(second, 4)
        self.assertIn("limit", run("scan", "resume")[0]["blocker"])
        self.assertFalse(run("claim", lease=self.maker))
        data = run("report", "demo")
        self.assertEqual(data["cutouts"][0]["sample"], task["sample"])
        self.assertEqual(data["objects"][0]["tries"], 6)
        self.assertEqual(data["objects"][0]["status"], "draft")
        self.assertEqual(len(data["escalations"]), 2)
        run("stop", "resume", "blocked", "get new evidence")

    def test_retry_cap_and_grades(self):
        self.crop()
        run("set", "scene", "demo", "retry_limit", "4")
        self.start()
        run("set", "scene", "demo", "quality_criteria", "[]")
        render = self.asset("first")
        run("submit", self.key, render, "fixed", lease=self.maker)
        for value in [
            "99",
            '{"scale":5}',
            json.dumps(dict.fromkeys(DEFAULTS["quality_criteria"], 101)),
        ]:
            with self.assertRaises(ValueError):
                run("score", self.key, value, render, "shape", lease=self.checker)
        self.check(render, 4)
        for i in range(3):
            rival = self.asset(str(i))
            run("submit", self.key, rival, "fixed", lease=self.maker)
            self.check(rival, 4)
        self.assertIn("Retry limit", run("scan", "run")[0]["blocker"])


if __name__ == "__main__":
    unittest.main()
