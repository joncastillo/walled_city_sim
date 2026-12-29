"""Restore only the tracked models and pictures needed for a helper's capture.

Run from the helper copy with --cast, --face brush-tester or exact file paths.
The downloaded copy and sparse git checkout both keep binaries out of the patch.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[3]
PEOPLE = 'project/components/characters/'
ART = ('.bin', '.glb', '.hdr', '.jpg', '.jpeg', '.ktx2', '.png', '.webp', '.exr')


def requested(paths, cast, faces, files):
    names = set(paths)
    if cast or faces:
        names.update(PEOPLE + 'people/' + name + '.glb' for name in ('people', 'mum', 'crowd', 'clinic'))
        names.add(PEOPLE + 'worker/customer-head.glb')
        for face in ['mei', *faces]:
            if not re.fullmatch('[a-zA-Z0-9_-]+', face):
                raise ValueError('Use a face ID from faces/seats.json')
            start = PEOPLE + 'faces/'
            names.update(start + 'face-' + face + ext for ext in ('.bin', '.webp'))
            for optional in ('face-' + face + '-n.webp', 'shade-' + face + '.bin'):
                if start + optional in files:
                    names.add(start + optional)
    for name in names:
        if (not name.lower().endswith(ART) or '\\' in name or ':' in name or '..' in name.split('/')
                or Path(name).is_absolute() or not (ROOT / name).resolve().is_relative_to(ROOT)
                or 'fable-zone' in name.split('/') or not re.fullmatch('[a-f0-9]{40}', files.get(name, ''))):
            raise ValueError('Not a tracked render asset in this revision: ' + name)
    return sorted(names)


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def read_url(url):
    with urllib.request.urlopen(url, timeout=90) as response:
        return response.read()


def source():
    if (ROOT / '.git').exists():
        files = {}
        for row in git('ls-tree', '-r', '-z', 'HEAD').decode().split('\0'):
            if row.startswith('100644 blob '):
                marker, path = row.split('\t', 1)
                files[path] = marker.split()[-1]
        return files, lambda name: git('cat-file', 'blob', files[name]), ROOT / '.local/render-cache'
    # Each helper keeps the commit of the task's text files, including on machines without git.
    pin = ROOT / '.local/contribution-source.json'
    if pin.is_file():
        info = json.loads(pin.read_text(encoding='utf-8'))
        place, revision, files = info['repo'], info['commit'], info['art']
    else:
        # Older running helpers downloaded the same source listing but omitted the binary hashes.
        slot = re.fullmatch(r'files(-[0-9]+)?', ROOT.name)
        info = json.loads((ROOT.parent / 'listing.json').read_text(encoding='utf-8'))
        if not slot:
            raise ValueError('Run this in the helper copy.')
        original = ROOT.parent / ('files-as-sent' + (slot[1] or '')) / '.listing.json'
        if info['files'] != json.loads(original.read_text(encoding='utf-8')):
            raise ValueError('This helper copy has no matching source revision. Reconnect with the latest helper.')
        repo = os.environ.get('CONTRIBUTE_REPO', 'https://github.com/joncastillo/walled_city_sim.git')
        place, revision, files = repo.removeprefix('https://github.com/').rstrip('/').removesuffix('.git'), info['commit'], info.get('art')
    if not re.fullmatch(r'[\w.-]+/[\w.-]+', place) or not re.fullmatch('[a-f0-9]{40}', revision):
        raise ValueError('Invalid helper source revision')
    if files is None:
        tree = json.loads(read_url(f'https://api.github.com/repos/{place}/git/trees/{revision}?recursive=1'))
        files = {entry['path']: entry['sha'] for entry in tree['tree'] if entry['mode'] == '100644'}
    base = f'https://raw.githubusercontent.com/{place}/{revision}/'
    return files, lambda name: read_url(base + urllib.parse.quote(name)), ROOT.parent / 'render-cache'


def restore(names, files, fetch, cache):
    def matches(data, sha):
        return hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest() == sha

    def one(name):
        target, sha = ROOT / name, files[name]
        if target.exists():
            if matches(target.read_bytes(), sha):
                return
            raise ValueError('Preserving a local edit to ' + name)
        saved = cache / sha
        data = saved.read_bytes() if saved.is_file() else b''
        if not matches(data, sha):
            data = fetch(name)
            if not matches(data, sha):
                raise ValueError('Incomplete render asset: ' + name)
            with tempfile.NamedTemporaryFile(dir=cache, delete=False) as temp:
                temp.write(data)
            os.replace(temp.name, saved)
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open('xb') as output:
            output.write(data)
        print(name)

    cache.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(one, names))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('paths', nargs='*', help='Exact asset paths from the repository root')
    parser.add_argument('--cast', action='store_true', help='Models and mandatory face data for loadPeople')
    parser.add_argument('--face', action='append', default=[], help='Also load this individual face and the cast')
    args = parser.parse_args()
    if not (args.paths or args.cast or args.face):
        parser.error('Select --cast, --face ID or one or more paths.')
    try:
        files, get, cache = source()
        restore(requested(args.paths, args.cast, args.face, files), files, get, cache)
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
