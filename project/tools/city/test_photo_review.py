"""Check source attribution without downloading or redistributing the pictures."""
import sys
import unittest
from collections import Counter

from marker_review import lots_to_check, markers
from places import BOOK, CITY, topics
from review_index import CH, validate
from view_review import classify

sys.path.insert(0,str(BOOK))
from plates import CROPS


def mock_queue():
    """Reconstruct the plate names from the public import instructions."""
    links = {p:marks for start,end,marks,_ in topics() for p in range(start,end+1)}
    queue = {}
    for line in (BOOK/"views.txt").read_text().splitlines():
        page,labels = line.split(" ",1)
        page = int(page)
        keys = []
        for i in range(len(labels.split("|"))):
            stem = f"{page:03}-P{i}" if page>1 else "001-Bg"
            count = len(CROPS.get(stem,[0]))
            keys.extend([f"{stem}-{j+1}" for j in range(count)] if count>1 else [stem])
        for title,key in zip(labels.split("|"),keys):
            queue[CITY+key] = dict(parent=CITY+key,title=title,markers=links[page],candidates=[str(i) for i in links[page]])
    for detail in ("037-P0/well","037-P0/wall-pipes","038-P2/pump-pipe","039-P0-1/hose-bundle","039-P0-1/standpipe",
                   "039-P0-2/hose-bundle","039-P0-3/standpipe","041-P0/overhead-pipes","046-P0/meter-bank",
                   "047-P0/meter-rows","047-P1/fuse-board","047-P1/meters-close"):
        queue[CITY+detail] = dict(queue[CITY+detail.split("/")[0]],title=None)
    return queue


class PhotoReview(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rows = classify(mock_queue())
        validate(rows)
        cls.by_id = {r["id"]:r for r in rows}

    def test_book_key(self):
        pins = markers()
        validate(pins)
        self.assertEqual({p["marker"] for p in pins},set(range(1,41)))
        self.assertEqual({p["marker"] for p in pins if p["evidence"]=="conflict"},{17,24,40})
        self.assertEqual(sum(p["evidence"]=="address" for p in pins),7)
        self.assertTrue(all(p["placement"]=="hold" for p in pins))
        self.assertTrue(all(p["survey"]["role"]=="number only" for p in pins if "survey" in p))
        self.assertEqual({r["lot"] for r in lots_to_check()["34"]},{"tai-chang-8","tai-chang-2a"})

    def test_coverage(self):
        rows = self.by_id.values()
        self.assertEqual(Counter(r["placement"] for r in rows),dict(hold=227,comparison=113,excluded=29))
        self.assertEqual(sum(r["corrected"] for r in rows),9)
        for r in rows:
            self.assertEqual(r["reviewOf"],CITY+r["id"])
            self.assertIn(r["parent"],r["sources"])
            self.assertIn(r["reviewOf"],r["sources"])
            self.assertTrue(r["subject"])

    def test_wrong_page_associations(self):
        r = self.by_id
        self.assertFalse(r["018-P0"]["markers"])
        self.assertFalse(r["026-P0"]["markers"])
        self.assertIn("Fuk Tak",r["026-P1"]["subject"])
        self.assertIn(CH+"tin-hau",r["139-P1"]["sources"])
        self.assertEqual(r["038-P1"]["markers"],[13])
        self.assertEqual(r["038-P2/pump-pipe"]["markers"],[30])
        self.assertNotIn("pump",r["038-P2/pump-pipe"]["subject"].lower())
        self.assertEqual(r["037-P0/wall-pipes"]["markers"],[34])
        self.assertIn("birdcage",r["146-P2-2"]["subject"].lower())
        self.assertNotIn("tank",r["199-P0"]["subject"].lower())
        self.assertIn("10 Tai Chang Street",r["180-P1"]["subject"])
        self.assertEqual(r["087-P1"]["placement"],"excluded")

    def test_unmatched_parent_stops_review(self):
        queue = mock_queue()
        queue[CITY+"038-P2/pump-pipe"]["parent"] = CITY+"038-P1"
        with self.assertRaises(ValueError):
            classify(queue)
