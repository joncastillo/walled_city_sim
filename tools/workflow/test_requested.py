import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import storage
from scene import run


class Requested(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        context = patch.multiple(storage, HOME=Path(tmp.name), SANDBOX=storage.d1.Sandbox())
        context.start()
        self.addCleanup(context.stop)
        run("init")
        run("scene", "demo")

    def task(self, key, **more):
        run("put", "tasks", json.dumps(dict(id=key, scene="demo", workflow="feedback", description="As it was", **more)))

    def words(self, key):
        with storage.connect() as db:
            return tuple(db.execute("select description,status from tasks where id=?", (key,)).fetchone())

    def test_an_ai_is_the_system(self):
        self.task("one")
        self.task("two", requested_by="ming")
        self.assertEqual([row["record"] for row in run("requested", "system")], ["one"])
        self.assertEqual([row["record"] for row in run("requested", "ming")], ["two"])

    def test_one_persons_work_is_put_back(self):
        self.task("ours")
        self.task("theirs", requested_by="rogue")
        for words in ("Wrong", "Worse"):
            run("patch", "tasks", "ours", json.dumps(dict(description=words, requested_by="rogue")))
        run("reverse", "rogue")
        self.assertEqual(self.words("ours"), ("As it was", "open"))
        self.assertEqual(self.words("theirs")[1], "superseded")

    def test_later_work_of_others_is_kept(self):
        self.task("ours")
        run("patch", "tasks", "ours", json.dumps(dict(description="Wrong", requested_by="rogue")))
        run("patch", "tasks", "ours", json.dumps(dict(description="Right", requested_by="ming")))
        self.assertEqual(len(run("reverse", "rogue")["check by hand"]), 1)
        self.assertEqual(self.words("ours")[0], "Right")
        with self.assertRaises(ValueError):
            run("reverse", "system")


if __name__ == "__main__":
    unittest.main()
