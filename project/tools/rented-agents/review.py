"""The owner's review of the patches helpers sent, for the merge page (merge_page.py, http://127.0.0.1:8791/review).

For each waiting patch the page shows the object's pictures on record (the original and the newest), the helper's
own words and scores, and what the patch changes. The owner accepts a patch or sends it back with a reason.

- Accept is kept in .local/fable-fleet/review.json. "Merge accepted" asks the push loop (push_loop.py) for a round of
  only those patches (merge_patches.py --reviewed). The round runs every check before anything reaches main.
- Send back tells the service at once: the patch is closed with the owner's reason, its object is offered to a
  helper again, and that helper's task carries the reason.

Result pictures are shown when evidence was attached to a contribution.
Pictures and the work board come from the service's store and are kept in .local/fable-fleet/review-cache.
"""
import json, os, pathlib, re, subprocess, sys, threading, time
from collections import deque
from merge_status import progress

ROOT = next(p for p in pathlib.Path(__file__).resolve().parents if (p / 'package.json').exists())
HERE = ROOT / '.local' / 'fable-fleet'
CACHE = HERE / 'review-cache'
VERDICTS, RECORD, ASKED = HERE / 'review.json', HERE / 'contrib.json', HERE / 'merge-requests.json'
BUSY = HERE / 'checkout-busy.txt'      # while this file is there, someone merges by hand: the loop is not started
LOOP, MODE = HERE / 'push-loop.pid', HERE / 'merge-mode.json'
FAILURE = HERE / 'push-fail.txt'
SENT_BACK = 'Sent back by the owner: '      # the service hands a note that starts so to the next helper (api.js)
STORE = 'kowloon-contributions/work/'
sys.path.insert(0, str(ROOT / 'project' / 'tools' / 'contribute'))
import owner

kept = {}      # name -> (when, answer): what the service said, asked for again after a while
missing = set()      # pictures the store does not have
direct = {'after': 0.0}      # when to ask the service itself for a picture again
started = {'at': 0.0}      # when this page last started the push loop
fetching, writing = threading.Lock(), threading.Lock()


def read(path, default):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError): return default


def ask(method, path, body=None, raw=False):
    """The service's answer, or None when it refuses or cannot be reached (owner.call ends the program on a refusal)."""
    try: return owner.call(method, path, body, raw)
    except (SystemExit, OSError): return None


def remembered(name, seconds, make):
    """make() once, and again only after so many seconds. A failed answer keeps the older one."""
    when, answer = kept.get(name, (0, None))
    if answer is None or time.time() - when >= seconds:
        fresh = make()
        if fresh is not None:
            kept[name] = (time.time(), fresh)
            answer = fresh
    return answer


def from_store(name, path):
    """Save one file of the service's store at path. False when it is not there."""
    path.parent.mkdir(parents=True, exist_ok=True)
    ran = subprocess.run('npx --offline wrangler r2 object get "%s%s" --remote --file "%s"' % (STORE, name, path), shell=True, cwd=ROOT / 'project',
                         capture_output=True, env={**os.environ, 'CI': 'true'}, timeout=180)
    return ran.returncode == 0 and path.exists() and path.stat().st_size > 0


def board():
    """The objects of the work board by key, fetched every half hour."""
    def fetch():
        saved = CACHE / 'board.json'
        if from_store('board.json', saved) or saved.exists():
            return {item['key']: item for item in read(saved, {}).get('items', []) if item.get('key')}
    return remembered('board', 1800, fetch) or {}


def waiting(fresh=False):
    """The patches that are not on main yet, as the service lists them."""
    return remembered('waiting', 0 if fresh else 120, lambda: ask('GET', 'unmerged')) or []


def sources(rows):
    """Contribution -> the board object it worked on. The service names it on each row. An older service does not;
    then its list of tries does."""
    found = {row['id']: row['source'] for row in rows if row.get('source')}
    if len(found) < len(rows):
        for thing in (remembered('tries', 600, lambda: ask('GET', 'tries')) or {}).get('objects', []):
            for one in thing['tries']:
                found.setdefault(one['id'], thing['source'])
    return found


def number(word, text):
    """The last number of 100 or less that follows this word in a helper's report."""
    return next((int(n) for n in reversed(re.findall(word + r'\D{0,12}(\d{1,3})\b', text, re.I)) if int(n) <= 100), None)


def on_record(item):
    """The pictures the project keeps of an object: first the original from before any work, when the board has one,
    then the newest three. kept marks the one the project counts: the picked one, else the newest with a score."""
    shots = (item or {}).get('shots') or []
    scored = [shot for shot in shots if shot.get('score') is not None]
    kept = next((shot for shot in scored if shot.get('pick')), scored[-1] if scored else shots[-1] if shots else None)
    original = next((shot for shot in shots if shot.get('before') or (shot.get('stage') or '').lower().startswith('original')), None)
    shown = [shot for at, shot in enumerate(shots) if shot is original or shot is kept or at >= len(shots) - 3]
    return [{'id': shot['id'], 'score': shot.get('score'), 'stage': shot.get('stage') or '', 'kept': shot is kept, 'original': shot is original}
            for shot in sorted(shown, key=lambda shot: shot is not original)]


def picture_id(value):
    value = (value or '').removeprefix('/api/contribute/')
    shot = re.fullmatch(r'shot/([0-9a-f]{64})', value)
    if shot:
        return shot[1]
    value = value.removeprefix('file/')
    return value if re.fullmatch(r'[0-9a-f]{32}\.(jpg|png|webp)', value) else ''


def listing(fresh=False):
    """Every waiting patch with what the page shows of it, and how the merging stands."""
    rows, record, verdicts, things = waiting(fresh), read(RECORD, {}), read(VERDICTS, {}), board()
    source, patches = sources(rows), []
    older_evidence = {}
    if any('current' not in row for row in rows):
        older_evidence = {row['id']: row for row in
                          (remembered('pending-evidence', 120, lambda: ask('GET', 'pending')) or [])}
    profiles = {}
    if any('pic' not in row for row in rows):
        for group in ('people', 'helpers'):
            address = 'board?period=all&by=tokens&audience=' + group
            public = remembered('review-profiles-' + group, 120, lambda: ask('GET', address)) or {}
            profiles.update((person['name'], person) for person in public.get('rows', []) if person.get('name'))
    for row in rows:
        said = verdicts.get(row['id'], {})
        if said.get('verdict') == 'reject':
            continue      # sent back a moment ago: the list in hand is a little behind
        evidence = older_evidence.get(row['id'], {}) | row
        key = row.get('object_key') or (source.get(row['id']) or '').removeprefix('board:').removeprefix('task:')
        profile = profiles.get(row.get('name'), {}) | row
        text = row.get('text') or ''
        item = things.get(key)
        patches.append({'id': row['id'], 'by': row.get('shown') or row.get('name') or '', 'model': row.get('model') or '', 'tokens': row.get('tokens') or 0,
                        'pic': profile.get('pic') or '', 'colour': profile.get('colour') or '',
                        'at': row.get('at') or '', 'title': re.sub(r'^Improve ', '', row.get('title') or 'No task'), 'object': key,
                        'own': number('score', text), 'checked': number('checked', text), 'said': text[:3000],
                        'why': record.get(row['id'], {}).get('why') or '', 'verdict': said.get('verdict', ''),
                        'merged': record.get(row['id'], {}).get('state') == 'merged',      # in this checkout, not on main yet
                        'before': picture_id(evidence.get('previous')), 'preview': picture_id(evidence.get('current') or evidence.get('completed')),
                        'pictures': on_record(item), 'status': (item or {}).get('status') or ''})
    return {'patches': patches, **status()}


def loop_runs():
    """Whether the push loop is alive. It writes its process number when it starts."""
    try: pid = int(LOOP.read_text().strip())
    except (OSError, ValueError): return False
    if os.name == 'nt':
        listed = subprocess.run(['tasklist', '/FI', 'PID eq %d' % pid, '/FO', 'CSV', '/NH'], capture_output=True, text=True).stdout
        return '"%d"' % pid in listed and 'python' in listed.lower()
    return pathlib.Path('/proc/%d' % pid).exists()


def status():
    log = HERE / 'push.log'
    try:
        with log.open(encoding='utf-8', errors='replace') as lines:
            recent = [line.rstrip()[-4000:] for line in deque(lines, maxlen=60)]
    except OSError:
        recent = []
    asked = any(one.get('ids') == 'reviewed' for one in read(ASKED, []))
    if asked and not BUSY.exists() and not loop_runs():
        start_loop()      # a request that had to wait is taken up once the checkout is free
    conflicts = conflicted()
    loop = loop_runs()
    try:
        busy = BUSY.read_text(encoding='utf-8').strip()
    except FileNotFoundError:
        busy = ''
    last = recent[-1] if recent else ''
    return {'loop': loop, 'busy': busy, 'last': last, 'log': recent, 'asked': asked,
            'progress': progress(last, recent, asked, loop, busy, failed_output() if ' fails:' in last else ''),
            'conflicted': len(conflicts), 'conflictIds': list(conflicts),
            'sentBack': sum(said.get('verdict') == 'reject' for said in read(VERDICTS, {}).values())}


def failed_output():
    try:
        with FAILURE.open(encoding='utf-8', errors='replace') as output:
            return output.read(250_000)
    except OSError:
        return ''


def details(key):
    """What one patch changes: its files with the lines added and removed, and the difference as text."""
    row = next((row for row in waiting() if row['id'] == key), None)
    if not row or not row.get('patch'):
        return None
    saved = CACHE / 'patch' / (key + '.patch')
    if not saved.exists():
        data = ask('GET', 'file/' + row['patch'], raw=True)
        if not data:
            return None
        saved.parent.mkdir(parents=True, exist_ok=True)
        saved.write_bytes(data)
    data = saved.read_bytes()
    listed = subprocess.run(['git', 'apply', '--numstat', '-'], cwd=ROOT, input=data, capture_output=True).stdout.decode('utf-8', 'replace')
    files = [dict(zip(('added', 'removed', 'path'), line.split('\t', 2))) for line in listed.splitlines() if line.count('\t') >= 2]
    text = re.sub(r'GIT binary patch\n(?:.*\n)*?(?=diff --git|\Z)', 'A picture or model file: not shown as text.\n', data.decode('utf-8', 'replace'))
    return {'files': files, 'text': text[:300000], 'cut': len(text) > 300000, 'base': (row.get('base') or '')[:9]}


def picture(name):
    """One picture on record as JPEG bytes, or None. The service shows it to the owner's key; an older service does
    not, and then the store is asked, which is slower."""
    if re.fullmatch(r'[0-9a-f]{32}\.(jpg|png|webp)', name):
        return ask('GET', 'file/' + name, raw=True)
    if not re.fullmatch(r'[0-9a-f]{64}', name) or name in missing:
        return None
    saved = CACHE / 'shot' / (name + '.jpg')
    with fetching:      # one at a time: this PC is short of memory
        if not saved.exists():
            data = ask('GET', 'shot/' + name, raw=True) if time.time() > direct['after'] else None
            if data and data[:2] == b'\xff\xd8':
                saved.parent.mkdir(parents=True, exist_ok=True)
                saved.write_bytes(data)
            else:
                direct['after'] = time.time() + 600
                if not from_store('shot/' + name, saved):
                    missing.add(name)
                    return None
    return saved.read_bytes()


def judge(key, verdict, reason=''):
    """Keep the owner's verdict on one patch: accept, reject (send back) or none. Returns what went wrong, or ''."""
    with writing:
        verdicts = read(VERDICTS, {})
        row = next((row for row in waiting() if row['id'] == key), None)
        if not row:
            return 'that patch no longer waits'
        if verdict != 'accept' and read(RECORD, {}).get(key, {}).get('state') == 'merged':
            return 'This patch is already applied in the local merge checkout. Its approval is kept while the checks are pending.'
        if verdict == 'reject':
            reason = ' '.join(reason.split())[:240]
            if len(reason) < 3:
                return 'say why, so the next helper knows'
            # A patch that still waits for review is rejected. One the service took in as it arrived is marked as
            # never to be merged. Either way its object is offered to a helper again.
            body = {'id': key, 'accept': False, 'note': SENT_BACK + reason, 'by': 'owner'} if row.get('state') == 'pending' else {'id': key, 'unfit': SENT_BACK + reason}
            try: owner.call('POST', 'review' if row.get('state') == 'pending' else 'merged', body)
            except (SystemExit, OSError) as refused:
                return 'the service did not take it: ' + str(refused)[:160]
            verdicts[key] = {'verdict': 'reject', 'reason': reason, 'title': row.get('title') or '', 'at': time.strftime('%Y-%m-%d %H:%M')}
        elif verdict == 'accept':
            verdicts[key] = {'verdict': 'accept', 'at': time.strftime('%Y-%m-%d %H:%M')}
        elif verdicts.get(key, {}).get('verdict') == 'accept':
            del verdicts[key]
        VERDICTS.write_text(json.dumps(verdicts, indent=1), encoding='utf-8')
    return ''


# Why the merge leaves a patch out when only a new try can help.
CLASHES = ('it clashes with changes made since', 'the game does not compile with it')


def conflicted():
    """The waiting patches the merge left out because they clash with newer work or do not compile: id -> why."""
    waits, verdicts = {row['id'] for row in waiting()}, read(VERDICTS, {})
    return {key: row['why'] for key, row in read(RECORD, {}).items()
            if key in waits and row.get('state') == 'left' and str(row.get('why') or '').startswith(CLASHES) and verdicts.get(key, {}).get('verdict') != 'reject'}


def send_conflicted_back():
    """Send every such patch back with the reason, so each object is offered to a helper again. Returns what happened."""
    sent = failed = 0
    for key, why in conflicted().items():
        reason = ('clashes with newer work on main' if why.startswith(CLASHES[0]) else 'the game does not compile with it') + '; redo on the current files'
        if judge(key, 'reject', reason): failed += 1
        else: sent += 1
    return '%d sent back' % sent + (', %d the service did not take' % failed if failed else '')


def accept_all(keys):
    """Accept every one of these patches that waits and has no verdict yet. Returns the ones accepted."""
    with writing:
        verdicts, waits = read(VERDICTS, {}), {row['id'] for row in waiting()}
        new = [key for key in keys if key in waits and key not in verdicts]
        for key in new:
            verdicts[key] = {'verdict': 'accept', 'at': time.strftime('%Y-%m-%d %H:%M')}
        VERDICTS.write_text(json.dumps(verdicts, indent=1), encoding='utf-8')
    return new


def ask_merge():
    """Ask the push loop for rounds of the accepted patches, and start the loop when it does not run."""
    verdicts = read(VERDICTS, {})
    count = sum(verdicts.get(row['id'], {}).get('verdict') == 'accept' for row in waiting())
    if not count:
        return 'Accept a patch first.'
    asked = read(ASKED, [])
    if not any(one.get('ids') == 'reviewed' for one in asked):
        ASKED.write_text(json.dumps(asked + [{'ids': 'reviewed', 'at': time.strftime('%H:%M:%S')}]), encoding='utf-8')
    if BUSY.exists():
        return 'Kept. The %d accepted patches are merged as soon as the merge that runs now has ended.' % count
    start_loop()
    return 'Merging the %d accepted patches. Each round is checked before it is pushed, so this takes a while.' % count


def start_loop():
    """Start the push loop when it does not run. Started here, it merges only what the page asks for."""
    if loop_runs():
        return 'it runs already'
    if BUSY.exists():
        return 'not started. ' + BUSY.read_text(encoding='utf-8').strip()
    if time.time() - started['at'] < 90:
        return 'it is starting'      # it has not written its process number yet
    started['at'] = time.time()
    MODE.write_text(json.dumps({'auto': False}), encoding='utf-8')
    out = (HERE / 'push-loop.out').open('a', encoding='utf-8')
    subprocess.Popen([sys.executable, str(ROOT / 'project' / 'tools' / 'rented-agents' / 'push_loop.py'), '30'], cwd=ROOT, stdout=out, stderr=subprocess.STDOUT,
                     creationflags=getattr(subprocess, 'CREATE_NEW_PROCESS_GROUP', 0))
    return 'started'


def command(name, body):
    """What a button of the review page asks for. said tells the owner what happened."""
    if name == 'verdict':
        problem = judge(str(body.get('id', '')), body.get('verdict'), str(body.get('reason', '')))
        return {'ok': not problem, 'said': problem, **status()}
    if name == 'accept-all':
        keys = accept_all([str(key) for key in body.get('ids', [])])
        return {'ok': True, 'accepted': keys, 'said': '%d accepted' % len(keys), **status()}
    if name == 'merge':
        return {'ok': True, 'said': ask_merge(), **status()}
    if name == 'back-conflicted':
        return {'ok': True, 'said': send_conflicted_back(), **status()}
    if name == 'loop':
        said = start_loop()
        time.sleep(2)      # give it a moment to write its process number
        return {'ok': True, 'said': 'The merge loop: ' + said, **status()}
    return {'ok': False, 'said': 'not known'}
