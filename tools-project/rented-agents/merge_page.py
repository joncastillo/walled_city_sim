"""A page on this PC to look at what the rented workers sent and merge it: fetch, see the difference, merge and push
one machine's work, or all of it.

    python tools-project/rented-agents/merge_page.py        then open http://127.0.0.1:8791

The page only asks. The push loop (push_loop.py) is the one program that uses Git in this checkout: it reads
.local/fable-fleet/merge-requests.json, merges the machines asked for (pull.py), runs every check (tsc, modules,
seams, build, the release's file list) and pushes to main only if all pass. So a button here can never push
something the checks refuse. "Automatic" on the page is .local/fable-fleet/merge-mode.json: when off, the loop
merges nothing by itself and waits for the buttons.
It listens on this PC alone (127.0.0.1) and takes commands only from its own page.
"""
import json, pathlib, re, secrets, subprocess, sys, threading, time, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = next(p for p in pathlib.Path(__file__).resolve().parents if (p / 'package.json').exists())
HERE = ROOT / '.local' / 'fable-fleet'
TOOLS = ROOT / 'tools-project' / 'rented-agents'
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
MODE, ASKED, LOG = HERE / 'merge-mode.json', HERE / 'merge-requests.json', HERE / 'push.log'
PORT = 8791
TOKEN = secrets.token_urlsafe(24)      # the page carries it; another web page cannot send commands without it
PICTURES = ('.webp', '.png', '.jpg', '.jpeg')
fetching = {'running': False, 'said': ''}


def git(*args, raw=False):
    ran = subprocess.run(['git', *args], cwd=ROOT, capture_output=True)
    return ran.stdout if raw else ran.stdout.decode('utf-8', 'replace').strip()


def read(path, default):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError): return default


def machines():
    """Every machine whose fetched work is not in this checkout yet, newest names and task lists with it."""
    names = read(HERE / 'names.json', {})
    refused = read(HERE / 'refused.json', {})
    record = read(HERE / 'refine.json', {})
    found = []
    for ref in git('for-each-ref', '--format=%(refname)', 'refs/workers').splitlines():
        mid = ref.rsplit('/', 1)[1]
        tasks = git('log', '--no-merges', '--format=%s', 'HEAD..' + ref).splitlines()
        if not tasks:
            continue
        base = git('merge-base', 'HEAD', ref)
        files = git('diff', '--name-only', base, ref).splitlines()
        status = BACKUP / mid / 'latest' / 'out' / 'status.txt'
        lines = [l for l in status.read_text(encoding='utf-8', errors='replace').splitlines() if l.count('|') >= 2][-6:] if status.exists() else []
        found.append({'id': mid, 'name': next((n for k, n in names.items() if k.startswith(mid + ':')), 'vast-' + mid), 'tasks': tasks[:40], 'count': len(tasks),
                      'files': len(files), 'pictures': sum(f.lower().endswith(PICTURES) for f in files), 'refused': mid in refused,
                      'results': [{'key': l.split('|')[0].strip(), 'score': l.split('|')[1].strip()[:12], 'weakest': l.split('|')[2].strip()[:160],
                                   'state': record.get(re.sub(r'^refine/', '', l.split('|')[0].strip()), {}).get('state', '')} for l in lines]})
    return sorted(found, key=lambda m: -m['count'])


def state():
    log = LOG.read_text(encoding='utf-8', errors='replace').splitlines()[-400:] if LOG.exists() else []
    verdicts = [l for l in log if re.search(r' (PUSHED|NOT PUSHED|nothing new to push|main conflicts)', l)]
    last = log[-1] if log else ''
    busy = bool(log) and not re.search(r' (PUSHED|NOT PUSHED|nothing new to push|main conflicts|push failed)', last)
    return {'machines': machines(), 'auto': read(MODE, {}).get('auto', True), 'asked': read(ASKED, []), 'busy': busy, 'now': last[:200] if busy else '',
            'last': verdicts[-1][:300] if verdicts else '', 'main': git('rev-parse', '--short', 'origin/main'), 'ahead': git('rev-list', '--count', 'origin/main..HEAD'),
            'fetching': fetching['running'], 'fetched': fetching['said']}


def difference(mid):
    ref = 'refs/workers/' + mid
    base = git('merge-base', 'HEAD', ref)
    files = []
    for line in git('diff', '--numstat', base, ref).splitlines():
        added, removed, path = line.split('\t', 2)
        files.append({'path': path, 'added': added, 'removed': removed, 'picture': path.lower().endswith(PICTURES),
                      'new': not git('ls-tree', '--name-only', base, '--', path)})
    text = git('diff', base, ref, '--', '.', ':!*.glb', ':!*.webp', ':!*.png', ':!*.jpg', ':!*.json')
    return {'files': files, 'text': text[:400000], 'cut': len(text) > 400000}


def fetch_all():
    fetching.update(running=True, said='fetching')
    try:
        ran = subprocess.run([sys.executable, str(TOOLS / 'pull.py'), '--fetch'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=1800)
        lines = ran.stdout.strip().splitlines()
        fetching['said'] = time.strftime('%H:%M') + ': ' + '%d machines fetched' % sum('fetched' in l for l in lines) + (', %d not reached' % sum('could not' in l for l in lines) if any('could not' in l for l in lines) else '')
    except Exception as problem:
        fetching['said'] = 'fetch failed: ' + str(problem)[:120]
    fetching['running'] = False


class Page(BaseHTTPRequestHandler):
    def log_message(self, *_): pass

    def send(self, status, body, kind='application/json'):
        data = body if isinstance(body, bytes) else (body if isinstance(body, str) else json.dumps(body)).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', kind + ('; charset=utf-8' if kind.startswith('text') or kind.endswith('json') else ''))
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        ask = dict(urllib.parse.parse_qsl(url.query))
        mid = ask.get('id', '')
        if url.path == '/':
            return self.send(200, (pathlib.Path(__file__).with_name('merge_page.html')).read_text(encoding='utf-8').replace('__TOKEN__', TOKEN), 'text/html')
        if url.path == '/api/state':
            return self.send(200, state())
        if not re.fullmatch(r'\d{5,12}', mid):
            return self.send(404, {'error': 'no such machine'})
        if url.path == '/api/difference':
            return self.send(200, difference(mid))
        if url.path == '/api/picture':
            # Only a picture that this machine's work changed, as it is before (this checkout) or after (the worker).
            path, ref = ask.get('path', ''), 'refs/workers/' + mid
            changed = git('diff', '--name-only', git('merge-base', 'HEAD', ref), ref).splitlines()
            if path not in changed or not path.lower().endswith(PICTURES):
                return self.send(404, {'error': 'not a changed picture'})
            data = git('show', ('HEAD' if ask.get('side') == 'before' else ref) + ':' + path, raw=True)
            return self.send(200 if data else 404, data, 'image/' + path.rsplit('.', 1)[1].lower().replace('jpg', 'jpeg'))
        self.send(404, {'error': 'not found'})

    def do_POST(self):
        origin = self.headers.get('Origin', '')
        if self.headers.get('X-Token') != TOKEN or (origin and origin not in ('http://127.0.0.1:%d' % PORT, 'http://localhost:%d' % PORT)):
            return self.send(403, {'error': 'only this page may send commands'})
        body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0)) or 0) or b'{}')
        if self.path == '/api/fetch':
            if not fetching['running']:
                threading.Thread(target=fetch_all, daemon=True).start()
        elif self.path == '/api/merge':
            ids = 'all' if body.get('all') else [str(i) for i in body.get('ids', []) if re.fullmatch(r'\d{5,12}', str(i))]
            if ids:
                ASKED.write_text(json.dumps(read(ASKED, []) + [{'ids': ids, 'at': time.strftime('%H:%M:%S')}]), encoding='utf-8')
        elif self.path == '/api/auto':
            MODE.write_text(json.dumps({'auto': bool(body.get('auto'))}), encoding='utf-8')
        else:
            return self.send(404, {'error': 'not found'})
        self.send(200, state())


if __name__ == '__main__':
    print('Open http://127.0.0.1:%d' % PORT, flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), Page).serve_forever()
