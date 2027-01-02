"""Send the scene database off the TX2. Cron runs this every hour. See docs/scene-database.md#backups.

It makes a fresh copy of the records, zips it and sends it under the day's name, so the store holds the newest
copy of each day. It sends only the files the store does not have yet. Files are named by their content, so a
name that was sent never needs sending again. Works with Python 3.6 and nothing else installed.
"""
import gzip, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HOME = Path(os.environ.get('OFFSITE_HOME') or str(Path.home() / 'kowloon-offsite'))
URL = (os.environ.get('OFFSITE_URL') or 'https://kowloon.joncastillo.dev/api/backup').rstrip('/')
ROOT = Path(os.environ.get('SCENE_ROOT') or '/mnt/sda/kowloon-db')
COPIES = Path(os.environ.get('SCENE_BACKUPS') or str(Path.home() / 'kowloon-db-backups'))
CONTAINER = os.environ.get('SCENE_CONTAINER') or 'kowloon-db'
FILES, STATE = ROOT / 'data' / 'files', HOME / 'sent.json'


def call(method, name='', data=None):
    headers = {'authorization': 'Bearer ' + (HOME / 'key').read_text().strip(), 'user-agent': 'kowloon-offsite/1'}
    if data is not None:
        headers['content-type'] = 'application/octet-stream'
    request = urllib.request.Request(URL + name, data, headers, method=method)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=600) as found:
                return json.load(found)
        except urllib.error.HTTPError as error:
            if error.code < 500 or attempt == 2:
                raise SystemExit('%s %s: %s %s' % (method, name, error.code, error.read().decode(errors='replace')[:200]))
        except (urllib.error.URLError, OSError) as error:
            if attempt == 2:
                raise SystemExit('%s %s: %s' % (method, name, error))
        time.sleep(5 * (attempt + 1))
    raise SystemExit('%s %s: no answer' % (method, name))


def listed(prefix):
    names, cursor = [], ''
    while True:
        found = call('GET', '?prefix=' + prefix + ('&cursor=' + cursor if cursor else ''))
        names += [item['name'] for item in found['objects']]
        cursor = found['cursor']
        if not cursor:
            return names


# The copy is made inside the database's own container. Its SQLite reads the records. The TX2's older one cannot.
COPY = '''import sys
sys.path.insert(0, '/app')
from server import snapshot
snapshot('/data/scenes.sqlite', '/data/offsite-records.sqlite')
print('ok')
'''


def records(target):
    """A whole copy of the records as they are now, safe to take while the database is in use. False when it failed."""
    made = ROOT / 'data' / 'offsite-records.sqlite'
    if made.exists():
        made.unlink()
    done = subprocess.run(['docker', 'exec', CONTAINER, 'python3', '-c', COPY], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=900)
    said = done.stdout.decode(errors='replace').strip()
    if done.returncode == 0 and said == 'ok':
        shutil.move(str(made), str(target))
        return True
    if made.exists():
        made.unlink()
    print('Fresh copy failed, using the daily one:', said[-300:], file=sys.stderr)
    return False


def send_records(state, said):
    day = time.strftime('%Y%m%d', time.gmtime())
    try:
        with tempfile.TemporaryDirectory(dir=str(ROOT / 'data')) as work:
            copy = Path(work) / 'records.sqlite'
            fresh = records(copy)
            if fresh:
                data = copy.read_bytes()
    except (OSError, subprocess.SubprocessError) as error:
        fresh = False
        print('Fresh copy failed, using the daily one:', error, file=sys.stderr)
    if not fresh:
        daily = max((p for p in COPIES.glob('scenes-*') if re.fullmatch(
            r'scenes-[0-9]{8}\.sqlite(?:\.gz)?', p.name)), default=None)
        if not daily:
            return
        day = daily.name[7:15]
        # An hourly copy already stored for this date may be newer than the daily one.
        if day in state['db'] or 'db/scenes-%s.sqlite.gz' % day in listed('db/'):
            return
        data = daily.read_bytes()
        if daily.suffix == '.gz':
            data = gzip.decompress(data)
    digest = hashlib.sha256(data).hexdigest()
    if state['db'].get(day) != digest:
        packed = gzip.compress(data, 6)
        call('PUT', '/db/scenes-%s.sqlite.gz' % day, packed)
        state['db'] = {day: digest}
        said.append('records sent, %.1f MB zipped' % (len(packed) / 2 ** 20))


def main():
    HOME.mkdir(parents=True, exist_ok=True)
    try:
        state = json.loads(STATE.read_text())
    except (OSError, ValueError):
        # The list of what was sent is rebuilt from the store itself.
        state = {'files': [name[6:] for name in listed('files/')], 'db': {}}
    said = []
    send_records(state, said)
    have = set(state['files'])
    todo = sorted(name for name in os.listdir(str(FILES)) if len(name) == 64 and name not in have)

    def send(name):
        call('PUT', '/files/' + name, (FILES / name).read_bytes())
        return name
    try:
        with ThreadPoolExecutor(4) as pool:
            for count, name in enumerate(pool.map(send, todo), 1):
                have.add(name)
                if count % 200 == 0:
                    state['files'] = sorted(have)
                    STATE.write_text(json.dumps(state))
    finally:
        state['files'] = sorted(have)
        STATE.write_text(json.dumps(state))
    if todo:
        said.append('%s new files sent' % len(todo))
    if said:
        print(time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime()), ', '.join(said), '(%s files kept off site)' % len(have), flush=True)


if __name__ == '__main__':
    main()
