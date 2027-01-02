"""Check the persistent map and the archive boundary in memory."""
import json
import sqlite3
import unittest

import connections as graph
from areas.store import scratch


class MapNetwork(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.net,cls.links = graph.build()
        cls.sql = graph.changes(cls.net)

    def database(self):
        db = scratch()
        self.addCleanup(db.local.close)
        db.install(graph.MAP,graph.PROJECT_ID)
        return db

    def test_rejects_catalog_or_another_map(self):
        db = self.database()
        db.rows("insert into scenes values(?,?)","old",graph.PROJECT_ID)
        with self.assertRaises(sqlite3.IntegrityError):
            db.script(self.sql)
        self.assertFalse(db.rows("select 1 from sqlite_master where name='service_parts'"))
        db.rows("delete from scenes where id=?","old")
        db.rows("update scenes set project='unrelated'")
        with self.assertRaises(sqlite3.IntegrityError):
            db.script(self.sql)

    def test_states_and_complete_slots_survive_refresh(self):
        db = self.database()
        self.assertLess(len(json.dumps(dict(sql=self.sql)).encode()),32*1024**2)
        db.script(self.sql)
        key = self.net.slots[0].meter
        db.rows("update service_parts set state=0 where id=?",key)
        db.script(self.sql)
        self.assertEqual(db.rows("select id from service_parts where id=? and state=0",key),[{"id":key}])
        self.assertEqual(db.rows("select count(*) n from kowloon_unit_connections")[0]["n"],len(self.net.slots))
        self.assertFalse(db.rows("select id from service_parts where id like ?",graph.SCENE+"/%"))
        self.assertFalse(db.rows("pragma foreign_key_check"))

    def test_window_units_stay_on_same_storey(self):
        slots = {s.meter:s for s in self.net.slots}
        for r in graph.table("window-units"):
            key = r["id"]
            meter = self.net.parts[key]["home"]
            self.assertEqual((slots[meter].lot,slots[meter].level),(r["lot"],r["floor"]))
            self.assertEqual(self.links.needs[key+"/isolator"]["power"],{meter+"/room-circuit"})
        example = graph.table("window-units")[0]
        meter = self.net.parts[example["id"]]["home"]
        off = self.links.stops(meter)
        self.assertIn(example["id"],off)
        self.assertNotIn(slots[meter].board+"/stairs",off)
        self.assertNotIn(meter+"/stop-valve",off)

    def test_no_connection_to_another_floor_when_evidence_is_missing(self):
        with self.assertRaisesRegex(ValueError,"No local circuit"):
            graph.appliances(graph.Net(set()),[dict(id="unknown",lot="test",floor=8)])
