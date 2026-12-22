"""Offline capture checks. No Chrome, server, game or project database."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image
import study
from study import storage


class Study(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        for ctx in (
            patch.multiple(storage, HOME=root, SANDBOX=storage.d1.Sandbox()),
            patch.object(study, "CACHE", root / "cache"),
        ):
            ctx.start()
            self.addCleanup(ctx.stop)
        self.db = storage.connect()
        self.addCleanup(self.db.close)
        storage.init(self.db)
        self.ref = root / "references/door.png"
        Image.new("RGB", (100, 100), "red").save(self.ref)
        aid = storage.asset(self.db, self.ref)
        self.db.execute("insert into projects values('project')")
        self.db.execute("insert into scenes values('scene','project')")
        self.db.execute(
            """insert into photos(id,scene,asset,origin,purpose,description)
            values('front','scene',?,'research','layout','doors')""",
            (aid,),
        )
        self.pose = dict(
            position=[1, 2, 3],
            target=[0, 1, 0],
            fov=60,
            size=[200, 100],
            box="reference",
        )
        for key in ("a", "b"):
            self.db.execute(
                """insert into cutouts(id,photo,asset,description,box)
                 values(?,'front',?,'door','[0,0,0.5,1]')""",
                (key, aid),
            )
            study.save_view(self.db, key, self.pose)
        study.save_view(self.db, "b", dict(self.pose, box=[0.5, 0, 0.5, 1]))
        self.db.commit()

    @staticmethod
    def draw(requests):
        for item in requests:
            frame = Image.new("RGB", (200, 100), "blue")
            frame.paste("green", (100, 0, 200, 100))
            frame.save(item["file"])

    def test_photo_and_low(self):
        self.assertEqual(study.photo_keys(self.db, "front"), ["a", "b"])
        path = storage.HOME / "low.png"
        Image.new("RGB", (150, 75)).save(path)
        self.assertTrue(study.validate(path, dict(self.pose, tier="low")))
        self.assertFalse(study.validate(path, dict(self.pose, tier="high")))

    def test_batch(self):
        with patch.object(study, "render", side_effect=self.draw) as draw:
            result = study.capture(self.db, ["a", "b", "a"], 64)
            self.assertEqual(len(draw.call_args.args[0]), 1)
            left, right = result["results"]
            self.assertNotEqual(left["render"], right["render"])
            with Image.open(left["pair"]) as pair:
                self.assertEqual(pair.size, (132, 64))
                self.assertEqual(pair.getpixel((1, 1)), (255, 0, 0))
                self.assertEqual(pair.getpixel((70, 1)), (0, 0, 255))
            with patch.object(study, "pair", side_effect=AssertionError("re-encoded")):
                hit = study.capture(self.db, ["a", "b"], 64)
            self.assertEqual(hit["reused"], 1)
            self.assertEqual(hit["results"], result["results"])
            self.assertEqual(study.capture(self.db, ["a"], 128)["rendered"], 0)
            self.assertEqual(draw.call_count, 1)
            study.save_view(self.db, "a", dict(self.pose, fov=70))
            self.assertEqual(study.capture(self.db, ["a", "b"])["rendered"], 1)
            with patch.object(study, "revision", return_value="updated"):
                self.assertEqual(study.capture(self.db, ["a", "b"])["rendered"], 2)
                self.assertEqual(
                    study.capture(self.db, ["a"], refresh=True)["rendered"], 1
                )

    def test_reject_bad_inputs(self):
        for change in [
            dict(box=[0.9, 0, 0.2, 1]),
            dict(fov=180),
            dict(target=self.pose["position"]),
        ]:
            with self.assertRaises(ValueError):
                study.save_view(self.db, "a", self.pose | change)
        self.ref.write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, "Reference changed"):
            study.capture(self.db, ["a"])

    def test_interrupted_batch(self):
        with (
            patch.object(study, "revision", side_effect=["before", "after"]),
            patch.object(study, "render", side_effect=self.draw),
        ):
            with self.assertRaisesRegex(ValueError, "changed during"):
                study.capture(self.db, ["a"])
        self.assertFalse(list(study.CACHE.iterdir()))


if __name__ == "__main__":
    unittest.main()
