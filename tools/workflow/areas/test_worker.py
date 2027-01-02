"""A CPU-only zip application can operate without a checkout, database or API keys."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from areas import dispatch, store, worker
from areas.test_dispatch import PC, WORK, respond
from areas.test_stages import start


class Offline(unittest.TestCase):
    def test_isolated(self):
        db = store.scratch()
        self.addCleanup(db.local.close)
        start(db)
        dispatch.offer(db,WORK,True)
        assignment = dispatch.claim(db,"city",PC)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bundle = root/"worker.pyz"
            worker.package(bundle)
            with ZipFile(bundle) as package:
                self.assertTrue(all(n.endswith(".py") for n in package.namelist()))
                self.assertFalse(any(n.endswith(("service.py","store.py","dispatch.py")) for n in package.namelist()))
            worker.save(root/"task.json",assignment)
            worker.save(root/"answer.json",respond(assignment)["output"])
            env = {k:v for k,v in os.environ.items() if k.upper() in {"SYSTEMROOT","PATH","TEMP","TMP"}}
            def run(*args):
                return subprocess.run([sys.executable,"-I",str(bundle),*args],cwd=tmp,capture_output=True,
                                      text=True,env=env,check=True,timeout=15).stdout
            self.assertNotIn(assignment["ticket"],run("view","task.json"))
            self.assertNotIn(assignment["ticket"],run("reply","task.json","answer.json","reply.json"))
            proposal = worker.read(root/"reply.json")
            self.assertIn("review",dispatch.receive(db,"city",proposal))
        assignment["area"] = "neighbour"
        with self.assertRaises(ValueError):
            worker.verify(assignment)
