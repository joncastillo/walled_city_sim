"""Move chosen night paintings into the game.
Run: python tools/textures/pick.py <photo folder> <work folder> paper-sack-3 old-timber-7 ..."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

chosen, sys.argv = sys.argv[3:], sys.argv[:3]
from paint import ROOT, normals, work

depths = json.loads(Path(__file__).with_name('wanted.json').read_text())
for key in chosen:
    name = key.rsplit('-', 1)[0]
    image = np.asarray(Image.open(work / 'night' / f'{key}.webp').convert('RGB')) / 255
    slug = ROOT / 'materials/painted' / ('painted-' + name.replace('-', ''))
    Image.fromarray((image * 255).astype('uint8')).save(f'{slug}-color.webp', quality=86)
    made = normals(image, depths.get(name, {}).get('depth', 4))
    Image.fromarray((np.clip(made, 0, 1) * 255).astype('uint8')).save(f'{slug}-normal.webp', quality=82)
    print('PICKED', slug.name)
