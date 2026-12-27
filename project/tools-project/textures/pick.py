"""Screen chosen night paintings for an in-game trial.
Run: python tools-project/textures/pick.py <photo folder> <work folder> paper-sack-3 old-timber-7 ..."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

chosen, sys.argv = sys.argv[3:], sys.argv[:3]
from paint import normals, work, photos, screen

depths = json.loads(Path(__file__).with_name('wanted.json').read_text())
for key in chosen:
    name = key.rsplit('-', 1)[0]
    image = np.asarray(Image.open(work / 'night' / f'{key}.webp').convert('RGB')) / 255
    def render(dest, seed):
        slug = dest / ('painted-' + name.replace('-', ''))
        colour = Path(f'{slug}-color.webp')
        Image.fromarray((image * 255).astype('uint8')).save(colour, quality=86)
        made = normals(image, depths[name].get('depth', 4))
        Image.fromarray((np.clip(made, 0, 1) * 255).astype('uint8')).save(f'{slug}-normal.webp', quality=82)
        return colour

    spec = depths[name]
    guide = Image.open(photos / spec['photo']).crop(spec['patch'])
    screen('surface', guide, spec['text'], int(key.rsplit('-', 1)[1]) * 101, render, attempts=1)
