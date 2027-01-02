import json
import unittest

from PIL import Image

import storage
import test_workflow
from scene import run


class PhotoResearch(unittest.TestCase):
    setUp = test_workflow.Workflow.setUp

    def fixture(self):
        file = self.home / "street.png"
        Image.new("RGB", (16, 10), "blue").save(file)
        return dict(file=file.name, sha256=storage.digest(file), source="https://example.org/street",
                    creator="Photographer", license="CC BY", location="Hong Kong", caption="Awning",
                    acquired="2026-12-29", year=1987, reviewed=True, kind="period", rights="library-and-crops",
                    crops=[dict(box=[0, 1, 10, 8], caption="Steel diagonal brace")])

    def batch(self, row, mode="import"):
        path = self.home / "photos.json"
        path.write_text(json.dumps([row]))
        return run("research", mode, str(path))[0]

    def test_preview_and_repeat_import(self):
        row = self.fixture()
        self.assertEqual(self.batch(row, "preview")["photo"]["status"], "new")
        self.assertEqual(run("research", "find", "brace")["matches"], [])
        result = self.batch(row)
        self.assertEqual(result["photo"]["status"], "added")
        self.assertEqual(result["crops"][0]["status"], "added")
        self.assertEqual(self.batch(row)["crops"][0]["status"], "existing")
        self.assertEqual(run("research", "find", "diagonal brace")["matches"], [])
        hit = run("research", "period", "find", "diagonal brace")["matches"][0]
        self.assertEqual(hit["hits"], 2)
        self.assertEqual(hit["year"], 1987)
        with storage.connect() as db:
            self.assertEqual(db.execute("select count(*) from photos").fetchone()[0], 0)
            self.assertEqual(db.execute("select count(*) from library").fetchone()[0], 2)
            self.assertEqual(tuple(db.execute("select input,output from dependencies").fetchone()),
                             (result["photo"]["asset"], hit["asset"]))

    def test_reject_unverified_or_invalid(self):
        row = self.fixture()
        for change in (dict(year=1986), dict(year=1993), dict(sha256="changed"), dict(reviewed=False),
                       dict(rights="unknown"), dict(kind="generated"), dict(crops=[dict(box=[1, 2, 20, 8])])):
            with self.assertRaises(ValueError):
                self.batch(row | change)
        self.assertEqual(self.batch(row | dict(year=1992))["photo"]["status"], "added")

    def test_separate_tracks(self):
        self.batch(self.fixture())
        self.assertEqual(run("research", "site", "find", "brace")["matches"], [])
        self.assertEqual(run("research", "period", "find", "brace")["matches"][0]["kind"], "period")
        combined = run("research","period","find","Awning brace")["matches"]
        self.assertEqual(len(combined),1)
        self.assertEqual(len(combined[0]["sameView"]),1)
        for track in ("site", "period"):
            run("research", track, "request", "demo", "Brace", "How is it attached?")
        self.assertEqual(len(run("research", "pending", "demo")), 2)
        run("start", "tracks", "demo", "research")
        token = run("join", "tracks", "worker", "tree")
        for track in ("site", "period"):
            gap, = run("research", track, "pending", "demo")
            other = "site" if track == "period" else "period"
            with self.assertRaisesRegex(ValueError, "selected track"):
                run("research", other, "claim", gap["id"], lease=token)
            result = run("research", track, "claim", gap["id"], lease=token)
            self.assertEqual(result[0]["id"], gap["id"])
            run("finish", gap["id"], "done", "Checked", lease=token)

    def test_gap_claim(self):
        gap = run("research", "request", "demo", "Brace", "How is it attached?")
        self.assertEqual(gap, run("research", "request", "demo", "brace", "How is it attached?"))
        self.assertEqual(len(run("research", "pending", "demo")), 1)
        run("start", "photo-run", "demo", "research")
        token = run("join", "photo-run", "checker", "tree")
        self.assertEqual(run("claim", gap["id"], lease=token)[0]["id"], gap["id"])
        run("finish", gap["id"], "done", "Verified the brace against a dated photo", lease=token)
        self.assertEqual(run("research", "pending", "demo"), [])
