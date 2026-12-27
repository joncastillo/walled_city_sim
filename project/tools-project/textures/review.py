"""Prepare a masked comparison and check the recorded review against its Markdown rubric."""
import argparse
import hashlib
import json
import re
import secrets
import shutil
from datetime import date
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def rubric(kind):
    guide = ROOT / 'docs-project/textures' / (kind + '.md')
    text = guide.read_text(encoding='ascii')
    views = re.search(r'^Frames: (.+)$', text, re.M).group(1).split()
    gates = dict(re.findall(r'^- \[ \] (\w+) - (.+)$', text, re.M))
    require(views and gates, 'Missing frames or review criteria')
    policy = [guide, guide.with_name('common.md'), guide.with_name('review.md')]
    return views, gates, [digest(path) for path in policy]


def write(path, data):
    path.write_text(json.dumps(data, indent=2) + '\n', encoding='ascii')


def painting_sources(sources, kind):
    from judge import REVIEWERS, RUNS, RULES

    paths = {path.resolve() for path in sources}
    reports = {path for path in paths if path.name == 'judge.json'}
    for path in paths:
        if path.is_relative_to(RUNS.resolve()) or path.with_name('judge.json').is_file():
            reports.add(path.with_name('judge.json'))
    for report in reports:
        require(report.is_file(), 'Missing painting check ' + str(report))
        data = json.loads(report.read_text())
        require(data.get('reviewer') in REVIEWERS, 'Missing Codex or Claude Code painting review')
        category = data.get('kind')
        require(category in ('face', 'surface') and data.get('status') == 'pending in-game review',
                'Only passing game paintings can enter review')
        require(kind == ('faces' if category == 'face' else 'objects'), 'Wrong painting category')
        artwork = report.with_name(data['candidate'])
        require(artwork in paths and artwork.is_file() and digest(artwork) == data['sha256'],
                'Include the original screened painting unchanged')
        scores = data['criteria']
        require(set(scores) == set(RULES[category]) | {'lighting'} and
                all(type(row['score']) is int and 4 <= row['score'] <= 5 for row in scores.values()),
                'Painting did not pass every criterion')
    return sorted(paths | reports)


def prepare(folder, kind, author, sources):
    views, gates, version = rubric(kind)
    sources = painting_sources(sources, kind)
    packet = folder / 'blind'
    require(not packet.exists() and not (folder / 'key.json').exists(), 'Use a fresh attempt folder')
    reference = folder / 'reference.png'
    target = folder / 'target.png'
    files = {'target.png': target, 'reference.png': reference}
    require(all(p.is_file() for p in sources), 'Missing source artwork')
    require(reference.is_file(), 'Missing reference.png')
    require(target.is_file(), 'Missing target.png')
    with Image.open(reference) as ref:
        ref.load()
        for path in [target, *sources]:
            if path.suffix.lower() not in ('.webp','.jpg','.jpeg','.png','.tif','.tiff'):
                continue
            with Image.open(path) as source:
                require(source.size != ref.size or source.convert('RGB').tobytes() != ref.convert('RGB').tobytes(),
                        'The independent reference duplicates the target or source artwork')
    candidate = secrets.choice('AB')
    seen = set()
    for view in views:
        sizes = set()
        for letter in 'AB':
            side = 'candidate' if letter == candidate else 'before'
            name = view + '.png'
            path = folder / side / name
            require(path.is_file(), 'Missing ' + str(path))
            with Image.open(path) as im:
                sizes.add(im.size)
                fingerprint = hashlib.sha256(im.convert('RGB').tobytes()).digest()
                require(fingerprint not in seen, 'Duplicate frame ' + str(path))
                seen.add(fingerprint)
            files[letter + '-' + name] = path
        require(len(sizes) == 1, 'Mismatched dimensions for ' + view)
    if kind in ('faces', 'lighting') or any((folder / side / 'motion.mp4').exists() for side in ['before','candidate']):
        for letter in 'AB':
            side = 'candidate' if letter == candidate else 'before'
            clip = folder / side / 'motion.mp4'
            require(clip.is_file() and clip.stat().st_size, 'Missing ' + str(clip))
            files[letter + '-motion.mp4'] = clip
        require(digest(files['A-motion.mp4']) != digest(files['B-motion.mp4']), 'Identical clips')
    packet.mkdir()
    for name, path in files.items():
        if path.suffix == '.mp4':
            shutil.copyfile(path, packet / name)
            continue
        with Image.open(path) as im:
            clean = im.convert('RGB')
            clean.info.clear()
            clean.save(packet / name)
    write(packet / 'review.json', dict(reviewer='', winner='', reason='', criteria={
        key: dict(question=value, score=None, evidence='') for key, value in gates.items()}))
    write(folder / 'key.json', dict(kind=kind, author=author, candidate=candidate, rubric=version,
        frames={name: digest(packet / name) for name in files},
        inputs={str(p.resolve()): digest(p) for p in [*files.values(), *sources]}))
    print('Review only', packet, 'using docs-project/textures/review.md')


def check(folder):
    key = json.loads((folder / 'key.json').read_text())
    packet = folder / 'blind'
    views, gates, version = rubric(key['kind'])
    require(version == key['rubric'], 'Rubric changed. Prepare a new review.')
    for base, records in [(packet, key['frames']), (Path(), key['inputs'])]:
        for name, expected in records.items():
            path = base / name
            require(path.is_file() and digest(path) == expected, 'Changed or missing evidence: ' + name)
    report = json.loads((packet / 'review.json').read_text())
    reviewer = report['reviewer'].strip().casefold()
    require(reviewer and reviewer != key['author'].strip().casefold(), 'Independent reviewer required')
    require(report['winner'] in ('A', 'B', 'tie', 'neither') and report['reason'].strip(), 'Explain the comparison')
    require(set(report['criteria']) == set(gates), 'Incomplete checklist')
    failures, scores = [], []
    for name, question in gates.items():
        item = report['criteria'][name]
        score = item['score']
        require(item['question'] == question and type(score) is int and 0 <= score <= 5, name)
        scores.append(score)
        require(len(item['evidence'].split()) >= 5 and any(view in item['evidence'].split() for view in views), 'Cite a frame for ' + name)
        if name == 'variation':
            require('group' in item['evidence'].split(), 'Cite the group frame for variation')
        if score < 4:
            failures.append(name)
    score = round(100 * sum(scores) / (5 * len(scores)), 1)
    print(f'Final visual score {score:.1f}/100')
    require(not failures, 'Hold for revision: ' + ', '.join(failures))
    require(report['winner'] == key['candidate'], 'Hold. No demonstrated improvement over the baseline.')
    return key['kind'], score, report['reviewer'].strip()


def finish(folder, comment, ledger):
    kind, score, reviewer = check(folder)
    item = folder.parent.name
    pending, done = ledger / 'pending.md', ledger / 'done.md'
    queue = pending.read_text(encoding='ascii').splitlines()
    history = done.read_text(encoding='ascii')
    prefix = '| ' + item + ' | '
    matches = [row for row in queue if row.startswith(prefix)]
    require(history.startswith('# Completed visual reviews') and len(matches) == 1, 'Expected one pending row and a valid ledger')
    row = matches[0]
    columns = [field.strip() for field in row.split('|')]
    require(columns[3] == kind, 'Wrong rubric for ' + item)
    require(prefix not in history, 'Already completed ' + item)
    fields = [item, columns[2], str(score), date.today().isoformat(), reviewer,
              item + '/' + folder.name, comment.strip()]
    require(all(value and value.isascii() and not re.search(r'[|\r\n]', value) for value in fields),
            'Use plain ASCII fields without pipes or line breaks')
    entry = '| ' + ' | '.join(fields) + ' |'
    queue.remove(row)
    # The coordinator is the only ledger writer. Save the completed record first.
    done.write_text(history.rstrip()+'\n'+entry+'\n', encoding='ascii')
    pending.write_text('\n'.join(queue)+'\n', encoding='ascii')
    print('Completed', item)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    start = commands.add_parser('prepare')
    start.add_argument('folder', type=Path)
    start.add_argument('kind', choices=['objects', 'faces', 'lighting'])
    start.add_argument('author')
    start.add_argument('sources', type=Path, nargs='+')
    commands.add_parser('check').add_argument('folder', type=Path)
    close = commands.add_parser('finish', help='Coordinator only, after integration checks')
    close.add_argument('folder', type=Path)
    close.add_argument('comment')
    close.add_argument('--integration-verified', action='store_true', required=True)
    args = parser.parse_args()
    if args.action == 'prepare':
        prepare(args.folder, args.kind, args.author, args.sources)
    elif args.action == 'finish':
        require(args.folder.resolve().parent.parent == ROOT / '.local/reviews', 'Use .local/reviews/<id>/<attempt>')
        finish(args.folder, args.comment, ROOT / 'docs-project/textures')
    else:
        check(args.folder)
        print('Review accepted. Verify integration before closing the row.')
