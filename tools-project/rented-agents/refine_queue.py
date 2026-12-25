"""Keeps every object the rented workers built in the queue until it is good enough (owner's rule, 2026-12-25):
an object is finished only when a checker gives it 90 of 100, or when three tries in a row bring no gain (the
number of tries is a setting, 3 to 10).

    python tools-project/rented-agents/refine_queue.py [--dry]

It reads the workers' status lines that `fleet.py collect` keeps on this PC (one line per object and try:
KEY | own score | weakest | changed | checked NN). "checked NN" is the score the worker gave, before it changed
anything, to what the try before it left: the worker of a try is the checker of the last one, so nobody passes its
own work. Every object that is not finished and not already queued or held by a machine is put into
.local/fable-fleet/queue.json again, in the groups one machine first built them in, the alley first, then the road, then
Mei's building. The record of tries is .local/fable-fleet/refine.json; post_progress.py shows it on the review page.
Fable zone objects go to Claude Fable only.
"""
import hashlib, json, pathlib, re, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT / '.local' / 'fable-fleet'
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
RECORD, QUEUE, ASSIGN = HERE / 'refine.json', HERE / 'queue.json', HERE / 'assign.json'
ZONE = ROOT / 'world' / 'kowloon' / 'ground' / 'tung-tau-tsuen' / 'fable-zone' / 'objects'
PASS, MOST_IN_BATCH = 90, 6
# How many tries in a row may bring no gain before an object is given up as stalled: 3 (the least) to 10. The owner
# sets it; until the contributor page carries the setting it is read from .local/fable-fleet/refine-settings.json
# as {"tries": N}.
try: TRIES_WITHOUT_GAIN = min(10, max(3, int(json.loads((HERE / 'refine-settings.json').read_text())['tries'])))
except (OSError, ValueError, KeyError, TypeError): TRIES_WITHOUT_GAIN = 3
NOT_OBJECTS = ('note', 'the', 'what', 'merge', 'reconcile', 'inventory', 'fold')
# The owner's order of 2026-12-24: the alley, then the road outside the Fable zone, then the rest.
ORDER = (('lane-', 'shop-lane', 'street-'), ('ttt-', 'city3/', 'city4/', 'vehicle/', 'street/', 'photo/study-', 'cloth/'), ('queue/', 'b1-'))

INTRO = """These are refine jobs. Every object below is already in the game, on main; one or more workers built it and gave it their own score. The owner's rule: an object is finished only when a checker gives it 90 of 100, or when __TRIES__ tries in a row bring no gain. You are the checker of the last try and the maker of the next one.
First run `git fetch -q origin main && git merge --no-edit origin/main`. Then, for each object in turn:
1. CHECK, and change nothing yet. Find it in the game and look at it close up (1 to 2 m, then 30 cm), lit well: judge shape and surface, not darkness. Put it beside its reference where one exists (the photo in public/references the notes name, else what the real thing looked like in Hong Kong in 1989). Score it out of 100 as a strict stranger who did not build it: first ultra realism (a real shape with curvature, thickness and small parts; real materials whose texture holds at 30 cm; wear where hands, feet and weather reach it, heavy decay only inside the walled city), then accuracy to the reference, then fit (it sits on its surface with a contact shadow, nothing passes through anything). 90 means a photograph of it would pass for a real one at a glance. Game-like shapes, flat colour, drawn-on detail or a clean plastic look cannot score over 70. Write this score down.
2. If your check is 90 or more, change nothing and say so.
3. Otherwise improve it, starting with the weakest point of the last try and of your own check. Surfaces may mix see-through and solid parts where the real thing does: fabrics above all (silk and satin with their sheen, lace, netting, gauze, open knits, a thin shirt against the light), also dirty glass, wire mesh, torn paper and plastic sheet. Use a cut-out for holes and blend only where the real material is truly translucent. Model shape in Blender (a Hunyuan draft only for a new organic shape, then Blender), ask for painted pictures through a texture request, and use code for placement and material settings. Keep what is already good.
4. Commit after every object, with its KEY in the message, so each finished object is sent on by itself.
5. One status line per object, exactly: KEY | your own score after your work | weakest point now | what changed | checked NN
   where NN is your check score from step 1. Keep the KEY as given. Do not round a score up to reach 90.
Rules: never edit world/kowloon/buildings/kwong-wing; __ZONE__; never work in north-block; nothing may pass through another thing and no two faces may share a plane and overlap; Mei's walking routes stay clear; keep the game fast (no top-level await, at most about 10 noise calls in a finish, a few draws per object)."""


def tries_from_backups(record):
    """Add every status line not seen before as a try of its object. Returns how many were new."""
    assign = json.loads(ASSIGN.read_text()) if ASSIGN.exists() else {}
    new = 0
    for status in sorted(BACKUP.glob('*/latest/out/status.txt')):
        mid = status.parents[2].name
        titles = assign.get(mid, {}).get('titles', {}) if isinstance(assign.get(mid), dict) else {}
        run = {}      # family -> objects of this machine in that family, for grouping
        for line in status.read_text(encoding='utf-8', errors='replace').splitlines():
            parts = [p.strip() for p in line.split('|')]
            if len(parts) < 3 or re.split(r'[ /]', parts[0])[0] in NOT_OBJECTS:
                continue
            given = parts[0]
            key = re.sub(r'^refine/|\s*\(refined\)$', '', given)
            seen = hashlib.sha1((mid + line).encode()).hexdigest()[:12]
            item = record.setdefault(key, {'title': titles.get(given) or titles.get(key) or key.replace('/', ' / '), 'tries': [], 'state': 'open',
                                           'model': 'fable' if (ZONE / (key.split()[0] + '.ts')).exists() else 'sonnet'})
            if 'group' not in item:
                # One machine built these one after another, so they share files and go back out together.
                # Fable zone objects have groups of their own: only Claude Fable works there.
                item['group'] = '%s:%s:%d' % (mid, item['model'], run.get(item['model'], 0) // MOST_IN_BATCH)
                run[item['model']] = run.get(item['model'], 0) + 1
            if any(t['seen'] == seen for t in item['tries']):
                continue
            own, checked = re.match(r'\d+', parts[1]), re.search(r'checked\s+(\d+)', line)
            item['tries'].append({'seen': seen, 'by': mid, 'own': int(own.group()) if own and int(own.group()) <= 100 else None,
                                  'checked': int(checked.group(1)) if checked else None, 'weakest': parts[2][:300], 'changed': ' | '.join(parts[3:])[:300]})
            new += 1
    return new


def judge(item):
    """Set the object's state from the checks made so far: done at 90, stalled after three tries without gain."""
    checks = [t['checked'] for t in item['tries'] if t['checked'] is not None]
    item['best'] = max(checks) if checks else None
    if checks and checks[-1] >= PASS:
        item['state'] = 'done'
    elif len(checks) > TRIES_WITHOUT_GAIN and max(checks[-TRIES_WITHOUT_GAIN:]) <= max(checks[:-TRIES_WITHOUT_GAIN]):
        item['state'] = 'stalled'
    else:
        item['state'] = 'open'


def held():
    """Keys that are queued already or with a machine that is still alive."""
    queue = json.loads(QUEUE.read_text()) if QUEUE.exists() else []
    keys = {re.sub(r'^refine/', '', key) for batch in queue for key in batch['keys']}
    assign = json.loads(ASSIGN.read_text()) if ASSIGN.exists() else {}
    for mid, job in assign.items():
        tars = list((BACKUP / mid).glob('*.tar.gz'))
        if tars and time.time() - max(t.stat().st_mtime for t in tars) < 2400:
            keys |= {re.sub(r'^refine/', '', key) for key in (job['keys'] if isinstance(job, dict) else job)}
    return keys, queue


def batches(record, busy):
    """One batch for each group that has unfinished objects and none of them queued or held."""
    groups = {}
    for key, item in record.items():
        if item['state'] == 'open':
            groups.setdefault(item['group'], []).append(key)
    made = []
    for name, keys in groups.items():
        if any(key in busy for key in keys):
            continue      # its batch is still out; objects of one group share files
        model = record[keys[0]]['model']
        zone = 'work only inside the Fable zone (world/kowloon/ground/tung-tau-tsuen/fable-zone)' if model == 'fable' else 'never edit the Fable zone east of x 17.26'
        lines = [INTRO.replace('__ZONE__', zone).replace('__TRIES__', str(TRIES_WITHOUT_GAIN))]
        for key in keys:
            item, last = record[key], record[key]['tries'][-1]
            checks = [t['checked'] for t in item['tries'] if t['checked'] is not None]
            lines.append('- %s (%s): try %d. Last own score %s; check scores so far %s. Weakest named: %s. Last change: %s' % (
                key, item['title'], len(item['tries']) + 1, last['own'] if last['own'] is not None else 'none', checks or 'none yet', last['weakest'], last['changed'][:200]))
        made.append({'model': model, 'keys': keys, 'lines': lines, 'titles': {key: record[key]['title'] for key in keys}, 'refine': name})
    rank = lambda batch: next((n for n, starts in enumerate(ORDER) if batch['keys'][0].startswith(starts)), len(ORDER)) + (10 if batch['model'] == 'fable' else 0)
    return sorted(made, key=rank)


def main():
    record = json.loads(RECORD.read_text()) if RECORD.exists() else {}
    new = tries_from_backups(record)
    for item in record.values():
        judge(item)
    busy, queue = held()
    made = batches(record, busy)
    count = lambda state: sum(item['state'] == state for item in record.values())
    print(time.strftime('%H:%M:%S'), 'objects %d: done %d, stalled %d, open %d | new tries %d | batches added %d (%d objects)' % (
        len(record), count('done'), count('stalled'), count('open'), new, len(made), sum(len(b['keys']) for b in made)), flush=True)
    if '--dry' in sys.argv:
        for batch in made: print(batch['model'], batch['refine'], len(batch['keys']), batch['keys'][0])
        return
    RECORD.write_text(json.dumps(record, indent=0), encoding='utf-8')
    if made:
        # Refining what exists comes before building new things: new photo builds wait behind these.
        first_new = next((n for n, batch in enumerate(queue) if batch['keys'][0].startswith('photo/')), len(queue))
        queue[first_new:first_new] = made
        QUEUE.write_text(json.dumps(queue, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
