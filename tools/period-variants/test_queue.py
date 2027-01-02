import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import queue_drafts as queue


class Local(sqlite3.Connection):
    sandbox = True


class QueueTests(unittest.TestCase):
    def test_reserved_host_queue(self):
        before = self.db.execute("select * from tasks").fetchall()
        rules = self.folder/"host.json"
        rules.write_text('{"externalQueues":{"lane":"Use the area queue"}}')
        with patch.object(queue,"HOST",rules):
            with self.assertRaisesRegex(ValueError,"area queue"):
                queue.stage(self.db,"lane",dict(self.row,id="second"))
        self.assertEqual(self.db.execute("select * from tasks").fetchall(),before)

    def setUp(self):
        self.db = sqlite3.connect(':memory:', factory=Local)
        self.addCleanup(self.db.close)
        self.db.executescript((queue.storage.HERE / 'schema.sql').read_text())
        self.db.execute('pragma foreign_keys=on')
        self.db.execute("insert into projects values ('test')")
        self.db.execute("insert into scenes values ('lane','test')")
        self.row = dict(family='jar', id='small', period='1980s', note='Check lid',
                        source='https://example.org/jar', evidence='Photo')
        self.folder = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.enterContext(patch.object(queue.storage, 'HOME', self.folder))
        self.base = self.folder / 'jar' / 'small'
        self.base.parent.mkdir()
        self.base.with_suffix('.json').write_text(json.dumps(self.row))
        self.assertEqual(queue.stage(self.db, 'lane', self.row), 'reserved')

    def test_publish_once_and_keep_claim(self):
        for ext in ('.png', '.glb', '.blend'):
            self.base.with_suffix(ext).write_text(ext)
        self.assertEqual(queue.stage(self.db, 'lane', self.row, self.folder), 'opened')
        self.db.execute("update tasks set status='working'")
        self.assertEqual(queue.stage(self.db, 'lane', self.row, self.folder), 'preserved working')
        self.assertEqual(self.db.execute("select count(*) from assets").fetchone()[0], 4)
        self.assertEqual(self.db.execute("select count(*) from library").fetchone()[0], 1)

    def test_missing_files_or_changed_evidence_keep_reservation(self):
        with self.assertRaises(ValueError):
            queue.stage(self.db, 'lane', self.row, self.folder)
        with self.assertRaises(ValueError):
            queue.stage(self.db, 'lane', dict(self.row, note='Changed'))
        self.assertEqual(self.db.execute('select status from tasks').fetchone()[0], 'blocked')

    def test_duplicate_id(self):
        path = self.folder / 'duplicate.json'
        path.write_text(json.dumps([self.row, self.row]))
        with self.assertRaises(ValueError):
            queue.load(path)


if __name__ == '__main__':
    unittest.main()
