"""Exercise a real map expansion against an in-memory database with sample source fingerprints."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parent))
import run
import inventory
from areas import store
from queue_map import expand


class AreaQueue(unittest.TestCase):
    def setUp(self):
        self.db = store.scratch()
        fingerprints = {"city-04/"+k:"one" for k in (
            "03-yamen","05-services","06-roofs","07-addresses","08-outskirts","09-streets")}
        source = patch("queue_map.reports",return_value=fingerprints)
        source.start()
        self.addCleanup(source.stop)

    def test_start_and_resume(self):
        preview = expand(self.db)
        self.assertFalse(self.db.available())
        self.assertEqual(preview["added"][0],inventory.anchor())
        self.assertEqual(len(preview["added"]),4)
        saved = expand(self.db,True)
        self.assertEqual(preview["next"],saved["next"])
        self.assertEqual(expand(self.db,True)["changed"],0)
        self.assertEqual(self.db.rows("select count(*) n from tasks")[0]["n"],4)
        self.assertTrue(all(r["stage"]=="02" for r in saved["next"]))
        with self.assertRaises(ValueError):
            expand(self.db,origin="km-12")

    def test_exterior(self):
        outer = dict(inventory.outskirts())
        field = next(k for k,r in outer.items() if r["name"]=="Football field")
        saved = expand(self.db,True,exterior=field)
        self.assertEqual(saved["added"],[field])
        self.assertEqual(expand(self.db,True,exterior=field)["changed"],0)
        self.assertEqual(expand(self.db,True)["added"][0],inventory.anchor())
        with self.assertRaises(ValueError):
            expand(self.db,exterior="yi-hok")

    def test_isolated(self):
        lots = inventory.subjects()
        self.assertTrue(all(not k.startswith("km-") for k in lots))
        self.assertTrue(all(not v.intersects(inventory.RESTRICTED) for v in lots.values()))
        self.assertTrue(all(not str(inventory.lots[k]["previous"]).startswith("trace/") for k in lots))


if __name__=="__main__":
    unittest.main()
