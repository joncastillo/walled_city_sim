import sqlite3
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


class TaskStatus(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.executescript((HERE/"schema.sql").read_text())
        for name in ("task_status_added","task_status_changed","task_changed"):
            self.db.execute("drop trigger "+name)
        needed = [r[1] for r in self.db.execute("pragma table_info(scenes)") if r[1] == "id" or r[3] and r[4] is None]
        self.db.execute(f"insert into scenes({','.join(needed)}) values({','.join('?'*len(needed))})",["lane"]*len(needed))
        self.db.execute("insert into scene_revision values(1,5)")

    def migrate(self):
        self.db.commit()
        self.db.executescript((HERE/"022.sql").read_text())

    def test_old_words_become_fixed_ones(self):
        for n,word in enumerate(["Provisional","Queued","Done","open"]):
            self.db.execute("insert into tasks(id,scene,workflow,description,status) values(?,'lane','refine','x',?)",(str(n),word))
        events = self.db.execute("select count(*) from task_events").fetchone()
        self.migrate()
        self.assertEqual(self.db.execute("select status,blocker from tasks order by id").fetchall(),
                         [("review","Old status: Provisional"),("open",None),("done",None),("open",None)])
        # Nothing may look finished today because of the change.
        self.assertEqual(self.db.execute("select count(*) from task_events").fetchone(),events)
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("update tasks set status='Done' where id='0'")

    def test_only_the_latest_check_stays(self):
        for version in (1,3,2):
            self.db.execute("insert into placement_checks values('lane','lamp',1,'r',?,'b',1,?,'correct','m','c','v','[]','2026')",(version,version))
        self.migrate()
        self.assertEqual(self.db.execute("select map_version from placement_checks").fetchall(),[(3,)])


if __name__ == "__main__":
    unittest.main()
