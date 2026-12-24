"""Publish the work board to the contributions page. Cron on the TX2 runs this. See docs-project/contributors.md.

The private review board lists every object the agents make, with a picture of each try and its score.
This sends that list and the small pictures to the website, where signed-in contributors see them.
It leaves out every reference photo, book page and source picture: only renders of the game are sent.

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
PRIVATE = '''import json, sqlite3
records = sqlite3.connect('file:/data/scenes.sqlite?mode=ro', uri=True, timeout=60)
names = set()
for table in ('photos', 'cutouts', 'library'):
    names.update(row[0] for row in records.execute('select a.hash from ' + table + ' t join assets a on a.id=t.asset') if row[0])
print(json.dumps(sorted(names)))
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


def build(gallery, private):
    """The list for the page, and where each picture's small copy is. private holds the content names to leave out."""
    private = set(private) | {name_of(ref.get('src')) for item in gallery for ref in item.get('refs') or []}
    items, pictures = [], {}
    for item in gallery:
        if UNUSED.search(str(item.get('note') or '')):
            continue
        shots, face = [], FACE.search('%s %s' % (item.get('key'), item.get('title')))
        for shot in item.get('shots') or []:
            if not public(shot, private) or (face and shot.get('phase') == 'hunyuan'):
                continue
            name, stage, decision = name_of(shot['src']), shot.get('stage') or '', str(shot.get('decision') or '').lower()
            pictures[name] = shot['thumb']
            shots.append({'id': name, 'view': shot.get('view') or '', 'stage': stage, 'score': percent(shot),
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


def sent():
    """The pictures the website already has. The saved list is rebuilt from the website when it is missing."""
    try:
        return set(json.loads(STATE.read_text()))
    except (OSError, ValueError):
        names, cursor = set(), ''
        while True:
            found = call('GET', '/sent' + ('?cursor=' + cursor if cursor else ''))
            names.update(found['shots'])
            cursor = found['cursor']
            if not cursor:
                return names


def main():
    gallery = json.loads((REVIEW / 'gallery.json').read_text())
    private = json.loads(subprocess.check_output(['docker', 'exec', CONTAINER, 'python3', '-c', PRIVATE], timeout=300).decode())
    board, pictures = build(gallery, private)
    tasks = json.loads(subprocess.check_output(['docker', 'exec', CONTAINER, 'python3', '-c', TASKS], timeout=300).decode())
    board['tasks'] = [{'key': key, 'title': words, 'note': DRAWN} for key, words in tasks if words]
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
    call('PUT', '/board', json.dumps(board).encode())
    print('Sent %s new pictures and the list' % len(new))


if __name__ == '__main__':
    main()
