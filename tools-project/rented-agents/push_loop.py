"""Overnight: merge the rented workers' branches, check, and push to main, again and again.

    python tools-project/rented-agents/push_loop.py [minutes between rounds, default 20]

The merge page (merge_page.py) asks for rounds through .local/fable-fleet/merge-requests.json: one machine, several,
or all. A request starts a round at once. .local/fable-fleet/merge-mode.json {"auto": false} stops the rounds this
loop starts by itself, so only what the page asks for is merged.

Each round: pull.py (real merges of every worker branch), merge main, tsc, check:modules, check:seams,
npm run build, the release's allowed-file check, then push. A round that fails any check pushes nothing and says
why in .local/fable-fleet/push.log; the next round tries again with whatever the workers have repaired by then.
Re-baked light maps are put back, not committed: only the releaser commits those.
Do not use git in this checkout by hand while this runs.
"""
import json, os, pathlib, re, subprocess, sys, time

from allow_check import refused

ROOT = pathlib.Path(__file__).resolve().parents[2]
LOG = ROOT / '.local' / 'fable-fleet' / 'push.log'
WAIT = int(sys.argv[1]) * 60 if len(sys.argv) > 1 else 1200
MODE, ASKED = LOG.with_name('merge-mode.json'), LOG.with_name('merge-requests.json')
# How many contributor patches go into one round. It doubles after a round that reached main and halves after one the
# seam check stopped, so a faulty patch ends up alone in a round and is dropped (see merge_patches.py).
BATCH, MOST_BATCH = LOG.with_name('merge-batch.json'), 16
MOST_REVIEWED = 64      # the owner read these one by one on the review page, so more of them go into a round
FAILED = LOG.with_name('push-fail.txt')      # the whole output of the check that last failed


def run(command, limit=3600):
    ran = subprocess.run(command, shell=True, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=limit)
    return ran.returncode, (ran.stdout + ran.stderr).strip()


def say(*words):
    line = time.strftime('%H:%M:%S ') + ' '.join(str(w) for w in words)
    print(line, flush=True)
    with LOG.open('a', encoding='utf-8') as out:
        out.write(line + '\n')


def merge_main():
    """Merge origin/main. Light maps in conflict take main's side. False when anything else conflicts."""
    run('git fetch -q origin')
    code, _ = run('git merge origin/main --no-edit')
    if not code:
        return True
    stuck = run('git diff --name-only --diff-filter=U')[1].split()
    if stuck and all('surface-light' in name for name in stuck):
        for name in stuck:
            run('git checkout --theirs -- "%s" && git add "%s"' % (name, name))
        return not run('git commit -q --no-edit')[0]
    run('git merge --abort')
    say('main conflicts with the merged work:', ', '.join(stuck)[:300])
    return False


def round_(only=(), people=False, reviewed=False):
    """Merge the contributors' patches and the workers (all, or only the machines named), check everything, push.
    people: also the patches of contributors who are not the owner's own machines (asked for on the merge page).
    reviewed: only the patches the owner accepted on the review page, and no worker branches."""
    most = MOST_REVIEWED if reviewed else MOST_BATCH
    size = max(1, min(most, int(read(BATCH, {}).get('size', 4))))
    resize = lambda new: BATCH.write_text(json.dumps({'size': max(1, min(most, new))}), encoding='utf-8')
    which = ' --all --reviewed' if reviewed else ' --all' if people else ''
    more = {'ids': 'reviewed' if reviewed else 'all'}      # what to ask for when this round leaves patches behind
    if not only:
        say('contributors (up to %d%s):' % (size, ', accepted by the owner' if reviewed else ''), ' | '.join(run(sys.executable + ' tools-project/contribute/merge_patches.py --most %d' % size + which, 3600)[1].splitlines())[:700])
    if not reviewed:
        say('workers:', ' | '.join(line[:90] for line in run(sys.executable + ' tools-project/rented-agents/pull.py ' + ' '.join(only), 3600)[1].splitlines() if re.match(r'\d{8} ', line)))
    if not merge_main():
        return
    if run('git rev-list --count origin/main..HEAD')[1] == '0':
        return say('nothing new to push')
    for name, command in [('tsc', 'npx tsc --noEmit'), ('modules', 'npm run -s check:modules'), ('seams', 'npm run -s check:seams'), ('build', 'npm run -s build')]:
        say('step:', name)
        code, out = run(command)
        if code:
            FAILED.write_text(out, encoding='utf-8')
            if name == 'seams' and 'Overlapping' in out:
                # A contributor's patch that is not on main yet is the likely cause: no check looked at its faces before.
                # Take those patches back and go round again at once, so the workers' own work still reaches main.
                taken = run(sys.executable + ' tools-project/contribute/merge_patches.py --take-back "the seam check found overlapping faces with it in (not tested alone)"', 600)[1]
                say(taken[-80:])
                resize(size // 2)
                if not re.search(r': 0 taken back', taken):
                    ASKED.write_text(json.dumps(read(ASKED, []) + [dict(more, at='after taking patches back')]), encoding='utf-8')
            return say('NOT PUSHED,', name, 'fails:', (re.search(r'AssertionError[^\n]*|error TS[^\n]*|ERROR: [^\n]*', out) or [out[-300:]])[0][:300], '(all of it: .local/fable-fleet/push-fail.txt)')
    # run() trims its output, so the first line may have lost its leading space: take the name after the status letters.
    dirty = [line.split(None, 1)[1] for line in run('git status --porcelain')[1].splitlines()]
    lights = [name for name in dirty if re.search(r'surface-light\.(json|webp)$', name)]
    if lights:
        run('git checkout -- ' + ' '.join('"%s"' % name for name in lights))
    if len(dirty) > len(lights):
        return say('NOT PUSHED, files changed by hand:', ', '.join(n for n in dirty if n not in lights)[:200])
    bad = refused()
    if bad:
        return say('NOT PUSHED, the release would refuse:', bad[:300])
    if not merge_main() or run('npx tsc --noEmit')[0] or run('npm run -s check:modules')[0]:
        return say('NOT PUSHED, main moved and no longer fits')
    code, out = run('git push origin HEAD:refs/heads/main')
    say('PUSHED' if not code else 'push failed', run('git rev-parse --short HEAD')[1], out[-80:] if code else '')
    if not code:
        resize(size * 2)
        # The service learns which contributor patches are on main now, and the scene records every try and score.
        run(sys.executable + ' tools-project/contribute/merge_patches.py --accept', 600)
        say('records:', run(sys.executable + ' tools-project/contribute/record_tries.py', 600)[1][-160:])
        # More patches wait: go round again at once.
        if not only and len(run(sys.executable + ' tools-project/contribute/merge_patches.py --list' + (' --reviewed' if reviewed else ''), 600)[1].splitlines()) > 0:
            ASKED.write_text(json.dumps(read(ASKED, []) + [dict(more, at='more patches wait')]), encoding='utf-8')


def read(path, default):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError): return default


LOG.with_name('push-loop.pid').write_text(str(os.getpid()), encoding='utf-8')      # the review page reads it to see that this loop is alive
last = 0
while True:
    try:
        asked = read(ASKED, [])
        if asked:
            # What the merge page asked for comes first and at once.
            ASKED.write_text('[]', encoding='utf-8')
            people = any(one['ids'] == 'contributors' for one in asked)
            everything = people or any(one['ids'] == 'all' for one in asked)
            machines = sorted({mid for one in asked if isinstance(one['ids'], list) for mid in one['ids']})
            if everything or machines:
                round_(() if everything else machines, people)
            else:
                round_(reviewed=True)      # the review page asked: only what the owner accepted
            last = time.time()
        elif read(MODE, {}).get('auto', True) and time.time() - last >= WAIT:
            round_()
            last = time.time()
    except Exception as problem:
        say(type(problem).__name__, str(problem)[:200])
    time.sleep(20)
