# Paint a head's side and back guides, keeping the outline: python sides.py folder name description
# The folder holds <name>-cut.png and the guides that head.py drew as <name>3d-guide-<side>.png.
import subprocess, sys, glob, os, shutil
from pathlib import Path
from PIL import Image
here = Path(sys.argv[1])
name, who = sys.argv[2], sys.argv[3]
words = {'left': 'seen exactly from one side in profile', 'right': 'seen exactly from the other side in profile', 'back': 'seen exactly from behind, showing only the back of the head, its hair and neck, no face'}
for side, how in words.items():
    a = Image.open(here / (name + '3d-guide-' + side + '.png')).convert('RGBA')
    white = Image.new('RGBA', a.size, (255, 255, 255, 255))
    white.alpha_composite(a)
    guide = here / (name + '-g-' + side + '.png')
    white.convert('RGB').save(guide)
    out = here / (name + '-paint-' + side)
    prompt = 'Edit <Picture 1>. Paint this head, ' + how + ', as a sharp realistic photograph of ' + who + ' from <Picture 2>: natural hair with fine strands covering the scalp the way that hairstyle grows, real skin, ears. Flat even soft light. Keep the outline and size of the head exactly as in Picture 1. Pure white background.'
    subprocess.run([sys.executable, 'tools-project/textures/h3.py', str(guide), '--reference', str(here / (name + '-cut.png')), '--seed', '6', '--size', '1024', '1024', '--out', str(out), '--prompt', prompt], check=True, stdout=subprocess.DEVNULL)
    shutil.copy(sorted(glob.glob(str(out / '*' / 'output.png')), key=os.path.getmtime)[-1], here / (name + '-v-' + side + '.png'))
    print(name, side, flush=True)
