# Takes the broad blotches out of the painted cloth maps, which repeat when tiled; couch.py places stains by use.
#   python tools-project/blender/b1/couch-even.py
import numpy as np
from PIL import Image, ImageFilter

MAPS = 'tools-project/blender/b1/maps/couch-'
for name, gain, contrast in (('crepe', (.87, .98, 1.02), 1.5), ('terry', (1, 1, 1), 1.35), ('sheet', (1, 1, 1), 1)):
    im = Image.open(MAPS + name + '.png').convert('RGB')
    a = np.asarray(im, np.float32)
    broad = np.asarray(im.filter(ImageFilter.GaussianBlur(18)), np.float32)
    flat = np.median(a, axis=(0, 1)) + (a - broad) * contrast
    Image.fromarray(np.clip(flat * gain, 0, 255).astype(np.uint8)).save(MAPS + name + '.png')
# Normal maps from the pile and crinkle, so light catches them.
for name, depth in (('crepe', 3.2), ('terry', 4.5), ('sheet', 1.6)):
    h = np.asarray(Image.open(MAPS + name + '.png').convert('L').filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255
    n = np.dstack(((np.roll(h, 1, 1) - np.roll(h, -1, 1)) * depth, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * depth, np.ones_like(h)))
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(MAPS + name + '-normal.png')
wood = np.asarray(Image.open('tools-project/blender/b1/maps/medcab-wood.png').convert('RGB'), np.float32)
grey = wood.mean(axis=2, keepdims=True)
dark = Image.fromarray(np.clip((wood * .5 + grey * .5) * (.62, .55, .5), 0, 255).astype(np.uint8))
dark.save(MAPS + 'wood.png')
dark.save(MAPS + 'wood_flat.png')
