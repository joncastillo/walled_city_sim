"""Archived lane feeder. New work is coordinated in project/tools/city/areas.

    python tools/rented-agents/feeder.py

queue.json holds the batches, each { model, keys, lines, titles?, events? }. An idle machine whose commits are all merged and pushed is moved to the newest main and takes a Fable batch.
Any other idle machine takes a Sonnet batch and goes on in the same checkout, so its commits stay for the collector.
"""
import json, os, pathlib, subprocess, sys, time

if os.environ.get("KOWLOON_LEGACY_QUEUE") != "lane-20261220":
    raise SystemExit("Original lane queue is archived. Use project/tools/city/areas/run.py status.")

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT.parent / '.local' / 'fable-fleet'   # private state: queue, assignments, task texts
TOOLS = ROOT / 'tools' / 'rented-agents'
sys.path.insert(0, str(TOOLS))
import character_task

sys.argv = ['fleet', 'none']
exec((TOOLS / 'fleet.py').read_text().rsplit('cmd = sys.argv', 1)[0])   # machines(), ssh(), start()
MOST_ON_FABLE = 1
def on_fable(but):
    """How many other machines are at work on a Claude Fable job now."""
    held = load('assign.json')      # a Fable job is kept as a plain list of keys
    return sum(not idle(m) for m in machines() if m['id'] != but['id'] and isinstance(held.get(str(m['id'])), list))


load = lambda name: json.loads((HERE / name).read_text(encoding='utf-8'))
save = lambda name, value: (HERE / name).write_text(json.dumps(value, indent=1), encoding='utf-8')
PLACE = lambda m: str(m.get('geolocation') or '').split(',')[0]


def idle(machine):
    try:
        out = ssh(machine, 'test -f /workspace/fable/ready && pgrep -fc "[c]laude -p"', timeout=40).stdout.decode().strip().splitlines()
        return out[-1:] == ['0']
    except Exception:
        return False


def current(machine):
    """True when everything this machine committed is already on main, so it may be moved to the newest main."""
    git = lambda *args: subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True)
    try:
        head = ssh(machine, 'cd /workspace/fable/game && git rev-parse HEAD', timeout=40).stdout.decode().strip().splitlines()[-1]
    except Exception:
        return False
    git('fetch', '-q', 'origin')
    return git('merge-base', '--is-ancestor', head, 'origin/main').returncode == 0


def renew(machine):
    """Move the machine to the newest main and forget its merged patches."""
    mid = str(machine['id'])
    subprocess.run([sys.executable, str(TOOLS / 'fleet.py'), 'update', mid], cwd=ROOT, capture_output=True, timeout=900)
    merged = load('merged.json'); merged[mid] = 0; save('merged.json', merged)
    for old in pathlib.Path('D:/dev/vast-backup/fable/%s/latest/patches' % mid).glob('*.patch'):
        old.unlink()


def give(machine, batch):
    # This direct feeder runs Claude. Shared tasks in the contributor service also run on Codex.
    mid, model = str(machine['id']), 'sonnet' if batch['model'] == 'any' else batch['model']
    character_task.check_batch(ROOT.parent, batch)
    for local, remote in batch.get('files', []):
        result = send(machine, str(ROOT / local), remote)
        print(time.strftime('%H:%M:%S'), mid, remote, result, flush=True)
        if batch.get('template') == character_task.TEMPLATE and result not in ('sent', 'there'):
            raise RuntimeError('Portrait transfer failed. Hold the fit for a local retry.')
    brief = batch.get('template') or ('fable-refine-template.md' if model == 'fable' else 'sonnet-template.md')
    text = (TOOLS / 'tasks' / brief).read_text(encoding='utf-8').replace('__OBJECTS__', '\n'.join(batch['lines']))
    task = HERE / ('feed-%s-%s.md' % (mid, time.strftime('%H%M')))
    task.write_text(text, encoding='utf-8')
    start(mid, str(task), model)
    assign = load('assign.json')
    assign[mid] = batch['keys'] if model == 'fable' else {'model': model, 'keys': batch['keys'], 'titles': batch.get('titles', {})}
    save('assign.json', assign)
    if batch.get('events'):
        events = [{'id': 'feeder-%s-%s' % (e['key'], time.strftime('%m%d%H%M')), 'key': e['key'], 'group': e['group'], 'title': e['title'], 'status': 'Processing',
                   'note': ('Given to a rented Sonnet worker (Vast Sonnet %s) on %s. %s' % (PLACE(machine), time.strftime('%Y-%m-%d'), e.get('note', '')))[:600]} for e in batch['events']]
        record = HERE / ('feed-review-%s.json' % mid)
        record.write_text(json.dumps(events), encoding='utf-8')
        subprocess.run('npm run -s review:progress -- --record "%s"' % record, shell=True, cwd=ROOT, capture_output=True, timeout=600)


def still_open(batch):
    """Leave out contributor-queue tasks that a helper has taken since the batch was made."""
    if not any(key.startswith('queue/') for key in batch['keys']):
        return batch
    listing = subprocess.run([sys.executable, '-I', str(ROOT / 'tools' / 'contribute' / 'owner.py'), 'tasks'], cwd=ROOT, capture_output=True, text=True, timeout=120)
    is_open = {line.split()[0] for line in listing.stdout.splitlines() if line.startswith('  ') and line.split()}
    if listing.returncode or not is_open:
        return batch                      # the service did not answer: hand the batch out as it is
    gone = [key for key in batch['keys'] if key.startswith('queue/') and key.split('/')[1] not in is_open]
    keep = lambda text: not any('[%s]' % key.split('/')[1] in text for key in gone)
    return {**batch, 'keys': [key for key in batch['keys'] if key not in gone], 'lines': [line for line in batch['lines'] if keep(line)]}



def repair(machine):
    """Start the merge-main task on a machine whose work pull.py refused, once the head it clashed with is on main."""
    clashed = load('refused.json').get(str(machine['id'])) if (HERE / 'refused.json').exists() else None
    if not clashed or subprocess.run(['git', 'merge-base', '--is-ancestor', clashed, 'origin/main'], cwd=ROOT).returncode:
        return False
    save('refused.json', {k: v for k, v in load('refused.json').items() if k != str(machine['id'])})
    start(str(machine['id']), str(RECONCILE), 'sonnet')
    print(time.strftime('%H:%M:%S'), machine['id'], 'repair its refused merge against main', flush=True)
    return True


reconciled = {}
RECONCILE = TOOLS / 'tasks' / 'reconcile-task.md'
while True:
    try:
        queue = load('queue.json')
        # Jobs the owner took from machines stopped on the merge page go to the front, and the machines let go of them.
        handed = HERE / 'requeue.json'
        back = json.loads(handed.read_text(encoding='utf-8')) if handed.exists() else []
        if back:
            handed.write_text('[]', encoding='utf-8')
            assign = load('assign.json')
            for job in back:
                assign.pop(job.pop('from'), None)
            save('assign.json', assign)
            queue = back + queue
            save('queue.json', queue)
            print(time.strftime('%H:%M:%S'), 'handed on from stopped machines:', ', '.join(key for job in back for key in job['keys'])[:300], flush=True)
        if not queue:
            # Nothing left to hand out: machines that have finished and are backed up are destroyed (owner, 2026-12-25).
            done = subprocess.run([sys.executable, '-I', str(TOOLS / 'retire.py')], cwd=ROOT, capture_output=True, text=True, timeout=3600)
            print(time.strftime('%H:%M:%S'), 'queue empty |', ' | '.join(done.stdout.strip().splitlines())[:600], flush=True)
            # A machine whose work was refused stays (retire.py keeps it): it repairs its merge even with no queue.
            for machine in machines():
                if idle(machine): repair(machine)
            time.sleep(240)
            continue
        assign = load('assign.json')
        for machine in machines():
            if not queue or not idle(machine):
                continue
            # Fable refines files that other machines changed, so it must start from the newest main.
            # At most one machine runs Claude Fable at a time (owner, 2026-12-25).
            fresh = any(b['model'] == 'fable' for b in queue) and current(machine) and on_fable(machine) < MOST_ON_FABLE
            # A batch marked "anywhere" does not need the newest main first: it goes to the first idle machine.
            # Its last work could not be merged on the PC (pull.py noted it). When the head it clashed with is on main,
            # it merges main and repairs its own work before it takes anything new.
            if repair(machine):
                continue
            # The batch with the highest priority goes first (refine_queue.py sets it: Mei's building, then alley and road).
            batch = max((b for b in queue if b.get('anywhere') or b['model'] in (('fable',) if fresh else ('sonnet', 'any'))), key=lambda b: b.get('priority', 0), default=None)
            if not batch:
                # Nothing fits. Have it merge main once, so that its work can be merged here and it can take Fable work.
                subprocess.run([sys.executable, str(TOOLS / 'fleet.py'), 'keep', str(machine['id'])], cwd=ROOT, capture_output=True, timeout=120)
                head = ssh(machine, 'cd /workspace/fable/game && git rev-parse HEAD', timeout=40).stdout.decode().strip()
                if reconciled.get(machine['id']) == 'running':
                    reconciled[machine['id']] = head          # it has ended: this head is the reconciled one
                elif not fresh and reconciled.get(machine['id']) != head:
                    start(str(machine['id']), str(TOOLS / 'tasks' / 'reconcile-task.md'), 'sonnet')
                    reconciled[machine['id']] = 'running'
                    print(time.strftime('%H:%M:%S'), machine['id'], 'reconcile with main', flush=True)
                continue
            if fresh:
                renew(machine)
            # Read the file again before writing: someone may have added batches while the machines were probed.
            queue = [b for b in load('queue.json') if b['keys'] != batch['keys']]
            save('queue.json', queue)
            batch = still_open(batch)
            if not batch['keys']:
                continue
            give(machine, batch)
            print(time.strftime('%H:%M:%S'), machine['id'], PLACE(machine), batch['model'], ', '.join(batch['keys']), flush=True)
    except Exception as problem:
        print(time.strftime('%H:%M:%S'), type(problem).__name__, str(problem)[:160], flush=True)
    time.sleep(60)
