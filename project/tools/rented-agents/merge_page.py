"""The pages on this PC for the helpers' work. How to use them: docs/merge-patches.md

    python project/tools/rented-agents/merge_page.py        then open http://127.0.0.1:8791

http://127.0.0.1:8791            review single patches, accept them or send them back, merge the accepted (review.py)
http://127.0.0.1:8791/machines   the rented machines, what each holds, and Cancel task and stop
http://127.0.0.1:8791/fleet      rent, start, finish and destroy machines (manage.py)

The pages only ask. The push loop (push_loop.py) is the one program that uses Git in this checkout: it reads
.local/fable-fleet/merge-requests.json, merges the patches asked for, runs every check (tsc, modules, seams, build,
the release's file list) and pushes to main only if all pass. So a button here can never push something the checks
refuse. "Automatic" is .local/fable-fleet/merge-mode.json: when off, the loop merges nothing by itself.
"Cancel task and stop" ends the agent on one machine and takes the machine out of the feeder's hands (its ready
mark is set aside, as for a helper). What it had committed is kept and already on the TX2; its unfinished objects go
back into the queue for another machine. A stopped machine that is not resumed destroys itself after 20 idle
minutes, which ends its rent.
Until 2026-12-26 a first page fetched each machine's whole branch and merged it. Helpers send patches now, so it is gone.
It listens on this PC alone (127.0.0.1) and takes commands only from its own page.
"""
import json, os, pathlib, re, secrets, subprocess, sys, threading, time, urllib.parse
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import manage      # /fleet: rent, start, finish and destroy machines
import codex_device
import character_task
from fleet_status import FleetStatus
import review      # /review: the owner accepts single patches or sends them back

ROOT = next(p for p in pathlib.Path(__file__).resolve().parents if (p / 'package.json').exists())
HERE = ROOT / '.local' / 'fable-fleet'
TOOLS = pathlib.Path(__file__).resolve().parent
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
MODE, ASKED, LOG = HERE / 'merge-mode.json', HERE / 'merge-requests.json', HERE / 'push.log'
PORT = 8791
dashboard = FleetStatus()
TOKEN = secrets.token_urlsafe(24)      # the page carries it; another web page cannot send commands without it
STOPPED = HERE / 'stopped.json'      # machines the owner stopped from the page
fleet = {}
exec((TOOLS / 'fleet.py').read_text(encoding='utf-8').rsplit('cmd = sys.argv', 1)[0].replace('__file__', repr(str(TOOLS / 'fleet.py'))), fleet)      # machines(), ssh()
rented = {'at': 0, 'list': []}
# After the stop it lists the objects this job had finished (the status lines added since the job began), or says
# that the start of the job is not known.
STOP = ('tmux -L fable kill-server 2>/dev/null; pkill -f "[c]laude -p"; [ -f /workspace/fable/ready ] && mv /workspace/fable/ready /workspace/fable/ready.stopped; '
        'sleep 1; pgrep -f "[c]laude -p" >/dev/null && echo STILL RUNNING || echo stopped; L=/workspace/fable/job.lines; '
        '[ -f $L ] && tail -n +$(( $(cat $L) + 1 )) /workspace/fable/out/status.txt 2>/dev/null | cut -d"|" -f1 | sed "s/^/finished: /" || echo start unknown')
REQUEUE = HERE / 'requeue.json'      # jobs taken from stopped machines; the feeder puts them at the front of the queue
RESUME = '[ -f /workspace/fable/ready.stopped ] && mv /workspace/fable/ready.stopped /workspace/fable/ready; [ -f /workspace/fable/ready ] && echo ready || echo NOT READY'


@lru_cache(maxsize=1)
def review_faces():
    """Bundle the same avatar drawings the game uses."""
    script = ("const { buildSync } = require('esbuild'); "
              "process.stdout.write(buildSync({ entryPoints: ['project/apps/faces.ts'], "
              "bundle: true, format: 'esm', write: false }).outputFiles[0].contents)")
    return subprocess.check_output(['node', '-e', script], cwd=ROOT, stderr=subprocess.PIPE, timeout=10)


def git(*args, raw=False):
    ran = subprocess.run(['git', *args], cwd=ROOT, capture_output=True)
    return ran.stdout if raw else ran.stdout.decode('utf-8', 'replace').strip()


def read(path, default):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError): return default


def at_work():
    """The rented machines and what each holds now. The list of machines is asked for once a minute at most."""
    if time.time() - rented['at'] > 60:
        try: rented.update(at=time.time(), list=fleet['machines']())
        except Exception: rented['at'] = time.time() - 30
    assign, names, stopped, helpers = read(HERE / 'assign.json', {}), read(HERE / 'names.json', {}), read(STOPPED, {}), fleet['on_helper']()
    found = []
    selected = manage.settings()['model']
    for one in rented['list']:
        mid = str(one['id'])
        model = selected if mid in helpers or mid not in assign else 'sonnet' if isinstance(assign[mid], dict) else 'fable'
        job = assign.get(mid, {})
        job = job if isinstance(job, dict) else {'keys': job}
        found.append({'id': mid, 'name': fleet['nickname'](one, model, roster=names), 'state': one.get('actual_status') or '',
                      'task': [job.get('titles', {}).get(key, key) for key in job.get('keys', [])][:8], 'stopped': stopped.get(mid, ''),
                      'helper': mid in helpers})      # a helper takes its tasks from the contributor page, not from here
    return found


def hand_on(mid, finished, unsure):
    """Ask the feeder to give the unfinished objects of a stopped machine's job to the next free machine."""
    job = read(HERE / 'assign.json', {}).get(mid)
    briefs = sorted(HERE.glob('feed-%s-*.md' % mid), key=lambda f: f.stat().st_mtime)
    if not job or not briefs:
        return ', it held no job'
    job = job if isinstance(job, dict) else {'model': 'fable', 'keys': job}
    left = [key for key in job['keys'] if key not in finished]
    if not left:
        return ', its job was finished'
    if any(key.startswith(character_task.PREFIX) for key in left):
        return ', character fit held for local review and reissue'
    # The brief it worked from goes on as it is, with a note on top about what is done already.
    note = ('Another machine began this job and was stopped by the owner. ' +
            ('Finished already, skip these: %s. ' % ', '.join(sorted(finished)) if finished else '') +
            ('Some objects may be finished already: look before you redo one. ' if unsure else '') + 'Do the others as written below.\n\n')
    brief = HERE / ('feed-handed-on-%s-%s.md' % (mid, time.strftime('%H%M%S')))
    brief.write_text(note + briefs[-1].read_text(encoding='utf-8'), encoding='utf-8')
    asked = read(REQUEUE, []) + [{'from': mid, 'model': job['model'], 'keys': left, 'titles': job.get('titles', {}), 'lines': [], 'template': brief.name}]
    REQUEUE.write_text(json.dumps(asked), encoding='utf-8')
    return ', %d unfinished object(s) go back to the front of the queue' % len(left)


def control(mid, stop):
    """Stop the agent on one machine and hold the machine, or give it back to the feeder."""
    one = next((m for m in fleet['machines']() if str(m['id']) == mid), None)
    if not one: return 'no such machine'
    if mid in fleet['on_helper'](): return 'it works for the contributor page; stop it there'
    if stop and one.get('actual_status') != 'running':
        # It cannot be reached, so nothing runs there to stop: its job is only handed on.
        answer = ['stopped', 'start unknown']
    else:
        answer = fleet['ssh'](one, STOP if stop else RESUME, timeout=60).stdout.decode('utf-8', 'replace').strip().splitlines() or ['no answer']
    said = answer[0]
    if stop and said == 'stopped':
        said += hand_on(mid, {line[10:].strip() for line in answer if line.startswith('finished: ')}, 'start unknown' in answer)
    stopped = read(STOPPED, {})
    if stop: stopped[mid] = time.strftime('%H:%M')
    else: stopped.pop(mid, None)
    STOPPED.write_text(json.dumps(stopped), encoding='utf-8')
    return said


def patches():
    """The contributors' patches by what became of them (tools/contribute/merge_patches.py keeps the record)."""
    record = read(HERE / 'contrib.json', {})
    count = lambda state: sum(item['state'] == state for item in record.values())
    left = [{'id': key[:8], 'name': item['name'], 'tokens': item.get('tokens') or 0, 'why': item.get('why') or ''} for key, item in record.items() if item['state'] == 'left']
    return {'accepted': count('accepted'), 'merged': count('merged'), 'left': left[:60]}


def state():
    log = LOG.read_text(encoding='utf-8', errors='replace').splitlines()[-400:] if LOG.exists() else []
    verdicts = [l for l in log if re.search(r' (PUSHED|NOT PUSHED|nothing new to push|main conflicts)', l)]
    last = log[-1] if log else ''
    busy = bool(log) and not re.search(r' (PUSHED|NOT PUSHED|nothing new to push|main conflicts|push failed)', last)
    return {'loop': review.loop_runs(), 'auto': read(MODE, {}).get('auto', True), 'asked': read(ASKED, []), 'busy': busy, 'now': last[:200] if busy else '',
            'last': verdicts[-1][:300] if verdicts else '', 'main': git('rev-parse', '--short', 'origin/main'), 'ahead': git('rev-list', '--count', 'origin/main..HEAD'), 'work': at_work(), 'patches': patches()}


def manage_fleet(command, body):
    """Run one manage.py command beside the server: renting and setting up take minutes. Its lines go to manage.log."""
    if not isinstance(body, dict):
        return 400, {'error': 'Invalid fleet request.'}
    request_id = body.get('request_id', '')
    if not isinstance(request_id, str) or not re.fullmatch('[A-Za-z0-9_-]{0,64}', request_id):
        return 400, {'error': 'Invalid request ID.'}
    if command == 'rent':
        count = body.get('count')
        if type(count) is not int or not 1 <= count <= 15:
            return 400, {'error': 'Choose 1 to 15 machines.'}
        model = body.get('model')
        if model is not None and model not in manage.MODELS:
            return 400, {'error': 'Choose a valid rental model.'}
        words = [str(count)] + ([model] if model is not None else [])
    elif command == 'settings':
        manage.settings(manage.checked(body))
        return 200, {'said': 'Settings saved.'}
    elif command in ('start', 'finish', 'destroy', 'pause', 'resume', 'stop', 'apply', 'cancel-start'):
        ids = body.get('ids')
        if not isinstance(ids, list) or not ids or not all(re.fullmatch(r'[0-9]{5,12}', str(mid)) for mid in ids):
            return 400, {'error': 'Choose at least one valid rental.'}
        words = list(dict.fromkeys(map(str, ids)))
        if command == 'cancel-start':
            return dashboard.cancel_start(words)
        if command == 'destroy' and body.get('nowipe') is True:
            words.append('--no-wipe')
    else:
        return 404, {'error': 'Unknown fleet command.'}
    if command in ('rent', 'start') and body.get('after_login') is True:
        if command == 'rent' and (body.get('model') or manage.settings()['model']) != 'astra':
            return 409, {'error': 'This sign-in option requires an OpenAI rental.'}
        words.append('--after-login')
    return dashboard.submit(command, words, request_id, run_manage)


def run_manage(command, words, receipt=None):
    manage.LOG.parent.mkdir(parents=True, exist_ok=True)
    with manage.LOG.open('a', encoding='utf-8') as log:
        return subprocess.Popen([sys.executable, '-u', '-X', 'utf8', str(TOOLS / 'manage.py'), command, *words], cwd=ROOT, stdin=subprocess.DEVNULL,
                         env=dict(os.environ, KOWLOON_FLEET_RECEIPT=str(receipt or '')),
                         stdout=log, stderr=log, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))


def keeper():
    """Every 4 minutes, one `manage.py keep`, never two at a time. It works only while this server runs."""
    last = None
    while True:
        time.sleep(240)
        s = manage.settings()
        if (s['restart'] or s['hold']) and (last is None or last.poll() is not None):
            last = run_manage('keep', [])


class Page(BaseHTTPRequestHandler):
    def log_message(self, *_): pass

    def send(self, status, body, kind='application/json', keep=False, filename=None):
        data = body if isinstance(body, bytes) else (body if isinstance(body, str) else json.dumps(body)).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', kind + ('; charset=utf-8' if kind.startswith('text') or kind.endswith('json') else ''))
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'private, max-age=86400' if keep else 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'no-referrer')
        if filename:
            self.send_header('Content-Disposition', f'attachment; filename="{filename}"')
            self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        ask = dict(urllib.parse.parse_qsl(url.query))
        mid = ask.get('id', '')
        if url.path in ('/', '/review'):
            return self.send(200, pathlib.Path(__file__).with_name('merge_review.html').read_text(encoding='utf-8').replace('__TOKEN__', TOKEN), 'text/html')
        if url.path == '/machines':
            return self.send(200, pathlib.Path(__file__).with_name('machines_page.html').read_text(encoding='utf-8').replace('__TOKEN__', TOKEN), 'text/html')
        if url.path == '/review-faces.js':
            try: return self.send(200, review_faces(), 'text/javascript')
            except (OSError, subprocess.SubprocessError):
                return self.send(503, {'error': 'Avatar drawings are unavailable'})
        if url.path == '/fleet-robot.js':
            return self.send(200, (TOOLS.parents[1] / 'apps/robot.ts').read_bytes(), 'text/javascript')
        if url.path == '/fleet':
            return self.send(200, pathlib.Path(__file__).with_name('fleet_page.html').read_text(encoding='utf-8').replace('__TOKEN__', TOKEN), 'text/html')
        if url.path in ('/fleet.css', '/fleet.js'):
            kind = 'text/css' if url.path.endswith('.css') else 'text/javascript'
            return self.send(200, pathlib.Path(__file__).with_name(url.path[1:]).read_bytes(), kind)
        if url.path == '/api/fleet/status':
            return self.send(200, dashboard.snapshot(fresh=ask.get('refresh') == '1'))
        if url.path == '/api/fleet/log':
            return self.send(200, {'lines': manage.recent_log()})
        if url.path == '/api/fleet':
            try: return self.send(200, manage.overview())
            except Exception as problem: return self.send(200, {'error': 'Vast did not answer: ' + str(problem)[:120]})
        if url.path == '/api/state':
            return self.send(200, state())
        if url.path == '/api/review':
            return self.send(200, review.listing(fresh='fresh' in ask))
        if url.path == '/api/review/status':
            return self.send(200, review.status())
        if url.path == '/api/review/failure':
            output = review.failed_output()
            return self.send(200 if output else 404, output or 'No check output is available.', 'text/plain')
        if url.path == '/api/review/patch':
            found = review.details(mid) if re.fullmatch(r'[0-9a-f-]{36}', mid) else None
            return self.send(200 if found else 404, found or {'error': 'no such patch'})
        if url.path == '/api/review/picture':
            data = review.picture(mid)
            kind = {'png': 'image/png', 'webp': 'image/webp'}.get(mid.rsplit('.', 1)[-1], 'image/jpeg')
            return self.send(200 if data else 404, data or b'', kind, keep=bool(data))
        self.send(404, {'error': 'not found'})

    def rental_accepts_codex(self, mid):
        config = manage.settings()['model']
        machine = next((row for row in dashboard.snapshot()['machines'] if row['id'] == mid), {})
        return (machine.get('model') or config) == 'astra'

    def download_login(self, body):
        """Only an explicit request from the local fleet page may prepare a sign-in."""
        if not isinstance(body, dict) or not re.fullmatch('[0-9]{5,12}', str(body.get('id', ''))):
            return self.send(400, {'error': 'Choose a rental.'})
        mid, platform, method = str(body['id']), body.get('platform'), body.get('method')
        if platform not in ('windows', 'unix') or method not in ('device', 'browser'):
            return self.send(400, {'error': 'Choose a system and a sign-in method.'})
        if not self.rental_accepts_codex(mid):
            return self.send(409, {'error': 'This rental is assigned to Claude.'})
        try:
            machine = next(iter(manage.chosen({mid})), None)
            if not machine or machine.get('actual_status') != 'running' or not machine.get('ssh_host'):
                return self.send(409, {'error': 'This rental is unavailable. Refresh the fleet and try again.'})
            ext, data = manage.fleet['codex_download'](machine, platform, method)
        except Exception:
            return self.send(503, {'error': 'Could not prepare sign-in. Check that the rental is ready, needs sign-in and has SSH access.'})
        return self.send(200, data, 'application/octet-stream', filename=f'codex-login-{mid}.{ext}')

    def device_login(self, body):
        if not isinstance(body, dict) or not re.fullmatch('[0-9]{5,12}', str(body.get('id', ''))):
            return self.send(400, {'error': 'Choose a rental.'})
        if not self.rental_accepts_codex(str(body['id'])):
            return self.send(409, {'error': 'This rental is assigned to Claude.'})
        self.send_response(200)
        self.send_header('Content-Type', 'application/x-ndjson')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Connection', 'close')
        self.end_headers()

        def send(update):
            self.wfile.write((json.dumps(update) + '\n').encode('ascii'))
            self.wfile.flush()

        try:
            codex_device.run(str(body['id']), send)
        except (ConnectionError, TimeoutError):
            pass  # Closing this sign-in dialog also closes the dedicated SSH connection.

    def do_POST(self):
        origin = self.headers.get('Origin', '')
        if self.headers.get('X-Token') != TOKEN or (origin and origin not in ('http://127.0.0.1:%d' % PORT, 'http://localhost:%d' % PORT)):
            return self.send(403, {'error': 'only this page may send commands'})
        try:
            length = int(self.headers.get('Content-Length', 0))
            if not 0 <= length <= 65536:
                return self.send(413, {'error': 'Too much data.'})
            body = json.loads(self.rfile.read(length) or b'{}')
        except (ValueError, UnicodeError):
            return self.send(400, {'error': 'Invalid request.'})
        if self.path == '/api/fleet/codex-device':
            if origin != 'http://' + self.headers.get('Host', ''):
                return self.send(403, {'error': 'Start sign-in from this Fleet page.'})
            return self.device_login(body)
        if self.path == '/api/fleet/codex-download':
            return self.download_login(body)
        if self.path.startswith('/api/fleet/'):
            return self.send(*manage_fleet(self.path[11:], body))
        if self.path in ('/api/stop', '/api/resume'):
            mid = str(body.get('id', ''))
            if not re.fullmatch(r'\d{5,12}', mid):
                return self.send(404, {'error': 'no such machine'})
            try: said = control(mid, self.path == '/api/stop')
            except Exception as problem: said = 'failed: ' + str(problem)[:120]
            return self.send(200, dict(state(), said=mid + ': ' + said))
        elif self.path.startswith('/api/review/'):
            return self.send(200, review.command(self.path[12:], body))
        elif self.path == '/api/auto':
            MODE.write_text(json.dumps({'auto': bool(body.get('auto'))}), encoding='utf-8')
        else:
            return self.send(404, {'error': 'not found'})
        self.send(200, state())


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description='Start the local Kowloon controller.')
    parser.add_argument('--port', type=int, default=PORT)
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error('port must be between 1024 and 65535')
    PORT = args.port
    print('Open http://127.0.0.1:%d' % PORT, flush=True)
    threading.Thread(target=keeper, daemon=True).start()
    ThreadingHTTPServer(('127.0.0.1', PORT), Page).serve_forever()
