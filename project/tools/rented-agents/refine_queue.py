"""Keeps every object the rented workers built in the queue until more work stops helping (owner's rule, 2026-12-25):
there is no pass mark. An object is refined again and again, so that it can reach 99, and is left alone only when
some tries in a row bring no gain in its check score (3 tries, or the owner's setting of 3 to 10). The best try is kept.

    python tools/rented-agents/refine_queue.py [--dry]

It reads the workers' status lines that `fleet.py collect` keeps on this PC (one line per object and try:
KEY | own score | weakest | changed | checked NN). "checked NN" is the score the worker gave, before it changed
anything, to what the try before it left: the worker of a try is the checker of the last one, so nobody scores its
own work. Every object that is not finished and not already queued or held by a machine is put into
.local/fable-fleet/queue.json again, in the groups one machine first built them in, the alley first, then the road, then
Mei's building. The record of tries is .local/fable-fleet/refine.json; post_progress.py shows it on the review page.

Only the Fable zone, Building 1 and Building 2 are model-specific. This older feeder launches Claude, so it
uses Sonnet by default for shared batches. The contribution service assigns shared work to any enabled model.
Building 2 batches wait in .local/fable-fleet/astra-queue.json for an Astra session.
"""
import hashlib, json, pathlib, re, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT.parent / '.local' / 'fable-fleet'
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
RECORD, QUEUE, ASSIGN, ASTRA = HERE / 'refine.json', HERE / 'queue.json', HERE / 'assign.json', HERE / 'astra-queue.json'
CONTRIB, BOARD = HERE / 'contrib.json', ROOT / '.local' / 'board' / 'gallery.json'

ZONE = ROOT / 'world' / 'kowloon' / 'ground' / 'tung-tau-tsuen' / 'fable-zone' / 'objects'
MOST_IN_BATCH = 6
SAYS = {'sonnet': 'Claude Sonnet', 'fable': 'Claude Fable', 'astra': 'Astra'}
# main() loads the published project rule before reading or changing the queue.
TRIES_WITHOUT_GAIN = 3
NOT_OBJECTS = ('note', 'the', 'what', 'merge', 'reconcile', 'inventory', 'fold')
# The owner's order of 2026-12-24: the alley, then the road outside the Fable zone, then the rest.
ORDER = (('lane-', 'shop-lane', 'street-'), ('ttt-', 'city3/', 'city4/', 'vehicle/', 'street/', 'photo/study-', 'cloth/'), ('queue/', 'b1-'))

INTRO = """These are refine jobs. Every object below is already in the game, on main; one or more workers built it and gave it their own score. The owner's rule: there is no pass mark. An object is refined again and again, towards 99, and is left alone only when __TRIES__ tries in a row bring no gain in its check score. You are the checker of the last try and the maker of the next one. __ASSIGNMENT__
Check surface depth and texture scale in motion. Describe lighting separately. Use 0 to 100 for every score.
First run `git fetch -q origin main && git merge --no-edit origin/main`. Then, for each object in turn:
1. CHECK, and change nothing yet. Find it in the game and look at it close up (1 to 2 m, then 30 cm), lit well: judge shape and surface, not darkness. Put it beside its reference where one exists (the photo in public/references the notes name, else what the real thing looked like in Hong Kong in 1989). Score it out of 100 as a strict stranger who did not build it: first ultra realism (a real shape with curvature, thickness and small parts; real materials whose texture holds at 30 cm; wear where hands, feet and weather reach it, heavy decay only inside the walled city), then accuracy to the reference, then fit (it sits on its surface with a contact shadow, nothing passes through anything). 90 means a photograph of it would pass for a real one at a glance; 99 means it still does at 30 cm, side by side with the reference. Game-like shapes, flat colour, drawn-on detail or a clean plastic look cannot score over 70. Write this score down.
2. IMPROVE it, whatever the score, starting with the weakest point of the last try and of your own check. Surfaces may mix see-through and solid parts where the real thing does: fabrics above all (silk and satin with their sheen, lace, netting, gauze, open knits, a thin shirt against the light), also dirty glass, wire mesh, torn paper and plastic sheet. Use a cut-out for holes and blend only where the real material is truly translucent. Model shape in Blender (a Hunyuan draft only for a new organic shape, then Blender), ask for painted pictures through a texture request, and use code for placement and material settings. Keep what is already good.
3. Compare before and after in pictures from the same spot. If your change does not look better, take it back. If you honestly find nothing that would make it better, change nothing and say so.
4. Commit after every object, with its KEY in the message, so each finished object is sent on by itself.
5. One status line per object, exactly: KEY | your own score after your work | weakest point now | what changed | checked NN
   where NN is your check score from step 1. Keep the KEY as given. Score honestly: a lower score than the last checker gave is fine, and a score is never raised to look like gain.
Rules: never edit world/kowloon/buildings/kwong-wing; __ZONE__; never work in north-block; nothing may pass through another thing and no two faces may share a plane and overlap; Mei's walking routes stay clear; keep the game fast (no top-level await, at most about 10 noise calls in a finish, a few draws per object)."""


def model_of(key):
    """The default runner for a batch made from an older direct worker backup."""
    if (ZONE / (key.split()[0] + '.ts')).exists() or key.startswith('fable-zone'):
        return 'fable'
    if re.search(r'kwong-wing|building-2|\bkw2\b', key):
        return 'astra'
    return 'sonnet'


def tries_from_backups(record):
    """Add every status line not seen before as a try of its object. Returns how many were new."""
    assign = json.loads(ASSIGN.read_text(encoding='utf-8')) if ASSIGN.exists() else {}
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
                                           'model': model_of(key)})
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


def tries_from_contributions(record):
    """Add the tries that contributors' helpers made through the service (merge_patches.py keeps them once merged).
    The service's task is named after the review page entry, so the title leads back to the object."""
    merged = json.loads(CONTRIB.read_text(encoding='utf-8')) if CONTRIB.exists() else {}
    rows = json.loads(BOARD.read_text(encoding='utf-8')) if BOARD.exists() else []
    by_title = {'Improve %s (%s)' % (row.get('title'), row.get('group')): row for row in rows}
    new = 0
    for uid, sent in merged.items():
        row = by_title.get(sent.get('title'))
        if sent['state'] not in ('merged', 'accepted') or not row:
            continue
        key = re.sub(r'^worker/', '', row['key'])
        place = row.get('group') or ''
        item = record.setdefault(key, {'title': row['title'], 'tries': [], 'state': 'open', 'group': 'service', 'via': 'service', 'place': place,
                                       'model': 'fable' if place == 'Fable zone' else 'astra' if place == 'Building 2' else 'sonnet'})
        if any(t['seen'] == uid for t in item['tries']):
            continue
        item['tries'].append({'seen': uid, 'by': sent['name'], 'own': sent.get('own'), 'checked': sent.get('checked'), 'weakest': '', 'changed': sent.get('words', '')})
        new += 1
    return new


def judge(item):
    """Set the object's state from the checks made so far: done when the last tries brought no gain, else open."""
    checks = [t["checked"] for t in item["tries"] if type(t.get("checked")) in (int, float) and 0 <= t["checked"] <= 100]
    item['best'] = max(checks) if checks else None
    no_gain = len(checks) > TRIES_WITHOUT_GAIN and max(checks[-TRIES_WITHOUT_GAIN:]) <= max(checks[:-TRIES_WITHOUT_GAIN])
    item['state'] = 'done' if no_gain else 'open'


def held():
    """Keys that are queued already or with a machine that is still alive."""
    queue = json.loads(QUEUE.read_text(encoding='utf-8')) if QUEUE.exists() else []
    keys = {re.sub(r'^refine/', '', key) for batch in queue for key in batch['keys']}
    assign = json.loads(ASSIGN.read_text(encoding='utf-8')) if ASSIGN.exists() else {}
    for mid, job in assign.items():
        tars = list((BACKUP / mid).glob('*.tar.gz'))
        if tars and time.time() - max(t.stat().st_mtime for t in tars) < 2400:
            keys |= {re.sub(r'^refine/', '', key) for key in (job['keys'] if isinstance(job, dict) else job)}
    return keys, queue


def priority(batch):
    """The feeder hands out the batch with the highest priority first. The alley comes first (owner, 2026-12-25
    evening), then Mei's building, then the road, then everything else."""
    key = re.sub(r'^refine/', '', batch['keys'][0])
    if key.startswith(('b1-', 'queue/')) or 'meis-building' in key or 'mei-building' in key:
        return 2
    return 3 if key.startswith(ORDER[0]) else 1 if key.startswith(ORDER[1]) else 0


def reserved(key, item):
    if item['model'] in ('fable', 'astra'):
        return item['model']
    if key.startswith(('queue/', 'b1-')) or re.search(r"\b(building[ -]1|mei(?:'?s)?[ -]building)\b", key + ' ' + item['title'], re.I):
        return 'sonnet'
    return 'any'


def batches(record, busy):
    """One batch for each group that has unfinished objects and none of them queued or held."""
    groups = {}
    # A legacy group can span multiple places that share files.
    occupied = {record[key]['group'] for key in busy if key in record and 'group' in record[key]}
    for key, item in record.items():
        if item['state'] == 'open' and item.get('via') != 'service':      # the service hands its own objects out
            groups.setdefault((item['group'], reserved(key, item)), []).append(key)
    made = []
    for (name, model), keys in groups.items():
        if name in occupied:
            continue      # its batch is still out; objects of one group share files
        assignment = 'Any helper can refine these objects.' if model == 'any' else 'This job is for %s only.' % SAYS[model]
        zone = 'work only inside the Fable zone (world/kowloon/ground/tung-tau-tsuen/fable-zone)' if model == 'fable' else 'never edit the Fable zone east of x 17.26'
        if model == 'any':
            zone += ' and never edit world/kowloon/buildings/mei-building'
        intro = INTRO.replace('never edit world/kowloon/buildings/kwong-wing', 'work only in world/kowloon/buildings/kwong-wing') if model == 'astra' else INTRO
        lines = [intro.replace('__ZONE__', zone).replace('__TRIES__', str(TRIES_WITHOUT_GAIN)).replace('__ASSIGNMENT__', assignment)]
        for key in keys:
            item, last = record[key], record[key]['tries'][-1]
            checks = [t['checked'] for t in item['tries'] if t['checked'] is not None]
            lines.append('- %s (%s): try %d. Last own score %s; check scores so far %s. Weakest named: %s. Last change: %s' % (
                key, item['title'], len(item['tries']) + 1, last['own'] if last['own'] is not None else 'none', checks or 'none yet', last['weakest'], last['changed'][:200]))
        made.append({'model': model, 'keys': keys, 'lines': lines, 'titles': {key: record[key]['title'] for key in keys}, 'refine': name})
    rank = lambda batch: next((n for n, starts in enumerate(ORDER) if batch['keys'][0].startswith(starts)), len(ORDER)) + (10 if batch['model'] == 'fable' else 0)
    return sorted(made, key=rank)


def main():
    global TRIES_WITHOUT_GAIN
    import os
    import urllib.request
    site = os.environ.get('CONTRIBUTE_URL', 'https://kowloon.joncastillo.dev').rstrip('/')
    request = urllib.request.Request(site + '/api/contribute/refine-rule', headers={'User-Agent': 'kowloon-owner/1'})
    with urllib.request.urlopen(request, timeout=15) as result:
        limit = json.load(result)['tries']
    if type(limit) is not int or not 3 <= limit <= 10:
        raise ValueError('Invalid project refinement limit')
    TRIES_WITHOUT_GAIN = limit
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    new = tries_from_backups(record) + tries_from_contributions(record)
    for item in record.values():
        judge(item)
    busy, queue = held()
    made = batches(record, busy)
    count = lambda state: sum(item['state'] == state for item in record.values())
    models = ', '.join('%s %d' % (name, sum(item['model'] == name for item in record.values())) for name in SAYS)
    print(time.strftime('%H:%M:%S'), 'objects %d (%s): done %d, open %d | new tries %d | batches added %d (%d objects)' % (
        len(record), models, count('done'), count('open'), new, len(made), sum(len(b['keys']) for b in made)), flush=True)
    if '--dry' in sys.argv:
        for batch in made: print(batch['model'], batch['refine'], len(batch['keys']), batch['keys'][0])
        return
    RECORD.write_text(json.dumps(record, indent=0), encoding='utf-8')
    # Astra's tasks wait in a file of their own: the rented machines run Claude and must never take them.
    astra = [batch for batch in made if batch['model'] == 'astra']
    made = [batch for batch in made if batch['model'] != 'astra']
    if astra:
        waiting = json.loads(ASTRA.read_text(encoding='utf-8')) if ASTRA.exists() else []
        known = {key for batch in waiting for key in batch['keys']}
        ASTRA.write_text(json.dumps(waiting + [batch for batch in astra if not set(batch['keys']) & known], indent=1), encoding='utf-8')
    if made:
        # Refining what exists comes before building new things: new photo builds wait behind these.
        first_new = next((n for n, batch in enumerate(queue) if batch['keys'][0].startswith('photo/')), len(queue))
        queue[first_new:first_new] = made
    if any('priority' not in batch for batch in queue):
        for batch in queue:
            batch.setdefault('priority', priority(batch))
        QUEUE.write_text(json.dumps(queue, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
