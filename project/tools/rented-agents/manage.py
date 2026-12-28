"""Rent, start, finish and destroy the rented machines. The page is http://127.0.0.1:8791/fleet (merge_page.py).

    python project/tools/rented-agents/manage.py status
    python project/tools/rented-agents/manage.py rent N          rent N more using the selected model
    python project/tools/rented-agents/manage.py start ID ...    set up machines and start their helpers
    python project/tools/rented-agents/manage.py codex-login ID sign this rental in to ChatGPT for GPT Astra
    python project/tools/rented-agents/manage.py finish ID ...   let the task in hand end, then wipe and destroy
    python project/tools/rented-agents/manage.py destroy ID ...  wipe and destroy now; the task in hand is lost
                        add --no-wipe for a machine that cannot be reached (then revoke the Claude token)

    python project/tools/rented-agents/manage.py pause|resume|stop|apply ID ...    apply puts the timers on
    python project/tools/rented-agents/manage.py keep            restart or replace once, as the settings say

The settings are in .local/fable-fleet/manage.json and are changed on the page.

The service takes a helper's finished work by itself, so nothing is copied from a machine before it is destroyed."""
import concurrent.futures, json, os, pathlib, subprocess, sys, time, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
fleet = {'__file__': str(HERE / 'fleet.py'), '__name__': 'fleet'}
exec((HERE / 'fleet.py').read_text(encoding='utf-8').rsplit('cmd = sys.argv', 1)[0], fleet)
LOG = fleet['HELPERS'].with_name('manage.log')
SETTINGS = LOG.with_name('manage.json')
# held: machines the owner paused or stopped or told to finish; the keeper leaves them alone.
DEFAULTS = {'model': 'sonnet', 'on_limit': 'destroy', 'idle_minutes': 20, 'keep_idle': False, 'max_hours': 0,
            'restart': False, 'hold': False, 'count': 5, 'held': []}
MODELS = ('sonnet', 'opus', 'haiku', 'fable', 'astra')
PAUSE = ('pkill -STOP -f "[c]ontribute.py work"; pkill -STOP -f "[c]laude -p"; pkill -STOP -f "[c]odex exec"; echo paused')
RESUME = ('pkill -CONT -f "[c]ontribute.py work"; pkill -CONT -f "[c]laude -p"; pkill -CONT -f "[c]odex exec"; echo resumed')
# Stop: the task in hand is handed back and the machine stays until the idle rule or the owner destroys it.
STOP = r'''PID=$(pgrep -f "[c]ontribute.py work" | head -1)
KEY=$(tr '\0' '\n' < /proc/$PID/environ 2>/dev/null | sed -n 's/^HELPER_KEY=//p')
tmux -L helper kill-server 2>/dev/null; pkill -9 -f "[c]ontribute.py work"; pkill -9 -f "[c]laude -p"; pkill -9 -f "[c]odex exec"
[ -n "$KEY" ] && curl -s -m 20 -o /dev/null -X POST -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' -A kowloon-contribute/2 -d '{}' https://kowloon.joncastillo.dev/api/contribute/bye
echo stopped
'''

# Runs on the machine, so it works when this PC is off. It waits for the line that ends the task in hand (2 hours at
# most), stops the helper before it takes much of another, hands that one back, and destroys the machine.
LAST = r'''#!/bin/bash
LOG=/workspace/helper/helper.log
FROM=$(( $(stat -c %s $LOG 2>/dev/null || echo 0) + 1 ))
END=$(( $(date +%s) + 7200 ))
DONE='^Sent for review:|^Attempt recorded:|^Verdict sent|so the task was handed back|No work or tokens were submitted|^Helper stopped|^No task is waiting'
while tmux -L helper ls >/dev/null 2>&1 && [ $(date +%s) -lt $END ]; do
  tail -c +$FROM $LOG | grep -qE "$DONE" && break
  sleep 0.5
done
PID=$(pgrep -f "[c]ontribute.py work" | head -1)
KEY=$(tr '\0' '\n' < /proc/$PID/environ 2>/dev/null | sed -n 's/^HELPER_KEY=//p')
tmux -L helper kill-server 2>/dev/null; pkill -f "[c]ontribute.py work"
[ -n "$KEY" ] && curl -s -m 20 -X POST -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' -A kowloon-contribute/2 -d '{}' https://kowloon.joncastillo.dev/api/contribute/bye
echo " $(date) last task ended, destroying"
bash /root/destroy.sh
'''
FINISH = ("cat > /root/lasttask.sh; [ -s /root/destroy.sh ] && [ -s /root/wipe.sh ] || { echo 'no helper was started here, use Destroy now'; exit; }; "
          "pgrep -f '[l]asttask.sh' >/dev/null && { echo already finishing; exit; }; "
          "setsid nohup bash /root/lasttask.sh > /var/log/lasttask.log 2>&1 < /dev/null & sleep 2; "
          "pgrep -f '[l]asttask.sh' >/dev/null && echo finishing || echo 'NOT finishing'")
PROBE = (r'''tmux -L helper ls >/dev/null 2>&1 && echo helper=1; ps -o stat= -p "$(pgrep -f '[c]ontribute.py work' | head -1)" 2>/dev/null | grep -q '^T' && echo paused=1; pgrep -f "[l]asttask.sh" >/dev/null && echo finishing=1; '''
         r'''[ -f /workspace/fable/ready ] || [ -f /workspace/fable/ready.helper ] && echo ready=1; '''
         r'''[ -f /workspace/helper/model ] && echo "model=$(cat /workspace/helper/model)"; '''
         r'''pgrep -f '^bash /root/idle_destroy[.]sh$' >/dev/null && sed -n 's/.*NOW - LAST.*-gt \([0-9][0-9]*\) .*/idle_seconds=\1/p' /root/idle_destroy.sh 2>/dev/null; '''
         r'''echo "line=$( (tail -n 1 /workspace/helper/helper.log || tail -n 1 /workspace/fable/setup2.log) 2>/dev/null | cut -c1-200)"''')


def say(*words):
    print(time.strftime('%m-%d %H:%M:%S'), *words, flush=True)


def api(method, path):
    request = urllib.request.Request('https://console.vast.ai' + path, method=method,
                                     headers={'Authorization': 'Bearer ' + os.environ['APIKEY_VAST_AI'], 'User-Agent': 'vast-client'})
    return json.load(urllib.request.urlopen(request, timeout=60))


def chosen(ids):
    return [m for m in fleet['machines']() if str(m['id']) in ids]


def settings(change=None):
    now = dict(DEFAULTS)
    try: now.update(json.loads(SETTINGS.read_text(encoding='utf-8')))
    except (OSError, ValueError): pass
    if change:
        now.update(change)
        if now['model'] == 'astra':
            now['hold'] = False
        SETTINGS.parent.mkdir(parents=True, exist_ok=True)
        SETTINGS.write_text(json.dumps(now, indent=1), encoding='utf-8')
    return now


def checked(wanted):
    """The settings a page may change, each held to its range."""
    good = {}
    if wanted.get('model') in MODELS: good['model'] = wanted['model']
    if wanted.get('on_limit') in ('destroy', 'wait'): good['on_limit'] = wanted['on_limit']
    for name, low, high in (('idle_minutes', 5, 1440), ('max_hours', 0, 168), ('count', 1, 15)):
        if isinstance(wanted.get(name), int): good[name] = min(high, max(low, wanted[name]))
    for name in ('keep_idle', 'restart', 'hold'):
        if isinstance(wanted.get(name), bool): good[name] = wanted[name]
    return good


def hold_back(ids, held=True):
    now = set(settings()['held'])
    settings({'held': sorted(now | set(ids) if held else now - set(ids))})


def timers(m):
    """Put the auto-destroy settings on one machine: minutes idle before it goes, and the longest it may live."""
    s = settings()
    idle = 10 ** 9 if s['keep_idle'] else s['idle_minutes'] * 60
    end = int(float(m.get('start_date') or time.time()) + s['max_hours'] * 3600)
    script = ("""F=/root/idle_destroy.sh
sed -i 's/-gt [0-9]* \\]; then$/-gt %d ]; then/' $F; pkill -f '[i]dle_destroy.sh'; setsid nohup bash $F > /var/log/idle_destroy.log 2>&1 < /dev/null &
pkill -f '[m]axage.sh'; rm -f /root/maxage.sh
""" % idle)
    if s['max_hours']:
        script += ("""cat > /root/lasttask.sh <<'LASTTASK'
%sLASTTASK
printf 'while [ $(date +%%%%s) -lt %d ]; do sleep 60; done\\nbash /root/lasttask.sh\\n' > /root/maxage.sh
setsid nohup bash /root/maxage.sh > /var/log/maxage.log 2>&1 < /dev/null &
""" % (LAST, end))
    return fleet['ssh'](m, 'bash -s', (script + 'echo timers set\n').encode(), 60).stdout.decode('utf-8', 'replace').strip()


def on_each(ids, command, done):
    """Send one shell command to each named machine."""
    def one(m):
        try: return '%s %s' % (m['id'], fleet['ssh'](m, 'bash -s', command.encode(), 60).stdout.decode('utf-8', 'replace').strip() or 'no answer')
        except Exception as problem: return '%s not reached (%s)' % (m['id'], type(problem).__name__)
    for line in each(one, chosen(set(ids))):
        say(line)


def pause(ids):
    hold_back(ids)
    on_each(ids, PAUSE, 'paused')


def resume(ids):
    hold_back(ids, False)
    on_each(ids, RESUME, 'resumed')


def stop(ids):
    hold_back(ids)
    on_each(ids, STOP, 'stopped')


def apply(ids):
    for line in each(lambda m: '%s %s' % (m['id'], timers(m) or 'no answer'), [m for m in chosen(set(ids)) if m.get('ssh_host')]):
        say(line)


def open_tasks():
    ran = subprocess.run([sys.executable, '-I', str(HERE.parent / 'contribute' / 'owner.py'), 'tasks'], capture_output=True, text=True, timeout=120)
    first = (ran.stdout.splitlines() or [''])[0]
    return next((int(part.split()[0]) for part in first.split(':')[-1].split(',') if part.strip().endswith('open')), 0)


def keep():
    """One look by the keeper: restart stopped helpers and replace lost machines, if the settings ask and tasks wait."""
    s = settings()
    if not (s['restart'] or s['hold']) or not open_tasks():
        return
    seen = overview()['machines']
    if s['restart']:
        stopped = [m['id'] for m in seen if m['reached'] and m['ready'] and not (m['helper'] or m['finishing'])
                   and m['id'] not in s['held'] and (s['model'] != 'astra' or m.get('codex_ready'))]
        if stopped: start(stopped, minutes=5)
    if s['model'] != 'astra' and s['hold'] and settings()['hold'] and len(seen) < s['count']:
        rent(s['count'] - len(seen))


def each(work, machines):
    with concurrent.futures.ThreadPoolExecutor(10) as pool:
        return list(pool.map(work, machines))


def overview():
    """Every rented machine with what its helper does now, the price of all of them, and the credit left."""
    config = settings()
    probe = PROBE
    if config['model'] == 'astra':
        probe += ' ; (' + fleet['CODEX_SIGNED_IN'] + ') && echo codex_ready=1'
    def one(m):
        found = {'paused': False, 'id': str(m['id']), 'place': m.get('geolocation') or '', 'card': m.get('gpu_name') or '', 'price': round(m.get('dph_total') or 0, 3),
                 'state': m.get('actual_status') or 'starting', 'message': str(m.get('status_msg') or '')[:200], 'helper': False,
                 'finishing': False, 'ready': False, 'reached': False, 'line': ''}
        if found['state'] == 'running' and m.get('ssh_host'):
            try:
                answer = fleet['ssh'](m, probe, timeout=40)
                said = dict(line.split('=', 1) for line in answer.stdout.decode('utf-8', 'replace').splitlines() if '=' in line)
                found.update(reached='line' in said, helper='helper' in said, finishing='finishing' in said, ready='ready' in said, paused='paused' in said, line=said.get('line', ''))
                found.update(model=said.get('model', ''), codex_ready='codex_ready' in said)
                if said.get('idle_seconds', '').isdigit():
                    found['idle_seconds'] = int(said['idle_seconds'])
            except Exception:
                pass
        return found
    rentals = fleet['machines']()
    machines = each(one, rentals)
    roster = fleet['known_names']()
    for machine, found in zip(rentals, machines):
        model = found.get('model') if found['helper'] else config['model']
        found['nick'] = fleet['nickname'](machine, model if model in MODELS else config['model'], roster=roster)
    log = LOG.read_text(encoding='utf-8', errors='replace').splitlines()[-30:] if LOG.exists() else []
    return {'machines': machines, 'hourly': round(sum(m['price'] for m in machines), 3),
            'credit': round(float(api('GET', '/api/v0/users/current/').get('credit') or 0), 2), 'log': log, 'settings': config}


def start(ids, minutes=25, config=None):
    """Set up the named machines and start helpers as they become ready."""
    ids = set(ids)
    config = settings() if config is None else config
    model = config['model']
    hold_back(ids, False)
    fleet['chosen'] = lambda: chosen(ids)      # so setup() touches these machines only
    fleet['HELPERS'].parent.mkdir(parents=True, exist_ok=True)
    left, waiting, end = set(ids), set(), time.time() + minutes * 60
    while left and time.time() < end:
        fleet['setup']()
        for m in chosen(left):
            mid = str(m['id'])
            if m.get('actual_status') != 'running' or not m.get('ssh_host'):
                continue
            try:
                probe = fleet['ssh'](m, '[ -f /workspace/fable/ready ] || [ -f /workspace/fable/ready.helper ] && echo yes', timeout=40)
                if 'yes' not in probe.stdout.decode():
                    continue
                if model == 'astra' and fleet['ssh'](m, fleet['CODEX_SIGNED_IN'], timeout=20).returncode:
                    fleet['arm'](m)
                    say(mid, 'Waiting for ChatGPT sign-in. Sign in to Codex, then press Start helper twice.')
                    waiting.add(mid)
                else:
                    fleet['helper'](mid, 'on', model, config['on_limit'])
                    waiting.discard(mid)
                say(mid, timers(m))
                left.discard(mid)
            except (Exception, SystemExit) as problem:
                say(mid, 'not started:', str(problem)[:160])
        if left:
            time.sleep(90)
    if waiting:
        say('Idle until sign-in and Start helper:', ', '.join(sorted(waiting)))
    if left or not waiting:
        say('start done; not started:', ', '.join(sorted(left)) or 'none')


def rent(count):
    """Rent count more machines (rent.py keeps to the price limit and the most allowed), then start their helpers."""
    config = settings()
    before = {str(m['id']) for m in fleet['machines']()}
    done = subprocess.run([sys.executable, '-I', '-X', 'utf8', str(HERE / 'rent.py'), str(len(before) + count)],
                          capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=600)
    say((done.stdout + done.stderr).strip())
    new = {str(m['id']) for m in fleet['machines']()} - before
    say('rented %d of %d' % (len(new), count))
    if new:
        start(new, config=config)


def finish(ids):
    settings({'hold': False})      # or the keeper would rent in place of what is being wrapped up
    hold_back(ids)
    def one(m):
        try:
            return '%s %s' % (m['id'], fleet['ssh'](m, FINISH, LAST.encode(), 60).stdout.decode('utf-8', 'replace').strip() or 'no answer')
        except Exception as problem:
            return '%s not reached (%s)' % (m['id'], type(problem).__name__)
    for line in each(one, chosen(set(ids))):
        say(line)


def destroy(ids, wipe=True):
    """Delete keys and work folders on each machine, then destroy it. A machine that cannot be wiped is kept, unless
    wipe is False. One that never booted was sent no key, so it needs no wipe."""
    settings({'hold': False})
    hold_back(ids)
    script = (HERE / 'wipe.sh').read_bytes().replace(b'\r', b'')
    def one(m):
        booted = m.get('actual_status') not in (None, 'created', 'loading')
        if wipe and booted:
            try:
                wiped = b'WIPED' in fleet['ssh'](m, 'bash -s', script, 200).stdout
            except Exception:
                wiped = False
            if not wiped:
                return '%s NOT destroyed: credential cleanup could not be verified.' % m['id']
        try:
            done = api('DELETE', '/api/v0/instances/%s/' % m['id']).get('success')
        except Exception as problem:
            return '%s NOT destroyed: %s' % (m['id'], str(problem)[:100])
        how = 'wiped and ' if wipe and booted else 'never booted, ' if not booted else 'WITHOUT A WIPE, '
        return '%s %s%s' % (m['id'], how, 'destroyed' if done else 'NOT destroyed')
    for line in each(one, chosen(set(ids))):
        say(line)


if __name__ == '__main__':
    words = [w for w in sys.argv[1:] if w != '--no-wipe']
    command, rest = (words[0] if words else 'status'), words[1:]
    if command == 'status': print(json.dumps(overview(), indent=1))
    elif command == 'rent': rent(int(rest[0]))
    elif command == 'start': start(rest)
    elif command == 'codex-login':
        if len(rest) != 1 or not sys.stdin.isatty():
            sys.exit('Run codex-login ID from an interactive terminal.')
        machine = next(iter(chosen(set(rest))), None)
        if not machine or machine.get('actual_status') != 'running' or not machine.get('ssh_host'):
            sys.exit('That rental is not ready for an SSH sign-in.')
        sys.exit(fleet['codex_login'](machine))
    elif command == 'finish': finish(rest)
    elif command == 'destroy': destroy(rest, wipe='--no-wipe' not in sys.argv)
    elif command in ('pause', 'resume', 'stop', 'apply'): {'pause': pause, 'resume': resume, 'stop': stop, 'apply': apply}[command](rest)
    elif command == 'keep': keep()
    else: sys.exit(__doc__)
