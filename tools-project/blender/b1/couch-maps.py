# Flat guides for the clinic couch's cloth, and the procedural maps of the unpainted version.
#   python tools-project/blender/b1/couch-maps.py guide-folder
import sys
import numpy as np
from PIL import Image

rng = np.random.default_rng(3)


def noise(cell):
    s = (rng.random((512 // cell + 2, 512 // cell + 2)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(s).resize((512, 512), Image.BICUBIC), np.float32) / 255


for name, colour, grain, stain, mark in (('crepe', (142, 196, 200), 14, .62, (128, 160, 140)), ('terry', (222, 217, 204), 56, .66, (170, 148, 110)),
                                          ('vinyl', (84, 50, 36), 8, .6, (130, 92, 66)), ('sheet', (206, 199, 178), 10, .6, (160, 132, 90))):
    a = np.zeros((512, 512, 3), np.float32) + colour + (noise(3) - .5)[..., None] * grain
    m = (np.clip((noise(80) - stain) * 3, 0, 1) * (.5 + noise(14)))[..., None].clip(0, 1) * .7
    a = a * (1 - m) + np.array(mark, np.float32) * m
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('tools-project/blender/b1/maps/couch-' + name + '_flat.png')
    Image.new('RGB', (768, 768), colour).save(sys.argv[1] + '/' + name + '.png')
