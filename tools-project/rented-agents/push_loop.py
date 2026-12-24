"""Overnight: merge the rented workers' branches, check, and push to main, again and again.

    python tools-project/rented-agents/push_loop.py [minutes between rounds, default 20]

Each round: pull.py (real merges of every worker branch), merge main, tsc, check:modules, check:seams,
npm run build, the release's allowed-file check, then push. A round that fails any check pushes nothing and says
why in .local/fable-fleet/push.log; the next round tries again with whatever the workers have repaired by then.
Re-baked light maps are put back, not committed: only the releaser commits those.
Do not use git in this checkout by hand while this runs.
"""
import pathlib, re, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[2]
LOG = ROOT / '.local' / 'fable-fleet' / 'push.log'
WAIT = int(sys.argv[1]) * 60 if len(sys.argv) > 1 else 1200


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


def refused():
    """Built files the release would refuse: the same test as tools-project/publish.mjs, without deploying."""
    text = (ROOT / 'tools-project' / 'publish.mjs').read_text(encoding='utf-8')
    start, end = text.index("for (const path of readdirSync('dist'"), text.index("throw Error('Unexpected deploy file: ' + file)")
    setup = re.sub(r'^(run\(|checkTree\(\)|if \(keepReport\)).*$', '', text[text.index('const comparisons'):start], flags=re.M)
    (ROOT / '.local' / 'allow-check.mjs').write_text(text[:text.index('const releaseEvery')] + '\n' + setup + text[start:end] + "console.log('UNEXPECTED ' + file)\n}\n", encoding='utf-8')
    return run('node .local/allow-check.mjs')[1]


def round_():
    say('workers:', ' | '.join(line[:90] for line in run(sys.executable + ' tools-project/rented-agents/pull.py', 3600)[1].splitlines() if re.match(r'\d{8} ', line)))
    if not merge_main():
        return
    if run('git rev-list --count origin/main..HEAD')[1] == '0':
        return say('nothing new to push')
    for name, command in [('tsc', 'npx tsc --noEmit'), ('modules', 'npm run -s check:modules'), ('seams', 'npm run -s check:seams'), ('build', 'npm run -s build')]:
        code, out = run(command)
        if code:
            return say('NOT PUSHED,', name, 'fails:', (re.search(r'AssertionError[^\n]*|error TS[^\n]*', out) or [out[-300:]])[0][:300])
    dirty = [line[3:] for line in run('git status --porcelain')[1].splitlines()]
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


while True:
    try:
        round_()
    except Exception as problem:
        say(type(problem).__name__, str(problem)[:200])
    time.sleep(WAIT)
