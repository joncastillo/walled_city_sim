"""Rehearse an inventory and its source decisions without a service or shared files."""
from copy import deepcopy
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest

from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from areas import store, tiles, tile_reviews


class Inventories(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.folder = root = Path(directory.name)
        self.photo = root/"room.png"
        Image.new("RGB",(100,100)).save(self.photo)
        self.grid = dict(photo="room.png",size=[100,100],tiles={"a":[0,0,80,100],"b":[20,0,80,100]})
        self.lamp = dict(id="light",kind="lamp",room="d",box=[.5,.3,.3,.3],what="light shade")
        self.save("grid",self.grid)
        self.save("a",[self.lamp,dict(self.lamp,id="chair",kind="chair",box=[.1,.1,.2,.9001])])
        self.save("b",[dict(self.lamp,box=[.25,.3,.3,.3])])

    def save(self,name,data):
        (self.folder/(name+".json")).write_text(json.dumps(data),encoding="ascii")

    def test_overlapping_tiles_preserve_both(self):
        inv = tiles.build([self.folder,self.folder],self.photo)
        self.assertEqual(len(inv["rows"]),3)
        self.assertEqual(inv["overlaps"],{"a/light":["b/light"],"b/light":["a/light"]})
        self.assertEqual(inv["rows"]["a/light"]["crop"],[.4,.3,.24,.3])
        self.assertTrue(inv["rows"]["a/chair"]["checkBox"])
        item = tiles.packet(inv,1)
        self.assertEqual(item["original"],tiles.fingerprint(self.photo))
        self.assertEqual(len(item["items"]),3)
        with self.assertRaisesRegex(ValueError,"batch"):
            tiles.packet(inv,0)

    def test_consistency(self):
        self.save("a",[self.lamp,self.lamp])
        with self.assertRaisesRegex(ValueError,"Duplicate"):
            tiles.build([self.folder],self.photo)
        self.save("a",[self.lamp])
        self.save("grid",dict(self.grid,size=[110,110]))
        with self.assertRaisesRegex(ValueError,"size"):
            tiles.build([self.folder],self.photo)
        two = self.folder/"other"
        two.mkdir()
        (two/"grid.json").write_text(json.dumps(self.grid))
        with self.assertRaisesRegex(ValueError,"grids"):
            tiles.build([self.folder,two],self.photo)
        with self.assertRaisesRegex(ValueError,"Missing"):
            tiles.build([two],self.photo)
        self.save("grid",self.grid)
        (two/"a.json").write_text("[]")
        with self.assertRaisesRegex(ValueError,"conflicting"):
            tiles.build([self.folder,two],self.photo)

    def test_batches(self):
        rows = {str(i):dict(room=i%4) for i in range(931)}
        batches = list(tiles.batches(rows))
        self.assertCountEqual([key for part in batches for key in part],rows.keys())
        self.assertLessEqual(max(map(len,batches)),50)

    def test_reviews(self):
        db = store.scratch()
        self.addCleanup(db.local.close)
        db.script("""create table area_photo_index(scene text,photo text,records text,candidates integer,
                batches integer,possible_twins integer,check_boxes integer,primary key(scene,photo,records));
                insert into area_photo_index values('map','room.png','revision',3,1,1,1);
                create view area_photo_current as select * from area_photo_index;"""+tile_reviews.SCHEMA)
        batch = dict(tiles.packet(tiles.build([self.folder],self.photo),1),records="revision")
        report = {k:batch[k] for k in ("photo","records","original","batch")}
        report.update(view="full",author="observer",reviewer="checker")
        def send(*rows,save=True):
            packet = tile_reviews.annotate(db,"map",deepcopy(batch))
            return tile_reviews.record(db,"map",packet,dict(report,items=rows),save)
        first = dict(key="a/light",revision=0,status="retain",why="Lamp above desk")
        copy = dict(first,key="b/light",status="duplicate",sameAs="a/light",why="Same shade")
        with self.assertRaises(sqlite3.IntegrityError):
            send(copy)
        send(first,copy,save=False)
        self.assertEqual(tile_reviews.progress(db,"map")[0]["reviewed"],0)
        send(first,copy)
        self.assertEqual(tile_reviews.progress(db,"map")[0]["unresolved"],1)
        with self.assertRaisesRegex(ValueError,"revision"):
            send(first)
        with self.assertRaises(sqlite3.IntegrityError):
            send(dict(first,revision=1,status="exclude"))
        with self.assertRaisesRegex(ValueError,"box"):
            send(dict(first,key="a/chair"))
        send(dict(first,key="a/chair",status="hold"))
        self.assertEqual(tile_reviews.progress(db,"map")[0]["held"],1)
        send(dict(first,key="a/chair",revision=1,crop=[.11,.12,.2,.65]))
        self.assertEqual(tile_reviews.progress(db,"map")[0]["unresolved"],0)
        self.assertEqual(len(db.rows("select * from area_photo_checks")),4)
