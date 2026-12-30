"""Start and find the local Kowloon tools without exposing them to the network."""
import argparse
from html import escape
import http.client
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit


TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parents[2]
STATE = ROOT / '.local' / 'fable-fleet'
TOKEN = secrets.token_urlsafe(24)
DEFAULT = 8791
HOST = '127.0.0.1'
started = {}
lock = threading.Lock()


def admin_page():
    try:
        branch = subprocess.check_output(
            ['git', 'branch', '--show-current'], cwd=ROOT, stderr=subprocess.DEVNULL,
            encoding='utf-8', timeout=2,
        ).strip() or 'Detached HEAD'
    except (OSError, subprocess.SubprocessError):
        branch = 'Unavailable'
    page = (TOOLS / 'admin.html').read_text(encoding='ascii')
    return (page.replace('__TOKEN__', TOKEN)
            .replace('__GIT_BRANCH__', escape(branch))
            .replace('__CHECKOUT_FOLDER__', escape(str(ROOT))))


def port_of(value):
    if not isinstance(value, str) or not value.isascii() or not value.isdecimal() or len(value) > 5:
        raise ValueError('Enter a port between 1024 and 65535.')
    port = int(value)
    if not 1024 <= port <= 65535:
        raise ValueError('Enter a port between 1024 and 65535.')
    return port


def status(port):
    try:
        with socket.create_connection((HOST, port), timeout=.6):
            pass
    except OSError:
        process = started.get(port)
        if process and process.poll() is None:
            return 'starting'
        # An unused loopback port can also time out on Windows.
        try:
            with socket.socket() as probe:
                if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
                    probe.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
                probe.bind((HOST, port))
        except OSError:
            return 'unavailable'
        return 'stopped'
    connection = http.client.HTTPConnection(HOST, port, timeout=.6)
    try:
        connection.request('GET', '/review')
        response = connection.getresponse()
        if response.status == 200 and b"Review the helpers' work" in response.read(1024):
            return 'running'
    except (OSError, http.client.HTTPException):
        pass
    finally:
        connection.close()
    return 'occupied'


def start(port):
    with lock:
        state = status(port)
        if state != 'stopped':
            return state
        for other in {DEFAULT, *started} - {port}:
            if status(other) in ('running', 'starting'):
                raise ValueError('The controller is already running on port %s. Both tools use that port.' % other)
        STATE.mkdir(parents=True, exist_ok=True)
        with (STATE / ('controller-%s.log' % port)).open('ab') as output:
            started[port] = subprocess.Popen(
                [sys.executable, '-B', '-u', str(TOOLS / 'merge_page.py'), '--port', str(port)],
                cwd=ROOT, stdin=subprocess.DEVNULL, stdout=output, stderr=subprocess.STDOUT,
                creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),
            )
        return 'starting'


class Panel(BaseHTTPRequestHandler):
    def reply(self, body, code=200):
        if isinstance(body, str):
            data, kind = body.encode(), 'text/html; charset=utf-8'
        else:
            data, kind = json.dumps(body).encode(), 'application/json'
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        self.wfile.write(data)

    def local_host(self):
        return self.headers.get('Host') == '%s:%s' % self.server.server_address

    def do_GET(self):
        if not self.local_host():
            return self.reply({'error': 'Open the local Admin address.'}, 403)
        url = urlsplit(self.path)
        if url.path == '/':
            return self.reply(admin_page())
        if url.path != '/api/controller':
            return self.reply({'error': 'Unknown tool.'}, 404)
        try:
            port = port_of(parse_qs(url.query).get('port', [''])[0])
            return self.reply({'state': status(port)})
        except ValueError as problem:
            return self.reply({'error': str(problem)}, 400)

    def do_POST(self):
        if not self.local_host() or not secrets.compare_digest(self.headers.get('X-Token', ''), TOKEN):
            return self.reply({'error': 'Open the local Admin page to start a tool.'}, 403)
        if self.path != '/api/controller':
            return self.reply({'error': 'Unknown tool.'}, 404)
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length < 1024:
                raise ValueError('Missing port.')
            body = json.loads(self.rfile.read(length))
            port = port_of(body.get('port') if isinstance(body, dict) else None)
            return self.reply({'state': start(port)})
        except (ValueError, OSError) as problem:
            return self.reply({'error': str(problem)}, 400)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=port_of, default=8790)
    args = parser.parse_args()
    with ThreadingHTTPServer((HOST, args.port), Panel) as server:
        print('Open http://%s:%s/' % (HOST, args.port), flush=True)
        server.serve_forever()
