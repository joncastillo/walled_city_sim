"""Merge each rented worker's branch into this checkout with a real git merge.

    python tools-project/rented-agents/pull.py [--fetch] [MACHINE_ID ...]

For each machine: fetch its branch over SSH as refs/workers/ID, merge it, compile, commit. A machine that cannot be
reached, or that no longer exists, is read from the newest patch it sent to the TX2 by itself (from_tx2.py), so
finished tasks are never stuck on a machine. --fetch only fetches: nothing is merged. A merge that conflicts is
left for a hand merge or for the machine's own repair: taking one side in the conflicting places lost the other
machine's work and doubled calls (2026-12-25). Never merged: changes to Kwong
Wing, research photos, .claude or AGENTS.md, and Fable zone changes whose commit was not made by Claude Fable.

A merge that does not compile is refused and noted in refused.json with this checkout's head. Once that head is on
main the feeder has the machine merge main and repair its own work, and the next run here merges it.
"""
import json, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
REPO_ROOT = ROOT.parent
HERE = REPO_ROOT / '.local' / 'fable-fleet'   # private state: queue, assignments, task texts
ids = [word for word in sys.argv[1:] if word != '--fetch']
FETCH_ONLY = '--fetch' in sys.argv
sys.path.insert(0, str(ROOT / 'tools-project' / 'rented-agents'))
import from_tx2
sys.argv = ['fleet', 'none']
exec((ROOT / 'tools-project' / 'rented-agents' / 'fleet.py').read_text().rsplit('cmd = sys.argv', 1)[0])
ENV = {**os.environ, 'GIT_SSH_COMMAND': 'ssh -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=accept-new'}


def git(*args, ok=False):
    ran = subprocess.run(['git', *args], cwd=REPO_ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', env=ENV)
    return ran.returncode == 0 if ok else ran.stdout.strip()


def restore_imports(errors):
    """A forced merge can drop an import line that this side's code still uses. Put such lines back from this side."""
    restored = False
    for path, name in set(re.findall(r"^(\S+?)\(\d+,\d+\): error TS2304: Cannot find name '(\w+)'", errors, re.M)):
        file = (ROOT / path).resolve()
        if not file.is_relative_to(REPO_ROOT):
            continue
        repo_path = file.relative_to(REPO_ROOT).as_posix()
        ours = git('show', 'HEAD:' + repo_path).splitlines()
        line = next((l for l in ours if l.startswith('import') and re.search(r'\b%s\b' % name, l)), None)
        text = file.read_text(encoding='utf-8')
        if line and line not in text:
            file.write_text(line + '\n' + text, encoding='utf-8')
            git('add', repo_path)
            restored = True
    return restored


def note_refused(mid, refused):
    """Keep the list of machines whose work could not be merged, each with the head it could not be merged into."""
    path = REPO_ROOT / '.local' / 'fable-fleet' / 'refused.json'
    notes = json.loads(path.read_text()) if path.exists() else {}
    if refused:
        notes[mid] = git('rev-parse', 'HEAD')
    else:
        notes.pop(mid, None)
    path.write_text(json.dumps(notes, indent=1))


ZONE = 'world/kowloon/ground/tung-tau-tsuen/fable-zone/'
BARRED = re.compile(r'^(world/kowloon/buildings/kwong-wing/(?!lighting/)|docs-project/research/photos/|\.claude/|AGENTS\.md)')

live = {str(machine['id']): machine for machine in machines()}
sent = from_tx2.held()      # what the machines sent to the TX2 by themselves
gone = [mid for mid in sent if mid not in live]
# A machine named by hand may be stopped or destroyed: the commits fetched from it earlier are merged all the same.
kept = [mid for mid in ids if mid not in live and mid not in gone]
for mid in list(live) + gone + kept:
    machine = live.get(mid, {'id': mid, 'geolocation': 'machine gone, from its patch on the TX2'})
    if (ids and mid not in ids) or mid in on_helper():
        continue
    ref = 'refs/workers/' + mid
    direct = mid in live and live[mid].get('ssh_host') and git('fetch', '-q', 'ssh://root@%s:%s/workspace/fable/game' % (machine['ssh_host'], machine['ssh_port']), '+HEAD:' + ref, ok=True)
    if not direct and not from_tx2.fetch(mid, ref, sent.get(mid, [])):
        if FETCH_ONLY or not git('rev-parse', '-q', '--verify', ref, ok=True):
            if mid in live: print(mid, 'could not fetch')
            continue
        print(mid, 'not reachable: merging what was fetched from it earlier')
    if FETCH_ONLY:
        print(mid, 'fetched' if direct else 'fetched from its TX2 patch')
        continue
    if git('merge-base', '--is-ancestor', ref, 'HEAD', ok=True):
        if mid in live: print(mid, 'nothing new')
        note_refused(mid, False)
        continue
    # Zone files may only be changed by commits that Claude Fable made.
    base = git('merge-base', 'HEAD', ref)
    zone_paths = (ZONE, 'project/' + ZONE)
    wrong = [line for line in git('log', '--no-merges', '--format=%an|%s', base + '..' + ref, '--', *zone_paths).splitlines() if 'Fable' not in line.split('|')[0]
             and not git('merge-base', '--is-ancestor', git('log', '-1', '--format=%H', '--grep=' + re.escape(line.split('|', 1)[1])[:60], ref), 'origin/main', ok=True)]
    if wrong:
        print(mid, 'REFUSED: Fable zone changed by another model:', wrong[0][:90])
        continue
    how = 'merged' if direct else 'merged from its TX2 patch'
    if not git('merge', '--no-ff', '--no-commit', ref, ok=True):
        left = git('diff', '--name-only', '--diff-filter=U')
        git('merge', '--abort')
        print(mid, 'CONFLICT, needs a hand merge or the machine\'s own repair:', left.replace('\n', ', ')[:300])
        note_refused(mid, True)
        continue
    touched = git('diff', '--cached', '--name-only', 'HEAD').splitlines()
    bad = [path for path in touched if BARRED.match(path.removeprefix('project/'))]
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
