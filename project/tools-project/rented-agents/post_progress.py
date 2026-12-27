"""Posts what the rented workers report to the review page: one entry per job, with the worker's own score out of
100, what it named as weakest, what it changed, and its newest capture when it saved one.

    python tools-project/rented-agents/post_progress.py [--dry]

It reads the copies that `fleet.py collect` keeps on this PC (D:/dev/vast-backup/fable/ID/latest/out/status.txt, one
line per job: KEY | score | weakest | changed) and .local/fable-fleet/assign.json (what each machine holds now).
Status is honest: Done only when more tries stopped bringing gain (refine_queue.py) and the machine's commits are on
origin/main; Processing while it is still being refined or a live machine holds the work; Pending when the machine is gone and its work is not merged. Every line is posted once
(.local/fable-fleet/posted.json), and once more when its status changes. Scores are the worker's own judgement and the note says so.
"""
import datetime, hashlib, json, pathlib, re, subprocess, sys, time
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT.parent / '.local' / 'fable-fleet'
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
LEDGER = HERE / 'posted.json'
ROAD = ('vehicle/', 'street/', 'photo/study-', 'refine/photo/', 'fold/', 'photo/blue6', 'city3/', 'city4/', 'ttt-')
ALLEY = ('lane-', 'shop-lane', 'street-')
NOT_OBJECTS = ('note', 'the', 'what', 'merge', 'reconcile', 'inventory')
ZONE = ROOT / 'world' / 'kowloon' / 'ground' / 'tung-tau-tsuen' / 'fable-zone' / 'objects'
BOARD = ROOT / '.local' / 'board' / 'gallery.json'
STATES = ('Done', 'Processing', 'Pending', None)
NEWS = HERE / 'news.json'      # the newest results, for the public progress page
fresh_news = []
stamp = lambda seconds: datetime.datetime.fromtimestamp(seconds, datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def group(key):
    """The review page group a new entry goes under."""
    if (ZONE / (key.split()[0] + '.ts')).exists(): return 'Fable zone'
    if key.startswith(ROAD): return 'Tung Tau Tsuen Road'
    if key.startswith(ALLEY): return 'Shops and alley'
    if key.startswith(('queue/', 'b1-')): return 'Building 1'
    return 'Rented workers'


def git(*words):
    return subprocess.run(['git', *words], cwd=ROOT, capture_output=True, text=True).returncode


def slug(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')[:60]


def picture(folder, mid, key):
    """The worker's newest capture, as a JPEG no wider than 1600 px, or None."""
    found = [p for p in (folder / 'out').rglob('*') if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp') and 'texture-requests' not in p.parts]
    if not found: return None
    newest = max(found, key=lambda p: p.stat().st_mtime)
    target = HERE / 'posts' / ('%s-%s.jpg' % (mid, slug(key)))
    target.parent.mkdir(exist_ok=True)
    try:
        with Image.open(newest) as im:
            im = im.convert('RGB'); im.thumbnail((1600, 1600)); im.save(target, quality=86)
    except Exception:
        return None
    return target, datetime.datetime.fromtimestamp(newest.stat().st_mtime, datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), newest.stem


def events():
    posted = json.loads(LEDGER.read_text()) if LEDGER.exists() else {}
    assign = json.loads((HERE / 'assign.json').read_text())
    names = json.loads((HERE / 'names.json').read_text()) if (HERE / 'names.json').exists() else {}
    known = {row['key'] for row in json.loads(BOARD.read_text(encoding='utf8'))} if BOARD.exists() else set()
    record = json.loads((HERE / 'refine.json').read_text(encoding='utf-8')) if (HERE / 'refine.json').exists() else {}
    entry = lambda key: key if key in known else 'worker/' + key      # an object already on the page keeps its own row
    made = []
    seed = not NEWS.exists()      # the first time, the last result of every machine starts the list
    fresh_news.clear()
    for folder in sorted(BACKUP.glob('*/latest')):
        mid = folder.parent.name
        job = assign.get(mid, {})
        job = job if isinstance(job, dict) else {'keys': job, 'model': 'fable'}
        now = job.get('model', 'sonnet')
        tars = list(folder.parent.glob('*.tar.gz'))
        alive = bool(tars) and time.time() - max(t.stat().st_mtime for t in tars) < 2400
        fetched = git('rev-parse', '-q', '--verify', 'refs/workers/' + mid) == 0      # machines from before pull.py kept refs have none
        merged = fetched and git('merge-base', '--is-ancestor', 'refs/workers/' + mid, 'origin/main') == 0
        status = folder / 'out' / 'status.txt'
        lines = [l for l in status.read_text(encoding='utf-8', errors='replace').splitlines() if l.count('|') >= 2] if status.exists() else []
        told = set()
        for n, line in enumerate(lines):
            parts = [p.strip() for p in line.split('|')]
            key, told_score, weakest, changed = parts[0], parts[1], parts[2], ' | '.join(parts[3:])
            told.add(key)
            if re.split(r'[ /]', key)[0] in NOT_OBJECTS: continue      # worker notes and photo tile lists are not objects
            model = 'fable' if group(key) == 'Fable zone' else 'sonnet' if now == 'fable' else now      # the zone is Fable's alone
            who = names.get('%s:%s' % (mid, model)) or 'vast-%s (%s)' % (mid, model.capitalize())
            uid = 'fable-ttt-fleet-%s-%s-%s' % (mid, slug(key)[:40], hashlib.sha1(line.encode()).hexdigest()[:8])
            first = uid not in posted
            number = re.match(r'\d+', told_score)
            score = int(number.group()) if number and int(number.group()) <= 100 and not key.startswith('inventory/') else None
            refined = record.get(re.sub(r'^refine/|\s*\(refined\)$', '', key), {})
            good = refined.get('state') in ('done', 'stalled')      # the last tries brought no gain (refine_queue.py)
            state = ('Done' if good else 'Processing') if merged else 'Processing' if alive else 'Pending' if fetched else None
            if first or (seed and n == len(lines) - 1):
                checked = re.search(r'\|\s*checked\s+(\d{1,3})', changed)
                fresh_news.append({'id': uid, 'at': stamp(time.time() if first and not seed else status.stat().st_mtime), 'by': who, 'model': 'Claude ' + model.capitalize(),
                                   'title': job.get('titles', {}).get(key) or key.replace('/', ' / '), 'group': group(key), 'own': score,
                                   'checked': int(checked.group(1)) if checked and int(checked.group(1)) <= 100 else None,
                                   'weakest': weakest[:160], 'changed': re.sub(r'\s*\|\s*checked.*$', '', changed)[:260]})
            if not first:
                if posted[uid] not in STATES: posted[uid] = state      # ledgers written before states were kept
                if posted[uid] == state: continue
                uid += '-' + str(state).lower()      # the work has moved on, for example it reached main: say so once
                if uid in posted: continue
            rule = ' Try %d; best check score %s. There is no pass mark: it is refined until several tries in a row bring no gain.' % (len(refined.get('tries', [])), refined.get('best') or 'none yet')
            if good: rule = ' Finished: the last tries brought no gain. Best check score %s; the best try is kept.' % refined.get('best')
            if good: rule = ' A checker gave it %s of 100.' % refined.get('best')
            why = rule if merged else ' Not on main yet.' + rule if alive else ' The machine is gone; its work is saved on the PC but not merged.' if fetched else ' The machine is gone and its merge was not recorded here.'
            note = ('%s, Claude %s.%s %sWeakest: %s. Changed: %s' % (who, model.capitalize(), why, 'Own score %d of 100 (no independent checker). ' % score if score is not None else '', weakest, changed))[:600]
            event = {'id': uid, 'key': entry(key), 'group': group(key), 'title': job.get('titles', {}).get(key) or key.replace('/', ' / '),
                     'note': note}
            if state: event['status'] = state      # with no record the entry keeps the status it has
            shot = picture(folder, mid, key) if first and n == len(lines) - 1 and score is not None else None
            if shot:
                event['shot'] = {'view': 'Worker capture', 'stage': shot[2][:40], 'src': str(shot[0].relative_to(ROOT)).replace('\\', '/'), 'score': score, 'max': 100,
                                 'by': who, 'model': 'Claude ' + model.capitalize(), 'timestamp': shot[1]}
            event['state'] = state
            made.append(event)
        for key in job.get('keys', []) if alive else []:
            # A long key is cut to 40 letters. Two walls of one room then share the cut name, so a mark made from the
            # whole key keeps their entries apart.
            name = slug(key)
            uid = 'fable-ttt-fleet-%s-%s-given' % (mid, name if len(name) <= 40 else name[:40] + '-' + hashlib.sha1(key.encode()).hexdigest()[:6])
            if key in told or uid in posted: continue
            who = names.get('%s:%s' % (mid, now)) or 'vast-%s (%s)' % (mid, now.capitalize())
            made.append({'id': uid, 'key': entry(key), 'group': group(key), 'title': job.get('titles', {}).get(key) or key.replace('/', ' / '),
                         'status': 'Processing', 'note': 'Given to %s (Claude %s). No result yet.' % (who, now.capitalize()), 'state': 'Processing'})
    # Objects that contributors' helpers refine through the service: Done once their tries stopped bringing gain.
    # The service then stops offering them.
    for key, item in record.items():
        uid = 'fable-ttt-refined-' + slug(key)[:60]
        if item.get('via') == 'service' and item.get('state') == 'done' and uid not in posted:
            made.append({'id': uid, 'key': key if key in known else 'worker/' + key, 'group': item.get('place') or 'Rented workers', 'title': item['title'], 'status': 'Done', 'state': 'Done',
                         'note': 'Finished after %d tries by contributors: the last ones brought no gain. Best check score %s; the best try is kept.' % (len(item['tries']), item.get('best') or 'not given')})
    return made, posted


def share_news():
    """Keep the newest results and send them to the contributor service, where the public progress page reads them
    (GET /api/contribute/news). Words and scores only: no pictures leave this PC here."""
    kept = json.loads(NEWS.read_text(encoding='utf-8')) if NEWS.exists() else []
    seen = set()
    kept = [row for row in sorted(fresh_news + kept, key=lambda row: row['at'], reverse=True) if not (row['id'] in seen or seen.add(row['id']))][:120]
    NEWS.write_text(json.dumps(kept, indent=0), encoding='utf-8')
    sys.path.insert(0, str(ROOT / 'tools-project' / 'contribute'))
    try:
        import owner
        owner.call('PUT', 'news', {'at': stamp(time.time()), 'items': kept[:80]})
    except (Exception, SystemExit) as problem:
        print('news not sent:', str(problem)[:120], flush=True)


def main():
    made, posted = events()
    print(time.strftime('%H:%M:%S'), len(made), 'new entries', flush=True)
    LEDGER.write_text(json.dumps(posted, indent=0), encoding='utf-8')
    if '--dry' in sys.argv:
        sys.stdout = open(sys.stdout.fileno(), 'w', encoding='utf-8', errors='replace')
        for e in made: print(e.get('status', 'unchanged'), '|', e['group'], '|', e['title'][:60], '|', 'picture' if 'shot' in e else '', '|', e['note'][:90])
        return
    share_news()
    for at in range(0, len(made), 40):
        part = made[at:at + 40]
        record = HERE / 'post-record.json'
        record.write_text(json.dumps([{k: v for k, v in e.items() if k != 'state'} for e in part]), encoding='utf-8')
        ran = subprocess.run('npm run -s review:progress -- --record "%s"' % record, shell=True, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=900)
        if 'Shared' not in ran.stdout:
            print('not shared:', (ran.stdout + ran.stderr)[-300:], flush=True)
            return
        for e in part:
            posted[e['id']] = e['state']
            if e['id'].rsplit('-', 1)[-1] in ('done', 'processing', 'pending'): posted[e['id'].rsplit('-', 1)[0]] = e['state']
        LEDGER.write_text(json.dumps(posted, indent=0), encoding='utf-8')
        print('shared', len(part), flush=True)


if __name__ == '__main__':
    main()
