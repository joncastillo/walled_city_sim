"""A page on this PC to look at what the rented workers sent and merge it: fetch, see the difference, merge and push
one machine's work, or all of it.

    python tools-project/rented-agents/merge_page.py        then open http://127.0.0.1:8791
                                                            http://127.0.0.1:8791/review judges single patches (review.py)

The page only asks. The push loop (push_loop.py) is the one program that uses Git in this checkout: it reads
.local/fable-fleet/merge-requests.json, merges the machines asked for (pull.py), runs every check (tsc, modules,
seams, build, the release's file list) and pushes to main only if all pass. So a button here can never push
something the checks refuse. "Automatic" on the page is .local/fable-fleet/merge-mode.json: when off, the loop
merges nothing by itself and waits for the buttons.
"Cancel task and stop" ends the agent on one machine and takes the machine out of the feeder's hands (its ready
mark is set aside, as for a helper). What it had committed is kept and already on the TX2; its unfinished objects go
back into the queue for another machine. A stopped machine that is not resumed destroys itself after 20 idle
minutes, which ends its rent.
It listens on this PC alone (127.0.0.1) and takes commands only from its own page.
"""
import json, pathlib, re, secrets, subprocess, sys, threading, time, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import review      # /review: the owner accepts single patches or sends them back

ROOT = next(p for p in pathlib.Path(__file__).resolve().parents if (p / 'package.json').exists())
HERE = ROOT / '.local' / 'fable-fleet'
TOOLS = ROOT / 'tools-project' / 'rented-agents'
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
MODE, ASKED, LOG = HERE / 'merge-mode.json', HERE / 'merge-requests.json', HERE / 'push.log'
PORT = 8791
TOKEN = secrets.token_urlsafe(24)      # the page carries it; another web page cannot send commands without it
PICTURES = ('.webp', '.png', '.jpg', '.jpeg')
fetching = {'running': False, 'said': ''}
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


def at_work():
    """The rented machines and what each holds now. The list of machines is asked for once a minute at most."""
    if time.time() - rented['at'] > 60:
        try: rented.update(at=time.time(), list=fleet['machines']())
        except Exception: rented['at'] = time.time() - 30
    assign, names, stopped, helpers = read(HERE / 'assign.json', {}), read(HERE / 'names.json', {}), read(STOPPED, {}), fleet['on_helper']()
    found = []
    for one in rented['list']:
        mid = str(one['id'])
        job = assign.get(mid, {})
        job = job if isinstance(job, dict) else {'keys': job}
        found.append({'id': mid, 'name': next((n for k, n in names.items() if k.startswith(mid + ':')), 'vast-' + mid), 'state': one.get('actual_status') or '',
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
    """The contributors' patches by what became of them (tools-project/contribute/merge_patches.py keeps the record)."""
    record = read(HERE / 'contrib.json', {})
    count = lambda state: sum(item['state'] == state for item in record.values())
    left = [{'id': key[:8], 'name': item['name'], 'tokens': item.get('tokens') or 0, 'why': item.get('why') or ''} for key, item in record.items() if item['state'] == 'left']
    return {'accepted': count('accepted'), 'merged': count('merged'), 'left': left[:60]}


def state():
    log = LOG.read_text(encoding='utf-8', errors='replace').splitlines()[-400:] if LOG.exists() else []
    verdicts = [l for l in log if re.search(r' (PUSHED|NOT PUSHED|nothing new to push|main conflicts)', l)]
    last = log[-1] if log else ''
    busy = bool(log) and not re.search(r' (PUSHED|NOT PUSHED|nothing new to push|main conflicts|push failed)', last)
    return {'machines': machines(), 'auto': read(MODE, {}).get('auto', True), 'asked': read(ASKED, []), 'busy': busy, 'now': last[:200] if busy else '',
            'last': verdicts[-1][:300] if verdicts else '', 'main': git('rev-parse', '--short', 'origin/main'), 'ahead': git('rev-list', '--count', 'origin/main..HEAD'),
            'fetching': fetching['running'], 'fetched': fetching['said'], 'work': at_work(), 'patches': patches()}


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

    def send(self, status, body, kind='application/json', keep=False):
        data = body if isinstance(body, bytes) else (body if isinstance(body, str) else json.dumps(body)).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', kind + ('; charset=utf-8' if kind.startswith('text') or kind.endswith('json') else ''))
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'private, max-age=86400' if keep else 'no-store')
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
        if url.path == '/review':
            return self.send(200, pathlib.Path(__file__).with_name('merge_review.html').read_text(encoding='utf-8').replace('__TOKEN__', TOKEN), 'text/html')
        if url.path == '/api/review':
            return self.send(200, review.listing(fresh='fresh' in ask))
        if url.path == '/api/review/status':
            return self.send(200, review.status())
        if url.path == '/api/review/patch':
            found = review.details(mid) if re.fullmatch(r'[0-9a-f-]{36}', mid) else None
            return self.send(200 if found else 404, found or {'error': 'no such patch'})
        if url.path == '/api/review/picture':
            data = review.picture(mid)
            return self.send(200 if data else 404, data or b'', 'image/jpeg', keep=bool(data))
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
            ids = 'contributors' if body.get('contributors') else 'all' if body.get('all') else [str(i) for i in body.get('ids', []) if re.fullmatch(r'\d{5,12}', str(i))]
            if ids:
                ASKED.write_text(json.dumps(read(ASKED, []) + [{'ids': ids, 'at': time.strftime('%H:%M:%S')}]), encoding='utf-8')
        elif self.path in ('/api/stop', '/api/resume'):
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
    print('Open http://127.0.0.1:%d' % PORT, flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), Page).serve_forever()
