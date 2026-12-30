import io
import json
import struct
import unittest
import zipfile

from PIL import Image

import object_packet
import storage
import test_discovery
from scene import run


def glb(external=False):
    header = {"asset":{"version":"2.0"}, "meshes":[{"primitives":[{"attributes":{"POSITION":0}}]}]}
    if external:
        header["images"] = [{"uri":"other.jpg"}]
    raw = json.dumps(header).encode()
    raw += b" "*(-len(raw)%4)
    return struct.pack("<4sIII4s", b"glTF",2,len(raw)+20,len(raw),b"JSON")+raw


class ObjectRecords(unittest.TestCase):
    put = test_discovery.Discovery.put
    asset = test_discovery.Discovery.asset
    crop = test_discovery.Discovery.crop

    def setUp(self):
        test_discovery.Discovery.setUp(self)
        self.crop()
        self.path = self.home / "trial.zip"
        self.model = dict(name="gate", min=[0,0,0], max=[.5,2,1])
        state = dict(eye=[1,2,3], at=[0,1,0], fov=40, grid=False, exposure=1,
                     lights=dict(key=True,fill=True,edge=True,sky=True), azimuth=40, elevation=30, strength=1)
        self.data = dict(format=1,scene="demo",subject="o",stage="cutouts",title="Door",note="Check rebate",
                         parent=None,cutout="front-crop",reference="front",models={"after":self.model},
                         views=dict.fromkeys(object_packet.MODES,state),version="draft")
        frame = io.BytesIO()
        Image.new("RGB",object_packet.SIZE,"#cedac1").save(frame,"PNG")
        self.png = frame.getvalue()

    def submit(self,model=None,extra=False):
        with zipfile.ZipFile(self.path,"w") as f:
            f.writestr("record.json",json.dumps(self.data))
            for side in self.data["models"]:
                f.writestr(side+".glb",model or glb())
                for view in object_packet.MODES:
                    f.writestr(side+"-"+view+".png",self.png)
            if extra:
                f.writestr("../ignored","no")
        return run("object-capture",str(self.path))

    def query(self,op,**args):
        return run("object-query", json.dumps(dict(op=op,scene="demo",**args)))

    def test_capture_is_append_only_and_never_grades(self):
        first = self.submit()
        self.assertTrue(first["created"])
        self.assertEqual(self.submit(),dict(id=first["id"],created=False))
        self.data.update(version="second", parent=first["id"], stage="refine")
        self.data["models"]["before"] = self.model
        second = self.submit()
        history = self.query("list")
        self.assertEqual([x["id"] for x in history],[second["id"],first["id"]])
        current = self.query("record",id=second["id"])
        self.assertEqual(len(current["files"]),8)
        self.assertEqual(current["source"]["id"],"front")
        self.assertEqual(current["play"]["photo"],"front")
        self.assertEqual(len(self.query("views",subject="o")),1)
        self.assertEqual(len(self.query("objects")),1)
        with storage.connect() as db:
            self.assertEqual(tuple(db.execute("select tries,best,sample,status from cutouts").fetchone()),
                             (0,None,None,"open"))
            for table,total in [("library",9),("reviews",2),("photos",1),("scores",0),("submissions",0)]:
                self.assertEqual(db.execute("select count(*) from "+table).fetchone()[0],total)
        self.assertEqual(run("audit"), {"foreign_keys": []})

    def test_invalid_packets_and_wrong_link(self):
        with self.assertRaisesRegex(ValueError,"Embed"):
            self.submit(glb(True))
        with self.assertRaisesRegex(ValueError,"Unexpected"):
            self.submit(extra=True)
        self.data["subject"]="demo/study/other"
        with self.assertRaisesRegex(ValueError,"belong"):
            self.submit()
        self.data.update(subject="demo/study/other",cutout=None,reference=None)
        self.assertTrue(self.submit()["created"])
        self.data["views"]["neutral"]["eye"]=[1,2,float("inf")]
        with self.assertRaisesRegex(ValueError,"finite"):
            self.submit()

    def test_archive_and_native_detail(self):
        import picture_text
        from reference_archive import credit

        self.submit()
        source = self.query("archive", collection="source")
        self.assertEqual([r["id"] for r in source], ["front"])
        self.assertEqual(self.query("archive", collection="cutout")[0]["source"], "front")
        reviews = [r for r in self.query("archive", collection="library") if r["type"] == "review"]
        self.assertEqual(len(reviews), 3)
        self.assertNotIn("path", reviews[0])
        self.assertIsNone(credit("C:/Users/owner/image.jpg"))
        self.assertEqual(credit("https://archive.org/a?token=test"), "https://archive.org/a")
        a, h = reviews[0]["asset"], reviews[0]["hash"]
        with storage.connect() as db:
            scan = {"size": list(object_packet.SIZE), "regions": [[[2,2,20,28],"Shop",.97]]}
            db.execute("insert into image_descriptions(digest,model,version,caption) values(?,?,?,?)",
                       (h, picture_text.MODEL, picture_text.VERSION, json.dumps(scan)))
        row = next(r for r in self.query("archive", collection="library") if r["hash"] == h)
        self.assertEqual(row["letters"], ["Unverified OCR. Shop"])
        for size, dims in (("thumb",(420,236)), ("pixel-5000-5000",(1536,1080))):
            with Image.open(run("object-media",a,h,size)) as im:
                self.assertEqual(im.size,dims)
        with self.assertRaisesRegex(ValueError,"Invalid image size"):
            run("object-media",a,h,"pixel-10001-0")
        with self.assertRaisesRegex(ValueError,"Choose a collection"):
            self.query("archive", collection="../")

    def test_baseline_and_play_camera(self):
        before=self.asset("first.png")
        after=self.asset("new.png")
        with storage.connect() as db:
            db.execute("insert into capture_views(cutout,camera,box) values('front-crop','one','crop')")
            for view,render in [("one",before),("other",after)]:
                db.execute("""insert into captures(cutout,render,camera,box,revision)
                   values('front-crop',?,?,'crop','base')""",(render,view))
            db.execute("update cutouts set sample=?,candidate=? where id='front-crop'",(before,after))
        result=self.query("play",subject="o",id="front-crop")
        self.assertEqual(result["before"]["asset"],before)
        self.assertIsNone(result["after"])
        first=self.submit()
        self.data.update(parent=first["id"])
        with self.assertRaisesRegex(ValueError,"Missing baseline"):
            self.submit()
        self.data["models"]["before"]=self.model
        with self.assertRaisesRegex(ValueError,"no longer matches"):
            self.submit(glb().replace(b"POSITION",b"TEXCOORD"))
