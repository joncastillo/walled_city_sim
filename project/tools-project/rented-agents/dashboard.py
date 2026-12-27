"""Send the list of rented machines to the public page progress/gpus.html, once a minute.

    python tools-project/rented-agents/dashboard.py          keep sending
    python tools-project/rented-agents/dashboard.py once     send one list and print it

Lists every machine of the Vast account. Sends no addresses, keys or logins: only the place, card, price, the
running Claude sessions, the count of commits not yet merged and the last status lines.
"""
import concurrent.futures, datetime, html, json, os, pathlib, subprocess, sys, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools-project' / 'contribute'))
import owner

ASSIGN = ROOT.parent / '.local' / 'fable-fleet' / 'assign.json'
QUEUE = ROOT.parent / '.local' / 'fable-fleet' / 'queue.json'
# Local copies of the page: this checkout's, and the place the owner's old bookmark points at.
LOCAL = [ROOT.parent / '.local' / 'fable-fleet' / 'dashboard.html', ROOT.parent.parent / 'huanyuan_h3_sonnet_v1' / '.local' / 'vast' / 'dashboard.html']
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


def waiting():
    """The batches no machine has taken yet, in the order they will be handed out."""
    if not QUEUE.exists():
        return []
    rows = []
    for batch in json.loads(QUEUE.read_text(encoding='utf-8')):
        first = batch.get('titles', {}).get(batch['keys'][0], batch['keys'][0]).replace('-', ' ')
        rows.append({'model': batch['model'], 'count': len(batch['keys']), 'what': first[:70]})
    return rows


def page(listing):
    """The same list as a page of its own, for opening straight from the disk."""
    e = lambda value: html.escape(str(value))
    parts = []
    for m in listing['machines']:
        state = 'not reachable' if not m['reachable'] else 'working' if m['sessions'] else 'idle'
        rows = ''.join('<tr><td>%s</td><td><meter value=%d max=100></meter> %d%%</td><td>%d / %d MiB</td></tr>' % (e(g['name']), g['busy'], g['busy'], g['used'], g['total']) for g in m['gpus'])
        agents = '; '.join('Claude %s (%d min)' % (e(s['model'].title()), s['minutes']) for s in m['sessions']) or 'none running'
        parts.append('<section><h2>%s <small>%s &middot; %s &middot; $%.3f/h</small></h2><table><tr><th>GPU</th><th>Busy</th><th>Memory</th></tr>%s</table>'
                     '<p><b>Agents:</b> %s</p><p><b>Its objects:</b> %s</p><p><b>Not yet merged:</b> %s commits<br><small>%s</small></p><pre>%s</pre></section>'
                     % (e(m['place']), m['id'], state, m['price'], rows, agents, e(m.get('job', 'none')), m.get('commits', '?'), e(m.get('last', '')), e(chr(10).join(m['lines']))))
    total = sum(m['price'] for m in listing['machines'])
    return ('<!doctype html><meta charset=utf-8><meta http-equiv=refresh content=30><title>Rented GPUs</title><style>body{background:#101010;color:#c6c6c6;font-family:sans-serif;max-width:1100px;margin:20px auto}'
            'section{background:#1c1c1c;border:1px solid #393939;border-radius:8px;padding:0 16px 8px;margin:14px 0}small{color:#a8a8a8}table{width:100%%;border-collapse:collapse}'
            'td,th{border-top:1px solid #393939;padding:6px;text-align:left}pre{white-space:pre-wrap}</style><h1>Rented GPUs</h1><p>%d machines, $%.2f per hour. Updated %s.</p>%s'
            % (len(listing['machines']), total, time.strftime('%H:%M:%S'), ''.join(parts) or '<p>No machines rented.</p>'))


def send():
    found = instances()
    assign = json.loads(ASSIGN.read_text()) if ASSIGN.exists() else {}
    with concurrent.futures.ThreadPoolExecutor(10) as pool:
        rows = list(pool.map(probe, found))
    listing = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'machines': [entry(m, r, assign) for m, r in zip(found, rows)], 'waiting': waiting()}
    for local in LOCAL:
        if local.parent.exists():
            local.write_text(page(listing), encoding='utf-8')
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
