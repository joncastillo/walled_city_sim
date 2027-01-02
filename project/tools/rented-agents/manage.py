"""Rent, start, finish and destroy the rented machines. The page is http://127.0.0.1:8791/fleet (merge_page.py).

    python project/tools/rented-agents/manage.py status
    python project/tools/rented-agents/manage.py rent N          rent N more using the selected model
    python project/tools/rented-agents/manage.py start ID ...    set up machines and start their helpers
    Append --after-login to rent or start to wait up to 15 minutes for Astra sign-in.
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
FINISHING = "pgrep -f '(^|/)bash /root/lasttask[.]sh$' >/dev/null"
FINISH = (FINISHING + " && { echo already finishing; exit; }; "
          "[ -s /root/destroy.sh ] && [ -s /root/wipe.sh ] || { echo 'Missing rental cleanup scripts'; exit; }; "
          "cat > /root/lasttask.sh; "
          "setsid nohup bash /root/lasttask.sh > /var/log/lasttask.log 2>&1 < /dev/null & sleep 2; "
          + FINISHING + " && echo finishing || echo 'NOT finishing'")
PROBE = (r'''tmux -L helper ls >/dev/null 2>&1 && echo helper=1; ps -o stat= -p "$(pgrep -f '[c]ontribute.py work' | head -1)" 2>/dev/null | grep -q '^T' && echo paused=1; pgrep -f "[l]asttask.sh" >/dev/null && echo finishing=1; '''
         r'''[ -f /workspace/fable/ready ] || [ -f /workspace/fable/ready.helper ] && echo ready=1; '''
         r'''if [ -s /workspace/fable/motion/worker.pid ] && kill -0 "$(cat /workspace/fable/motion/worker.pid)" 2>/dev/null; then '''
         r'''echo "cpu=$(head -c 768 /workspace/fable/motion/status.json 2>/dev/null)"; fi; '''
         r'''[ -f /workspace/helper/model ] && echo "model=$(cat /workspace/helper/model)"; '''
         r'''pgrep -f '^bash /root/idle_destroy[.]sh$' >/dev/null && sed -n 's/.*NOW - LAST.*-gt \([0-9][0-9]*\) .*/idle_seconds=\1/p' /root/idle_destroy.sh 2>/dev/null; '''
         r'''if [ -f /workspace/helper/helper.log ]; then '''
         r'''pgrep -f '[c]odex exec|[c]laude -p' >/dev/null && echo computing=1; '''
         # The helper prints the reason on one line, followed by "Trying again in a minute."
         r'''tail -n 2 /workspace/helper/helper.log | grep -Fq 'of the weekly Codex allowance in reserve.' && echo weekly_reserve=1; '''
         r'''awk '{sub(/^\[agent [0-9]+\] /,"")} /^Task: / {title=substr($0,7,140)} '''
         r'''/^(Sent for review|Verdict sent [^:]+|Attempt recorded):/ {sent++; title=""} '''
         r'''END {print "submitted=" sent+0; print "task=" title}' /workspace/helper/helper.log; fi; '''
         r'''echo "line=$( (tail -n 1 /workspace/helper/helper.log || tail -n 1 /workspace/fable/setup2.log) 2>/dev/null | cut -c1-200)"''')


def say(*words):
    print(time.strftime('%m-%d %H:%M:%S'), *words, flush=True)


def progress(message, state='running', **fields):
    """The page gives each command its own receipt. Terminal commands still use stdout."""
    path = os.environ.get('KOWLOON_FLEET_RECEIPT')
    if path:
        try:
            target = pathlib.Path(path)
            temp = target.with_suffix('.tmp')
            temp.write_text(json.dumps(dict(fields, message=message, state=state)), encoding='utf-8')
            temp.replace(target)
        except OSError:
            # A closed dashboard must never interrupt work on a paid machine.
            pass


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


def report_results(ids, lines, outcome):
    confirmed = set()
    for line in lines:
        say(line)
        mid, _, response = line.partition(' ')
        if outcome == 'destroyed':
            ok = response in ('wiped and destroyed', 'never booted, destroyed', 'WITHOUT A WIPE, destroyed')
        else:
            ok = response == outcome or (outcome == 'finishing' and response == 'already finishing')
        if ok:
            confirmed.add(mid)
    missing = set(ids) - confirmed
    if missing:
        names = ', '.join('#' + mid for mid in sorted(missing))
        progress(f'No confirmation from {names}. Check the log.', 'attention')
    else:
        progress(f'{outcome.capitalize()} on {len(confirmed)} of {len(ids)}.', 'done')


def on_each(ids, command, done):
    """Send one shell command to each named machine."""
    def one(m):
        try: return '%s %s' % (m['id'], fleet['ssh'](m, 'bash -s', command.encode(), 60).stdout.decode('utf-8', 'replace').strip() or 'no answer')
        except Exception as problem: return '%s not reached (%s)' % (m['id'], type(problem).__name__)
    report_results(ids, each(one, chosen(set(ids))), done)


def pause(ids):
    hold_back(ids)
    on_each(ids, PAUSE, 'paused')


def resume(ids):
    if not fleet['lane_enabled']():
        return progress(fleet['ARCHIVED'], 'attention')
    hold_back(ids, False)
    on_each(ids, RESUME, 'resumed')


def stop(ids):
    hold_back(ids)
    on_each(ids, STOP, 'stopped')


def apply(ids):
    targets = [m for m in chosen(set(ids)) if m.get('ssh_host')]
    report_results(ids, each(lambda m: '%s %s' % (m['id'], timers(m) or 'no answer'), targets), 'timers set')


def open_tasks():
    ran = subprocess.run([sys.executable, '-I', str(HERE.parent / 'contribute' / 'owner.py'), 'tasks'], capture_output=True, text=True, timeout=120)
    first = (ran.stdout.splitlines() or [''])[0]
    return next((int(part.split()[0]) for part in first.split(':')[-1].split(',') if part.strip().endswith('open')), 0)


def keep():
    """One look by the keeper: restart stopped helpers and replace lost machines, if the settings ask and tasks wait."""
    if not fleet['lane_enabled']():
        return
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


def machine_info(m, model, roster):
    """Public fields for a card, available before the SSH check."""
    return {'paused': False, 'id': str(m['id']), 'place': m.get('geolocation') or '', 'card': m.get('gpu_name') or '',
            'price': round(m.get('dph_total') or 0, 3), 'state': m.get('actual_status') or 'starting',
            'container': m.get('cur_state') or '',
            'message': str(m.get('status_msg') or '')[:200], 'helper': False, 'finishing': False,
            'ready': False, 'reached': False, 'line': '', 'nick': fleet['nickname'](m, model, roster=roster)}


def check_machine(m, model):
    """Read just this helper. A slow machine need not hide the other cards."""
    if m.get('actual_status') != 'running' or not m.get('ssh_host'):
        return {}
    assigned_astra = 'grep -qx astra /workspace/helper/model 2>/dev/null'
    probe = PROBE + ' ; ' + (': ' if model == 'astra' else assigned_astra)
    probe += ' && (' + fleet['CODEX_SIGNED_IN'] + ') && echo codex_ready=1'
    try:
        answer = fleet['ssh'](m, probe, timeout=40)
    except (OSError, KeyError, subprocess.TimeoutExpired):
        return {}
    said = dict(line.split('=', 1) for line in answer.stdout.decode('utf-8', 'replace').splitlines() if '=' in line)
    found = dict(reached='line' in said, helper='helper' in said, finishing='finishing' in said, ready='ready' in said,
                 paused='paused' in said, line=said.get('line', ''), model=said.get('model', ''), codex_ready='codex_ready' in said)
    if found['helper'] and said.get('cpu'):
        try:
            meter = json.loads(said['cpu'])
            if isinstance(meter, dict) and abs(time.time() - float(meter.get('at', 0))) < 180:
                found['cpu'] = {k: meter[k] for k in ('state', 'cores', 'used', 'quota', 'free', 'disk',
                                 'recipe', 'name', 'attempt', 'tries', 'misses') if k in meter}
        except (TypeError, ValueError):
            pass
    if said.get('submitted', '').isdigit():
        found['submitted'] = int(said['submitted'])
        if found['helper']:
            line = found['line']
            if said.get('computing') == '1':
                found.update(activity='working', task=said.get('task', '')[:140])
            elif said.get('weekly_reserve') == '1' and found['model'] == 'astra':
                found['activity'] = 'reserve'
            elif 'No task is waiting' in line or 'none fits this computer' in line:
                found['activity'] = 'waiting'
            elif 'AI limit' in line:
                found['activity'] = 'limit'
            elif 'Trying again' in line:
                found['activity'] = 'retry'
            else:
                found['activity'] = 'running'
    if said.get('idle_seconds', '').isdigit():
        found['idle_seconds'] = int(said['idle_seconds'])
    return found


def cards(rentals, checks, model):
    roster = fleet['known_names']()
    machines = []
    for m in rentals:
        result = checks.get(str(m['id']), {})
        active = result.get('model') if result.get('helper') else model
        machines.append({**machine_info(m, active if active in MODELS else model, roster), **result})
    return machines


def recent_log():
    if not LOG.exists():
        return []
    with LOG.open('rb') as log:
        log.seek(max(0, log.seek(0, 2) - 32768))
        return log.read().decode('utf-8', 'replace').splitlines()[-30:]


def credit():
    return round(float(api('GET', '/api/v0/users/current/').get('credit') or 0), 2)


def active_rate(machines):
    """Sum the listed rates of active rentals. Stopped machines can still incur storage charges."""
    return round(sum(m['price'] for m in machines if m['state'] != 'stopped'), 3)


def overview():
    """Complete, synchronous status for the keeper, the terminal and older clients."""
    config = settings()
    rentals = fleet['machines']()
    checks = each(lambda m: (str(m['id']), check_machine(m, config['model'])), rentals)
    machines = cards(rentals, dict(checks), config['model'])
    return {'machines': machines, 'hourly': active_rate(machines),
            'credit': credit(), 'log': recent_log(), 'settings': config}


def start(ids, minutes=25, config=None, *, after_login=False, requested=0):
    """Finish an explicit start request even when ChatGPT approval comes after setup."""
    if not fleet['lane_enabled']():
        return progress(fleet['ARCHIVED'], 'attention')
    ids = set(ids)
    explicit_model = config is not None
    config = settings() if config is None else config
    models = {}
    hold_back(ids, False)
    fleet['HELPERS'].parent.mkdir(parents=True, exist_ok=True)
    left, waiting, manual, failed, running = set(ids), {}, set(), set(), set()
    fleet['chosen'] = lambda: chosen(left - waiting.keys())
    end, next_setup = time.time() + minutes * 60, 0
    prefix = f'Rented {len(ids)} of {requested}. ' if requested else ''

    def update(message, state='running'):
        progress(prefix + message, state, ids=sorted(ids), pending=sorted(left), waiting=waiting.copy(),
                 started=len(running), requested=requested)

    while left:
        now = time.time()
        held = set(settings()['held'])
        for mid in left.copy():
            if mid in held:
                left.remove(mid)
                waiting.pop(mid, None)
            elif now >= waiting.get(mid, end):
                left.remove(mid)
                (manual if waiting.pop(mid, None) else failed).add(mid)
        if not left:
            break
        pending = set(waiting)
        if left - pending and now >= next_setup:
            update('Preparing machines and installing tools.')
            fleet['setup']()
            next_setup = time.time() + 90
            pending = left.copy()
        for m in (chosen(pending) if pending else []):
            mid = str(m['id'])
            if m.get('actual_status') != 'running' or not m.get('ssh_host'):
                continue
            try:
                if mid not in waiting:
                    ready = '[ -f /workspace/fable/ready ] || [ -f /workspace/fable/ready.helper ]'
                    probe = fleet['ssh'](m, ready + ' && { echo yes; cat /workspace/helper/model 2>/dev/null; }', timeout=40)
                    readiness = probe.stdout.decode('utf-8', 'replace').splitlines()
                    if not readiness or readiness[0] != 'yes':
                        continue
                    saved_model = next(iter(readiness[1:]), '')
                    models[mid] = saved_model if not explicit_model and saved_model in MODELS else config['model']
                model = models[mid]
                if after_login and model != 'astra':
                    failed.add(mid)
                    left.remove(mid)
                    continue
                sign_in = fleet['CODEX_SIGNED_IN']
                if explicit_model and model == 'astra' and mid not in waiting:
                    sign_in = 'mkdir -p /workspace/helper && echo astra > /workspace/helper/model && (' + sign_in + ')'
                if model == 'astra' and fleet['ssh'](m, sign_in, timeout=20).returncode:
                    if mid in waiting:
                        continue    # Keep the original idle timer. No sign-in or heartbeat on the user's behalf.
                    fleet['arm'](m)
                    say(mid, timers(m))
                    if after_login:
                        waiting[mid] = time.time() + 15 * 60
                        say(mid, 'Waiting up to 15 minutes for ChatGPT approval before starting.')
                        update('Sign in to ChatGPT to start work.')
                        continue
                    manual.add(mid)
                    left.remove(mid)
                    continue
                # Stop, pause and finish can be requested while the SSH check is in flight.
                if mid in settings()['held'] or time.time() >= waiting.get(mid, end):
                    continue
                waiting.pop(mid, None)
                update('Starting the helper on #' + mid + '.')
                ok = fleet['helper'](mid, 'on', model, config['on_limit'])
                (running if ok else failed).add(mid)
                left.remove(mid)
                say(mid, timers(m))
            except (Exception, SystemExit) as problem:
                say(mid, 'not started:', str(problem)[:160])
                update('Could not reach or start #' + mid + '. Retrying setup.')
        if left:
            if waiting:
                update(f'Waiting for ChatGPT approval on {len(waiting)}. Work starts after sign-in.')
            else:
                update(f'Preparing {len(left)}. {len(running)} running.')
            time.sleep(12 if waiting else 90)
    if manual:
        say('Idle until sign-in and Start helper:', ', '.join(sorted(manual)))
    if failed:
        say('Could not start:', ', '.join(sorted(failed)))
    counts = [(len(running), 'running'), (len(manual), 'waiting for sign-in or start'),
              (len(failed), 'could not start'), (len(ids - running - manual - failed), 'cancelled')]
    message = ', '.join(f'{n} {label}' for n, label in counts if n) + '.'
    update(message, 'attention' if failed or manual or requested > len(ids) else 'done')


def rent(count, *, after_login=False, model=None):
    """Rent count more machines (rent.py keeps to the price limit and the most allowed), then start their helpers."""
    if not fleet['lane_enabled']():
        return progress(fleet['ARCHIVED'], 'attention')
    config = settings()
    if model is not None:
        if model not in MODELS:
            return progress('Unknown rental model. No rentals requested.', 'attention')
        config = {**config, 'model': model}
    if after_login and config['model'] != 'astra':
        return progress('The model changed. No rentals requested.', 'attention')
    progress('Checking current rentals with Vast.')
    before = {str(m['id']) for m in fleet['machines']()}
    progress('Finding available machines on Vast.', before=sorted(before), requested=count)
    done = subprocess.run([sys.executable, '-I', '-X', 'utf8', str(HERE / 'rent.py'), str(len(before) + count)],
                          capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=600)
    say((done.stdout + done.stderr).strip())
    new = {str(m['id']) for m in fleet['machines']()} - before
    say('rented %d of %d' % (len(new), count))
    if new:
        start(new, config=config, after_login=after_login, requested=count)
    else:
        progress('No new rentals confirmed. Check the activity log before retrying.', 'attention')


def finish(ids):
    settings({'hold': False})      # or the keeper would rent in place of what is being wrapped up
    hold_back(ids)
    def one(m):
        try:
            return '%s %s' % (m['id'], fleet['ssh'](m, FINISH, LAST.encode(), 60).stdout.decode('utf-8', 'replace').strip() or 'no answer')
        except Exception as problem:
            return '%s not reached (%s)' % (m['id'], type(problem).__name__)
    report_results(ids, each(one, chosen(set(ids))), 'finishing')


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
    report_results(ids, each(one, chosen(set(ids))), 'destroyed')


if __name__ == '__main__':
    after_login = '--after-login' in sys.argv
    words = [w for w in sys.argv[1:] if w not in ('--no-wipe', '--after-login')]
    command, rest = (words[0] if words else 'status'), words[1:]
    if command == 'status': print(json.dumps(overview(), indent=1))
    elif command == 'rent': rent(int(rest[0]), after_login=after_login, model=rest[1] if len(rest) > 1 else None)
    elif command == 'start': start(rest, after_login=after_login)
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
