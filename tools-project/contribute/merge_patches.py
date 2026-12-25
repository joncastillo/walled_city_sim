"""Merge the patches contributors sent into this checkout, one commit each, and tell the service once they are on main.

    python tools-project/contribute/merge_patches.py            merge the next waiting patch of the owner's rented machines
    python tools-project/contribute/merge_patches.py --all      the next waiting patch of anyone (after the owner read them)
    python tools-project/contribute/merge_patches.py --bulk     as many as fit, not one (a fault can then not be placed)
    python tools-project/contribute/merge_patches.py --accept   mark as accepted the ones whose commit is on origin/main
    python tools-project/contribute/merge_patches.py --list     print what waits and why, and change nothing
    python tools-project/contribute/merge_patches.py --take-back WHY   undo the merged patches that are not on main yet
    python tools-project/contribute/merge_patches.py --again ID|all    put refused patches back in line for one more try

Contributors never push code: they send a patch to the service, and this PC merges it. Each commit says who the
contributor is, which model did the work, the tokens and the cost, the task and the contribution, so the history of
main shows it. tools-project/rented-agents/push_loop.py runs this at the start of a round and with --accept after a
push; the round then runs every check before anything reaches main.

One patch goes in a round, so that a fault the seam check or the build finds can be placed: the push loop takes the
patch back and it is marked bad. A patch is left waiting, with the reason, when it changes a closed place (Building 2, the Fable zone for another
model, research photos, tools or settings), does not fit the files as they are now, or stops the game compiling.
The record is .local/fable-fleet/contrib.json.
"""
import json, os, pathlib, re, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import owner

ROOT = pathlib.Path(__file__).resolve().parents[2]
RECORD = ROOT / '.local' / 'fable-fleet' / 'contrib.json'
# A patch may change the game and its notes. Never the tools this PC runs, the build, or the project's settings.
OPEN = ('world/', 'components/', 'materials/', 'engine/', 'engine-project/', 'apps-project/', 'public/', 'docs/', 'docs-project/')
CLOSED = ('world/kowloon/buildings/kwong-wing/', 'docs-project/research/photos/')
FABLE_ZONE = 'world/kowloon/ground/tung-tau-tsuen/fable-zone/'
OWN_MACHINE = re.compile(r'vast-\d+-[a-z]{0,3}$')      # the service gives the owner's rented machines these names
MOST_ROUNDS = 3
# Files that are lists of parts: every room adds a line. When a patch and main both added lines there, both are kept.
LISTS = ('world/kowloon/buildings/mei-building/build.ts',)


def git(*words, data=None, index=None):
    """Run Git here. index names another index file, for work that must not touch this checkout's own."""
    ran = subprocess.run(['git', *words], cwd=ROOT, capture_output=True, input=data, env={**os.environ, 'GIT_INDEX_FILE': str(index)} if index else None)
    return ran.returncode, (ran.stdout + ran.stderr).decode('utf-8', 'replace').strip()


def refusal(row, patch):
    """Why this patch may not be merged, or nothing. It reads the list of files the patch changes."""
    code, listed = git('apply', '--numstat', '-', data=patch)
    files = [line.split('\t')[-1] for line in listed.splitlines() if '\t' in line]
    if code or not files:
        return 'it is not a patch Git can read'
    for name in files:
        if not name.startswith(OPEN) or name.startswith(CLOSED):
            return 'it changes ' + name + ', which contributors may not change'
        if name.startswith(FABLE_ZONE) and 'fable' not in (row.get('model') or ''):
            return 'it changes the Fable zone and was not made by Claude Fable'
    return ''


def message(row):
    """The commit text: what was done, then who did it and what it cost."""
    words = ' '.join((row.get('text') or '').split())
    usd = (' (about US$%.2f)' % row['cost']) if row.get('cost') else ''
    return '\n'.join([
        'Contributor work: ' + (row.get('title') or 'task ' + str(row.get('task'))[:8])[:90], '',
        'Contributor: %s' % (row.get('shown') or row['name']) + (' (%s)' % row['name'] if row.get('shown') not in (None, row['name']) else ''),
        'Model: %s' % row.get('model'),
        'Tokens: %s%s' % (format(row.get('tokens') or 0, ','), usd),
        'Task: %s' % row.get('task'),
        'Contribution: %s, sent %s' % (row['id'], (row.get('at') or '')[:16].replace('T', ' ') + ' UTC'),
        'Sent as a patch and merged on the owner\'s PC.', '',
        'In the contributor\'s words: ' + words[:600]])


def apply(row, patch):
    """Commit one patch on top of this checkout. Returns the reason when it does not fit."""
    code, said = git('apply', '--index', '--3way', '--whitespace=nowarn', '-', data=patch)
    if code or git('diff', '--name-only', '--diff-filter=U')[1]:
        git('reset', '-q', '--hard', 'HEAD')
        return from_its_start(row, patch)
    if not git('diff', '--cached', '--name-only')[1]:
        return 'it changes nothing: the game already has this'
    code, said = git('commit', '-q', '-m', message(row))
    return said[:200] if code else ''


def join_lists(names):
    """The only clash is in files that list parts, where both sides added lines: keep the lines of both and go on.
    The type check and the building check that follow catch a join that does not hold."""
    spare = ROOT / '.local' / 'fable-fleet'
    for name in names:
        sides = []
        for stage in (2, 1, 3):      # this checkout, the common start, the patch: the order git merge-file wants
            found = subprocess.run(['git', 'show', ':%d:%s' % (stage, name)], cwd=ROOT, capture_output=True)
            if found.returncode:
                return False
            side = spare / ('join-%d.txt' % stage)
            side.write_bytes(found.stdout)
            sides.append(str(side))
        made = subprocess.run(['git', 'merge-file', '--union', '-p', *sides], cwd=ROOT, capture_output=True)
        if made.returncode:
            return False
        (ROOT / name).write_bytes(made.stdout)
        git('add', name)
    return not git('-c', 'core.editor=true', 'cherry-pick', '--continue')[0]


def from_its_start(row, patch):
    """The files moved on since the patch was made. Commit it on the commit it was made on, in a spare index so this
    checkout is not touched, then bring that commit here: Git then joins it with what changed since."""
    start, spare = row.get('base') or '', ROOT / '.local' / 'fable-fleet' / 'patch.index'
    if not start or git('cat-file', '-e', start + '^{commit}')[0]:
        return 'it does not fit the files as they are now, and the commit it was made on is not known here'
    spare.unlink(missing_ok=True)
    if git('read-tree', start, index=spare)[0] or git('apply', '--cached', '--whitespace=nowarn', '-', data=patch, index=spare)[0]:
        return 'it does not fit even the commit it was made on'
    tree = git('write-tree', index=spare)[1]
    made = git('commit-tree', tree, '-p', start, '-m', message(row))[1]
    code, said = git('cherry-pick', '--allow-empty', made)
    if code:
        clash = git('diff', '--name-only', '--diff-filter=U')[1].split()
        if clash and all(name in LISTS for name in clash) and join_lists(clash):
            return ''
        git('cherry-pick', '--abort')
        git('reset', '-q', '--hard', 'HEAD')
        return 'it clashes with changes made since: ' + ', '.join(clash)[:200]
    if not git('show', '--name-only', '--format=', 'HEAD')[1]:
        git('reset', '-q', '--hard', 'HEAD~1')
        return 'it changes nothing: the game already has this'
    return ''


def broken():
    """The files the type check or the building check complains about. Empty when both pass."""
    ran = lambda command: subprocess.run(command, shell=True, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    check = ran('npx tsc --noEmit')
    if check.returncode:
        return sorted({match.group(1).replace('\\', '/') for match in re.finditer(r'^([^\s(]+)\(\d+,\d+\): error', check.stdout, re.M)}) or ['a file the type check does not name']
    # The building check names one file at a time, for example a room file that imports a neighbour.
    check = ran('npm run -s check:modules')
    return (re.findall(r'Error: (\S+\.ts)', check.stdout + check.stderr) or ['a file the building check does not name']) if check.returncode else []


def merge(everyone):
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    if git('status', '--porcelain')[1]:
        sys.exit('This checkout has changes of its own. Commit them first.')
    start = git('rev-parse', 'HEAD')[1]
    state = lambda row: record.get(row['id'], {}).get('state')
    # bad: the checks of the whole game failed with this patch alone in. It is never tried again.
    waiting = [row for row in owner.call('GET', 'pending') if row.get('patch') and state(row) not in ('merged', 'accepted', 'bad')]
    # One patch a round (unless --bulk): the seam check and the build look at the whole game, so a fault they find can
    # only be placed when a single patch went in. First the ones taken back untested, then new ones, then the ones
    # that did not fit before; the oldest first.
    most = len(waiting) if '--bulk' in sys.argv else 1
    turn = lambda row: (('refused', None, 'left').index(state(row)) if state(row) in ('refused', None, 'left') else 1, row.get('at') or '')
    chosen = [row for row in sorted(waiting, key=turn) if everyone or OWN_MACHINE.match(row['name'])]
    patches = {row['id']: owner.call('GET', 'file/' + row['patch'], raw=True) for row in chosen}
    left = {row['id']: refusal(row, patches[row['id']]) for row in chosen}
    made = {}      # contribution -> the files its commit changed
    for attempt in range(MOST_ROUNDS + 1):
        if len(git('rev-list', start + '..HEAD')[1].split()) != len(made):
            sys.exit('Somebody else committed here while the patches were tried. Left as it is; run again.')
        git('reset', '-q', '--hard', start)
        made = {}
        for row in chosen:
            if left[row['id']] or len(made) >= most:
                continue
            left[row['id']] = apply(row, patches[row['id']])
            if not left[row['id']]:
                made[row['id']] = git('show', '--name-only', '--format=', 'HEAD')[1].splitlines()
        bad = broken() if made else []
        if not bad:
            break
        # Drop the patches that touch a file which no longer compiles. When none does, the fault cannot be placed: drop all.
        guilty = [key for key, files in made.items() if set(files) & set(bad)] or list(made)
        for key in guilty:
            left[key] = 'the game does not compile with it: ' + ', '.join(bad)[:160]
        if attempt == MOST_ROUNDS and len(git('rev-list', start + '..HEAD')[1].split()) == len(made):
            git('reset', '-q', '--hard', start)
            made = {}
    commits = dict(zip(reversed(list(made)), git('log', '--format=%H', '-%d' % len(made))[1].splitlines())) if made else {}
    for row in chosen:
        key = row['id']
        if key not in commits and not left[key]:
            continue      # its turn has not come: what is on record about it stays
        text = row.get('text') or ''
        number = lambda word: next((int(n) for n in reversed(re.findall(word + r'\D{0,12}(\d{1,3})\b', text, re.I)) if int(n) <= 100), None)
        # title, own (the helper's score after its work) and checked (its score of the try before) feed refine_queue.py.
        record[key] = {'name': row['name'], 'task': row.get('task'), 'tokens': row.get('tokens'), 'at': row.get('at'), 'model': row.get('model'),
                       'title': row.get('title') or '', 'own': number('score'), 'checked': number('checked'), 'words': ' '.join(text.split())[:300],
                       'state': 'merged' if key in commits else 'left', 'commit': commits.get(key), 'why': left[key]}
    RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    others = len(waiting) - len(chosen)
    print('contributor patches: %d merged, %d wait%s' % (len(commits), len(chosen) - len(commits), ', %d of other people wait for the owner' % others if others else ''), flush=True)
    for row in chosen:
        if left[row['id']]:
            print('  left %s %s: %s' % (row['id'][:8], row['name'], left[row['id']]), flush=True)


def accept():
    """Tell the service about every merged patch that has reached main."""
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    git('fetch', '-q', 'origin', 'main')
    done = 0
    for key, item in record.items():
        if item['state'] == 'merged' and not git('merge-base', '--is-ancestor', item['commit'], 'origin/main')[0]:
            owner.call('POST', 'review', {'id': key, 'accept': True, 'completed': None})
            item['state'], done = 'accepted', done + 1
    RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    print('contributor patches: %d on main and accepted' % done, flush=True)


def take_back(why):
    """A check of the whole game failed with patches in that are not on main yet. Undo them, newest first, so the
    workers' own work can still reach main. Each is kept as refused with the reason; --again puts one back in line."""
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    git('fetch', '-q', 'origin', 'main')
    order = git('log', '--format=%H', 'origin/main..HEAD')[1].split()
    undone = 0
    for at, key in sorted((order.index(item['commit']), key) for key, item in record.items() if item['state'] == 'merged' and item.get('commit') in order):
        if git('revert', '--no-edit', order[at])[0]:
            git('revert', '--abort')
            continue
        undone += 1
        record[key].update(state='refused', why=why[:300])
        last = key
    if undone == 1:
        record[last].update(state='bad', why='alone in the round: ' + why[:280])      # it was tested alone: never again
    RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    print('contributor patches: %d taken back' % undone, flush=True)


def again(start):
    """Put refused patches back in line, to be tried once more: the one whose id starts with start, or all."""
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    back = [key for key, item in record.items() if item['state'] == 'refused' and (start == 'all' or key.startswith(start))]
    for key in back:
        record[key].update(state='left', why='back in line after it was taken back: ' + (record[key].get('why') or '')[:200])
    RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    print('contributor patches: %d back in line' % len(back), flush=True)


def listing():
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    for row in sorted(owner.call('GET', 'pending'), key=lambda row: row.get('at') or ''):
        if row.get('patch'):
            item = record.get(row['id'], {})
            print('%s  %-22s %-18s %9s tokens  %s' % (row['id'][:8], row['name'][:22], (row.get('model') or '')[:18], format(row.get('tokens') or 0, ','), item.get('why') or item.get('state') or 'waits'))


if __name__ == '__main__':
    word = lambda flag: sys.argv[sys.argv.index(flag) + 1]
    if '--take-back' in sys.argv: take_back(word('--take-back'))
    elif '--again' in sys.argv: again(word('--again'))
    else: accept() if '--accept' in sys.argv else listing() if '--list' in sys.argv else merge('--all' in sys.argv)
