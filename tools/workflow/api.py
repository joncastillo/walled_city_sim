"""Trusted worker API over a private tunnel. No file or shell access."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import json
import secrets
import sqlite3
from scene import run


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not secrets.compare_digest(
            self.headers.get("Authorization", ""),
            "Bearer " + os.environ["SCENE_API_TOKEN"],
        ):
            return self.send_error(403)
        try:
            n = int(self.headers["Content-Length"])
            if not 0 < n <= 1048576:
                raise ValueError()
            body = json.loads(self.rfile.read(n))
            command = body["command"]
            if command not in (
                "report",
                "join",
                "claim",
                "finish",
                "heartbeat",
                "leave",
                "charge",
                "acquire",
                "free",
                "test",
                "submit",
                "present",
                "judge",
                "integrate",
                "note",
                "score",
                "escalate",
                "color-defect",
            ):
                raise ValueError("Unsupported command")
            result = run(command, *body.get("args", []), lease=body.get("lease"))
            data = json.dumps(result).encode()
        except (ValueError, KeyError, TypeError, IndexError, sqlite3.Error):
            return self.send_error(400)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(data)


def serve(port):
    if not os.getenv("SCENE_API_TOKEN"):
        raise ValueError("Set SCENE_API_TOKEN outside Git")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
