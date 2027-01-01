"""Map lookup and offline recovery without any photographs."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from xml.etree import ElementTree

from build import OUT
from oblique import DATA
from elevation import FRONTS
from register import inventory, verify
from replay import FILES, drawing, save_bundle, unpack


class Register(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = inventory("lane-20261220")

    def test_all_layers(self):
        counts = verify(self.data)
        self.assertEqual(counts["building"],340)
        self.assertEqual(counts["entrance"],256)
        self.assertEqual(counts["exit"],16)
        self.assertEqual(counts["stair"],89)
        self.assertEqual(counts["street"],15)
        self.assertEqual(counts["walkway"],130)
        ids = {r.get("id") for r in ElementTree.fromstring(drawing(self.data)).iter()}
        for k,r in self.data.items():
            if r["layer"] in ("entrance","building","exit","stair","uncertain"):
                self.assertIn(k,ids)
            if r["layer"]=="walkway":
                self.assertFalse(r["open"])
            if r["layer"]=="roof":
                match=r["key"] in DATA["fronts"] or r["key"] in ("lung-chun-106-104","mei-tung-house")
                self.assertEqual(r["observed"],match)
                if r["key"] in FRONTS:
                    self.assertTrue(r["readings"])
                    self.assertIn("library/blue0",r["source"])
                self.assertFalse(r["verified"])

    def test_uncertain_roofs(self):
        self.assertFalse(self.data["roof/lung-chun-86"]["readings"])
        self.assertEqual(self.data["roof/lung-chun-86"]["unresolved"][1]["type"],"upper wall")
        self.assertEqual(len(self.data["roof/lung-chun-76-74"]["additions"]),2)
        self.assertIn(b"roof/lung-chun-86",drawing(self.data))

    def test_earlier_edges(self):
        roof=self.data["roof/lung-chun-146-140"]
        marks=roof["readings"]["earlier"]
        self.assertIn(marks["source"],roof["source"])
        self.assertFalse(marks["usedForHeight"])
        self.assertEqual(len(marks["ends"]),2)
        self.assertIn(b"Yellow patch",drawing(self.data))
        rooms=self.data["roof/lung-chun-152-150"]["additions"]
        self.assertEqual([s["id"] for s in rooms],["covered-room","east-room"])
        self.assertFalse(self.data["roof/lung-chun-118"]["observed"])

    def test_retained(self):
        ends=self.data["link/workshop"]["ends"]
        self.assertEqual([(e["floor"],e["y"]) for e in ends],[(9,24.64),(9,24.64)])
        for e in ends:
            b = self.data["building/"+e["building"]]
            self.assertEqual(b["retained"],"occupied shell")
            roof = self.data[b["roof"]]
            self.assertEqual(roof["height"],b["sceneGeometry"]["floors"][-1])
            self.assertIn("retained stair",roof["access"])
        self.assertIsNone(self.data["entrance/e198"]["width"])
        self.assertIn("provisional",self.data["place/standpipe"]["status"])
        self.assertEqual(len(self.data["place/fuk-tak"]["outlineUV"]),4)
        self.assertNotIn("place/ho-shrine",self.data)
        self.assertIn(b'place/tai-shrine',drawing(self.data))
        self.assertEqual(len(self.data["place/tin-hau"]["outlineUV"]),4)
        self.assertEqual(self.data["place/well-2a"]["evidence"]["ink"],"W")
        self.assertIn("hold placement",self.data["place/yamen-28"]["status"])
        self.assertNotEqual(self.data["place/tai-well"]["xz"],self.data["place/well-2a"]["xz"])

    def test_addressable_fixtures(self):
        refs = [r for r in self.data.values() if r["layer"]=="fixture"]
        with (OUT/"fixtures.json").open() as fp:
            geometry=json.load(fp)
        self.assertEqual([r["geometry"] for r in refs],geometry)
        self.assertEqual(len({r["object"] for r in refs}),len(geometry))
        self.assertGreaterEqual(len(refs),11)
        for row in refs:
            self.assertEqual(row["object"],"lane-20261220/resident/"+row["geometry"]["id"])
            if row["type"] == "panel":
                self.assertEqual(row["source"], row["reading"]["sources"])
                self.assertEqual(len(row["source"]), 2)
            else:
                if row["type"] == "lid":
                    self.assertIn("Bronze model",row["source"][0])
                    continue
                self.assertEqual(row["source"], ["library/blue0"])

    def test_old_overlay(self):
        old = {"sheet/resident":self.data["sheet/resident"]}
        for k,v in self.data.items():
            if k=="roof/west-27-26":
                old[k]={field:value for field,value in v.items() if field!="unresolved"}
        self.assertNotIn(b"#9ad6d1",drawing(old))
        old["roof/west-27-26"]["unresolved"]=[]
        self.assertIn(b"#9ad6d1",drawing(old))

    def test_portable(self):
        with TemporaryDirectory() as directory:
            base=Path(directory)
            bundle=base/"city.zip"
            save_bundle(bundle,"lane-20261220",self.data,OUT)
            data,live=unpack(bundle)
            self.assertEqual(set(data),set(self.data))
            self.assertEqual(len(live),len(FILES))
            result=base/"restored"
            script=Path(__file__).with_name("replay.py").resolve()
            subprocess.run([sys.executable,"-I","-S",str(script),str(bundle),"--restore",str(result)],
                           cwd=base,check=True,capture_output=True)
            for file in FILES:
                name=file+".json"
                self.assertEqual((result/"city/data"/name).read_text(),(OUT/name).read_text())
            self.assertEqual(json.loads((result/"register.json").read_bytes()),data)
            self.assertEqual((result/"resident.svg").read_bytes(),drawing(self.data))
            with self.assertRaises(FileExistsError):
                save_bundle(bundle,"lane-20261220",self.data,OUT)


if __name__=="__main__":
    unittest.main()
