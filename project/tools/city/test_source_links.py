"""Only the importer owns its generated evidence. Manual work survives a refresh."""
import sqlite3
import unittest

import source_links as sync


class Publishing(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("pragma foreign_keys=on")
        self.db.executescript(sync.SCHEMA)
        self.plan = ("plan","Survey",None,"plan")
        self.picture = ("photo","Street's eastern end",None,"picture")
        self.first = ("building/1","plan","place","read")
        self.second = ("building/2","photo","look","example")
        self.third = ("building/3","photo","look","example")

    def query(self,sql):
        return list(self.db.execute(sql))

    def publish(self,links,adopt=None):
        return sync.publish(links,[self.plan,self.picture],self.query,self.db.executescript,adopt)

    def test_keep_hand_correction_and_unrelated_source(self):
        self.publish({self.first,self.second})
        self.db.executescript("""
            update object_sources set basis='example' where object='building/1';
            update sources set title='New title' where id='plan';
            insert into sources values('diary','Resident note',null,'data');
            insert into object_sources values('other','diary','place','read');
        """)
        result = self.publish({self.first,self.third})
        self.assertEqual(result,dict(generated=1,added=1,retired=2,preserved=2))
        self.assertEqual(set(self.query("select * from object_sources")),{
            (*self.first[:3],"example"),self.third,("other","diary","place","read")})
        self.assertEqual(self.query("select title from sources where id='plan'"),[("New title",)])
        result = self.publish({self.first,self.third})
        self.assertEqual((result["added"],result["retired"]),(0,0))

    def test_adoption_checks_the_previous_export(self):
        self.db.execute("insert into sources values(?,?,?,?)",self.plan)
        self.db.execute("insert into object_sources values(?,?,?,?)",self.first)
        with self.assertRaises(ValueError):
            self.publish({self.second},({self.second},{self.plan}))
        self.publish({self.second},({self.first},{self.plan}))
        self.assertEqual(self.query("select * from object_sources"),[self.second])
        with self.assertRaises(ValueError):
            self.publish({self.third},({self.second},{self.picture}))

    def test_competing_basis_rejected_before_writing(self):
        self.publish({self.first})
        with self.assertRaises(ValueError):
            self.publish({self.first,(*self.first[:3],"example")})
        self.assertEqual(self.query("select * from object_sources"),[self.first])

    def test_reclassification_and_title_repair(self):
        self.publish({self.first})
        self.plan = ("plan","Registered 1987 plan","map/page","plan")
        downgrade = (*self.first[:3],"example")
        self.publish({downgrade})
        self.assertIn(self.plan,self.query("select * from sources"))
        self.assertEqual(self.query("select * from object_sources"),[downgrade])

    def test_concurrent_edit_survives_the_write(self):
        self.publish({self.first})
        previous = sync.snapshot(self.query)
        self.db.execute("update object_sources set basis='example'")
        self.db.executescript("\n".join(sync.update(previous,({self.second},{self.picture}))))
        self.assertIn((*self.first[:3],"example"),self.query("select * from object_sources"))


if __name__=="__main__":
    unittest.main()
