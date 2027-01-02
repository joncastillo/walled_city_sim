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
from changes import changes, compare, fingerprint


class ReviewRun(unittest.TestCase):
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
