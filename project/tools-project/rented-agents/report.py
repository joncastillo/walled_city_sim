"""Says in the game's speech bubbles what each Fable machine is doing. One source per machine, so each has its own
name, colour and cartoon face. Runs every 3.5 minutes; the service drops a source that stops reporting.
The owner key is read by owner.py on this PC and never leaves it."""
import json, pathlib, subprocess, sys, time
tools = pathlib.Path(__file__).resolve().parent
root = tools.parents[1]
here = root.parent / '.local' / 'fable-fleet'
sys.argv = ['x', 'none']
exec((tools / 'fleet.py').read_text().rsplit("cmd = sys.argv", 1)[0])
sys.path.insert(0, str(root / 'tools-project' / 'contribute'))
import owner      # the owner key is read on this PC and never printed
plain = {'lot-1': "the dentist's tenement", 'lot-2': 'the noodle shop tenement', 'lot-3': 'the hardware shop tenement', 'lot-4': 'the herbal tea tenement',
         'lot-5': 'the watch kiosk tenement', 'lot-6': 'the rice shop tenement', 'lot-7': "the barber's tenement", 'lot-8': 'the provisions store tenement',
         'lot-9': 'the Coca-Cola corner store', 'hung-boards': 'the hung name boards', 'boarded-railings': 'the kerb railings', 'junction-signals': 'the traffic signals',
         'junction-island': 'the road island', 'road-surface': 'the road markings', 'street-lamp': 'the street lamp', 'white-van': 'the white van',
         'canvas-lorry': 'the canvas lorry', 'people': 'four pedestrians', 'double-decker-bus': 'the double-decker bus', 'red-taxi': 'the red taxi', 'news-stand': 'the newspaper stand'}
on = {}
def post(name, doing, done=False):
    subprocess.run(['python', '-I', 'tools-project/contribute/owner.py', 'working', '0' if done else '1', '--source', name, '--doing', doing[:138]] + (['--done'] if done else []),
                   cwd=root, capture_output=True, timeout=60)
while True:
    assign = json.loads((here / 'assign.json').read_text())
    try: found = machines()
    except Exception as e: print(e, flush=True); time.sleep(60); continue
    for i in found:
        mid = str(i['id'])
        if mid not in assign or mid in on_helper(): continue      # a helper is listed by the contributor service under its own name
        job = assign[mid]
        queue = isinstance(job, dict)
        keys = job['keys'] if queue else job
        titles = job.get('titles', {}) if queue else {}
        name = nickname(i, 'sonnet' if queue else 'fable')      # "Vast Poland (Sonnet) - Capybara"; two machines never share a name
        where = ' from the shops queue' if queue else ' in the Fable-only zone'
        say = lambda key: titles.get(key) or plain.get(key, 'the ' + key.replace('-', ' '))
        try:
            out = ssh(i, 'pgrep -f "[c]laude -p" >/dev/null && echo RUN; cut -d"|" -f1,2 /workspace/fable/out/status.txt 2>/dev/null', timeout=45).stdout.decode('utf8', 'replace')
        except Exception as e: print(mid, type(e).__name__, flush=True); continue
        lines = [l.strip() for l in out.splitlines() if '|' in l or l.strip() == 'RUN']
        scores = {}
        for l in lines:
            if '|' in l: scores[l.split('|')[0].strip()] = l.split('|')[1].strip()
        left = [k for k in keys if k not in scores]
        last = [k for k in scores if k in keys][-1:] or ['']
        tail = (', after scoring %s %s of 100' % (say(last[0]), scores[last[0]])) if last[0] else ''
        if 'RUN' in lines:
            doing = (say(left[0]) if left else 'a second pass on its weakest object') + where + tail
            on[name] = doing; post(name, doing)
        elif name in on:
            on.pop(name); post(name, ', '.join(say(k) for k in keys[-3:]) + where, True)
    # Tell the contributor service which objects the rented machines hold, so helpers are not offered the same ones
    # (two queues gave out the same rooms on 2026-12-25 and 41 patches clashed). The list lasts an hour and is sent anew
    # every round. An object is on the work board under its own key or as worker/KEY.
    bare = [key.replace('refine/', '', 1) for job in assign.values() for key in (job['keys'] if isinstance(job, dict) else job)]
    try: held = owner.call('PUT', 'work/held', {'from': 'rented-machines', 'hours': 1, 'keys': sorted(set(bare + ['worker/' + key for key in bare]))})
    except (Exception, SystemExit) as problem: held = 'not sent: ' + str(problem)[:80]
    print(time.strftime('%T'), len(on), 'working,', len(set(bare)), 'objects held,', held, flush=True)
    time.sleep(210)
