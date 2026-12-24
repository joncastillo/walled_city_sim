"""Merge each rented worker's branch into this checkout with a real git merge.

    python tools-project/rented-agents/pull.py [MACHINE_ID ...]

For each machine: fetch its branch over SSH as refs/workers/ID, merge it, compile, commit. If the plain merge
conflicts it is tried again taking the worker's side in the conflicting places only. Never merged: changes to Kwong
Wing, research photos, .claude or AGENTS.md, and Fable zone changes whose commit was not made by Claude Fable.

A merge that does not compile is refused and noted in refused.json with this checkout's head. Once that head is on
main the feeder has the machine merge main and repair its own work, and the next run here merges it.
"""
import json, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT / '.local' / 'fable-fleet'   # private state: queue, assignments, task texts
ids = sys.argv[1:]
sys.argv = ['fleet', 'none']
exec((ROOT / 'tools-project' / 'rented-agents' / 'fleet.py').read_text().rsplit('cmd = sys.argv', 1)[0])
ENV = {**os.environ, 'GIT_SSH_COMMAND': 'ssh -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=accept-new'}


def git(*args, ok=False):
    ran = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', env=ENV)
    return ran.returncode == 0 if ok else ran.stdout.strip()


def restore_imports(errors):
    """A forced merge can drop an import line that this side's code still uses. Put such lines back from this side."""
    restored = False
    for path, name in set(re.findall(r"^(\S+?)\(\d+,\d+\): error TS2304: Cannot find name '(\w+)'", errors, re.M)):
        ours = git('show', 'HEAD:' + path).splitlines()
        line = next((l for l in ours if l.startswith('import') and re.search(r'\b%s\b' % name, l)), None)
        text = (ROOT / path).read_text(encoding='utf-8')
        if line and line not in text:
            (ROOT / path).write_text(line + '\n' + text, encoding='utf-8')
            git('add', path)
            restored = True
    return restored


def note_refused(mid, refused):
    """Keep the list of machines whose work could not be merged, each with the head it could not be merged into."""
    path = ROOT / '.local' / 'fable-fleet' / 'refused.json'   # not HERE: fleet.py, run above, names its own folder so
    notes = json.loads(path.read_text()) if path.exists() else {}
    if refused:
        notes[mid] = git('rev-parse', 'HEAD')
    else:
        notes.pop(mid, None)
    path.write_text(json.dumps(notes, indent=1))


ZONE = 'world/kowloon/ground/tung-tau-tsuen/fable-zone/'
BARRED = re.compile(r'^(world/kowloon/buildings/kwong-wing/(?!lighting/)|docs-project/research/photos/|\.claude/|AGENTS\.md)')

for machine in machines():
    mid = str(machine['id'])
    if (ids and mid not in ids) or mid in on_helper():
        continue
    ref = 'refs/workers/' + mid
    if not git('fetch', '-q', 'ssh://root@%s:%s/workspace/fable/game' % (machine['ssh_host'], machine['ssh_port']), '+HEAD:' + ref, ok=True):
        print(mid, 'could not fetch')
        continue
    if git('merge-base', '--is-ancestor', ref, 'HEAD', ok=True):
        print(mid, 'nothing new')
        note_refused(mid, False)
        continue
    # Zone files may only be changed by commits that Claude Fable made.
    base = git('merge-base', 'HEAD', ref)
    wrong = [line for line in git('log', '--no-merges', '--format=%an|%s', base + '..' + ref, '--', ZONE).splitlines() if 'Fable' not in line.split('|')[0]
             and not git('merge-base', '--is-ancestor', git('log', '-1', '--format=%H', '--grep=' + re.escape(line.split('|', 1)[1])[:60], ref), 'origin/main', ok=True)]
    if wrong:
        print(mid, 'REFUSED: Fable zone changed by another model:', wrong[0][:90])
        continue
    how = 'merged'
    if not git('merge', '--no-ff', '--no-commit', ref, ok=True):
        git('merge', '--abort')
        how = "merged, worker's side kept where both changed"
        if not git('merge', '--no-ff', '--no-commit', '-X', 'theirs', ref, ok=True):
            left = git('diff', '--name-only', '--diff-filter=U')
            git('merge', '--abort')
            print(mid, 'CONFLICT, the machine will merge main itself:', left.replace('\n', ', ')[:300])
            note_refused(mid, True)
            continue
    touched = git('diff', '--cached', '--name-only', 'HEAD').splitlines()
    bad = [path for path in touched if BARRED.match(path)]
    check = subprocess.run('npx tsc --noEmit', shell=True, cwd=ROOT, capture_output=True, text=True)
    if check.returncode and restore_imports(check.stdout):
        how += ', dropped imports put back'
        check = subprocess.run('npx tsc --noEmit', shell=True, cwd=ROOT, capture_output=True, text=True)
    if bad or check.returncode:
        git('merge', '--abort')
        print(mid, 'REFUSED:', ('touches ' + bad[0]) if bad else ('does not compile: ' + check.stdout[:300]))
        note_refused(mid, not bad)
        continue
    steps = git('log', '--no-merges', '--format=- %s', 'HEAD..' + ref)
    git('commit', '-q', '-m', 'Rented worker %s (%s): %s\n\n%s' % (mid, str(machine.get('geolocation')).split(',')[0], how, steps))
    note_refused(mid, False)
    print(mid, how + ':', len(steps.splitlines()), 'steps,', len(touched), 'files')
