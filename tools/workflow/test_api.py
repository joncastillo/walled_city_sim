"""Exercise remote workers against a disposable D1 binding."""

from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import tempfile
from threading import Thread
import unittest
from unittest.mock import patch

from api import Handler
from scene import run
import storage


class Remote(unittest.TestCase):
    def setUp(self):
        home = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.multiple(storage, HOME=home, SANDBOX=storage.d1.Sandbox()))
        self.enterContext(patch.dict(os.environ, SCENE_API_TOKEN="test", SCENE_API_REPORT_ONLY="1"))
        run("init")
        run("scene", "demo")
        self.server = self.enterContext(ThreadingHTTPServer(("127.0.0.1", 0), Handler))
        Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.shutdown)

    def post(self, command, *args, lease=None, token="test", status=200):
        client = HTTPConnection(*self.server.server_address, timeout=10)
        try:
            body = json.dumps(dict(command=command, args=args, lease=lease))
            client.request("POST", "/", body, {"Authorization": "Bearer " + token})
            response = client.getresponse()
            self.assertEqual(response.status, status)
            self.assertIn("no-store", response.getheader("Cache-Control"))
            if status == 200:
                return json.load(response)
        finally:
            client.close()

    def test_stale_publication(self):
        connection = storage.d1.Connection()
        connection.revision = 7
        connection.pending = [("insert into projects values(?)", ("a';delete from tasks;--",))]
        error = ValueError("CHECK constraint failed: revision>=0")
        with patch.object(storage.service, "query", side_effect=error) as query:
            with self.assertRaises(storage.d1.Conflict):
                connection.publish()
        sql = query.call_args.args[0]
        self.assertIn("WHEN revision=7", sql)
        self.assertNotIn("delete from tasks", sql)

    def test_reports(self):
        self.post("report", "demo", token="wrong", status=403)
        self.post("join", "run1", "one", "tree", status=403)
        self.assertEqual(self.post("report", "demo")["scene"], "demo")

    def test_competing_workers(self):
        os.environ["SCENE_API_REPORT_ONLY"] = "0"
        run("put", "tasks", json.dumps(dict(id="door", scene="demo", workflow="layout",
                                           description="Check door")))
        run("start", "run1", "demo", "layout")
        leases = [self.post("join", "run1", name, name) for name in ("one", "two")]
        self.assertNotEqual(*leases)

        def claim(token):
            return self.post("claim", "door", lease=token)

        with ThreadPoolExecutor(2) as pool:
            claims = list(pool.map(claim, leases))
        self.assertEqual([row["id"] for result in claims for row in result], ["door"])
