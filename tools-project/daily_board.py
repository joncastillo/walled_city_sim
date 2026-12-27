"""Write the public day-by-day board: events, scores, checklist and game renders.

Reads the scene database and the git history. Only game renders are copied:
never reference photos, cutouts or masked inputs. Run from the repo root with
the scene login set. Writes progress/data/daily/.
"""
import collections
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps, ImageStat

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / 'tools/workflow'))
import service  # noqa: E402

OUT = root / 'progress/data/daily'
PER_DAY = 36
# Review stages that show the model or the game. "Original" and "Masked input" are photos.
RENDERED = re.compile(r'^(Revision|Blender|Final|Selected|Game)\b')
WORKER = re.compile(r'(?P<who>[^,]{3,60}), Claude (?P<model>\w+)\..*?Own score (?P<score>\d{1,3}) of 100')
PRIVATE = re.compile(r'https?://\S+|\b\d{1,3}(\.\d{1,3}){3}(:\d+)?\b|[A-Za-z]:[\\/]\S+|\S+@\S+\.\w+|kowloon-updates\S*')


def rows(sql):
    return service.query(sql)[0]['rows']


def clean(text, limit=220):
    text = PRIVATE.sub('', str(text or '')).encode('ascii', 'ignore').decode()
    text = ' '.join(text.split())
    return text if len(text) <= limit else text[:limit - 3].rsplit(' ', 1)[0] + '...'


def moment(text):
    """A time in UTC to the second, or nothing when the record holds no time."""
    found = re.match(r'(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d:\d\d)(?:\.\d+)?(Z|[+-]\d\d:\d\d)?$', str(text or ''))
    if not found:
        return None
    stamp = datetime.fromisoformat(found[1] + 'T' + found[2] + (found[3] or 'Z').replace('Z', '+00:00'))
    return stamp.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def picture(digest):
    name = digest[:16] + '.webp'
    target = OUT / 'img' / name
    if not target.exists():
        with Image.open(BytesIO(service.download(digest))) as im:
            im = ImageOps.exif_transpose(im).convert('RGB')
            if max(ImageStat.Stat(im).mean) < 8:
                raise ValueError('a black picture shows nothing')
            im.thumbnail((720, 720))
            im.save(target, 'WEBP', quality=70)
    return 'img/' + name


def label(key):
    """'clinic-home-20261221/cutout/north-door' reads as 'clinic home: north door'."""
    parts = str(key).split('/')
    scene = re.sub(r'-\d{8}$', '', parts[0]).replace('-', ' ')
    return clean(scene + ': ' + parts[-1].replace('-', ' ') if len(parts) > 1 else scene)


def collect():
    days = collections.defaultdict(lambda: dict(done=[], started=0, commits=[], shots={}))
    log = subprocess.check_output(
        ['git', 'log', '--first-parent', '--no-merges', '--date=format-local:%Y-%m-%d', '--format=%cd%x09%s'],
        cwd=root, text=True, encoding='utf-8', env=dict(__import__('os').environ, TZ='UTC0'))
    for line in log.splitlines():
        day, subject = line.split('\t', 1)
        days[day]['commits'].append(clean(subject))

    seen = set()
    for task, status, text, created in rows(
            'select task,status,description,created from task_events order by id'):
        day = created[:10]
        if status == 'working':
            days[day]['started'] += 1
        if status == 'done' and (task, day) not in seen:
            seen.add((task, day))
            days[day]['done'].append(clean(text))

    # Scores, newest last, so each subject keeps its latest.
    scores = {}
    by_render = {}
    for cutout, obj, score, render, created in rows(
            'select cutout,object,score,render,created from scores order by created,rowid'):
        key = cutout or obj
        if score is None:
            continue
        by_render[render] = score
        scores[key] = dict(title=label(key), score=round(score, 1), max=100, date=created[:10], render=render)

    assets = dict(rows("select id,hash from assets where status='ready'"))
    for cutout, render, created in rows('select cutout,render,created from captures order by created,rowid'):
        if assets.get(render):
            days[created[:10]]['shots'][cutout] = dict(
                title=label(cutout), score=by_render.get(render), digest=assets[render], at=moment(created), stage='Game')

    tried = set()
    for seq, event, created in rows('select seq,event,created from review_events order by seq'):
        item = json.loads(event)
        shot = item.get('shot') or {}
        # A rented machine's card says who made the try and its own score in words; the row holds the time.
        worker = WORKER.match(item.get('note') or '')
        if worker and not shot:
            day, key = str(created)[:10], item.get('key') or item.get('id')
            title = clean(' / '.join(filter(None, [item.get('group'), item.get('title') or key])))
            if (key, worker['score']) not in tried:
                tried.add((key, worker['score']))
                days[day]['done'].append(clean('Try scored %s of 100 by its maker (%s, Claude %s): %s' % (worker['score'], worker['who'], worker['model'], title)))
                scores[key] = dict(title=title + ' (own score, Claude %s)' % worker['model'], score=int(worker['score']), max=100, date=day)
            continue
        found = re.fullmatch(r'evidence/([0-9a-f]{64})\.\w+', str(shot.get('src', '')))
        # "Blender level view" sheets put the reference photo beside the render.
        if shot.get('view') == 'Blender level view':
            continue
        # A worker capture is a picture of the game taken on a rented machine.
        rendered = RENDERED.match(shot.get('stage', '')) or shot.get('view') == 'Worker capture'
        if not found or not rendered or shot.get('decision') == 'rejected':
            continue
        key = item.get('key') or item.get('id')
        title = clean(' / '.join(filter(None, [item.get('group'), item.get('title') or key])))
        day = str(shot.get('timestamp') or '')[:10]
        if not re.fullmatch(r'\d{4}-\d\d-\d\d', day):
            continue
        score = shot.get('score')
        # Who made it, when the record says so: a rented worker such as vast-67472961-2, or a named agent.
        days[day]['shots'][key] = dict(title=title, score=score, digest=found[1], by=clean(shot.get('by'), 40),
                                       at=moment(shot.get('timestamp')), stage='Game' if shot.get('view') == 'Worker capture' else shot.get('stage', '').split(' ')[0])
        if score is not None:
            scores[key] = dict(title=title, score=score, max=shot.get('max') or 100, date=day, digest=found[1])

    checklist = collections.defaultdict(list)
    for scene, status, text, updated in rows(
            'select scene,status,description,updated from tasks order by updated desc'):
        checklist[status.lower()].append(dict(
            scene=label(scene), text=clean(text), date=str(updated)[:10]))
    return days, scores, assets, checklist


def main():
    (OUT / 'img').mkdir(parents=True, exist_ok=True)
    days, scores, assets, checklist = collect()
    used, missing = set(), 0

    def attach(entry, digest):
        nonlocal missing
        try:
            entry['img'] = picture(digest)
            used.add(Path(entry['img']).name)
        except Exception:  # A lost file must not stop the rest of the board.
            missing += 1
        return entry

    out = {}
    for day in sorted(days):
        data = days[day]
        shots = list(data['shots'].values())[-PER_DAY:][::-1]
        shots = [attach(dict(title=s['title'], score=s['score'], **{name: s[name] for name in ('by', 'at', 'stage') if s.get(name)}), s['digest'])
                 for s in shots]
        out[day] = dict(done=data['done'][::-1], started=data['started'], commits=data['commits'],
                        shots=[s for s in shots if 'img' in s], renders=len(data['shots']))
    ranked = sorted(scores.values(), key=lambda s: s['date'], reverse=True)
    for i, entry in enumerate(ranked):
        digest = entry.pop('digest', None) or assets.get(entry.pop('render', None))
        entry.pop('render', None)
        if i < 120 and digest:
            attach(entry, digest)
    for old in (OUT / 'img').glob('*.webp'):
        if old.name not in used:
            old.unlink()
    board = dict(generated=datetime.now(timezone.utc).isoformat(timespec='minutes'),
                 days=out, scores=ranked, checklist=checklist)
    (OUT / 'days.json').write_text(json.dumps(board), encoding='ascii')
    print('Daily board:', len(out), 'days,', len(used), 'renders,', len(ranked), 'scores,', missing, 'missing')


if __name__ == '__main__':
    if sys.argv[1:] == ['--release']:
        OUT = root / '.local/release-daily'
    main()
