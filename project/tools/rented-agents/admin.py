"""Start and find the local Kowloon tools without exposing them to the network."""
import argparse
import errno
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

from admin_builds import Builds, DEPLOYMENTS, RECIPES, review_release, run_build


TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parents[2]
STATE = ROOT / '.local' / 'fable-fleet'
TOKEN = secrets.token_urlsafe(24)
DEFAULT = 8791
ADMIN_PORT = 8790
HOST = '127.0.0.1'
started = {}
lock = threading.Lock()
builds = Builds(ROOT)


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
        if url.path in ('/api/build', '/api/deploy'):
            if not self.authorized():
                return self.reply({'error': 'Open the local Admin page to view builds.'}, 403)
            if url.path == '/api/deploy':
                try:
                    target = parse_qs(url.query).get('target', ['deploy'])[0]
                    return self.reply({'commit': review_release(ROOT, target)})
                except (ValueError, OSError, subprocess.TimeoutExpired) as problem:
                    return self.reply({'error': str(problem)}, 400)
            return self.reply({
                'targets': {key: label for key, (label, _) in RECIPES.items()},
                'deployments': DEPLOYMENTS,
                **builds.status(),
            })
        if url.path != '/api/controller':
            return self.reply({'error': 'Unknown tool.'}, 404)
        try:
            port = port_of(parse_qs(url.query).get('port', [''])[0])
            return self.reply({'state': status(port)})
        except ValueError as problem:
            return self.reply({'error': str(problem)}, 400)

    def authorized(self):
        token = self.headers.get('X-Token', '')
        return self.local_host() and token.isascii() and secrets.compare_digest(token, TOKEN)

    def do_POST(self):
        if not self.authorized():
            return self.reply({'error': 'Open the local Admin page to start a tool.'}, 403)
        if self.path not in ('/api/controller', '/api/build', '/api/deploy', '/api/cancel'):
            return self.reply({'error': 'Unknown tool.'}, 404)
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length < 1024:
                raise ValueError('Missing request.')
            body = json.loads(self.rfile.read(length))
            if not isinstance(body, dict):
                raise ValueError('Expected a JSON object.')
            if self.path == '/api/cancel':
                builds.cancel(body.get('jobId'))
                return self.reply(builds.status())
            if self.path == '/api/build':
                builds.start(body.get('target'), body.get('mode', 'resume'))
                return self.reply(builds.status(), 202)
            if self.path == '/api/deploy':
                builds.deploy(body.get('confirm'), body.get('target'), body.get('mode', 'resume'))
                return self.reply(builds.status(), 202)
            port = port_of(body.get('port'))
            return self.reply({'state': start(port)})
        except (ValueError, OSError, subprocess.TimeoutExpired) as problem:
            return self.reply({'error': str(problem)}, 400)


class AdminServer(ThreadingHTTPServer):
    # On Windows SO_REUSEADDR lets different checkouts share the same
    # listener address. Their page and build requests use different tokens.
    allow_reuse_address = os.name != 'nt'

    def server_bind(self):
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def open_panel(port=None):
    requested = ADMIN_PORT if port is None else port
    try:
        return AdminServer((HOST, requested), Panel)
    except OSError as error:
        if error.errno != errno.EADDRINUSE and getattr(error, 'winerror', None) not in (10013, 10048):
            raise
        if port is not None:
            raise SystemExit(f'Admin port {port} is unavailable. Omit --port to use a free port.') from error
        # Let the OS reserve a free port atomically. Leave 8791 for the controller.
        return AdminServer((HOST, 0), Panel)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=port_of, help='require this port instead of choosing a free one')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--list-builds', action='store_true', help='list the build targets on this host')
    mode.add_argument('--build', choices=RECIPES, help='run a build in this terminal')
    mode.add_argument('--start-tools', type=port_of, metavar='PORT', help='start the merge and fleet controller')
    args = parser.parse_args()
    if args.list_builds:
        for name, (label, _) in RECIPES.items():
            print(f'{name:14} {label}')
        sys.exit(0)
    if args.build:
        sys.exit(run_build(ROOT, args.build))
    if args.start_tools:
        try:
            state = start(args.start_tools)
        except (ValueError, OSError) as problem:
            sys.exit(str(problem))
        if state not in ('running', 'starting'):
            sys.exit(f'Tool server port {args.start_tools} is {state}.')
        print(f'Tool server {state} at http://{HOST}:{args.start_tools}/review')
        sys.exit(0)
    with open_panel(args.port) as server:
        print('Open http://%s:%s/' % server.server_address, flush=True)
        server.serve_forever()
