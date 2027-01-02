"""Check that local backups and their patches restore exactly what was there."""
import contextlib
import hashlib
import io
import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "database"))
import local_backup


class Fake:
    """Stands in for the TX2."""

    def __init__(self, folder):
        self.path = folder / "live.sqlite"
        self.held = {}

    def run(self, sql, *values):
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute(sql, values)

    def add(self, data):
        name = hashlib.sha256(data).hexdigest()
        self.held[name] = data
        return name

    def records(self):
        return self.path.read_bytes()

    def names(self):
        return set(self.held)

    def files(self, names):
        return [(name, self.held[name]) for name in names]

    def extras(self):
        return b"extras"

    def vectors(self, kind):
        return kind.encode()


class LocalBackupTest(unittest.TestCase):
    def setUp(self):
        self.folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))
        self.enterContext(contextlib.redirect_stderr(io.StringIO()))
        self.to = self.folder / "backup"
        self.live = Fake(self.folder)
        with closing(sqlite3.connect(self.live.path)) as db, db:
            db.execute("CREATE TABLE tasks(id INTEGER PRIMARY KEY, body TEXT)")
            db.executemany("INSERT INTO tasks(body) VALUES(?)", [("x" * 3000,)] * 300)
        self.live.add(b"first")

    def save(self, full=False):
        return local_backup.backup(self.live, self.to, full), (self.live.records(), dict(self.live.held))

    def same(self, path, state):
        target = self.folder / ("restored-" + path.name)
        local_backup.restore(path, target)
        self.assertEqual((target / "data/scenes.sqlite").read_bytes(), state[0])
        self.assertEqual({item.name: item.read_bytes() for item in (target / "data/files").iterdir()}, state[1])

    def test_every_step_restores(self):
        saved = [self.save()]
        self.live.run("UPDATE tasks SET body='changed' WHERE id=150")
        self.live.add(b"second")
        saved.append(self.save())
        self.assertLess(saved[1][0].stat().st_size, 60000)
        for _ in range(100):
            self.live.run("INSERT INTO tasks(body) VALUES(?)", "y" * 3000)
        saved.append(self.save())
        # The records shrink and a file goes away.
        self.live.run("DELETE FROM tasks WHERE id>20")
        with closing(sqlite3.connect(self.live.path)) as db:
            db.execute("VACUUM")
        self.live.held.popitem()
        saved.append(self.save())
        self.assertEqual([".patch" in path.name for path, _ in saved], [False, True, True, True])
        for path, state in saved:
            self.same(path, state)
        local_backup.check(self.to)

    def test_no_change_saves_nothing(self):
        self.save()
        self.assertIsNone(self.save()[0])
        self.assertEqual(len(list(self.to.iterdir())), 1)

    def test_full_starts_again(self):
        first, _ = self.save()
        self.live.add(b"second")
        path, state = self.save(full=True)
        first.unlink()
        self.same(path, state)

    def test_missing_link_is_refused(self):
        self.save()
        self.live.add(b"second")
        middle, _ = self.save()
        self.live.add(b"third")
        self.save()
        middle.unlink()
        self.live.add(b"fourth")
        for action in (self.save, lambda: local_backup.check(self.to)):
            with self.assertRaisesRegex(SystemExit, "missing"):
                action()

    def test_damaged_file_is_left_out_and_tried_again(self):
        name = self.live.add(b"good")
        self.live.held[name] = b"bad"
        path, _ = self.save()
        self.assertEqual(local_backup.manifest(path)[0]["damaged"], [name])
        self.live.held[name] = b"good"
        self.same(*self.save())

    def test_failed_copy_leaves_no_zip(self):
        self.live.extras = lambda: 1 / 0
        with self.assertRaises(ZeroDivisionError):
            self.save()
        self.assertEqual(list(self.to.iterdir()), [])

    def test_patch_adds_an_independent_map_and_detects_its_loss(self):
        self.save()
        other = Fake(self.folder / "independent")
        other.path.parent.mkdir()
        other.run("CREATE TABLE areas(id INTEGER PRIMARY KEY)")
        other.run("INSERT INTO areas VALUES(37)")
        records = other.records()
        self.live.run("CREATE TABLE map_snapshots(name,digest,records)")
        self.live.run("INSERT INTO map_snapshots VALUES(?,?,?)", "city", local_backup.sha(records), records)
        packed, _ = self.save()
        self.assertEqual(local_backup.manifest(packed)[0]["maps"], ["city"])
        local_backup.check(self.to)
        target = self.folder / "restored"
        local_backup.restore(packed, target)
        self.assertEqual((target / "data/maps/city.sqlite").read_bytes(), records)
        with closing(sqlite3.connect(target / "data/scenes.sqlite")) as db:
            self.assertEqual(db.execute("select count(*) from tasks").fetchone()[0], 300)
            self.assertFalse(db.execute("select 1 from sqlite_master where name='map_snapshots'").fetchone())
        self.live.run("DELETE FROM map_snapshots")
        with self.assertRaisesRegex(SystemExit, "previous backup"):
            self.save()
        self.assertEqual(local_backup.newest(self.to), packed)

    def test_invalid_recovery_leaves_destination_empty(self):
        target = self.folder / "invalid"
        with self.assertRaisesRegex(ValueError, "map list"):
            local_backup.unpack(self.live.records(), target, ["missing"])
        self.assertEqual(list(target.iterdir()), [])

    def test_restore_never_overwrites(self):
        path, _ = self.save()
        with self.assertRaisesRegex(SystemExit, "not empty"):
            local_backup.restore(path, self.folder)


if __name__ == "__main__":
    unittest.main()
