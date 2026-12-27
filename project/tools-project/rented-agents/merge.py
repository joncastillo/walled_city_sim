"""Apply the Fable workers' commits to this branch. Usage: merge.py [machine id ...]
Reads the patches that fleet.py collect saved under D:/dev/vast-backup/fable/<id>/latest/patches. A patch is taken only
if every file it touches belongs to that machine's own objects. Applied patch counts are kept in merged.json."""
import json, pathlib, re, subprocess, sys
root = pathlib.Path(__file__).resolve().parents[3]
here = root / '.local' / 'fable-fleet'
assign = json.loads((here / 'assign.json').read_text())
state_file = here / 'merged.json'
state = json.loads(state_file.read_text()) if state_file.exists() else {}
zone = 'world/kowloon/ground/tung-tau-tsuen/fable-zone/'
def git(*a, **kw): return subprocess.run(['git', *a], cwd=root, capture_output=True, text=True, encoding='utf8', errors='replace', **kw)
for mid, names in assign.items():
    # A machine on ordinary queue work has {"model": ..., "keys": [...]}: it may touch anything but the Fable zone and Kwong Wing.
    queue = isinstance(names, dict)
    if sys.argv[1:] and mid not in sys.argv[1:]: continue
    folder = pathlib.Path('D:/dev/vast-backup/fable') / mid / 'latest' / 'patches'
    patches = sorted(folder.glob('*.patch')) if folder.exists() else []
    done = state.get(mid, 0)
    barred = re.compile('^(' + re.escape(zone) + '|world/kowloon/buildings/kwong-wing/|docs-project/research/photos/|\\.claude/|AGENTS\\.md)')
    own = '|'.join(re.escape(n) for n in ([] if queue else names))
    allowed = re.compile('^' + re.escape(zone) + '(objects/(' + own + ')(-[a-z0-9-]+)?[.]ts|assets/(' + own + ')/.+)' + chr(36))
    for p in patches[done:]:
        files = [l.split('\t')[-1] for l in git('apply', '--numstat', str(p)).stdout.splitlines() if l.strip()]
        outside = [f for f in files if (barred.match(f.removeprefix('project/')) if queue else not allowed.match(f.removeprefix('project/')))]
        if outside or not files:
            print(mid, p.name, 'REFUSED, touches', outside[:4] or 'nothing'); break
        r = git('am', '--3way', '--committer-date-is-author-date', str(p))
        if r.returncode:
            git('am', '--abort'); print(mid, p.name, 'FAILED', (r.stdout + r.stderr)[-300:]); break
        done += 1; print(mid, 'applied', p.name)
    state[mid] = done
state_file.write_text(json.dumps(state, indent=1))
