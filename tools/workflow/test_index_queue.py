import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import storage
import index_worker
from scene import run


class IndexQueue(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.enterContext(
            patch.multiple(storage, HOME=self.home, SANDBOX=storage.d1.Sandbox())
        )
        run("init")
        run("scene", "demo")
        self.photo("a", "one")

    def photo(self, key, content):
        path = self.home / key
        path.write_text(content)
        aid = run("asset", str(path))
        run(
            "put",
            "photos",
            json.dumps(
                dict(
                    id=key,
                    asset=aid,
                    scene="demo",
                    origin="research",
                    purpose="route",
                    description="Door",
                )
            ),
        )

    def index(self, *args):
        return run("index", "demo", *args)

    def test_checked_caption_follows_the_photo(self):
        source = "library/city-1993/146-P2-2"
        key = "library/kowloon-views/v1/146-P2-2"
        note = dict(reviewOf=source,subject="Workshop birdcage",placement="comparison",check="Check the context")
        with storage.connect() as db:
            asset, = db.execute("select asset from photos where id='a'").fetchone()
            db.execute("insert into library values (?,?,?,?)",(source,"A press",asset,"{}"))
            db.execute("insert into library values (?,?,null,?)",(key,"Caption and supporting notes",json.dumps(note)))
        def find(word):
            return run("research","find",word)["matches"]
        for hit in (self.index("labels","birdcage"),find("birdcage")):
            self.assertEqual(len(hit),1)
            self.assertEqual(hit[0]["id"],source)
            self.assertEqual(hit[0]["asset"],asset)
            self.assertEqual(hit[0]["review"]["id"],key)
            self.assertEqual(hit[0]["review"]["placement"],"comparison")
        self.assertFalse(self.index("labels","press"))
        self.assertFalse(find("press"))
        with storage.connect() as db:
            note["type"] = "panel edge"
            db.execute("update library set metadata=? where id=?",(json.dumps(note),key))
            self.assertEqual(db.execute("select description from library where id=?",(source,)).fetchone()[0],"A press")
        self.assertFalse(self.index("labels","birdcage"))
        self.assertFalse(find("birdcage"))

    def test_selected_assets(self):
        self.photo("b", "two")
        self.photo("c", "three")
        with storage.connect() as db:
            ids = dict(db.execute("select id,asset from photos"))
        claim = self.index("vision-claim", "codex", "4", ids["b"] + "," + ids["c"])
        self.assertEqual({row["asset"] for row in claim["items"]}, {ids["b"], ids["c"]})
        with storage.connect() as db:
            cfg = index_worker.jobs.config(db, "demo")
            self.assertIsNone(index_worker.claim(db, cfg, None, {}, {"absent"}))
            _, batch = index_worker.claim(db, cfg, None, {}, {ids["b"]})
            self.assertEqual({row["asset"] for _, row in batch}, {ids["b"]})

    def test_agent(self):
        self.photo("b", "one")
        claim = self.index("vision-claim", "codex")
        self.assertEqual(len(claim["items"]), 1)
        self.assertFalse(self.index("vision-claim", "claude-code")["items"])
        digest = claim["items"][0]["digest"]
        self.index("vision-save", claim["token"], json.dumps({digest: "Red panels"}))
        data = run("report", "demo")
        self.assertEqual(data["photos"][1]["vision_description"], "Red panels")
        self.assertEqual(data["photos"][0]["description"], "Door")
        self.assertIn("Red panels", self.index("labels", "panels", None, 10, "unsorted")[0]["description"])
        self.assertEqual(self.index("status")["vision"]["ready"], 1)
        self.photo("a", "new")
        self.assertEqual(self.index("status")["vision"]["pending"], 1)
        claim = self.index("vision-claim", "claude-code")
        (self.home / "a").write_text("different")
        with self.assertRaisesRegex(ValueError, "changed"):
            self.index(
                "vision-save",
                claim["token"],
                json.dumps({claim["items"][0]["digest"]: "blue"}),
            )

    def test_recovery(self):
        cfg = run("settings", "demo")
        with storage.connect() as db:
            old, batch = index_worker.claim(db, cfg, None, {})
            self.assertIsNone(index_worker.claim(db, cfg, None, {}))
            db.execute("update index_jobs set until=0")
            db.commit()
            token, new = index_worker.claim(db, cfg, None, {})
            index_worker.complete(db, old, batch, [b"old"])
            self.assertEqual(self.index("status")["image"]["working"], 1)
            index_worker.complete(db, token, new, [b"new"])
            self.assertEqual(self.index("status")["image"]["ready"], 1)

    def test_retries(self):
        self.photo("b", "two")

        def encode(batch):
            if any(r["id"] == "a" and k[0] == "image" for k, r in batch):
                raise ValueError("invalid image")
            return [b"result"] * len(batch)

        def refresh(models, db, cfg):
            with db:
                for k in ("image", "text"):
                    db.execute(
                        "insert or replace into index_versions values(?,?,?)",
                        (k, cfg[k + "_model"], "test"),
                    )

        with (
            patch.object(index_worker.Models, "refresh", refresh),
            patch.object(index_worker.Models, "encode", side_effect=encode),
        ):
            first = self.index("drain")
            self.assertEqual(first["image"]["retrying"], 2)
            for _ in range(2):
                with storage.connect() as db:
                    db.execute("update index_jobs set until=0")
                last = self.index("drain")
            self.assertEqual(last["image"]["failed"], 1)
            self.assertEqual(last["image"]["ready"], 1)
            self.assertEqual(self.index("retry")["image"]["pending"], 1)
            self.assertEqual(last["text"]["ready"], 1)


if __name__ == "__main__":
    unittest.main()
