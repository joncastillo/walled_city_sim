"""Paint the pictures that rented machines asked for, on this PC's graphics card.

    python tools-project/rented-agents/paint_requests.py            paint every new request (three seeds each)
    python tools-project/rented-agents/paint_requests.py list       show the requests and their state
    python tools-project/rented-agents/paint_requests.py use NAME SEED   install that seed's picture over the guide
    python tools-project/rented-agents/paint_requests.py keep NAME WHY   keep the guide and note why
    python tools-project/rented-agents/paint_requests.py again NAME      forget the paintings of one request and paint it again

A rented machine draws a flat guide, installs it as the object's picture and writes out/texture-requests/NAME.json.
The collector brings that file here. This command paints the guide with P-H3-Image through the local ComfyUI and
puts the guide and the three results side by side in .local/h3/requests/NAME/sheet.jpg. The session judges the sheet
close up, then installs the best with "use". The guide stays in the game when no seed is better.
"""
import json, pathlib, subprocess, sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
WORK = ROOT / '.local' / 'h3' / 'requests'
STATE = WORK / 'state.json'
SEEDS = (5, 17, 29)
LONG_SIDE = 1536     # the painter's working size, also for a small guide: small print smears when painted small.
                     # The result is put back at the guide's own size


def result(folder, seed):
    """h3.py names its folder after the guide, the time and the seed."""
    done = sorted(folder.glob('guide-*-%s/output.png' % seed))
    return done[-1] if done else None


def requests():
    found = {}
    for path in sorted(BACKUP.glob('*/latest/out/texture-requests/*.json')):
        try:
            found[path.stem] = {**json.loads(path.read_text(encoding='utf-8')), 'machine': path.parts[-5]}
        except ValueError:
            print('unreadable request', path)
    return found


def load():
    return json.loads(STATE.read_text(encoding='utf-8')) if STATE.exists() else {}


def save(state):
    WORK.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(state, indent=1), encoding='utf-8')


def inside(path):
    """The request names files in the repo. Refuse anything that points elsewhere."""
    full = (ROOT / path).resolve()
    return full if ROOT in full.parents and full.is_file() else None


def paint(name, ask):
    target = inside(ask.get('target', ''))
    if not target:
        return 'waiting: %s is not on this branch yet' % ask.get('target')
    reference = inside(ask['reference']) if ask.get('reference', '').startswith('public/references/') else None
    folder = WORK / name
    folder.mkdir(parents=True, exist_ok=True)
    guide = folder / 'guide.png'
    Image.open(target).convert('RGB').save(guide)
    prompt = 'Edit <Picture 1>. %s Keep every word and outline of <Picture 1> exactly and add no new writing. The surface fills the picture from edge to edge as in <Picture 1>: add no wall, margin or background around it. Even light, no cast shadows.' % ask.get('prompt', '').strip()
    if reference:
        prompt += ' Match the materials and wear seen in <Picture 2>.'
    width, height = Image.open(guide).size
    shrink = LONG_SIDE / max(width, height)
    for seed in SEEDS:
        if result(folder, seed):
            continue
        command = [sys.executable, str(ROOT / 'tools-project' / 'textures' / 'h3.py'), str(guide), '--prompt', prompt, '--seed', str(seed), '--out', str(folder),
                   '--size', str(round(width * shrink)), str(round(height * shrink))]
        if reference:
            command += ['--reference', str(reference), '--source', ask['reference']]
        run = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, timeout=2400)
        if run.returncode:
            return 'failed: ' + (run.stdout + run.stderr)[-300:]
    pictures = [Image.open(guide)] + [Image.open(result(folder, seed)).convert('RGB') for seed in SEEDS]
    height = min(768, pictures[0].height)
    pictures = [p.resize((round(p.width * height / p.height), height)) for p in pictures]
    sheet = Image.new('RGB', (sum(p.width for p in pictures) + 8 * (len(pictures) - 1), height), 'white')
    x = 0
    for p in pictures:
        sheet.paste(p, (x, 0)); x += p.width + 8
    sheet.save(folder / 'sheet.jpg', quality=90)
    return 'painted'


def use(name, seed):
    state, ask = load(), requests()[name]
    target = inside(ask['target'])
    old = Image.open(target)
    new = Image.open(result(WORK / name, seed)).convert(old.mode if old.mode in ('RGB', 'RGBA') else 'RGB').resize(old.size, Image.LANCZOS)
    if old.mode == 'RGBA':
        new.putalpha(old.getchannel('A'))       # the guide's cut-out shape stays
    new.save(target, quality=88) if target.suffix.lower() in ('.webp', '.jpg', '.jpeg') else new.save(target)
    state[name] = 'installed seed %s' % seed
    save(state)
    print(name, state[name], '->', ask['target'])


if __name__ == '__main__':
    if sys.argv[1:2] == ['use']:
        use(sys.argv[2], sys.argv[3])
    elif sys.argv[1:2] == ['keep']:
        state = load(); state[sys.argv[2]] = 'kept the guide: ' + ' '.join(sys.argv[3:]); save(state)
    elif sys.argv[1:2] == ['again']:
        import shutil
        shutil.rmtree(WORK / sys.argv[2], ignore_errors=True)
        state = load(); state.pop(sys.argv[2], None); save(state)
    else:
        state = load()
        for name, ask in requests().items():
            if sys.argv[1:2] != ['list'] and not str(state.get(name, '')).startswith(('painted', 'installed', 'kept')):
                state[name] = paint(name, ask)
                save(state)
            print(name, '|', ask.get('machine'), '|', ask.get('target'), '|', state.get(name, 'new'))
