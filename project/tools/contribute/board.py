"""Publish the work board to the contributions page. Cron on the TX2 runs this. See docs/contributors.md.

The private review board lists every object the agents make, with a picture of each try and its score.
This sends that list and the small pictures to the website, where signed-in contributors see them.
References marked private stay on the review server. Other references are shared separately from scored renders.

    python3 board.py          send what is new
    python3 board.py --dry    send nothing; print what would be sent and save the list as board.json here

Works with Python 3.6 and nothing else installed. The key is the one the off-site copies use.
"""
import json, os, re, subprocess, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HOME = Path(os.environ.get('OFFSITE_HOME') or str(Path.home() / 'kowloon-offsite'))
URL = (os.environ.get('BOARD_URL') or 'https://kowloon.joncastillo.dev/api/contribute/work').rstrip('/')
REVIEW = Path(os.environ.get('REVIEW_ROOT') or '/mnt/sda/kowloon-db/review')
CONTAINER = os.environ.get('SCENE_CONTAINER') or 'kowloon-db'
STATE = HOME / 'board-sent.json'
NAME = re.compile(r'[0-9a-f]{64}')

# The content names of every photo, photo cutout and library picture in the records. None of them is a game render.
# It runs inside the database's own container, because the TX2's older SQLite cannot read the records.
PHOTO_RECORDS = '''import json, sqlite3
records = sqlite3.connect('file:/data/scenes.sqlite?mode=ro', uri=True, timeout=60)
names = set()
for table in ('photos', 'cutouts', 'library'):
    names.update(row[0] for row in records.execute('select a.hash from ' + table + ' t join assets a on a.id=t.asset') if row[0])
def privacy(table, alias):
    return alias + '.private' if 'private' in {row[1] for row in records.execute('pragma table_info(' + table + ')')} else '0'
photo_private = privacy('photos', 'p')
cutout_private = privacy('cutouts', 'c')
photos = list(records.execute('select a.hash,p.description,p.source,' + photo_private +
                              ' from photos p join assets a on a.id=p.asset where a.hash is not null'))
crops = list(records.execute('select a.hash,pa.hash,c.box,p.source,(' + photo_private + ' or ' + cutout_private +
                             ') from cutouts c join assets a on a.id=c.asset join photos p on p.id=c.photo ' +
                             'join assets pa on pa.id=p.asset where a.hash is not null and pa.hash is not null'))
links = list(records.execute('select r.object, coalesce(ca.hash,pa.hash) from object_references r ' +
                            'left join cutouts c on c.id=r.cutout left join assets ca on ca.id=c.asset ' +
                            'left join photos p on p.id=coalesce(c.photo,r.photo) left join assets pa on pa.id=p.asset'))
links.extend(records.execute('select t.task,a.hash from task_photos t join photos p on p.id=t.photo ' +
                             'join assets a on a.id=p.asset where a.hash is not null'))
recollections = [key for key, in records.execute(
    "select a.hash from photos p join assets a on a.id=p.asset where p.purpose='resident-recollection' and a.hash is not null")]
grades = dict(records.execute("select a.hash,s.score from scores s join assets a on a.id=s.render " +
                              "where s.kind='checker' and s.score between 0 and 100 order by s.created"))
print(json.dumps(dict(sources=sorted(names), photos=photos, crops=crops, links=links, grades=grades, recollections=recollections)))
'''
# The open wall and room tasks of Mei's building in the scene records. Helpers are offered them like the objects.
TASKS = '''import json, sqlite3
records = sqlite3.connect('file:/data/scenes.sqlite?mode=ro', uri=True, timeout=60)
print(json.dumps([list(row) for row in records.execute("select id, description from tasks where status='open' and workflow='refine' and (id like '%/wall/meis-building/%' or id like '%/room/meis-building/%')")]))
'''
DRAWN = 'Drawn by world/kowloon/mei-building/build.ts and the modules it calls.'
# Words in a picture's label that say it is a source, not a render. A picture is left out when in doubt.
SOURCE = re.compile(r'source|reference|photo|study|city of darkness|girard|lambot|book|mask|\bp\. ?\d|\binput\b', re.I)
# A test model that never reached the game is not shown, and neither is a face modelled from a source picture.
UNUSED = re.compile(r'not used in the game', re.I)
FACE = re.compile(r'\bface\b|portrait|likeness', re.I)
KEPT, REJECTED = ('kept', 'selected'), ('rejected',)


def name_of(path):
    found = NAME.search(path or '')
    return found.group(0) if found else None


def public(shot, private):
    """True when this picture may be shown: a render of the game, not a photo or a picture made from one."""
    stage, phase = shot.get('stage') or '', shot.get('phase')
    if not shot.get('thumb') or name_of(shot.get('src')) in private or name_of(shot.get('src')) is None:
        return False
    # The model maker starts from a source picture and a masked copy of it.
    if phase == 'hunyuan' and re.match(r'original|masked', stage, re.I):
        return False
    return not SOURCE.search(stage + ' ' + (shot.get('view') or ''))


def found(issues):
    """What the checker found, as one short line. The records hold a list or plain words."""
    words = ', '.join(str(one) for one in issues) if isinstance(issues, list) else str(issues or '')
    return words.strip("[]'\" ")[:200] or None


def percent(shot):
    """The score as 0.0 to 100.0, or None when the try has no score."""
    try:
        return round(100.0 * float(shot['score']) / float(shot.get('max') or 100), 1)
    except (KeyError, TypeError, ValueError, ZeroDivisionError):
        return None


def note_of(item):
    """Where the object is and which code draws it, for the brief of a contributor's helper. Left out when it names a source."""
    note = ' '.join(str(item.get('note') or '').split())[:400]
    return note if note and not SOURCE.search(note) else None


def build(gallery, sources, grades=None):
    """The board and its render thumbnails. Keep photographic evidence out of the scored versions."""
    sources = set(sources) | {name_of(ref.get('src')) for item in gallery for ref in item.get('refs') or []}
    items, pictures, grades = [], {}, grades or {}
    for item in gallery:
        if UNUSED.search(str(item.get('note') or '')):
            continue
        shots, face = [], FACE.search('%s %s' % (item.get('key'), item.get('title')))
        for shot in item.get('shots') or []:
            if not public(shot, sources) or (face and shot.get('phase') == 'hunyuan'):
                continue
            name, stage, decision = name_of(shot['src']), shot.get('stage') or '', str(shot.get('decision') or '').lower()
            pictures[name] = shot['thumb']
            recorded = percent(shot)
            score = round(grades[name], 1) if recorded is None and name in grades else recorded
            shots.append({'id': name, 'view': shot.get('view') or '', 'stage': stage, 'score': score,
                          'at': shot.get('timestamp') or shot.get('at'), 'by': shot.get('by'),
                          'before': bool(re.match(r'original', stage, re.I) or re.search(r'before', stage, re.I)),
                          'pick': 'accepted' if decision in KEPT else 'rejected' if decision in REJECTED else None,
                          'issues': found(shot.get('issues'))})
        # Without a recorded choice, the best score is the one that is kept: accepted when the object is done.
        scored = [shot for shot in shots if shot['score'] is not None and shot['pick'] != 'rejected']
        if scored and not any(shot['pick'] == 'accepted' for shot in shots):
            best = max(reversed(scored), key=lambda shot: shot['score'])
            best['pick'] = 'accepted' if item.get('status') == 'Done' else 'best'
        items.append({'key': item.get('key'), 'title': item.get('title') or item.get('key'), 'group': item.get('group'),
                      'status': item.get('status'), 'note': note_of(item), 'shots': shots})
    return {'made': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'items': items}, pictures


def cutout_box(raw):
    try:
        box = json.loads(raw) if isinstance(raw, str) else raw
        x, y, width, height = box
        if all(type(n) in (int, float) and 0 <= n <= 1 for n in box) and width and height:
            if x + width <= 1.000001 and y + height <= 1.000001:
                return [x, y, width, height]
    except (ValueError, TypeError):
        pass
    return None


def add_references(board, gallery, records):
    """Resolve cutouts to the actual parent image and keep each photo's boxes together."""
    by_key = {item.get('key'): item.get('refs') or [] for item in gallery}
    photos = {key: (name, source) for key, name, source, _ in records['photos']}
    crops = {key: (parent, cutout_box(box), source) for key, parent, box, source, _ in records['crops']}
    recollections = set(records.get('recollections', []))
    blocked = {key for key, _, _, hidden in records['photos'] if hidden}
    blocked.update(key for key, _, _, _, hidden in records['crops'] if hidden)
    blocked.update(name_of(ref.get('src')) for refs in by_key.values() for ref in refs if ref.get('private'))
    links = {}
    for obj, photo in records['links']:
        links.setdefault(obj, []).append({'src': photo})
    files = {}
    offered_tasks = board.get('tasks') or []
    for item in board['items'] + offered_tasks:
        key = item['key'] or ''
        known = links.get(key, links.get(re.sub(r'^worker/', '', key), []))
        grouped = {}
        hidden = set()
        for ref in by_key.get(key, []) + known:
            digest = name_of(ref.get('src'))
            if not digest:
                continue
            parent, box, source = crops.get(digest, (digest, None, None))
            if digest in blocked or parent in blocked:
                hidden.add(parent)
                continue
            name, credit = photos.get(parent, (None, None))
            label = ' '.join(str(ref.get('stage') or name or 'Reference photo').split())[:160]
            url = ref.get('source') or source or credit or ''
            shown = grouped.setdefault(parent, {
                'id': parent, 'stage': 'AI resident recollection' if parent in recollections else label, 'boxes': [],
                'basis': 'resident-recollection' if parent in recollections else 'reference',
                'source': url if isinstance(url, str) and re.match(r'^https?://', url) else None,
            })
            if box and box not in shown['boxes']:
                shown['boxes'].append(box)
            # The database stores the full source photo. A gallery-only reference has a thumbnail.
            files[parent] = None if parent in photos or parent != digest else ref.get('thumb') or ref.get('src')
        item['refs'] = list(grouped.values())
        if hidden:
            item['private_ref_count'] = len(hidden - grouped.keys())
    return files


def send_references(board, references):
    have = sent('references')
    for name in sorted(have - set(references)):
        call('DELETE', '/ref/' + name)
    have.intersection_update(references)
    added = 0
    for name in sorted(set(references) - have):
        path = references[name]
        if path:
            file = (REVIEW / path).resolve()
            if REVIEW.resolve() not in file.parents or not file.is_file() or file.stat().st_size > 8 * 2 ** 20:
                continue
            data = file.read_bytes()
        else:
            # The loop sends only names that came from the database and survived the privacy checks.
            code = 'import pathlib,sys; p=pathlib.Path("/data/files",sys.argv[1]); ' \
                   'sys.stdout.buffer.write(p.read_bytes() if p.is_file() and p.stat().st_size <= 8*2**20 else b"")'
            data = subprocess.check_output(['docker', 'exec', CONTAINER, 'python3', '-c', code, name], timeout=60)
        if not data or not (data.startswith((b'\xff\xd8', b'\x89PNG')) or data[8:12] == b'WEBP'):
            continue
        receipt = call('PUT', '/ref/' + name, data, 'application/octet-stream')
        if receipt.get('kept') == name:
            have.add(name)
            added += 1
    for item in board['items'] + board.get('tasks', []):
        item['refs'] = [ref for ref in item['refs'] if ref['id'] in have]
    return added


def call(method, name='', data=None, kind='application/json'):
    headers = {'authorization': 'Bearer ' + (HOME / 'key').read_text().strip(), 'user-agent': 'kowloon-board/1'}
    if data is not None:
        headers['content-type'] = kind
    request = urllib.request.Request(URL + name, data, headers, method=method)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=120) as found:
                return json.load(found)
        except urllib.error.HTTPError as error:
            if error.code < 500 or attempt == 2:
                raise SystemExit('%s %s: %s %s' % (method, name, error.code, error.read().decode(errors='replace')[:200]))
        except (urllib.error.URLError, OSError) as error:
            if attempt == 2:
                raise SystemExit('%s %s: %s' % (method, name, error))
        time.sleep(5 * (attempt + 1))
    raise SystemExit('%s %s: no answer' % (method, name))


def sent(kind='shots'):
    """Read stored pictures. Check reference storage each time so privacy changes revoke old copies."""
    if kind == 'shots':
        try:
            return set(json.loads(STATE.read_text()))
        except (OSError, ValueError):
            pass
    names, cursor = set(), None
    while True:
        query = '?kind=' + kind + ('&cursor=' + cursor if cursor else '')
        found = call('GET', '/sent' + query)
        names.update(found[kind])
        cursor = found['cursor']
        if not cursor:
            return names


def main():
    gallery = json.loads((REVIEW / 'gallery.json').read_text())
    records = json.loads(subprocess.check_output(['docker', 'exec', CONTAINER, 'python3', '-c', PHOTO_RECORDS], timeout=300).decode())
    board, pictures = build(gallery, records['sources'], records['grades'])
    tasks = json.loads(subprocess.check_output(['docker', 'exec', CONTAINER, 'python3', '-c', TASKS], timeout=300).decode())
    board['tasks'] = [{'key': key, 'title': words, 'note': DRAWN} for key, words in tasks if words]
    references = add_references(board, gallery, records)
    print('%s distinct reference photos on record' % len(references))
    shown, every = len(pictures), len({name_of(shot.get('src')) for item in gallery for shot in item.get('shots') or []} - {None})
    print('%s objects, %s of %s pictures may be shown, %s left out, %s open tasks for helpers' % (len(board['items']), shown, every, every - shown, len(board['tasks'])))
    if '--dry' in sys.argv:
        Path('board.json').write_text(json.dumps(board))
        return
    have = sent()
    new = [name for name in pictures if name not in have and (REVIEW / pictures[name]).is_file()]

    def send(name):
        call('PUT', '/shot/' + name, (REVIEW / pictures[name]).read_bytes(), 'image/jpeg')
        return name
    with ThreadPoolExecutor(4) as pool:
        have.update(pool.map(send, new))
    HOME.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(sorted(have)))
    # A picture that may no longer be shown is taken off the website.
    for name in sorted(have - set(pictures)):
        call('DELETE', '/shot/' + name)
    STATE.write_text(json.dumps(sorted(have & set(pictures))))
    ref_count = send_references(board, references)
    call('PUT', '/board', json.dumps(board).encode())
    print('Sent %s new renders, %s new reference photos and the list' % (len(new), ref_count))


if __name__ == '__main__':
    main()
