"""Destroy rented machines that have nothing left to do (owner, 2026-12-25: "destroy vast when they are no longer
needed, for example nothing in queue").

    python tools-project/rented-agents/retire.py          destroy every machine that qualifies
    python tools-project/rented-agents/retire.py --dry    only say what would happen

A machine is destroyed only when all of this holds. Anything else leaves it alone and says why.
- The queue has no batch left (.local/fable-fleet/queue.json is empty).
- It is set up, runs no agent and no contributor helper, and has no uncommitted or new file.
- Its last commit is merged into this checkout (pull.py is run for it first; not while a push round is checking).
- Its lists, status lines and texture requests were backed up after its agent ended.
"""
import json, os, pathlib, re, subprocess, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
STATE = ROOT / '.local' / 'fable-fleet'
dry = '--dry' in sys.argv
sys.argv = ['fleet', 'none']
exec((ROOT / 'tools-project' / 'rented-agents' / 'fleet.py').read_text(encoding='utf-8').rsplit('cmd = sys.argv', 1)[0])   # machines(), ssh(), collect()

git = lambda *args: subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True)
STATE_OF = ('test -f /workspace/fable/ready && echo READY; echo agents $(pgrep -fc "[c]laude -p"); tmux -L helper ls >/dev/null 2>&1 && echo HELPER; '
            'cd /workspace/fable/game 2>/dev/null && echo unsaved $(( $(git status --porcelain | grep -vc "^??") + $(git ls-files --others --exclude-standard | grep -vc "^node_modules/\\|^\\.local/") )) && echo head $(git rev-parse HEAD)')


def destroy(mid):
    request = urllib.request.Request('https://console.vast.ai/api/v0/instances/%s/' % mid, method='DELETE',
                                     headers={'Authorization': 'Bearer ' + os.environ['APIKEY_VAST_AI'], 'User-Agent': 'vast-client'})
    return bool(json.load(urllib.request.urlopen(request, timeout=60)).get('success'))


def why_not(machine):
    """Why this machine must stay, or '' when it can go. Pulls and backs up its work on the way."""
    mid = str(machine['id'])
    if mid in on_helper():
        return 'runs the contributor helper'
    try:
        said = ssh(machine, STATE_OF, timeout=60).stdout.decode('utf8', 'replace').split()
    except Exception as error:
        return 'no answer over SSH (%s)' % type(error).__name__
    value = lambda word: said[said.index(word) + 1] if word in said else ''
    if 'READY' not in said: return 'not set up yet'
    if 'HELPER' in said: return 'runs the contributor helper'
    if value('agents') != '0': return 'an agent is working'
    if value('unsaved') != '0': return value('unsaved') + ' files not committed'
    if git('rev-parse', '-q', '--verify', 'MERGE_HEAD').returncode == 0: return 'a merge is in progress here'
    # A push round that has merged the workers and not yet said PUSHED or NOT PUSHED is checking this checkout:
    # a merge now would be pushed without the seam check.
    log = STATE / 'push.log'
    if log.exists() and re.search(r' (workers|step): ', (log.read_text(encoding='utf-8', errors='replace').strip().splitlines() or [''])[-1][:20]):
        return 'a push round is checking this checkout'
    pulled = subprocess.run([sys.executable, '-I', str(ROOT / 'tools-project' / 'rented-agents' / 'pull.py'), mid], cwd=ROOT, capture_output=True, text=True, timeout=900)
    if git('merge-base', '--is-ancestor', value('head'), 'HEAD').returncode != 0:
        return 'its last commit is not merged here: ' + pulled.stdout.strip()[-160:]
    if any('FAILED' in line for line in collect(mid)):
        return 'its backup failed'
    return ''


queue = json.loads((STATE / 'queue.json').read_text(encoding='utf-8'))
if queue:
    print('the queue has %d batches: nothing is destroyed' % len(queue))
    sys.exit()
for machine in machines():
    mid, reason = str(machine['id']), why_not(machine)
    if reason:
        print(mid, 'stays:', reason)
    elif dry:
        print(mid, 'would be destroyed')
    else:
        print(mid, 'destroyed' if destroy(mid) else 'DESTROY FAILED')
