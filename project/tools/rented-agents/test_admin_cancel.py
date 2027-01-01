"""Stop only a private test worker and its subprocess."""
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

from admin_builds import Builds


class Cancel(unittest.TestCase):
    def test_cancel_requires_current_job_and_stops_children(self):
        with tempfile.TemporaryDirectory() as folder:
            jobs = Builds(Path(folder))
            with self.assertRaises(ValueError):
                jobs.cancel(None)
            # A private loopback socket stays bound until the grandchild exits.
            child = """import socket, time
s = socket.socket()
s.bind(('127.0.0.1', 0))
s.listen()
print(s.getsockname()[1], flush=True)
time.sleep(20)"""
            worker = f'import subprocess,sys; subprocess.run([sys.executable, "-c", {child!r}])'
            launch = subprocess.Popen

            def test_worker(command, **kwargs):
                return launch([sys.executable, '-c', worker], **kwargs)

            with patch('admin_builds.subprocess.Popen', side_effect=test_worker):
                jobs.start('browser')
            status = jobs.status()
            deadline = time.monotonic() + 6
            while not status['tail'].strip() and time.monotonic() < deadline:
                time.sleep(.05)
                status = jobs.status()
            port = int(status['tail'])
            with self.assertRaises(ValueError):
                jobs.cancel('an-older-job')
            self.assertEqual(jobs.status()['state'], 'running')
            jobs.cancel(status['jobId'])
            status = jobs.status()
            self.assertEqual(status['state'], 'cancelled')
            self.assertIsNone(status['progress']['remaining'])
            with self.assertRaises(ValueError):
                jobs.cancel(status['jobId'])
            deadline = time.monotonic() + 3
            with socket.socket() as probe:
                while True:
                    try:
                        probe.bind(('127.0.0.1', port))
                        break
                    except OSError:
                        if time.monotonic() >= deadline:
                            raise
                        time.sleep(.05)
