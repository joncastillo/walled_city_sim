import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("local_route_pilot",Path(__file__).with_name("run.py"))
pilot = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pilot)
LABELS = {"roof":"Roofs","road":"Roads"}
CASES = [{"text":"An aerial","label":"roof","private":"Secret key"},{"text":"A bus","label":"road"}]


class Pilot(unittest.TestCase):
    def test_holds_and_mismatches_do_not_pass(self):
        rows = pilot.score(LABELS,CASES,{"r0":"hold","r1":"roof"})
        self.assertEqual(pilot.summary(rows),dict(total=2,wrong=1,held=1,correct=0,outcome="keep current workflow"))
        self.assertEqual(pilot.summary([])["outcome"],"keep current workflow")
        with self.assertRaises(ValueError):
            pilot.score(LABELS,CASES,{"r0":"roof"})
        with self.assertRaises(ValueError):
            pilot.score(LABELS,CASES,{"r0":"road","r1":"invented"})

    def test_hidden_answers(self):
        payload = pilot.prompt("qwen3:4b",LABELS,CASES)
        self.assertNotIn("Secret key",str(payload))
        self.assertNotIn("roof",payload["messages"][1]["content"])
        self.assertEqual(pilot.summary(pilot.score(LABELS,CASES,{"r0":"roof","r1":"road"}))["outcome"],"review pilot")

    def test_require_distinct_examples_covering_every_label(self):
        for rows in [CASES[:1],CASES+CASES]:
            with self.assertRaises(ValueError):
                pilot.prepare(dict(labels=LABELS,cases=rows))
