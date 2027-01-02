"""Rent cheap machines for the Fable-only zone. At most MAX (15, owner 2026-12-26; it was 6 on 2026-12-25) with the label walledcity-fable, each at or under 0.070 USD an hour.
Usage: rent_fable.py [count]
The disk is DISK GB: the work uses 6 to 8 GB, and a disk is billed by the hour even while the machine is stopped."""
import json, os, pathlib, sys, urllib.request
if os.environ.get("KOWLOON_LEGACY_QUEUE") != "lane-20261220":
    raise SystemExit("Original lane queue is archived. Use project/tools/city/areas/run.py status.")
HERE = pathlib.Path(__file__).resolve().parent
MAX, LABEL, DISK = 15, 'walledcity-fable', 24
h = {'Authorization': 'Bearer ' + os.environ['APIKEY_VAST_AI'], 'Content-Type': 'application/json', 'User-Agent': 'vast-client'}
def call(method, path, body=None):
    r = urllib.request.Request('https://console.vast.ai' + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers=h)
    return json.load(urllib.request.urlopen(r, timeout=60))
have = call('GET', '/api/v1/instances/').get('instances', [])
mine = [i for i in have if i.get('label') == LABEL]
want = min(int(sys.argv[1]) if len(sys.argv) > 1 else MAX, MAX) - len(mine)
used = {i.get('machine_id') for i in have}
bad = {150266, 160359, 155970, 154065, 161055, 157761}  # hosts the other session found unusable
wipe = "cat > /root/wipe.sh <<'WIPE'\n" + (HERE / 'wipe.sh').read_text().replace('\r', '') + 'WIPE'
onstart = (HERE / 'onstart.sh').read_text().replace('\r', '').replace('# __WIPE__', wipe)
q = {'rentable': {'eq': True}, 'num_gpus': {'eq': 1}, 'cpu_ram': {'gte': 15000}, 'cpu_cores_effective': {'gte': 6}, 'gpu_ram': {'gte': 7500},
     'dph_total': {'lte': 0.070}, 'reliability2': {'gte': 0.95}, 'allocated_storage': DISK, 'order': [['dph_total', 'asc']], 'type': 'on-demand', 'limit': 100}
print('credit USD', round(float(call('GET', '/api/v0/users/current/').get('credit') or 0), 2), 'mine', len(mine), 'want', want)
for o in call('POST', '/api/v0/bundles/', q).get('offers', []):
    g = str(o.get('geolocation'))
    if want <= 0: break
    if o['machine_id'] in used | bad or 'CN' in g or 'Quebec' in g or o['dph_total'] > 0.070: continue
    if (o.get('internet_down_cost_per_tb') or 0) > 5.5 or (o.get('internet_up_cost_per_tb') or 0) > 5.5 or (o.get('disk_space') or 0) < DISK or (o.get('inet_down') or 0) < 150: continue
    used.add(o['machine_id'])
    res = call('PUT', '/api/v0/asks/%s/' % o['id'], {'image': 'vastai/base-image:cuda-13.2.1-auto', 'disk': DISK, 'label': LABEL, 'onstart': onstart, 'env': {}, 'runtype': 'ssh_direct', 'cancel_unavail': True})
    ok = bool(res.get('success'))
    print(g, o['gpu_name'], round(o['dph_total'], 3), 'cores', o['cpu_cores_effective'], 'rented' if ok else 'failed ' + str(res.get('msg', ''))[:120])
    want -= ok
for i in call('GET', '/api/v1/instances/').get('instances', []):
    if i.get('label') == LABEL: print(i['id'], i.get('geolocation'), i.get('gpu_name'), round(i.get('dph_total') or 0, 3), i.get('actual_status'))
