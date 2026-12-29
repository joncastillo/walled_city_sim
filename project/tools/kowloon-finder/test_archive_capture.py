import copy
import hashlib
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

import archive_capture as archive


class Local(sqlite3.Connection):
    sandbox = True


POST = "https://www.instagram.com/p/example/"
SLIDE = POST + "?img_index=2"
ITEM = {"source": POST, "kind": "city", "numbered": 3,
        "slides": [{"number": 2, "kind": "city", "link": SLIDE}],
        "notes": [{"number": 3, "tags": ["Shop"], "years": [1989]}]}
SCAN = {"account": "gregforaday", "checked": 7, "matches": [ITEM], "unread": []}
REVIEW = {"post": POST, "number": 2, "year": 1989, "visually_checked": True,
          "observation": "A rooftop aerial above a stairwell."}
DAY = "2026-12-29"


class ArchiveTests(unittest.TestCase):
    def test_only_reviewed_frames_gain_observations(self):
        scan = copy.deepcopy(SCAN)
        scan["matches"][0]["caption"] = "private unneeded field"
        doc = archive.build(scan, [REVIEW], DAY)
        frames = doc["posts"]["example"]["frames"]
        self.assertEqual(frames["1"], {})
        self.assertEqual(frames["2"]["capture_year"], 1989)
        self.assertNotIn("capture_year", frames["3"])
        self.assertNotIn("private unneeded field", archive.encode(doc))

    def test_invalid_links_duplicates_and_unverified_evidence_fail(self):
        for bad in [dict(ITEM, source="https://other.example/p/example/"),
                    dict(ITEM, slides=[dict(ITEM["slides"][0], link=POST)]),
                    dict(ITEM, slides=ITEM["slides"] * 2), dict(ITEM, shared=True)]:
            with self.assertRaises(ValueError):
                archive.build(dict(SCAN, matches=[bad]), [REVIEW], DAY)
        for bad in [dict(REVIEW, year=1996), dict(REVIEW, visually_checked=False),
                    dict(REVIEW, number=4)]:
            with self.assertRaises(ValueError):
                archive.build(SCAN, [bad], DAY)

    def test_roundtrip_links_library_without_copying_or_modifying_photos(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(archive.storage, "HOME", Path(tmp)):
            db = sqlite3.connect(":memory:", factory=Local)
            self.addCleanup(db.close)
            db.executescript("""
                create table assets(id text primary key,path text unique,hash text,
                    version integer default 1, status text, updated text);
                create table library(id text,asset text,metadata text);
                create table archive(source text primary key,data text);
                insert into assets(id,path,hash,status) values('ready','a.jpg','old-hash','ready');
            """)
            db.execute("insert into library values('old','ready',?)", (json.dumps({"source": SLIDE}),))
            key, record, data = archive.store(db, archive.build(SCAN, [REVIEW], DAY))
            again = archive.store(db, archive.build(SCAN, [REVIEW], DAY))
            self.assertEqual((key, record, data), again)
            self.assertEqual(json.loads(record)["existing"], {"old": "old-hash"})
            self.assertEqual(db.execute("select count(*) from library").fetchone()[0], 1)
            self.assertEqual(db.execute("select count(*) from assets").fetchone()[0], 2)
            self.assertEqual(db.execute("select count(*) from archive").fetchone()[0], 1)
            digest = hashlib.sha256(data).hexdigest()
            archive.verify(db, key, record, data, {digest: data}.__getitem__)
            with self.assertRaises(ValueError):
                archive.verify(db, key, record, data, lambda _: b"bad download")


if __name__ == "__main__":
    unittest.main()
