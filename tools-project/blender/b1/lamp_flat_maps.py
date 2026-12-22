# Procedural maps for the lamp fittings: python lamp_flat_maps.py makes maps/lamp-<name>_flat.png, the unwrapped
# side of the comparison and the guide H3-Image paints over (maps/lamp-enamel.png).
# Colours are matched by eye to the fittings in U09 (tin batten) and public/references/city2.jpg (bulb holder).
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
rng = np.random.default_rng(1989)


def noise(w, h, cells, octaves=5):
    total, weight = np.zeros((h, w)), 0
    for o in range(octaves):
        n = cells * 2 ** o
        small = rng.random((max(2, int(n * h / w)), n)).astype(np.float32)
        total += np.asarray(Image.fromarray(small, 'F').resize((w, h), Image.BICUBIC)) * .55 ** o
        weight += .55 ** o
    return total / weight


def lay(base, color, mask):
    m = np.clip(mask, 0, 1)[..., None]
    return base * (1 - m) + np.array(color, float) * m


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def save(name, a):
    a = a + (rng.random(a.shape[:2])[..., None] - .5) * 8
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'lamp-%s_flat.png' % name), optimize=True)


# u runs along the batten, v from one lower edge over the back to the other.
w, h = 1024, 256
a = np.ones((h, w, 3)) * np.array((190, 186, 168.))
a = lay(a, (164, 148, 112), ramp(noise(w, h, 6), .45, .75) * .8)
a = lay(a, (96, 90, 76), ramp(noise(w, h, 24), .55, .78) * .5)
edge = np.minimum(np.linspace(0, 1, h), np.linspace(1, 0, h))[:, None] * np.ones((1, w))
a = lay(a, (112, 66, 36), ramp(noise(w, h, 40), .6, .72) * (1 - ramp(edge, .04, .22)))
u = np.minimum(np.linspace(0, 1, w), np.linspace(1, 0, w))[None, :] * np.ones((h, 1))
a = lay(a, (104, 62, 34), (1 - ramp(u, .01, .07)) * ramp(noise(w, h, 30), .4, .6))
save('enamel', a)

w, h = 256, 256
a = np.ones((h, w, 3)) * np.array((58, 36, 26.))
a = lay(a, (86, 52, 32), ramp(noise(w, h, 5), .45, .75))
a = lay(a, (150, 136, 108), ramp(noise(w, h, 20), .62, .8) * .45)
save('bakelite', a)
