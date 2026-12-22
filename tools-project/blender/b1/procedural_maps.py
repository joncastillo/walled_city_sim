# Procedural maps matched to the photo by eye and by sampled colour, for the unwrapped (no H3) version of a part.
#   python tools-project/blender/b1/procedural_maps.py
import os
import numpy as np
from PIL import Image

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
rng = np.random.default_rng(38)


def cloud(w, h, cells):
    a = rng.random((max(2, h * cells // w), cells)).astype(np.float32)
    a = np.concatenate([a, a[:, :1]], 1)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC))


def blend(base, color, mask):
    return base + mask[..., None] * (np.array(color, np.float32) - base)


def save(name, data):
    Image.fromarray(np.clip(data, 0, 255).astype(np.uint8)).save(os.path.join(HERE, name + '_flat.png'))


def flat(w, h, color):
    return np.ones((h, w, 3), np.float32) * np.array(color, np.float32)


# Oxide red enamel: tonal drift, a lighter worn crown, grime along the edges and a few chips to dark iron.
w, h = 768, 128
v = (np.arange(h) + .5) / h
d = flat(w, h, (112, 30, 20)) * (.85 + .3 * cloud(w, h, 14))[..., None]
d = blend(d, (176, 92, 76), .45 * np.exp(-((v - .48) / .06) ** 2)[:, None] * (.5 + .5 * cloud(w, h, 30)))
d = blend(d, (52, 26, 20), np.clip((np.abs(v - .5) * 2)[:, None] ** 3 * .7 + np.clip(cloud(w, h, 18) - .7, 0, 1) * 1.2, 0, .75))
d = blend(d, (48, 30, 24), np.clip((cloud(w, h, 90) - .9) * 14, 0, 1) * .6)
save('rail', d + rng.normal(0, 3, (h, w, 1)))

# Dark olive steel paint with rust freckles.
w, h = 512, 128
d = flat(w, h, (44, 50, 32)) * (.82 + .36 * cloud(w, h, 20))[..., None]
d = blend(d, (112, 56, 24), np.clip((cloud(w, h, 40) - .76) * 3, 0, 1) * .55)
save('infill', d + rng.normal(0, 4, (h, w, 1)))

# Mustard cotton canvas: weave, stains and two seams.
w, h = 384, 768
x, y = np.meshgrid(np.arange(w), np.arange(h))
d = flat(w, h, (128, 92, 34)) * (.84 + .32 * cloud(w, h, 6))[..., None]
d = blend(d, (88, 52, 20), np.clip((cloud(w, h, 9) - .55) * 2.2, 0, 1) * .7)
d *= (1 + .05 * np.sin(x * 1.9) + .05 * np.sin(y * 1.9))[..., None]
for sx in (52, 330):
    d = blend(d, (86, 60, 22), (np.abs(x - sx) < 2).astype(np.float32))
    d = blend(d, (168, 128, 58), ((np.abs(np.abs(x - sx) - 5) < 1) & (y % 9 < 6)).astype(np.float32))
save('shirt', d + rng.normal(0, 6, (h, w, 1)))

# Dingy off-white towelling.
w, h = 256, 256
d = flat(w, h, (170, 162, 148)) * (.86 + .28 * cloud(w, h, 8))[..., None]
d *= (.82 + .36 * cloud(w, h, 96))[..., None]
d = blend(d, (118, 104, 82), np.clip((cloud(w, h, 6) - .58) * 2, 0, 1) * .5)
save('towel', d + rng.normal(0, 9, (h, w, 1)))
