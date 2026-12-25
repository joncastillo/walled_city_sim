"""Face generator: paint a front portrait and shape a head for people who need a new face.

    python tools-project/faces/make_inputs.py --count 5              the next five people, in the owner's order of places
    python tools-project/faces/make_inputs.py --count 5 --area alley only one place
    python tools-project/faces/make_inputs.py alley-washer mei-mum   these people
    python tools-project/faces/make_inputs.py --list                 who is done and who is waiting
    add --no-shape for portraits only, --again to remake, --out FOLDER to choose where (default .local/cast/faces)

Needs ComfyUI on port 8188 with P-H3-Image and Hunyuan3D 2.1, so it runs on a machine with a strong graphics card.
A portrait takes about 15 seconds and a head shape about 90 on an RTX 4090. Run it again to make more: it skips
what exists, so stop it whenever you like. Details come from cast-details.json (cast_details.py writes it).
Each person gets FOLDER/ID/portrait-grey.png, portrait.png (on white) and shape.glb."""
import argparse, glob, json, pathlib, re, shutil, subprocess, sys, urllib.request
HERE = pathlib.Path(__file__).parent
ORDER = ['alley', 'shops', 'meis-building', 'clinic', 'street', 'north-block', 'fable-zone', 'other']     # owner's order
GUIDE = HERE / 'portrait-guide.png'      # only its framing and grey backdrop are kept

a = argparse.ArgumentParser()
a.add_argument('who', nargs='*'); a.add_argument('--count', type=int, default=0); a.add_argument('--area')
a.add_argument('--out', default='.local/cast/faces'); a.add_argument('--no-shape', action='store_true')
a.add_argument('--again', action='store_true'); a.add_argument('--list', action='store_true')
args = a.parse_args()
out = pathlib.Path(args.out)
people = [p for p in json.load(open(HERE / 'cast-details.json', encoding='utf-8')) if p['face'] == 'new']
people.sort(key=lambda p: ORDER.index(p['area']) if p['area'] in ORDER else len(ORDER))
last = 'portrait.png' if args.no_shape else 'shape.glb'
done = lambda p: (out / p['id'] / last).exists()

def words(p):
    top = 'plain white round-neck T-shirt' if p['age'] < 18 or p['gender'] == 'female' else 'plain white cotton vest'
    marks = '' if p['marks'] == 'none' else ', ' + p['marks']
    return ('Edit <Picture 1>. Replace the man with a different person, keeping the same framing, camera and plain grey backdrop: '
            'a %d year old Hong Kong Chinese %s in 1989, %s, %s face, %s build, %s skin, %s%s, wearing a %s. Calm neutral expression, lips closed, not smiling, '
            'no glasses, no hat. Looks exactly %d years old, no older. '
            'Photographic studio identity portrait, exactly from the front, head level, whole head and hair with a wide empty margin above the top of the hair, '
            'soft shadowless even light, no deep shadows, real skin with fine pores, no make-up, sharp focus.') % (
                p['age'], p['word'], p['looks'], p['face_shape'], p['build'], p['skin'], p['hair'], marks, top, p['age'])

def portrait(p, folder, seed):
    subprocess.run([sys.executable, 'tools-project/textures/h3.py', str(GUIDE), '--prompt', words(p), '--seed', str(seed), '--out', str(folder / 'paint')], capture_output=True)
    made = sorted(glob.glob(str(folder / 'paint' / '*' / 'output.png')))
    if not made: return False
    shutil.copy(made[-1], folder / 'portrait-grey.png')
    subprocess.run([sys.executable, 'tools-project/faces/cut.py', str(folder / 'portrait-grey.png'), str(folder / 'portrait.png')])
    return True

def shape(p, folder):
    said = subprocess.run([sys.executable, 'tools-project/faces/shape.py', str(folder / 'portrait.png'), 'cast-' + p['id']], capture_output=True, text=True).stdout
    name = re.search(r'"filename": "([^"]+\.glb)"', said)
    if not name: return False
    urllib.request.urlretrieve('http://127.0.0.1:8188/view?filename=%s&subfolder=faces&type=output' % name.group(1), folder / 'shape.glb')
    return True

if args.list:
    for area in ORDER:
        here = [p for p in people if p['area'] == area]
        print('%-14s %3d of %3d done' % (area, sum(done(p) for p in here), len(here)))
    sys.exit()
todo = [p for p in people if (p['id'] in args.who if args.who else (not args.area or p['area'] == args.area)) and (args.again or not done(p))]
for p in todo[:args.count or len(todo)] if (args.count or args.who) else []:
    folder = out / p['id']; folder.mkdir(parents=True, exist_ok=True)
    ok = (folder / 'portrait.png').exists() and not args.again or portrait(p, folder, 100 + people.index(p))
    ok = ok and (args.no_shape or shape(p, folder))
    print(('made   ' if ok else 'FAILED ') + p['id'] + ': %s %d, %s, %s' % (p['word'], p['age'], p['build'], p['looks']), flush=True)
if not (args.count or args.who): print('Give --count N, some ids, or --list.')
