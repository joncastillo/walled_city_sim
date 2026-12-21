"""Screen Krea colour artwork locally before an in-game trial."""
import hashlib
import json
from pathlib import Path
import time
from uuid import uuid4

from PIL import Image

REVIEWERS = ('codex', 'claude-code')
RUNS = Path(__file__).resolve().parents[2] / '.local' / 'painting-checks'
RULES = {
    'face': dict(likeness='Identity, hairstyle and age match the guide.',
                 alignment='Eye corners, lips, jaw and chin stay in position.',
                 skin='Natural skin variation without wax, smears or invented damage.'),
    'surface': dict(material='Material and wear match the brief.',
                    repetition='No obvious border, cloned motif or ghosting in the repeat preview.',
                    detail='Credible scale and crisp detail without invented lettering.'),
    'photo': dict(match='Preserves the requested subject and composition.',
                  detail='No distortions, ghosting or smudged detail.'),
}


def wait_for_review(dest):
    verdict = dest / 'verdict.json'
    print('Codex or Claude Code: inspect the images and request.json in', dest,
          'then save the completed response as verdict.json within 15 minutes.', flush=True)
    deadline = time.monotonic() + 900
    while not verdict.exists():
        if time.monotonic() >= deadline:
            raise TimeoutError('No session verdict received')
        time.sleep(1)
    return json.loads(verdict.read_text(encoding='utf-8-sig'))


def assess(kind, guide, candidate, brief, digest):
    dest = candidate.parent
    rules = dict(RULES[kind], lighting='Flat diffuse colour without baked highlights or shadows.')
    if isinstance(guide, Image.Image):
        guide.save(dest / 'guide.png')
    else:
        with Image.open(guide) as image:
            image.convert('RGB').save(dest / 'guide.png')
    if kind == 'surface':
        with Image.open(candidate) as source:
            tile = source.convert('RGB')
        tile.thumbnail((768, 768), Image.LANCZOS)
        preview = Image.new('RGB', (tile.width * 2, tile.height * 2))
        for x in (0, tile.width):
            for y in (0, tile.height):
                preview.paste(tile, (x, y))
        preview.save(dest / 'repeat.png')
    response = dict(reviewer='', sha256=digest,
                    criteria={key: dict(score=None, evidence='') for key in rules})
    request = dict(brief=brief, candidate=candidate.name, rules=rules, response=response)
    (dest / 'request.json').write_text(json.dumps(request, indent=2))
    answer = wait_for_review(dest)
    if not isinstance(answer, dict) or answer.get('reviewer') not in REVIEWERS:
        raise ValueError('Expected codex or claude-code as reviewer')
    if answer.get('sha256') != digest or hashlib.sha256(candidate.read_bytes()).hexdigest() != digest:
        raise ValueError('Painting changed or verdict belongs to another painting')
    result = answer.get('criteria')
    if not isinstance(result, dict) or result.keys() != rules.keys():
        raise ValueError('Unexpected criteria')
    for key, row in result.items():
        if (not isinstance(row, dict) or type(row.get('score')) is not int or not 0 <= row['score'] <= 5
                or not isinstance(row.get('evidence'), str) or len(row['evidence'].split()) < 5):
            raise ValueError(f'Invalid score or missing visual evidence for {key}')
    return answer


def screen(kind, guide, brief, seed, render, attempts=3, folder=None):
    """Render into private attempt folders. Only a valid rejection warrants a new seed."""
    folder = folder or RUNS / uuid4().hex
    for index in range(attempts):
        dest = folder / f'attempt-{index + 1}'
        dest.mkdir(parents=True)
        current = (seed + index) % 2**64
        print('Painting check', dest, flush=True)
        candidate = render(dest, current)
        report = dict(seed=current, kind=kind, brief=brief, candidate=candidate.name,
                      sha256=hashlib.sha256(candidate.read_bytes()).hexdigest())
        path = dest / 'judge.json'
        try:
            answer = assess(kind, guide, candidate, brief, report['sha256'])
            report['reviewer'] = answer['reviewer']
            scores = answer['criteria']
        except (KeyError, TypeError, ValueError, OSError) as error:
            report.update(status='unrated', error=str(error))
            path.write_text(json.dumps(report, indent=2))
            raise SystemExit(f'Painting unrated. See {path} ({error})') from error
        passed = all(row['score'] >= 4 for row in scores.values())
        report.update(criteria=scores, status='rejected' if not passed else
                      ('private experiment' if kind == 'photo' else 'pending in-game review'))
        path.write_text(json.dumps(report, indent=2))
        print(report['status'], {k: v['score'] for k, v in scores.items()}, flush=True)
        if passed:
            print(candidate)
            return candidate
    raise SystemExit(f'No painting passed. Inspect the evidence and adjust the guide or brief in {folder}.')
