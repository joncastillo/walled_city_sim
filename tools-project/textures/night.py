"""Keep painting variants of every wanted surface, and keep a sheet of the best of each.
Run: python tools-project/textures/night.py <photo folder> <work folder> [variants]
Create <work folder>/STOP to end early. Nothing enters the game until someone picks it."""
import json
import shutil
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from judge import screen
from paint import ROOT, blurred, paint, photos, tiled, toned, work

LEAD = ('Seamless flat orthographic material photograph filling the frame, even overcast light, no shadows, '
        'no objects, no text. 1980s Hong Kong. ')
wanted = json.loads(Path(__file__).with_name('wanted.json').read_text())
out = work / 'night'
out.mkdir(exist_ok=True)
scores_file = out / 'scores.json'
scores = json.loads(scores_file.read_text()) if scores_file.exists() else {}
start = np.asarray(Image.open(ROOT / 'materials/painted/painted-plaster-color.webp').convert('RGB')) / 255


def score(image):
    """Prefer even lighting and fine detail. Large lone marks show up when a tile repeats."""
    soft = blurred(image, 60).mean(2)
    fine = (image - blurred(image, 3)).std()
    return round(float(fine * 4 - soft.std() * 3), 4)


def sheet():
    page = Image.new('RGB', (1840, 210 * len(wanted)), '#222222')
    for row, name in enumerate(wanted):
        best = sorted((k for k in scores if k.rsplit('-', 1)[0] == name), key=scores.get, reverse=True)[:8]
        for column, key in enumerate(best):
            page.paste(Image.open(out / (key + '.webp')).resize((200, 200)), (220 * column + 80, row * 210))
            ImageDraw.Draw(page).text((220 * column + 84, row * 210 + 4), key, fill='yellow')
    page.save(out / 'sheet.jpg', quality=88)


for seed in range(1, int(sys.argv[3]) + 1 if len(sys.argv) > 3 else 60):
    for name, spec in wanted.items():
        key = f'{name}-{seed}'
        if (work / 'STOP').exists():
            sys.exit('Stopped')
        if key in scores:
            continue
        patch = np.asarray(Image.open(photos / spec['photo']).convert('RGB').crop(spec['patch'])) / 255
        Image.fromarray((toned(np.roll(start, seed * 137, (0, 1)), patch, spec['light']) * 255).astype('uint8')).save(work / 'in' / f'night-{name}.png')
        try:
            image = tiled(paint(f'night-{name}', LEAD + spec['text'], .78 + seed % 4 * .06, seed * 101))
        except (SystemExit, OSError) as error:
            print(key, error, flush=True)
            time.sleep(20)
            continue
        def render(dest, current):
            candidate = dest / f'{key}.webp'
            Image.fromarray((np.clip(image, 0, 1) * 255).astype('uint8')).save(candidate, quality=90)
            return candidate

        candidate = screen('surface', work / 'in' / f'night-{name}.png', LEAD + spec['text'],
                           seed * 101, render, attempts=1)
        shutil.copyfile(candidate, out / candidate.name)
        for old in (work / 'faces').glob(f'tile-night-{name}_*'):
            old.unlink()
        scores[key] = score(image)
        scores_file.write_text(json.dumps(scores))
    sheet()
    print('round', seed, flush=True)
