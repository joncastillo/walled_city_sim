"""The archived lane must stay idle even with old queue files or keeper settings."""
import os
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

import manage


class Archive(unittest.TestCase):
    def test_direct_entry_points_stop_before_reading_credentials(self):
        for name in ("feeder.py","rent.py"):
            env = {k:v for k,v in os.environ.items() if k.upper() in {"PATH","SYSTEMROOT","TEMP","TMP"}}
            result = subprocess.run([sys.executable,"-I",str(Path(__file__).with_name(name))],
                                    env=env,capture_output=True,text=True,timeout=10)
            self.assertNotEqual(result.returncode,0)
            self.assertIn("Original lane queue is archived",result.stderr)

    def test_admin_and_commands_leave_assignments_alone(self):
        with patch.dict(os.environ,KOWLOON_LEGACY_QUEUE="kowloon-persistent"), \
                patch.object(manage,"settings",side_effect=AssertionError("read old settings")), \
                patch.object(manage,"progress") as progress, \
                patch.dict(manage.fleet,machines=lambda: self.fail("provider lookup")):
            manage.keep()
            manage.rent(2)
            manage.start(["1"])
            manage.resume(["1"])
            self.assertEqual(progress.call_count,3)
            for method,args in (("start",["1","unused"]),("helper",["1"])):
                with self.assertRaisesRegex(SystemExit,"archived"):
                    manage.fleet[method](*args)
