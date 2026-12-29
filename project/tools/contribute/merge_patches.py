"""Merge the patches contributors sent into this checkout, one commit each, and tell the service once they are on main.

    python project/tools/contribute/merge_patches.py            merge the next waiting patch of the owner's rented machines
    python project/tools/contribute/merge_patches.py --all      the next waiting patch of anyone (after the owner read them)
    python project/tools/contribute/merge_patches.py --most N   up to N patches in one go (push_loop.py sets N, see below)
    python project/tools/contribute/merge_patches.py --bulk     as many as fit
    python project/tools/contribute/merge_patches.py --accept   mark as accepted the ones whose commit is on origin/main
    python project/tools/contribute/merge_patches.py --list     print what waits and why, and change nothing
    python project/tools/contribute/merge_patches.py --take-back WHY   undo the merged patches that are not on main yet
    python project/tools/contribute/merge_patches.py --again ID|all    put refused patches back in line for one more try
    --reviewed with --most or --list: only the patches the owner accepted on the review page (rented-agents/review.py)

Contributors never push code: they send a patch to the service, and this PC merges it. Each commit says who the
contributor is, which model did the work, the tokens and the cost, the task and the contribution, so the history of
main shows it. tools/rented-agents/push_loop.py runs this at the start of a round and with --accept after a
push; the round then runs every check before anything reaches main.

The list of patches comes from the service (GET unmerged): the patches of the owner's rented machines, which the
service accepts as they arrive, and other people's patches that wait for review. The service hears what became of
each: the commit it reached main with, or that it was dropped, so its object is offered to a helper again.

A patch that stops the game compiling is found by halving: the group is taken out and each half is tried by itself,
until the faulty patch is alone and left out. The sound patches stay in.
A round takes a few patches (--most N). The seam check and the build look at the whole game, so when they fail the
push loop takes the round's patches back and halves N: the patches are tried again in smaller groups, and one that
fails alone is marked bad and dropped. After a round that reached main N doubles again.
A patch that does not fit in LEFT_ROUNDS rounds is dropped too: main has moved on from it. A patch is left waiting, with the reason, when it changes a closed place (Building 2, the Fable zone for another
model, research photos, tools or settings), does not fit the files as they are now, or stops the game compiling.
The record is .local/fable-fleet/contrib.json.
"""
import json, os, pathlib, re, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import owner

ROOT = pathlib.Path(__file__).resolve().parents[3]
RECORD = pathlib.Path(os.environ.get('KOWLOON_MERGE_STATE') or ROOT / '.local' / 'fable-fleet') / 'contrib.json'
REVIEW = RECORD.with_name('review.json')      # the owner's verdicts from the review page
# A patch may change the game and its notes. Never the tools this PC runs, the build, or the project's settings.
OPEN = ('world/', 'components/', 'materials/', 'engine/', 'apps/', 'public/', 'docs/')
CLOSED = ('docs/research/photos/',)
KWONG_WING = 'world/kowloon/buildings/kwong-wing/'
FABLE_ZONE = 'world/kowloon/ground/tung-tau-tsuen/fable-zone/'
OWN_MACHINE = re.compile(r'vast-\d+-[a-z]{0,3}$')      # the service gives the owner's rented machines these names
LEFT_ROUNDS = 3      # a patch that did not fit this many rounds is dropped
# Reasons that no later round can change: the patch is dropped at once.
NEVER = ('it is not a patch Git can read', 'it changes ', 'it does not fit even the commit')
# Files that are lists of parts: every room adds a line. When a patch and main both added lines there, both are kept.
LISTS = ('world/kowloon/buildings/mei-building/build.ts', 'world/kowloon/ground/kwong-ming/object-wear.ts')


def git(*words, data=None, index=None):
    """Run Git here. index names another index file, for work that must not touch this checkout's own."""
    ran = subprocess.run(['git', *words], cwd=ROOT, capture_output=True, input=data, env={**os.environ, 'GIT_INDEX_FILE': str(index)} if index else None)
    return ran.returncode, (ran.stdout + ran.stderr).decode('utf-8', 'replace').strip()


def untouched():
    """Stop when the folder holds uncommitted work, such as a light bake that has just finished. This tool did not
    make it and must not throw it away. The resets here use --merge or --keep, which also keep such files."""
    changed = git('status', '--porcelain', '--untracked-files=no')[1]
    if changed:
        sys.exit('Stopped: files here changed and are not committed. Commit them, then merge again.\n' + changed[:600])


def reviewed_astra(row, picked):
    """A Kwong Wing patch needs explicit review and a Building 2 task from the board."""
    return (picked is not None and row['id'] in picked
            and (row.get('source') or '').startswith('board:')
            and (row.get('title') or '').endswith(' (Building 2)')
            and re.fullmatch(r'gpt-\d+(?:\.\d+)*-astra', row.get('model') or '') is not None)


def reopen_kwong_wing(row, item, picked):
    """Retry a reviewed Astra patch dropped solely by the former blanket rule."""
    why = item.get('why') or ''
    return (item.get('state') == 'dropped' and reviewed_astra(row, picked)
            and why.startswith(('it changes project/' + KWONG_WING, 'it changes ' + KWONG_WING))
            and why.endswith(', which contributors may not change'))


def refusal(row, patch, picked=None):
    """Why this patch may not be merged, or nothing. It reads the list of files the patch changes."""
    code, listed = git('apply', '--numstat', '-', data=patch)
    files = [line.split('\t')[-1] for line in listed.splitlines() if '\t' in line]
    if code or not files:
        return 'it is not a patch Git can read'
    astra = reviewed_astra(row, picked)
    if astra and re.search(rb'^(?:rename|copy) (?:from|to) ', patch, re.MULTILINE):
        return 'it changes file paths in a Kwong Wing patch'
    for name in files:
        relative = name.removeprefix('project/')
        if (not relative.startswith(OPEN) or relative.startswith(CLOSED)
                or relative.startswith(KWONG_WING) != astra):
            return 'it changes ' + name + ', which contributors may not change'
        if relative.startswith(FABLE_ZONE) and 'fable' not in (row.get('model') or ''):
            return 'it changes the Fable zone and was not made by Claude Fable'
    return ''


def message(row):
    """The commit text: what was done, then who did it and what it cost."""
    words = ' '.join((row.get('text') or '').split())
    usd = (' (about US$%.2f)' % row['cost']) if row.get('cost') else ''
    # The merge API falls back to the login name when no nickname is set.
    nickname = (row.get('shown') or '').strip()
    login = (row.get('name') or '').strip()
    contributor = nickname if nickname and nickname.casefold() != login.casefold() else 'Anonymous'
    submitted = row.get('at')
    attribution = '%s, submitted %s' % (contributor, submitted) if submitted else contributor
    return '\n'.join([
        'Contributor work: ' + (row.get('title') or 'task ' + str(row.get('task'))[:8])[:90], '',
        'Contributor: ' + attribution,
        'Model: %s' % row.get('model'),
        'Tokens: %s%s' % (format(row.get('tokens') or 0, ','), usd),
        'Task: %s' % row.get('task'),
        'Contribution: ' + row['id'], '',
        'In the contributor\'s words: ' + words[:600]])


def apply(row, patch):
    """Commit one patch on top of this checkout. Returns the reason when it does not fit."""
    untouched()
    code, said = git('apply', '--index', '--3way', '--whitespace=nowarn', '-', data=patch)
    if code or git('diff', '--name-only', '--diff-filter=U')[1]:
        git('reset', '-q', '--merge', 'HEAD')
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
    spare.parent.mkdir(parents=True, exist_ok=True)
    spare.unlink(missing_ok=True)
    if git('read-tree', start, index=spare)[0] or git('apply', '--cached', '--whitespace=nowarn', '-', data=patch, index=spare)[0]:
        return 'it does not fit even the commit it was made on'
    tree = git('write-tree', index=spare)[1]
    made = git('commit-tree', tree, '-p', start, '-m', message(row))[1]
    code, said = git('cherry-pick', '--allow-empty', made)
    if code:
        clash = git('diff', '--name-only', '--diff-filter=U')[1].split()
        if clash and all(name.removeprefix('project/') in LISTS for name in clash) and join_lists(clash):
            return ''
        git('cherry-pick', '--abort')
        git('reset', '-q', '--merge', 'HEAD')
        return 'it clashes with changes made since: ' + ', '.join(clash)[:200]
    if not git('show', '--name-only', '--format=', 'HEAD')[1]:
        git('reset', '-q', '--keep', 'HEAD~1')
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


def owner_accepted():
    """With --reviewed: the patches the owner accepted on the review page. Without it None, and any patch may go in."""
    if '--reviewed' not in sys.argv:
        return None
    verdicts = json.loads(REVIEW.read_text(encoding='utf-8')) if REVIEW.exists() else {}
    return {key for key, said in verdicts.items() if said.get('verdict') == 'accept'}


def merge(everyone):
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    if git('status', '--porcelain')[1]:
        sys.exit('This checkout has changes of its own. Commit them first.')
    baseline = broken()
    if baseline:
        sys.exit('The clean checkout fails its checks before any patches: ' + ', '.join(baseline))
    start = git('rev-parse', 'HEAD')[1]
    picked = owner_accepted()
    def state(row):
        item = record.get(row['id'], {})
        if item.get('state') == 'merged' and item.get('commit') and git('merge-base', '--is-ancestor', item['commit'], start)[0]:
            # A previous watcher may have left this patch on another branch.
            return None
        return None if reopen_kwong_wing(row, item, picked) else item.get('state')
    # bad: the checks of the whole game failed with this patch alone in. It is never tried again.
    waiting = [row for row in owner.call('GET', 'unmerged') if state(row) not in ('merged', 'accepted', 'bad', 'dropped')]
    # A few patches a round (--most N, else one): the seam check and the build look at the whole game, so a fault they
    # find is placed by trying the round's patches again in smaller groups. First the ones taken back untested, then
    # new ones, then the ones that did not fit before; the oldest first.
    most = len(waiting) if '--bulk' in sys.argv else int(sys.argv[sys.argv.index('--most') + 1]) if '--most' in sys.argv else 1
    # The alley's patches go first (owner, 2026-12-25): the service ends the title of an alley task with its place.
    # Then the try that scored itself best: several tries at one object are often made from the same main, and only
    # the first of them to go in can fit.
    own = lambda row: next((int(n) for n in reversed(re.findall(r'score\D{0,12}(\d{1,3})\b', row.get('text') or '', re.I)) if int(n) <= 100), 0)
    turn = lambda row: ('(Shops and alley)' not in (row.get('title') or ''), ('refused', None, 'left').index(state(row)) if state(row) in ('refused', None, 'left') else 1, -own(row), row.get('at') or '')
    chosen = [row for row in sorted(waiting, key=turn) if (everyone or OWN_MACHINE.match(row['name'])) and (picked is None or row['id'] in picked)]
    patches = {row['id']: owner.call('GET', 'file/' + row['patch'], raw=True) for row in chosen}
    left = {row['id']: refusal(row, patches[row['id']], picked) for row in chosen}
    commits = {}      # contribution -> the commit it became here

    def place(rows):
        """Commit these patches on top of this checkout. When the game no longer compiles with them in, take them out
        and try each half by itself: a faulty patch ends up alone and is left out, and the sound ones stay in."""
        before, went = git('rev-parse', 'HEAD')[1], []
        for row in rows:
            left[row['id']] = apply(row, patches[row['id']])
            if not left[row['id']]:
                went.append(row)
        bad = broken() if went else []
        print('  %d patches tried together: %s' % (len(went), 'the game does not compile' if bad else 'fine'), flush=True)
        if not bad:
            commits.update(zip([row['id'] for row in reversed(went)], git('log', '--format=%H', '-%d' % len(went))[1].splitlines() if went else []))
            return
        untouched()
        git('reset', '-q', '--keep', before)
        if len(went) == 1:
            left[went[0]['id']] = 'the game does not compile with it: ' + ', '.join(bad)[:160]
            return
        place(went[:len(went) // 2])
        place(went[len(went) // 2:])

    place([row for row in chosen if not left[row['id']]][:most])
    for row in chosen:
        key = row['id']
        if key not in commits and not left[key]:
            continue      # its turn has not come: what is on record about it stays
        text = row.get('text') or ''
        number = lambda word: next((int(n) for n in reversed(re.findall(word + r'\D{0,12}(\d{1,3})\b', text, re.I)) if int(n) <= 100), None)
        # title, own (the helper's score after its work) and checked (its score of the try before) feed refine_queue.py.
        previous = record.get(key, {})
        rounds = (0 if reopen_kwong_wing(row, previous, picked) else previous.get('rounds', 0)) + (key not in commits)
        hopeless = picked is None and key not in commits and (rounds >= LEFT_ROUNDS or left[key].startswith(NEVER))
        record[key] = {'name': row['name'], 'task': row.get('task'), 'tokens': row.get('tokens'), 'at': row.get('at'), 'model': row.get('model'),
                       'title': row.get('title') or '', 'own': number('score'), 'checked': number('checked'), 'words': ' '.join(text.split())[:300],
                       'state': 'merged' if key in commits else 'dropped' if hopeless else 'left', 'commit': commits.get(key), 'why': left[key],
                       'rounds': rounds, 'was': row.get('state')}
        if hopeless:
            drop(key, record[key])
    RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    others = len(waiting) - len(chosen)
    print('contributor patches: %d merged, %d wait%s' % (len(commits), len(chosen) - len(commits), ', %d of other people wait for the owner' % others if others else ''), flush=True)
    for row in chosen:
        if left[row['id']]:
            print('  left %s %s: %s' % (row['id'][:8], row['name'], left[row['id']]), flush=True)


def drop(key, item):
    """Tell the service that this patch will never reach main. A rented machine's patch is dropped, or rejected when it
    still waited for review: either way its object is offered to a helper again. Another person's patch stays pending
    with the reason, for the owner to judge."""
    why = ('Not merged: ' + (item.get('why') or 'no reason on record'))[:300]
    try:
        if item.get('was') == 'pending' and OWN_MACHINE.match(item['name']):
            owner.call('POST', 'review', {'id': key, 'accept': False, 'note': why, 'by': 'merge check'})
        else:
            owner.call('POST', 'merged', {'id': key, 'unfit': why})
    except SystemExit as refused:      # owner.call stops the program on a refusal; the round must still be put on record
        print('  the service was not told about %s: %s' % (key[:8], str(refused)[:120]), flush=True)


def accept():
    """Tell the service about every merged patch that has reached main, with its commit."""
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    code, message = git('fetch', '-q', 'origin', 'main')
    if code:
        sys.exit('Could not check origin/main before recording merged patches: ' + message)
    done = closed = 0
    for key, item in record.items():
        if item['state'] == 'merged' and not git('merge-base', '--is-ancestor', item['commit'], 'origin/main')[0]:
            try:
                owner.call('POST', 'merged', {'id': key, 'commit': item['commit']})
            except SystemExit as problem:
                if str(problem) != '404: {"error":"No patch with that ID waits to be merged"}':
                    raise
                closed += 1
                continue
            item['state'], done = 'accepted', done + 1
            RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    print('contributor patches: %d on main and accepted' % done, flush=True)
    if closed:
        print('%d local records were already closed by the service.' % closed, flush=True)


def blamed(names, commits):
    """The one commit among these that the named objects point to, or nothing. A patch titled after the object
    ('...: Repair shutter' for shop-repair-shutter) comes first, else one whose changed lines name it. None or several
    matches give nothing, so that nobody's work is dropped on a guess."""
    slug = lambda words: re.sub(r'[^a-z0-9]+', '-', words.lower()).strip('-')
    titled, mentioned = [], []
    for commit in commits:
        subject = git('show', '-s', '--format=%s', commit)[1]
        thing = slug(re.sub(r'\([^()]*\)"?$', '', subject.rsplit(':', 1)[-1]))
        if thing and any(name == thing or name.endswith('-' + thing) for name in names):
            titled.append(commit)
        changed = [line for line in git('show', '--format=', '--unified=0', commit)[1].splitlines() if line[:1] in '+-']
        if any("'%s'" % name in line for name in names for line in changed):
            mentioned.append(commit)
    found = titled or mentioned
    return found[0] if len(found) == 1 else ''


def take_back(why, names=()):
    """A check of the whole game failed with patches in that are not on main yet. Undo them, newest first, so the
    workers' own work can still reach main. Each is kept as refused with the reason; --again puts one back in line."""
    record = json.loads(RECORD.read_text(encoding='utf-8')) if RECORD.exists() else {}
    git('fetch', '-q', 'origin', 'main')
    order = git('log', '--format=%H', 'origin/main..HEAD')[1].split()
    undone, last = 0, ''
    held = sorted((order.index(item['commit']), key) for key, item in record.items() if item['state'] == 'merged' and item.get('commit') in order)
    one = blamed(names, [order[at] for at, key in held]) if names else ''

    def revert(at, key):
        nonlocal undone, last
        if git('revert', '--no-edit', order[at])[0]:
            git('revert', '--abort')
            return False
        undone, last = undone + 1, key
        record[key].update(state='refused', why=why[:300])
        return True

    named = bool(one) and any(order[at] == one and revert(at, key) for at, key in held)
    if not named:      # nothing points to one patch, or it would not come out by itself: take them all out
        for at, key in held:
            revert(at, key)
    if undone == 1:
        how = 'the check named its object: ' if named else 'alone in the round: '
        record[last].update(state='bad', why=how + why[:260])      # it is known to be at fault: never again
        drop(last, record[last])
    RECORD.write_text(json.dumps(record, indent=1), encoding='utf-8')
    print('contributor patches: %d taken back%s' % (undone, ' (the one the check named: %s)' % last[:8] if named else ''), flush=True)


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
    picked = owner_accepted()
    for row in sorted(owner.call('GET', 'unmerged'), key=lambda row: row.get('at') or ''):
        item = record.get(row['id'], {})
        if (item.get('state') not in ('accepted', 'bad', 'dropped') or reopen_kwong_wing(row, item, picked)) and (picked is None or row['id'] in picked):
            print('%s  %-22s %-18s %9s tokens  %s' % (row['id'][:8], row['name'][:22], (row.get('model') or '')[:18], format(row.get('tokens') or 0, ','), item.get('why') or item.get('state') or 'waits'))


if __name__ == '__main__':
    word = lambda flag: sys.argv[sys.argv.index(flag) + 1]
    if '--take-back' in sys.argv: take_back(word('--take-back'), word('--named').split(',') if '--named' in sys.argv else ())
    elif '--again' in sys.argv: again(word('--again'))
    else: accept() if '--accept' in sys.argv else listing() if '--list' in sys.argv else merge('--all' in sys.argv)
