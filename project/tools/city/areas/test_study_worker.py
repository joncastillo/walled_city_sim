"""Test the private image handoff and resume rules with small synthetic PNG files."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import ZipFile

from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parent))
import run
import artifacts
import inventory
import study_worker
from areas import image_files,packets,store,worker
from areas.test_dispatch import issue
from areas.test_fit import room
from areas.test_stages import BRIEF,approve
from areas import stages


def png(colour,mode="RGB"):
    stream = BytesIO()
    Image.new(mode,(64,32),colour).save(stream,format="PNG")
    return stream.getvalue()


def assignment(stage,work):
    scope = dict(BRIEF,scene=inventory.SCENE)
    if stage=="05M":
        scope.update(needs=["materials"])
    rec = stages.refresh(scope)
    while stages.current(rec)["stage"]!=stage:
        approve(rec)
    row = dict(wave=1,record=rec,state="open",task=stages.task_id(rec),stamp="edition")
    work.update(area=scope["area"],stage=stage,scene=inventory.SCENE,instructions="Check this example")
    return dict(packets.make(row,work),ticket="private-example",worker="model",leaseMinutes=60)


class Images(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.guide = self.root/"guide.png"
        self.guide.write_bytes(png("white"))
        self.db = store.scratch()
        self.addCleanup(self.db.local.close)

    def job(self):
        brief = room()
        brief.update(guide="guide",activity="Hanging clothes",place="Kowloon")
        brief["evidence"].append(dict(id="guide",type="render",role="ours",locator="locked guide",
             claim="Empty view",camera="doorway",hash=sha256(self.guide.read_bytes()).hexdigest()))
        return assignment("04",dict(studies=brief,model="p-h3-image_w4a8.safetensors",memoryGiB=24,
                                     sources=["guide","brief"]))

    def test_studies(self):
        job = self.job()
        dest = self.root/"result"
        archive = self.root/"runner.pyz"
        study_worker.pack(archive)
        with ZipFile(archive) as z:
            self.assertTrue("h3.py" in z.namelist())
            self.assertFalse(any(f.endswith(("service.py","dispatch.py","store.py")) for f in z.namelist()))
        worker.save(self.root/"job.json",job)
        report = subprocess.run([sys.executable,"-I",str(archive),"check","job.json","guide.png"],
                              cwd=self.root,check=True,capture_output=True,text=True,timeout=30)
        self.assertNotIn(job["ticket"],report.stdout)
        with patch.object(study_worker.h3,"paint",side_effect=[png("blue"),TimeoutError]) as paint:
            with self.assertRaises(TimeoutError):
                study_worker.run(job,self.guide,dest,8188)
            self.assertEqual(paint.call_count,2)
            self.assertNotIn(job["ticket"],str(paint.call_args_list))
        with patch.object(study_worker.h3,"paint",side_effect=[png("red"),png("green")]) as paint:
            study_worker.run(job,self.guide,dest,8188)
            self.assertEqual(paint.call_count,2)
        files = dest/"return"
        reply = worker.read(files/"result.json")
        self.assertEqual(packets.validate(job,reply),dict(ideas=3))
        self.assertTrue(artifacts.confirm(self.db,job,reply["output"],files))
        for row in reply["output"]["images"]:
            self.assertEqual(row["basis"],"fictional")
            self.assertEqual(row["graph"]["noise"]["inputs"]["noise_seed"],row["seed"])
            self.assertEqual(row["graph"]["edit"]["inputs"]["prompt"],row["prompt"])
            self.assertIn("brief",row["inputs"])
        self.guide.write_bytes(png("grey"))
        with self.assertRaisesRegex(ValueError,"empty scene"):
            study_worker.prepare(job,self.guide)

    def test_material(self):
        problem = issue()
        job = assignment("05M",dict(material=problem,sources=problem["sources"]))
        for channel,content in (("normal",png((128,128,255))),("height",png(120,"L"))):
            (self.root/(channel+".png")).write_bytes(content)
        worker.save(self.root/"run.json",dict(model="model",guide="guide",mask="mask",
                   workflow="solved pair",prompt="infer relief",seed=73))
        target = self.root/"checked"
        image_files.collect(job,self.root,target)
        data = worker.read(target/"result.json")
        self.assertTrue(artifacts.confirm(self.db,job,data["output"],target))
        invalid = data["output"]["channels"]["normal"]
        invalid["size"] = [16,16]
        with self.assertRaisesRegex(ValueError,"dimensions"):
            artifacts.confirm(self.db,job,data["output"],target)
