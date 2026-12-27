"""Destroy rented machines that have nothing left to do (owner, 2026-12-25: "destroy vast when they are no longer
needed, for example nothing in queue").

    python tools-project/rented-agents/retire.py          destroy every machine that qualifies
    python tools-project/rented-agents/retire.py --dry    only say what would happen
    python tools-project/rented-agents/retire.py ID [ID ...]      destroy these machines whatever the queue holds

A machine is destroyed only when all of this holds. Anything else leaves it alone and says why.
- The queue has no batch left (.local/fable-fleet/queue.json is empty).
- It is set up, runs no agent and no contributor helper, and has no uncommitted or new file.
- Its last commit is merged into this checkout (pull.py is run for it first; not while a push round is checking).
- Its lists, status lines and texture requests were backed up after its agent ended.

Before any machine is destroyed its keys, sign-in and work folders are deleted (wipe.sh; owner, 2026-12-25). A machine
that cannot be wiped stays. Wipe while it runs: a stopped machine cannot be reached, so never stop one that is to be
destroyed. --unwiped destroys a named machine that cannot be reached; tell the owner, so that he can revoke the keys.
"""
import json, os, pathlib, re, subprocess, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
STATE = ROOT.parent / '.local' / 'fable-fleet'
args = sys.argv[1:]
dry, unwiped = '--dry' in args, '--unwiped' in args
named = [word for word in args if word.isdigit()]
sys.argv = ['fleet', 'none']
exec((ROOT / 'tools-project' / 'rented-agents' / 'fleet.py').read_text(encoding='utf-8').rsplit('cmd = sys.argv', 1)[0])   # machines(), ssh(), collect()

git = lambda *args: subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True)
STATE_OF = ('test -f /workspace/fable/ready && echo READY; echo agents $(pgrep -fc "[c]laude -p"); tmux -L helper ls >/dev/null 2>&1 && echo HELPER; '
            'cd /workspace/fable/game 2>/dev/null && echo unsaved $(( $(git status --porcelain | grep -vc "^??") + $(git ls-files --others --exclude-standard | grep -vc "^node_modules/\\|^\\.local/") )) && echo head $(git rev-parse HEAD)')


def destroy(mid):
    request = urllib.request.Request('https://console.vast.ai/api/v0/instances/%s/' % mid, method='DELETE',
                                     headers={'Authorization': 'Bearer ' + os.environ['APIKEY_VAST_AI'], 'User-Agent': 'vast-client'})
    return bool(json.load(urllib.request.urlopen(request, timeout=60)).get('success'))


def wiped(machine):
    """Delete the keys, sign-in and work folders on the machine. True only when the machine says it finished."""
    script = (ROOT / 'tools-project' / 'rented-agents' / 'wipe.sh').read_bytes().replace(b'\r', b'')
    try:
        said = ssh(machine, 'bash -s', script, 300).stdout.decode('utf8', 'replace')
    except Exception:
        return False
    return 'WIPED' in said


def retire(machine, reason):
    mid = str(machine['id'])
    if reason:
        print(mid, 'stays:', reason)
    elif dry:
        print(mid, 'would be wiped and destroyed')
    elif not wiped(machine) and not unwiped:
        print(mid, 'stays: its keys could not be deleted. Start it and try again, or pass --unwiped and tell the owner')
    else:
        print(mid, 'destroyed' if destroy(mid) else 'DESTROY FAILED')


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


if named:
    # Named by hand: the owner wants these gone. Their files are backed up first when they can be reached.
    for machine in machines():
        if str(machine['id']) in named:
            up = machine.get('actual_status') == 'running'
            retire(machine, 'its backup failed' if up and any('FAILED' in line for line in collect(str(machine['id']))) else '')
    sys.exit()
queue = json.loads((STATE / 'queue.json').read_text(encoding='utf-8'))
if queue:
    print('the queue has %d batches: nothing is destroyed' % len(queue))
    sys.exit()
for machine in machines():
    retire(machine, why_not(machine))
