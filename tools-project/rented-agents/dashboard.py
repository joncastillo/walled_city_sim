"""Send the list of rented machines to the public page progress/gpus.html, once a minute.

    python tools-project/rented-agents/dashboard.py          keep sending
    python tools-project/rented-agents/dashboard.py once     send one list and print it

Lists every machine of the Vast account. Sends no addresses, keys or logins: only the place, card, price, the
running Claude sessions, the count of commits not yet merged and the last status lines.
"""
import concurrent.futures, datetime, json, os, pathlib, subprocess, sys, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools-project' / 'contribute'))
import owner

ASSIGN = ROOT / '.local' / 'fable-fleet' / 'assign.json'
# Works for both layouts: /workspace/fable (this fleet) and /workspace (the older shops fleet).
REMOTE = r'''
nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total --format=csv,noheader,nounits | sed 's/^/GPU|/'
for p in $(pgrep -f "[c]laude -p"); do echo "CLAUDE|$(ps -o etimes= -p $p | tr -d ' ')|$(ps -o args= -p $p | grep -o -- '--model [a-z0-9-]*' | cut -d' ' -f2)"; done
for d in /workspace/fable/game /workspace/game; do [ -d $d/.git ] && { cd $d; base=fable-base; git rev-parse -q --verify $base >/dev/null || base=origin/main; echo "COMMITS|$(git rev-list --count $base..HEAD)|$(git log -1 --format=%s | cut -c1-110)"; break; }; done
for f in /workspace/fable/out/status.txt /workspace/out/status.txt; do [ -s $f ] && { tail -n 3 $f | cut -c1-170 | sed 's/^/LINE|/'; break; }; done
'''


def instances():
    ask = urllib.request.Request('https://console.vast.ai/api/v1/instances/', headers={'Authorization': 'Bearer ' + os.environ['APIKEY_VAST_AI']})
    return json.load(urllib.request.urlopen(ask, timeout=30)).get('instances', [])


def probe(machine):
    try:
        ran = subprocess.run(['ssh', '-p', str(machine['ssh_port']), '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'StrictHostKeyChecking=accept-new',
                              'root@' + machine['ssh_host'], 'bash -s'], input=REMOTE.replace('\r', '').encode(), capture_output=True, timeout=60)
        return [line.split('|', 1) for line in ran.stdout.decode('utf-8', 'replace').splitlines() if '|' in line]
    except Exception:
        return []


def entry(machine, rows, assign):
    pick = lambda kind: [row[1] for row in rows if row[0] == kind]
    job = assign.get(str(machine['id']))
    out = {'id': machine['id'], 'place': str(machine.get('geolocation') or '').split(',')[0], 'price': round(machine.get('dph_total') or 0, 3),
           'reachable': bool(pick('GPU')), 'gpus': [], 'sessions': [], 'lines': pick('LINE')}
    for gpu in pick('GPU'):
        name, busy, used, total = [part.strip() for part in gpu.split(',')]
        out['gpus'].append({'name': name.replace('NVIDIA GeForce ', ''), 'busy': int(busy), 'used': int(used), 'total': int(total)})
    for session in pick('CLAUDE'):
        seconds, model = session.split('|')
        out['sessions'].append({'model': model, 'minutes': int(seconds or 0) // 60})
    for commits in pick('COMMITS'):
        count, last = commits.split('|', 1)
        out['commits'], out['last'] = int(count or 0), last
    if job:
        out['job'] = ', '.join(job['keys'] if isinstance(job, dict) else job).replace('-', ' ')[:300]
    return out


def send():
    found = instances()
    assign = json.loads(ASSIGN.read_text()) if ASSIGN.exists() else {}
    with concurrent.futures.ThreadPoolExecutor(10) as pool:
        rows = list(pool.map(probe, found))
    listing = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'machines': [entry(m, r, assign) for m, r in zip(found, rows)]}
    owner.call('PUT', 'fleet', listing)
    return listing


if __name__ == '__main__':
    if sys.argv[1:] == ['once']:
        print(json.dumps(send(), indent=1))
    else:
        while True:
            try:
                print(time.strftime('%H:%M:%S'), len(send()['machines']), 'machines', flush=True)
            except (Exception, SystemExit) as problem:
                print(time.strftime('%H:%M:%S'), type(problem).__name__, str(problem)[:120], flush=True)
            time.sleep(60)
