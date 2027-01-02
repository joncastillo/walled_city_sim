"""Check the self-hosted scene database through the client the scene tools use."""
import gzip
import hashlib
import sqlite3
from contextlib import closing
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE / "database")]
import service
import d1
import server
import local_backup
import offsite


class DatabaseTest(unittest.TestCase):
    def setUp(self):
        self.folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.path = self.folder / "scenes.sqlite"
        self.env = dict(SCENE_DB_USER="scene", SCENE_DB_PASSWORD="right")
        self.enterContext(patch.dict("os.environ", self.env))
        self.enterContext(patch.object(server.Handler, "log_message", lambda *_: None))
        self.server = server.serve(str(self.path), "127.0.0.1", 0)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        url = f"http://127.0.0.1:{self.server.server_address[1]}"
        self.enterContext(patch.dict("os.environ", SCENE_DB_URL=url))
        service.query(d1.SCHEMA + "INSERT INTO scene_revision VALUES(1,0)")
        self.enterContext(patch.object(d1, "current", None))
        self.addCleanup(d1.stop)

    def test_password(self):
        for bad in (dict(SCENE_DB_PASSWORD="wrong"), dict(SCENE_DB_USER="other")):
            with patch.dict("os.environ", bad), self.assertRaisesRegex(ValueError, "401"):
                service.query("SELECT 1")

    def test_preview_restart_reloads_same_revision(self):
        for _ in range(2):
            with d1.Connection() as db:
                self.assertEqual(db.execute("SELECT revision FROM scene_revision").fetchone()[0], 0)
            child = d1.process
            d1.stop()
            self.assertTrue(child.stdin.closed and child.stdout.closed)
            self.assertEqual(child.returncode, 0)

    def test_named_map(self):
        folder = self.folder/"maps"
        folder.mkdir()
        server.execute(folder/"study.sqlite","create table work(id); insert into work values(1)")
        service.query("create table work(id); insert into work values(2)")
        sql = "select id from work"
        self.assertEqual(service.query(sql,map_name="study")[0]["rows"],[[1]])
        self.assertEqual(service.query(sql)[0]["rows"],[[2]])
        for name in ("other","../study","", "Study","study/raw"):
            with self.assertRaises(ValueError):
                service.query(sql,map_name=name)
        self.assertFalse((folder/"other.sqlite").exists())
        with patch.dict("os.environ",SCENE_DB_PASSWORD="wrong"), self.assertRaisesRegex(ValueError,"401"):
            service.query(sql,map_name="study")

    def test_snapshot_roundtrip(self):
        folder = self.folder/"maps"
        folder.mkdir()
        service.query("insert into projects values('project'); insert into scenes values('lane','project')")
        server.execute(folder/"study.sqlite","create table work(id); insert into work values(71)")
        (self.folder/"required-maps.txt").write_text("study\n")
        server.backup(self.path,self.folder)
        archive, = self.folder.glob("scenes-*.sqlite.gz")
        records = gzip.decompress(archive.read_bytes())
        saved = self.folder/"archive.sqlite"
        saved.write_bytes(records)
        self.assertEqual(local_backup.check_records(records), ["study"])
        target = self.folder/"unpacked"
        with patch.object(sys, "argv", ["local_backup.py", "restore", str(target), "--records", str(archive)]):
            local_backup.main()
        with closing(sqlite3.connect(target/"data/scenes.sqlite")) as db:
            self.assertEqual(db.execute("select id from scenes").fetchone(), ("lane",))
            self.assertFalse(db.execute("select name from sqlite_master where name='map_snapshots'").fetchone())
        self.assertEqual((target/"data/required-maps.txt").read_text(), "study\n")
        server.snapshot(target/"data/scenes.sqlite", self.folder/"next.sqlite")
        self.assertEqual(local_backup.checked_maps(self.folder/"next.sqlite"), ["study"])
        out = self.folder/"restored"
        local_backup.restore_maps(saved,out)
        with closing(sqlite3.connect(out/"study.sqlite")) as db:
            self.assertEqual(db.execute("select id from work").fetchone()[0],71)
        with self.assertRaises(FileExistsError):
            local_backup.restore_maps(saved,out)
        self.assertEqual(service.query("select name from sqlite_master where name='map_snapshots'")[0]["rows"],[])
        server.execute(saved,"update map_snapshots set digest='damaged'")
        with self.assertRaises(ValueError):
            local_backup.restore_maps(saved,self.folder/"bad")

    def test_incomplete_daily_keeps_the_last_good_copy(self):
        service.query("insert into projects values('project'); insert into scenes values('lane','project')")
        old = self.folder / "scenes-19991231.sqlite.gz"
        old.write_bytes(b"earlier")
        (self.folder / "required-maps.txt").write_text("study\n")
        with self.assertRaisesRegex(ValueError, "Missing required map"):
            server.backup(self.path, self.folder, keep=1)
        self.assertEqual(list(self.folder.glob("scenes-*.sqlite.gz")), [old])
        (self.folder / "maps").mkdir()
        (self.folder / "maps/study.sqlite").touch()
        with self.assertRaisesRegex(ValueError, "Map integrity"):
            server.backup(self.path, self.folder, keep=1)
        server.execute(self.folder / "maps/study.sqlite", "create table houses(id)")
        server.backup(self.path, self.folder, keep=1)
        self.assertFalse(old.exists())
        self.assertEqual(len(list(self.folder.glob("scenes-*.sqlite.gz"))), 1)

    def test_offsite_fallback_handles_both_formats_and_preserves_newer_records(self):
        state = {"db": {}}
        name = "scenes-20261206.sqlite"
        (self.folder / name).write_bytes(b"old")
        (self.folder / "data").mkdir()
        self.enterContext(patch.object(offsite, "ROOT", self.folder))
        self.enterContext(patch.object(offsite, "COPIES", self.folder))
        self.enterContext(patch.object(offsite, "records", return_value=False))
        listed = self.enterContext(patch.object(offsite, "listed", return_value=[]))
        upload = self.enterContext(patch.object(offsite, "call"))
        offsite.send_records(state, [])
        self.assertEqual(gzip.decompress(upload.call_args.args[2]), b"old")
        newer = "scenes-20261207.sqlite.gz"
        (self.folder / newer).write_bytes(gzip.compress(b"with maps"))
        (self.folder / "scenes-20261208.sqlite.partial").touch()
        listed.return_value = ["db/" + newer]
        offsite.send_records(state, [])
        self.assertEqual(upload.call_count, 1)
        listed.return_value = []
        offsite.send_records(state, [])
        self.assertEqual(gzip.decompress(upload.call_args.args[2]), b"with maps")
        offsite.send_records(state, [])
        self.assertEqual(upload.call_count, 2)

    def test_second_login(self):
        first = self.server.credentials
        with patch.dict("os.environ", SCENE_DB_SECOND_USER="person", SCENE_DB_SECOND_PASSWORD="other"):
            extra = server.serve(str(self.path), "127.0.0.1", 0)
        self.addCleanup(extra.server_close)
        self.assertEqual(extra.credentials[:1], first)
        self.server.credentials = extra.credentials
        self.assertEqual(service.query("SELECT 1")[0]["rows"], [[1]])
        with patch.dict("os.environ", SCENE_DB_USER="person", SCENE_DB_PASSWORD="other"):
            self.assertEqual(service.query("SELECT 1")[0]["rows"], [[1]])
        with patch.dict("os.environ", SCENE_DB_USER="person"), self.assertRaisesRegex(ValueError, "401"):
            service.query("SELECT 1")

    def test_plain_http_stays_private(self):
        for url in ("http://example.com", "http://8.8.8.8:8787"):
            with patch.dict("os.environ", SCENE_DB_URL=url), self.assertRaisesRegex(ValueError, "https"):
                service.query("SELECT 1")

        self.assertTrue(service.private("100.101.102.103"))
        self.assertFalse(service.private("100.1.2.3"))

    def test_conflict_rolls_back(self):
        first, second = d1.Connection(), d1.Connection()
        with first:
            first.execute("insert into projects values(?)", ("a;'b",))
        self.assertEqual(service.query("SELECT id FROM projects")[0]["rows"], [["a;'b"]])
        second.revision, second.pending = 0, [("insert into projects values(?)", ("stale",))]
        with self.assertRaises(d1.Conflict):
            second.publish()
        rows = service.query("SELECT count(*) FROM projects;SELECT revision FROM scene_revision")
        self.assertEqual([r["rows"] for r in rows], [[[1]], [[1]]])

    def test_requests_stay_in_the_database(self):
        other = self.folder / "other.sqlite"
        with self.assertRaisesRegex(ValueError, "not authorized"):
            service.query(f"ATTACH '{other.as_posix()}' AS other")
        self.assertFalse(other.exists())

    def test_files(self):
        source = self.folder / "door.bin"
        source.write_bytes(bytes(range(256)) * 5000)
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        service.upload(source, digest)
        service.upload(source, digest)
        self.assertEqual(service.download(digest), source.read_bytes())
        with self.assertRaisesRegex(ValueError, "does not match"):
            service.request("/files/" + "0" * 64, b"other", "PUT")
        with self.assertRaisesRegex(ValueError, "404"):
            service.download("0" * 64)
        for path in ("/files/../scenes.sqlite", "/scenes.sqlite"):
            with self.assertRaisesRegex(ValueError, "404"):
                service.request(path)
        with patch.dict("os.environ", SCENE_DB_PASSWORD="wrong"), self.assertRaisesRegex(ValueError, "401"):
            service.download(digest)
        self.assertEqual([p.name for p in self.server.files.iterdir()], [digest])
        server.mirror(self.server.files, self.folder)
        self.assertTrue((self.folder / "files" / digest).exists())

    def test_review_page(self):
        page = self.server.review
        page.mkdir()
        (page / "detail.html").write_text("review")
        self.assertEqual(service.request("/"), b"review")
        for path in ("/review/missing.html", "/review/../scenes.sqlite", "/review/%2e%2e/scenes.sqlite"):
            with self.assertRaisesRegex(ValueError, "404"):
                service.request(path)
        with patch.dict("os.environ", SCENE_DB_PASSWORD="wrong"), self.assertRaisesRegex(ValueError, "401"):
            service.request("/review/detail.html")
        plain = service.Request
        with patch.object(service, "Request", lambda url, body, headers, **kw:
                          plain(url, body, headers | {"Origin": "http://example.com"}, **kw)):
            with self.assertRaisesRegex(ValueError, "403"):
                service.query("SELECT 1")

    def test_public_page_is_view_only(self):
        page = self.server.review
        page.mkdir()
        (page / "detail.html").write_text("review")
        digest = hashlib.sha256(b"private").hexdigest()
        service.request("/files/" + digest, b"private", "PUT")
        public = server.serve(str(self.path), "127.0.0.1", 0, server.PublicHandler)
        threading.Thread(target=public.serve_forever, daemon=True).start()
        self.addCleanup(public.server_close)
        self.addCleanup(public.shutdown)
        self.addCleanup(server.PublicHandler.failures.clear)
        with patch.dict("os.environ", SCENE_DB_URL=f"http://127.0.0.1:{public.server_address[1]}"):
            self.assertEqual(service.request("/"), b"review")
            for call, code in ((lambda: service.query("SELECT 1"), "405"),
                               (lambda: service.request("/files/" + digest), "404"),
                               (lambda: service.request("/files/" + digest, b"private", "PUT"), "405"),
                               (lambda: service.nearest("image", [1.0], 1), "405"),
                               (lambda: service.request("/review/../scenes.sqlite"), "404")):
                with self.assertRaisesRegex(ValueError, code):
                    call()
            with patch.dict("os.environ", SCENE_DB_PASSWORD="wrong"):
                for code in ["401"] * 10 + ["429"]:
                    with self.assertRaisesRegex(ValueError, code):
                        service.request("/")
            with self.assertRaisesRegex(ValueError, "429"):
                service.request("/")

    def test_worker_patches(self):
        """A rented worker can add patch files through the public address with its own key and can read nothing."""
        from urllib.error import HTTPError
        from urllib.request import Request, urlopen
        with patch.dict("os.environ", SCENE_WORKER_KEY="worker-key"):
            public = server.serve(str(self.path), "127.0.0.1", 0, server.PublicHandler)
            home = server.serve(str(self.path), "127.0.0.1", 0)
        for one in (public, home):
            threading.Thread(target=one.serve_forever, daemon=True).start()
            self.addCleanup(one.server_close)
            self.addCleanup(one.shutdown)
        self.addCleanup(server.PublicHandler.failures.clear)
        out = f"http://127.0.0.1:{public.server_address[1]}"

        def send(path, key="worker-key", data=b"bundle", method="PUT"):
            try:
                return urlopen(Request(out + path, data, {"Authorization": "Bearer " + key}, method=method)).status
            except HTTPError as error:
                return error.code

        self.assertEqual(send("/worker-patches/67849224/20261225-160000.bundle"), 200)
        self.assertEqual((home.patches / "67849224" / "20261225-160000.bundle").read_bytes(), b"bundle")
        self.assertEqual(send("/worker-patches/67849224/20261225-160000.bundle", "wrong"), 401)
        self.assertEqual(send("/worker-patches/67849224/../../scenes.sqlite"), 404)
        self.assertEqual(send("/worker-patches/67849224/notes.txt"), 404)
        self.assertEqual(send("/files/" + hashlib.sha256(b"bundle").hexdigest()), 405)
        self.assertEqual(send("/worker-patches", method="GET", data=b""), 401)
        # Only the newest few of each kind stay.
        for minute in range(10, 14 + server.PATCHES_KEPT):
            send(f"/worker-patches/67849224/20261225-16{minute}00.bundle")
        self.assertEqual(len(list((home.patches / "67849224").iterdir())), server.PATCHES_KEPT)
        # The home address lists and serves them with the scene login; the public one does not.
        with patch.dict("os.environ", SCENE_DB_URL=f"http://127.0.0.1:{home.server_address[1]}"):
            self.assertEqual(service.request("/worker-patches/67849224/20261225-162000.bundle"), b"bundle")
        with patch.dict("os.environ", SCENE_DB_URL=out), self.assertRaisesRegex(ValueError, "404"):
            service.request("/worker-patches/67849224/20261225-162000.bundle")
        # Without a key on the server nobody can send.
        self.assertEqual(self.server.worker_key, None)

    def test_vectors(self):
        digest = "ab" * 32
        calls = []

        def qdrant(method, path, body=None):
            calls.append((method, path, body))
            return [{"payload": {"digest": digest}, "score": .5}] if path.endswith("/search") else [{"vector": [.6, .8]}] if method == "POST" else {}

        with patch.object(server, "qdrant", qdrant):
            service.upsert("image", [(digest, [1.0, 0.0])])
            self.assertEqual(service.nearest("image", [1.0, 0.0], 5), {digest: .5})
            self.assertEqual(service.vector("image", digest), [.6, .8])
        self.assertEqual(calls[1][2]["points"][0]["payload"], {"digest": digest})
        with self.assertRaisesRegex(ValueError, "404"):
            service.nearest("other", [1.0], 5)

    def test_backup(self):
        service.query("insert into projects values('project'); insert into scenes values('lane','project')")
        server.backup(self.path, self.folder)
        archive, = self.folder.glob("scenes-*.sqlite.gz")
        copy = self.folder / "archive.sqlite"
        copy.write_bytes(gzip.decompress(archive.read_bytes()))
        with server.closing(server.sqlite3.connect(copy)) as db:
            self.assertEqual(db.execute("select revision from scene_revision").fetchone(), (0,))


if __name__ == "__main__":
    unittest.main()
