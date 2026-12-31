import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import index_worker
import picture_text
import storage
import vectors
from scene import run


class PictureText(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.enterContext(
            patch.multiple(storage, HOME=self.home, SANDBOX=storage.d1.Sandbox())
        )
        run("init")
        run("scene", "test")
        self.photo = self.home / "map.png"
        self.photo.write_bytes(b"first")
        self.asset = run("asset", str(self.photo))
        run("put", "photos", json.dumps(dict(
            id="map", asset=self.asset, scene="test", origin="research",
            purpose="layout", description="Map of the streets",
        )))

    def index(self, *args):
        return run("index", "test", *args)

    def scan(self):
        claim = self.index("vision-claim", "codex")
        digest = claim["items"][0]["digest"]
        self.index("vision-save", claim["token"], json.dumps({digest: "Drawing in red"}))
        with storage.connect() as db:
            config = index_worker.jobs.config(db, "test")
            token, queue = index_worker.claim(db, config, None, {})
            self.assertEqual(queue[0][0][0], "image")
            index_worker.complete(db, token, queue, [b"vector"])
            token, queue = index_worker.claim(db, config, None, {})
            self.assertEqual(queue[0][0][0], "ocr")
            scan = {"size": [800, 900], "regions": [
                [[10,10,150,40], "Wrong Outhouse", .92],
                [[70,300,240,340], "Tai Chang Street", .86],
                [[70,345,120,385], "Low certainty", .48],
            ]}
            index_worker.complete(db, token, queue, [picture_text.pack(scan)])
        return digest

    def test_text_and_region_vectors(self):
        digest = self.scan()
        self.assertEqual(self.index("status")["ocr"]["ready"], 1)
        note = dict(digest=digest, readings=[dict(box=[8,8,160,50], text="The school was here")])
        for _ in range(2):
            self.assertEqual(self.index("read-text", self.asset, json.dumps(note)), 1)
        row = self.index("read-text", self.asset)
        self.assertEqual(row["readings"], note["readings"])
        self.assertEqual(len(row["scan"]["regions"]), 3)
        with storage.connect() as db:
            cfg = index_worker.jobs.config(db, "test")
            rows = list(vectors.entries(db, cfg))
            self.assertEqual(len(rows), 2)
            self.assertIn("Drawing in red", rows[0]["description"])
            self.assertIn("Tai Chang Street", rows[0]["description"])
            self.assertNotIn("Low certainty", rows[0]["description"])
            self.assertNotIn("Wrong Outhouse", rows[0]["description"])
            self.assertIsNone(rows[1]["image"])
            self.assertEqual(rows[1]["description"], "The school was here")
            token, queue = index_worker.claim(db, cfg, None, {}, {self.asset})
            self.assertEqual({k[1] for k,_ in queue}, {r["text"] for r in rows})
            index_worker.complete(db, token, queue, [b"text-vector"] * len(queue))
        self.assertEqual(self.index("status")["text"]["ready"], 2)
        self.assertEqual(len(self.index("labels", "school", None, 10, "unsorted")), 1)
        photo = run("report", "test")["photos"][0]
        self.assertIn("school", photo["picture_text"])
        self.assertEqual(photo["vision_description"], "Drawing in red")

    def test_changed_digest_and_bounds(self):
        digest = self.scan()
        note = dict(digest=digest, readings=[dict(box=[0,0,801,51], text="Outside")])
        with self.assertRaisesRegex(ValueError, "rectangle"):
            self.index("read-text", self.asset, json.dumps(note))
        self.photo.write_bytes(b"replacement")
        run("asset", str(self.photo))
        with self.assertRaisesRegex(ValueError, "changed"):
            self.index("read-text", self.asset, json.dumps(note))
        self.assertEqual(self.index("status")["ocr"]["pending"], 1)
        current = self.index("read-text", self.asset)
        self.assertEqual(current["readings"], [])
        self.assertIsNone(current["scan"])

    def test_build_reads_fine_print_and_stores_it(self):
        import sys
        import numpy as np
        sys.path.insert(0, str(storage.ROOT / "tools/reference-search"))
        import scene_index as idx

        # A word present only in the last tile, once upright and scaled to 1500 px.
        from PIL import Image

        Image.new("RGB", (1850, 950)).save(self.photo)
        self.asset = run("asset", str(self.photo))
        def read(_):
            if read.calls == 3:
                return [([[150,150],[300,150],[300,300],[150,300]], "Longjin", .94)], 0
            read.calls += 1
            return [], 0
        read.calls = 0
        seen = []
        def embed(strings):
            seen.extend(strings)
            return np.ones((len(strings), 2), dtype=np.float32)
        with (
            patch.object(picture_text, "scanner", return_value=read),
            patch.object(idx.encoder, "Encoder") as encoder,
            patch.object(idx.captions, "version", return_value="test"),
            patch.object(idx.captions, "embed", side_effect=embed),
        ):
            encoder.return_value.encode.return_value = np.ones((1,2), dtype=np.float32)
            self.assertEqual(self.index("build")["ocr"]["ready"], 1)
        self.assertIn("Longjin", seen[0])
        result = self.index("read-text", self.asset)
        self.assertTrue(any(r[0] == [986,96,1082,192] for r in result["scan"]["regions"]))

    def test_no_words_and_tile_bounds(self):
        self.assertEqual(picture_text.reading_text(None, []), [])
        self.assertIn("No reliable", picture_text.reading_text({"regions":[]}, [])[0])
        for size in [(81,55),(3110,256),(1024,2800),(2112,1440)]:
            full,*tiles = picture_text.patches(size)
            self.assertEqual(full, (0,0,*size))
            if max(size) > 1152:
                self.assertEqual(tiles[-1][2:], size)
                self.assertTrue(all(p[0] < p[2] and p[1] < p[3] for p in tiles))


if __name__ == "__main__":
    unittest.main()
