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
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps, ImageStat

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root.parent / 'tools/workflow'))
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


def public_study_ids():
    def private_column(table, alias):
        columns = {column[1] for column in rows('pragma table_info(' + table + ')')}
        return 'coalesce(' + alias + '.private, 1)' if 'private' in columns else '0'

    photo = private_column('photos', 'p')
    cutout = private_column('cutouts', 'c')
    result = {}
    for key, scene in rows('select c.id,p.scene from cutouts c join photos p on p.id=c.photo '
                           'where not (' + photo + ' or ' + cutout + ')'):
        if scene in ('north-block', 'lane-20261220'):
            result[key] = dict(scene=scene, id=key.rsplit('/', 1)[-1])
    return result


def display_status(review, stage, cutout):
    stage = stage.lower()
    if review == 'Done' and stage.startswith('final'):
        return 'Finalized'
    if review == 'Pending' and 'collision' in stage:
        return 'Collision Repair Pending'
    if review == 'Pending' and stage.startswith(('revision', 'blender', 'render')):
        return 'Render Revision Pending'
    if cutout in ('processed', 'stalled'):
        return {'processed': 'Processed', 'stalled': 'Stalled'}[cutout]
    return review or {'open': 'Open', 'pending': 'Pending'}.get(cutout)


def collect():
    days = collections.defaultdict(lambda: dict(done=[], started=0, commits=[], shots={}, grades={}))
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
    checked = {}
    by_render = {}
    contributors = collections.defaultdict(set)
    for cutout, render, maker in rows('select cutout,render,maker from submissions'):
        if maker := clean(maker, 40):
            contributors[cutout, render].add(maker)
    for cutout, obj, score, render, created, kind, agent in rows(
            'select cutout,object,score,render,created,kind,agent from scores order by created,rowid'):
        key = cutout or obj
        if score is None or not key:
            continue
        by_render[render] = score
        grade = dict(title=label(key), score=round(score, 1), max=100, date=created[:10], render=render,
                     contributors=sorted(contributors[key, render]))
        if kind == 'checker':
            grade['checker'] = clean(agent, 40)
            checked[key] = grade
        grades = days[grade['date']]['grades']
        if kind == 'checker' or not grades.get(key, {}).get('checker'):
            grades[key] = grade
        scores[key] = grade

    assets = dict(rows("select id,hash from assets where status='ready'"))
    for cutout, render, created in rows('select cutout,render,created from captures order by created,rowid'):
        if assets.get(render):
            days[created[:10]]['shots'][cutout] = dict(
                title=label(cutout), score=by_render.get(render), digest=assets[render], at=moment(created), stage='Game',
                contributors=sorted(contributors[cutout, render]))

    tried = set()
    review_states = {}
    private_reference_keys = set()
    stages = {}
    for seq, event, created in rows('select seq,event,created from review_events order by seq'):
        item = json.loads(event)
        shot = item.get('shot') or {}
        key = item.get('key') or item.get('id')
        if not key:
            continue
        if any(isinstance(ref, dict) and ref.get('private') for ref in item.get('refs') or []):
            private_reference_keys.add(key.removeprefix('worker/'))
        if item.get('status'):
            review_states[key] = clean(item['status'], 80)
        if (shot.get('stage') or item.get('phase')) and str(shot.get('decision')).lower() != 'rejected':
            stages[key] = clean(shot.get('stage') or item.get('phase'), 80)
        # A rented machine's card says who made the try and its own score in words; the row holds the time.
        worker = WORKER.match(item.get('note') or '')
        if worker and not shot:
            day, key = str(created)[:10], item.get('key') or item.get('id')
            title = clean(' / '.join(filter(None, [item.get('group'), item.get('title') or key])))
            if (key, worker['score']) not in tried:
                tried.add((key, worker['score']))
                days[day]['done'].append(clean('Try scored %s of 100 by its maker (%s, Claude %s): %s' % (worker['score'], worker['who'], worker['model'], title)))
                grade = dict(title=title, score=int(worker['score']), max=100, date=day, own=True,
                             contributors=[clean(worker['who'], 40)], model='Claude ' + worker['model'])
                days[day]['grades'].setdefault(key, grade)
                if key not in scores or (scores[key].get('own') and day >= scores[key]['date']):
                    scores[key] = grade
            continue
        found = re.fullmatch(r'evidence/([0-9a-f]{64})\.\w+', str(shot.get('src', '')))
        # "Blender level view" sheets put the reference photo beside the render.
        if shot.get('view') == 'Blender level view':
            continue
        # A worker capture is a picture of the game taken on a rented machine.
        rendered = RENDERED.match(shot.get('stage', '')) or shot.get('view') == 'Worker capture'
        if not found or not rendered or str(shot.get('decision')).lower() == 'rejected':
            continue
        key = item.get('key') or item.get('id')
        title = clean(' / '.join(filter(None, [item.get('group'), item.get('title') or key])))
        day = str(shot.get('timestamp') or '')[:10]
        if not re.fullmatch(r'\d{4}-\d\d-\d\d', day):
            continue
        score = shot.get('score')
        # Who made it, when the record says so: a rented worker such as vast-67472961-2, or a named agent.
        maker = clean(shot.get('by'), 40)
        scorer = clean(shot.get('scorer'), 40)
        own = (not scorer and shot.get('view') == 'Worker capture') or bool(scorer and scorer.lower() in ('self', 'maker', maker.lower()))
        shot_data = dict(title=title, score=score, max=shot.get('max') or 100, digest=found[1], by=maker,
                         contributors=[maker] if maker else [], model=clean(shot.get('model') or shot.get('imageModel'), 60),
                         at=moment(shot.get('timestamp')), stage=stages.get(key, 'Game'))
        days[day]['shots'][key] = shot_data
        if score is not None:
            grade = dict(shot_data, date=day, own=own, checker='' if own else scorer)
            grades = days[day]['grades']
            if not grades.get(key, {}).get('checker') or grade['checker']:
                grades[key] = grade
            if grade['checker'] and (key not in checked or day > checked[key]['date']):
                checked[key] = grade
            if key not in scores or (not own and day >= scores[key]['date']):
                scores[key] = grade

    checklist = collections.defaultdict(list)
    for scene, status, text, updated in rows(
            'select scene,status,description,updated from tasks order by updated desc'):
        checklist[status.lower()].append(dict(
            scene=label(scene), text=clean(text), date=str(updated)[:10]))
    scores.update(checked)
    cutouts = dict(rows('select id,status from cutouts'))
    source_pictures = {assets.get(asset) for asset, in rows(
        'select asset from photos union select asset from cutouts union select asset from library')}
    references = {key: ref for key, ref in public_study_ids().items() if key not in private_reference_keys}
    return days, scores, assets, checklist, review_states, stages, cutouts, references, source_pictures


def main():
    (OUT / 'img').mkdir(parents=True, exist_ok=True)
    days, scores, assets, checklist, review_states, stages, cutouts, references, source_pictures = collect()
    ranked = sorted((dict(s) for s in scores.values()), key=lambda s: s['date'], reverse=True)
    used = set()

    def digest_of(entry):
        return entry.get('digest') or assets.get(entry.get('render'))

    def thumbnail(digest):
        try:
            return picture(digest)
        except Exception:  # A lost file must not stop the rest of the board.
            return None

    wanted = {digest_of(entry) for day in days.values() for group in ('shots', 'grades') for entry in day[group].values()}
    wanted.update(digest_of(entry) for entry in ranked[:120])
    digests = sorted(wanted - source_pictures - {None})
    with ThreadPoolExecutor(max_workers=6) as workers:
        images = dict(zip(digests, workers.map(thumbnail, digests)))

    def attach(entry, digest):
        if image := images.get(digest):
            entry['img'] = image
            used.add(Path(image).name)
        return entry

    def daily_entry(key, entry):
        result = {name: entry[name] for name in ('title', 'score', 'max', 'by', 'contributors', 'model', 'at', 'stage') if name in entry}
        attach(result, digest_of(entry))
        if grade := scores.get(key):
            result['current'] = {field: grade[field] for field in ('score', 'max', 'date', 'checker', 'own') if field in grade}
        if status := display_status(review_states.get(key), stages.get(key, ''), cutouts.get(key)):
            result['status'] = status
        if reference := references.get(key.removeprefix('worker/')):
            result['reference'] = reference
        return result

    out = {}
    for day in sorted(days):
        data = days[day]
        shots = [daily_entry(key, entry) for key, entry in reversed(data['shots'].items())]
        grades = [daily_entry(key, entry) for key, entry in reversed(data['grades'].items()) if key not in data['shots']]
        out[day] = dict(done=data['done'][::-1], started=data['started'], commits=data['commits'],
                        shots=[s for s in shots[:PER_DAY] if 'img' in s], scoring=shots + grades, renders=len(data['shots']))
    for i, entry in enumerate(ranked):
        digest = digest_of(entry)
        entry.pop('digest', None)
        entry.pop('render', None)
        if i < 120 and digest:
            attach(entry, digest)
    for old in (OUT / 'img').glob('*.webp'):
        if old.name not in used:
            old.unlink()
    board = dict(generated=datetime.now(timezone.utc).isoformat(timespec='minutes'),
                 days=out, scores=ranked, checklist=checklist)
    (OUT / 'days.json').write_text(json.dumps(board), encoding='ascii')
    print('Daily board:', len(out), 'days,', len(used), 'renders,', len(ranked), 'scores,', list(images.values()).count(None), 'missing')


if __name__ == '__main__':
    if sys.argv[1:] == ['--release']:
        OUT = root / '.local/release-daily'
    main()
