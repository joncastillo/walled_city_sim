import json
import unittest
import test_workflow
from scene import run
from storage import DEFAULTS


class HierarchyChecks(unittest.TestCase):
    setUp = test_workflow.Workflow.setUp
    asset = test_workflow.Workflow.asset

    def test_retain_and_skip_only_matching_view(self):
        run("hierarchy", "load", "demo", str(self.fixture()))
        def grade(name, score, checker="other"):
            return run("hierarchy", "check", "rail", "landing", "maker", checker,
                       self.asset(name), json.dumps(dict.fromkeys(DEFAULTS["quality_criteria"], score * 20)),
                       "Grip contacts the wall")
        def remaining(view):
            return [r["id"] for r in run("hierarchy", "remaining", "stairs", view)]
        with self.assertRaises(ValueError):
            grade("one", 2, "Maker")
        grade("one", 2)
        with self.assertRaises(ValueError):
            grade("one", 2)
        grade("two", 2)
        best = grade("three", 4)
        self.assertEqual(best["dry"], 0)
        grade("four", 3)
        grade("five", 4)
        self.assertIn("rail", remaining("landing"))
        end = grade("six", 4)
        self.assertEqual((end["dry"], end["sample"], end["best"]), (3, best["sample"], 80))
        self.assertNotIn("rail", remaining("landing"))
        self.assertIn("rail", remaining("street"))
        with self.assertRaises(ValueError):
            grade("seven", 4)

    def fixture(self):
        p = self.home / "nodes.json"
        p.write_text(json.dumps([
            dict(id="stairs", kind="common", name="Stairs"),
            dict(id="rail", kind="object", name="Rail", parent="stairs"),
        ]))
        return p
