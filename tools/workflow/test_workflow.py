import json
import tempfile
import sqlite3
import unittest
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch
import storage
import verification
from scene import run


class Workflow(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        context = patch.multiple(
            storage, HOME=self.home, DB=self.home / "project.sqlite"
        )
        context.start()
        self.addCleanup(context.stop)
        run("init")
        run("scene", "demo")
        # Exercise the existing untyped, externally captured workflow fixtures.
        run("set", "scene", "demo", "strict_reviews", "false")

    def put(self, table, **row):
        return run("put", table, json.dumps(row))

    def asset(self, name):
        path = self.home / name
        path.write_text(name)
        return run("asset", str(path))

    def task(self, w):
        self.put("tasks", scene="demo", workflow=w, id=w, description="Check route")

    def test_pre_structure_upgrade(self):
        stages = storage.DEFAULTS["workflows"]
        self.assertEqual(stages[1:4], ["research", "layout", "cutouts"])
        previous = [
            stage
            for stage in stages
            if stage not in ("cutouts", "characters", "optimize")
        ]
        run("set", "global", "*", "workflows", json.dumps(previous))
        run("set", "scene", "demo", "workflows", '["research"]')
        run("start", "old", "demo", "research")
        with storage.connect() as db:
            db.execute("pragma user_version=5")
        run("init")
        self.assertEqual(run("settings")["workflows"], stages)
        self.assertEqual(run("settings", "demo")["workflows"], ["research"])
        with storage.connect() as db:
            saved = db.execute(
                "select config from run_settings where run='old'"
            ).fetchone()[0]
            self.assertEqual(json.loads(saved)["workflows"], ["research"])

    def test_workflow_rename(self):
        old = ["structure", "layout", "refine"]
        run("set", "global", "*", "workflows", json.dumps(old))
        run("set", "scene", "demo", "workflows", json.dumps(old[:2]))
        for name, target in zip(old, [80, 95]):
            run("set", "workflow", name, "quality_target", str(target))
            run("start", name, "demo", name)
            self.task(name)
            token = run("join", name, name, name)
            run("claim", lease=token)
            run("test", name, lease=token)
            self.put("reviews", id=name, scene="demo", workflow=name, detail=name)
        with storage.connect() as db:
            db.execute("pragma user_version=6")
        run("init")
        run("init")
        self.assertEqual(run("settings")["workflows"], ["layout", "cutouts", "refine"])
        for name, target in [("layout", 80), ("cutouts", 95)]:
            self.assertEqual(run("settings", "demo", name)["quality_target"], target)
        with storage.connect() as db:
            for table in ["runs", "tasks", "reviews", "progress"]:
                self.assertEqual(
                    [
                        r[0]
                        for r in db.execute(
                            f"select workflow from {table} order by rowid"
                        )
                    ],
                    ["layout", "cutouts"],
                )
            snapshots = db.execute("select config from run_settings").fetchall()
            self.assertEqual(len(snapshots), 4)
            for (config,) in snapshots:
                self.assertEqual(json.loads(config)["workflows"], ["layout", "cutouts"])
            self.assertEqual(
                db.execute(
                    "select count(*) from settings_history where scope='workflow' and owner='structure'"
                ).fetchone()[0],
                0,
            )
        run("finish", "layout", "done", "verified", lease=token)

    def test_stages(self):
        run("set", "scene", "demo", "quality_criteria", "[]")
        run("set", "scene", "demo", "vision_model", '""')
        for w in storage.DEFAULTS["workflows"]:
            self.task(w)
            run("start", w, "demo", w)
            lease = run("join", w, "one", "tree")
            self.assertEqual(run("claim", lease=lease)[0]["id"], w)
            run("finish", w, "done", "evidence", lease=lease)
            with self.assertRaises(ValueError):
                run("stop", w, "goal", "next")
            if w == "optimize":
                for platform in ("desktop", "mobile"):
                    run(
                        "benchmark",
                        w,
                        platform,
                        "v1",
                        "lane",
                        "test",
                        json.dumps([dict(fps=60, p50=16, p95=18, worst=25)] * 3),
                    )
            if w == "setup":
                run(
                    "answer",
                    w,
                    "user",
                    '{"location":"lane","year":1989,"accuracy":"historical","elements":[],"scope":"door","first_test":"walk"}',
                )
            run(
                "verify",
                w,
                json.dumps({k: "checked" for k in verification.CHECKS[w].split()}),
            )
            if w == "characters":
                self.put(
                    w,
                    id="person",
                    scene="demo",
                    asset=self.asset("model"),
                    rig="human",
                    status="verified",
                )
            if w == "motion":
                self.put(
                    "motions",
                    id="walk",
                    character="person",
                    asset=self.asset("walk"),
                    status="verified",
                )
            if w in ("audio", "lighting"):
                self.put(
                    w, id=w, scene="demo", asset=self.asset(w + ".bin"), status="stale"
                )
                with self.assertRaises(ValueError):
                    run("stop", w, "goal", "next")
                run("patch", w, w, '{"status":"verified"}')
            if w == "research":
                self.put(
                    "photos",
                    id="p",
                    source="archive",
                    confidence="medium",
                    historical_date="unknown",
                    acquired="2026-01-01",
                    asset=self.asset("photo"),
                    scene="demo",
                    origin="research",
                    purpose="route",
                    description="door",
                )
            if w == "cutouts":
                run(
                    "patch",
                    "photos",
                    "p",
                    '{"applicable":5,"inspected":5,"saturated":1,"notes":"clear"}',
                )
                self.put(
                    "cutouts",
                    id="crop",
                    photo="p",
                    description="door",
                    asset=self.asset("crop"),
                    box=[1, 1, 2, 2],
                )
                with self.assertRaises(ValueError):
                    run("stop", w, "goal", "next")
                run("patch", "photos", "p", '{"saturated":1}')
                self.put(
                    "objects", id="o", description="door", scene="demo", agent="one"
                )
                self.put("object_references", object="o", photo="p", cutout="crop")
            if w == "refine":
                self.put(
                    "photos",
                    id="extra",
                    asset=self.asset("other"),
                    scene="demo",
                    origin="refine",
                    target="o",
                    purpose="hinge",
                    description="other door",
                )
                check = run("join", w, "two", "other-tree")
                render = self.asset("view")
                run("submit", "crop", render, "camera", lease=lease)
                with self.assertRaises(ValueError):
                    run("score", "crop", "99", render, "good", lease=lease)
                run("score", "crop", "91", render, "matches", lease=check)
                (self.home / "alias").write_text("view")
                alias = run("asset", str(self.home / "alias"))
                with self.assertRaisesRegex(ValueError, "already submitted"):
                    run("submit", "crop", alias, "copy", lease=lease)
                counts = run("snapshot", "demo")["demo"]
                self.assertEqual(
                    (
                        counts["photos"],
                        counts["quality"],
                        counts["processed"],
                        counts["accepted"],
                    ),
                    (1, 91, 0, 0),
                )
                with self.assertRaises(ValueError):
                    run("patch", "cutouts", "crop", '{"status":"processed"}')
                for i, (grade, dry) in enumerate(
                    [(91, 1), (90, 2), (91.1, 0), (90, 1), (91.1, 2), (89, 3)]
                ):
                    candidate = self.asset("revision" + str(i))
                    if grade > 91 and not dry:
                        best = candidate
                    run("submit", "crop", candidate, "new render", lease=lease)
                    status = run(
                        "score", "crop", str(grade), candidate, "checker", lease=check
                    )
                    row = run("report", "demo")["cutouts"][0]
                    self.assertEqual(row["dry"], dry)
                    self.assertEqual(status, "processed" if dry == 3 else "open")
                self.assertEqual(row["sample"], best)
                self.assertEqual(row["checked"], 91.1)
                with self.assertRaises(ValueError):
                    run("submit", "crop", self.asset("late"), "late", lease=lease)
                run("patch", "objects", "o", '{"status":"refined"}')
                self.put(
                    "reviews",
                    id="v",
                    object="o",
                    scene="demo",
                    reviewer="two",
                    status="accepted",
                )
            if w == "refine":
                with self.assertRaisesRegex(
                    ValueError, "Verify comparisons scene_color"
                ):
                    run("stop", w, "goal", "next")
                run("verify", w, '{"comparisons":"door","scene_color":"lane matches"}')
            if w in ("research", "cutouts"):
                with self.assertRaisesRegex(ValueError, "Index missing"):
                    run("stop", w, "goal", "next")
                self.build_index()
            run("stop", w, "goal", "next")
        self.assertEqual(run("snapshot", "demo")["demo"]["accepted"], 1)
        run("set", "workflow", "refine", "quality_target", "97")
        run("start", "r2", "demo", "refine")
        run("set", "workflow", "refine", "quality_target", "80")
        data = run("report", "demo")
        self.assertEqual(data["refine_settings"]["quality_target"], 97)
        self.assertEqual(data["counts"]["refined"], 0)
        run(
            "verify",
            "r2",
            '{"comparisons":"door sample","scene_color":"paint matches wall"}',
        )
        with self.assertRaisesRegex(ValueError, "Outstanding refinement"):
            run("stop", "r2", "goal", "next")

    def test_brief(self):
        run("start", "s", "demo", "setup")
        run(
            "answer",
            "s",
            "user",
            '{"scope":"street","language":["en","zh"],"notes":"rain"}',
        )
        run("answer", "s", "open", '{"place":"which block?"}')
        run("stop", "s", "pause", "ask")
        run("start", "s2", "demo", "setup")
        run("answer", "s2", "user", '{"scope":"lane","place":"north"}')
        self.assertEqual(run("brief", "demo")["language"]["answer"], ["en", "zh"])
        self.assertEqual(run("brief", "demo")["scope"]["answer"], "lane")
        self.assertEqual(len(run("export")["setup_answers"]), 6)
        self.assertEqual(run("brief", "demo", "history")[0]["answer"], "street")
        self.assertNotIn("rain", json.dumps(run("report", "demo")))
        with self.assertRaises(ValueError):
            run("answer", "s", "user", '{"scope":"old"}')
        with self.assertRaises(ValueError):
            run("stop", "s2", "blocked", "none")

    def test_budget_handoff(self):
        self.task("audio")
        run("set", "project", "walled_city_sim", "spending_limit", "1")
        run("start", "r", "demo", "audio")
        token = run("join", "r", "one", "tree")
        run("claim", lease=token)
        run("charge", "1", "cue", lease=token)
        for op in ("claim", "heartbeat"):
            with self.assertRaises(ValueError):
                run(op, lease=token)
        run("test", "cue plays", lease=token)
        run("finish", "audio", "done", "cue saved", lease=token)
        run("stop", "r", "budget", "review")

    def test_scene_fields(self):
        run("start", "s", "demo", "setup")
        run(
            "answer",
            "s",
            "user",
            '{"place":"original wording","scope":"lane","first_test":"walk"}',
        )
        run("verify", "s", '{"agreement":"confirmed"}')
        with self.assertRaisesRegex(ValueError, "location, year, accuracy, elements"):
            run("stop", "s", "goal", "next")
        for raw in ('{"accuracy":"yes"}', '{"year":true}', '{"elements":[{}]}'):
            with self.assertRaises(ValueError):
                run("answer", "s", "user", raw)
        details = dict(
            location="Kowloon",
            year=1989,
            accuracy="mixed",
            elements=[
                dict(name="shop", basis="historical"),
                dict(name="detective", basis="fictional"),
            ],
        )
        run("answer", "s", "user", json.dumps(details))
        self.assertEqual(run("daily-web", "demo")["data"]["brief"], details)
        run("verify", "s", '{"agreement":"confirmed"}')
        self.task("setup")
        lease = run("join", "s", "a", "tree")
        run("claim", lease=lease)
        run("finish", "setup", "done", "saved", lease=lease)
        run("stop", "s", "goal", "research")
        self.assertNotIn("detective", json.dumps(run("snapshot", "demo")))

    def test_daily(self):
        self.task("layout")
        run("start", "pass", "demo", "layout")
        token = run("join", "pass", "private-agent", "tree")
        run("claim", lease=token)
        self.put(
            "photos",
            id="secret-photo",
            asset=self.asset("private.jpg"),
            scene="demo",
            origin="research",
            purpose="door",
            description="private notes",
            acquired="2026-01-01",
        )
        for _ in range(2):
            self.put("task_photos", task="layout", photo="secret-photo")
        run("finish", "layout", "blocked", "private reason", lease=token)
        run("patch", "tasks", "layout", '{"status":"open","blocker":null}')
        run("claim", lease=token)
        run("finish", "layout", "done", "door opens", lease=token)
        data = run("daily-web", "demo")["data"]
        self.assertEqual(
            [e["status"] for e in data["events"]],
            ["open", "working", "blocked", "open", "working", "done"],
        )
        self.assertEqual(data["results"][0]["detail"], "door opens")
        self.assertEqual(len(data["links"]), 1)
        self.assertEqual(data["photos"][0]["day"], "2026-01-01")
        run("scene", "other")
        self.put(
            "tasks", id="other", scene="other", workflow="layout", description="door"
        )
        with self.assertRaisesRegex(sqlite3.IntegrityError, "share a scene"):
            self.put("task_photos", task="other", photo="secret-photo")
        path = self.home / "labels.json"
        path.write_text(
            '{"tasks":{"layout":"Door"},"photos":{"secret-photo":["Street","/references/street.jpg"]}}'
        )
        exported = run("daily-public", "demo", str(path))
        self.assertEqual(len(exported["events"]), 6)
        self.assertNotRegex(
            json.dumps(exported), "private|secret|__scene|Check route|door opens"
        )
        path.write_text(
            '{"tasks":{},"photos":{"secret-photo":["Street","/.local/private.jpg"]}}'
        )
        with self.assertRaises(ValueError):
            run("daily-public", "demo", str(path))

    def test_agents(self):
        self.task("audio")
        run("set", "project", "walled_city_sim", "spending_limit", "1")
        run("start", "r", "demo", "audio")
        a, b = [run("join", "r", name, name) for name in ["a", "b"]]

        def claim(token):
            return run("claim", lease=token)

        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(map(len, pool.map(claim, [a, b]))), 1)
        self.assertTrue(run("acquire", "gpu", lease=a))
        self.assertFalse(run("acquire", "gpu", lease=b))
        self.assertTrue(run("acquire", "blender", lease=b))
        run("charge", "0.6", "cue", lease=a)
        with self.assertRaises(ValueError):
            run("charge", "0.5", "cue", lease=b)
        with storage.connect() as db:
            db.execute("update agents set heartbeat=0")
        run("recover")
        with self.assertRaises(ValueError):
            claim(a)
        new = run("join", "r", "a", "a")
        self.assertTrue(claim(new))
        self.assertTrue(run("acquire", "gpu", lease=new))
        run("set", "global", "*", "max_agents", "1")
        with self.assertRaises(ValueError):
            run("join", "r", "b", "b")
        run("stop", "r", "pause", "continue")

    def test_import_restore(self):
        run("init")
        counts = run("import")
        self.assertEqual(counts, run("import"))
        self.assertGreaterEqual(counts["cutouts"], 132)
        self.assertEqual(run("export"), run("export"))
        copy = self.home / "backup"
        run("backup", str(copy))
        restore = self.home / "restored"
        with patch.multiple(storage, DB=restore):
            run("restore", str(copy))
            run("init")
            self.assertGreaterEqual(
                run("snapshot", "lane-20261220")["lane-20261220"]["graded"], 42
            )
            with self.assertRaises(ValueError):
                run("restore", str(copy))

    def test_invalidate(self):
        src, mid, out, other = [self.asset(k) for k in ("src", "mid", "out", "other")]
        self.put("dependencies", input=src, output=mid)
        self.put("dependencies", input=mid, output=out)
        (self.home / "src").write_text("updated")
        run("asset", str(self.home / "src"))
        self.assertEqual(
            {r["id"] for r in run("export")["assets"] if r["status"] == "stale"},
            {mid, out},
        )

    def test_vectors(self):
        self.put(
            "photos",
            id="p",
            scene="demo",
            asset=self.asset("photo"),
            origin="research",
            purpose="route",
            description="door",
        )

        self.build_index(check_updates=True)

    def build_index(self, check_updates=False):
        import numpy as np

        sys.path.insert(0, str(storage.ROOT / "tools/reference-search"))
        import scene_index as idx

        def mock(items):
            return np.array([[0, 1]] * len(items), dtype=np.float32)

        with (
            patch.object(idx.encoder, "Encoder") as encoder,
            patch.object(idx.captions, "version", return_value="test"),
            patch.object(idx.captions, "embed", side_effect=mock),
        ):
            encoder.return_value.encode.side_effect = mock
            if not check_updates:
                return run("index", "demo", "build")
            self.assertEqual(run("index", "demo", "build"), {"text": 1, "image": 1})
            self.assertEqual(run("index", "demo", "build"), {"text": 0, "image": 0})
            run("patch", "photos", "p", '{"description":"open door"}')
            self.assertEqual(run("index", "demo", "build"), {"text": 1, "image": 0})
            self.assertEqual(
                run("index", "demo", "search", "door", "test")[0]["id"], "p"
            )


if __name__ == "__main__":
    unittest.main()
