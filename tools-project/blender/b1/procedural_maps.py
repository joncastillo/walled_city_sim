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

# Stair tiles, after P38: four treads (1024 x 288 each) above four risers (1024 x 160 each), so no step repeats
# its neighbour. The top of each tread strip is the back of the step.
def tiles(w, h, cols, rows, color, seed_cells, wear, dust):
    x, y = np.meshgrid(np.arange(w), np.arange(h))
    cw, ch = w / cols, h / rows
    ix, iy = (x / cw).astype(int), (y / ch).astype(int)
    tone = .86 + .28 * rng.random((rows + 1, cols + 1))
    d = flat(w, h, color) * tone[iy, ix][..., None] * (.88 + .24 * cloud(w, h, seed_cells))[..., None]
    lost = rng.random((rows + 1, cols + 1)) > .988
    d = blend(d, (112, 102, 82), lost[iy, ix].astype(np.float32) * .7)
    joint = ((x % cw < 2) | (y % ch < 2)).astype(np.float32)
    d = blend(d, (38, 33, 25), joint * .8)
    u, v = x / w, y / h
    d = blend(d, (138, 126, 100), wear * np.exp(-((u - .5) / .26) ** 2 - ((v - .75) / .35) ** 2) * (.4 + .9 * cloud(w, h, 18)))
    d = blend(d, (142, 134, 112), dust * np.clip(1 - v * 3.2, 0, 1) * (.3 + cloud(w, h, 30)))
    d = blend(d, (24, 20, 14), np.clip((cloud(w, h, 11) - .62) * 2.4, 0, 1) * .55)
    d = blend(d, (26, 22, 16), np.clip((np.abs(u - .5) * 2 - .86) * 7, 0, 1) * .7)
    # Each strip has its own history: overall tone, a repair, spills, and grime packed toward the back and the wall.
    d *= rng.uniform(.82, 1.16)
    side = rng.integers(0, 2)
    d = blend(d, (30, 26, 18), np.clip(1 - np.abs(u - side) * 5, 0, 1) * (.35 + .5 * cloud(w, h, 24)))
    d = blend(d, (32, 27, 18), np.clip(1 - np.abs(v - .16) * 5, 0, 1) * np.clip(cloud(w, h, 16) - .35, 0, 1) * 1.6)
    for _ in range(rng.integers(1, 4)):
        cx, cy, r = rng.uniform(.1, .9), rng.uniform(.2, .9), rng.uniform(.02, .07)
        spot = np.clip(1.6 - np.hypot(u - cx, (v - cy) * h / w) / r - cloud(w, h, 60), 0, 1)
        d = blend(d, (122, 114, 96) if rng.random() < .35 else (28, 22, 14), spot * .75)
    # A continuous band of packed grime where tread meets riser and wall, and a rubbed pale patch in front of it.
    edge = np.clip(1 - np.minimum(u, 1 - u) * w / 90, 0, 1)
    d = blend(d, (22, 18, 12), np.clip(np.maximum(edge, np.clip(1 - v * h / 55, 0, 1)) * (.7 + .5 * cloud(w, h, 50)), 0, .85))
    if wear:
        cx = rng.uniform(.36, .64)
        d = blend(d, (150, 138, 112), .45 * np.exp(-((u - cx) / .17) ** 2 - ((v - .8) / .22) ** 2) * (.3 + cloud(w, h, 40)))
    return d + rng.normal(0, 7, (h, w, 1))


atlas = np.concatenate([tiles(1024, 288, 38, 10, (84, 76, 60), 5 + i, .65, .55) for i in range(4)]
                       + [tiles(1024, 160, 38, 6, (62, 56, 44), 7 + i, 0, .1) for i in range(4)])
save('treads', atlas)

# Old limewashed render for the stair cheeks: warm off-white, damp clouds, pits and hair cracks. Repeats both ways.
def wrap(w, h, cells):
    a = rng.random((cells, cells)).astype(np.float32)
    a = np.tile(a, (3, 3))
    return np.asarray(Image.fromarray(a).resize((w * 3, h * 3), Image.BICUBIC))[h:h * 2, w:w * 2]


w = h = 1024
d = flat(w, h, (182, 174, 154)) * (.9 + .2 * wrap(w, h, 5))[..., None]
d = blend(d, (150, 140, 118), np.clip((wrap(w, h, 9) - .52) * 2, 0, 1) * .6)
d = blend(d, (112, 104, 86), np.clip((wrap(w, h, 28) - .66) * 3, 0, 1) * .55)
d *= (.93 + .14 * wrap(w, h, 180))[..., None]
d = blend(d, (80, 74, 60), (wrap(w, h, 300) > .86).astype(np.float32) * .55)
d = blend(d, (96, 88, 72), (np.abs(wrap(w, h, 7) - .5) < .004).astype(np.float32) * .6)
save('cheek', d + rng.normal(0, 4, (h, w, 1)))

# Dull green paint on old timber, after the joinery of P38: grain showing, flaked back to the wood, grimy. Repeats.
w, h = 512, 1024
x, y = np.meshgrid(np.arange(w), np.arange(h))
grain = wrap(w, h, 64)[:, (np.arange(w) * 7 // 1) % w]
d = flat(w, h, (66, 84, 66)) * (.86 + .28 * wrap(w, h, 6))[..., None]
d *= (.95 + .05 * np.sin(x * .55 + 30 * wrap(w, h, 5)))[..., None]
flake = np.clip((wrap(w, h, 14) * .55 + wrap(w, h, 90) * .45 - .66) * 9, 0, 1)
d = blend(d, (92, 70, 46), flake * .9)
d = blend(d, (130, 138, 120), np.clip((wrap(w, h, 40) - .78) * 4, 0, 1) * .25)
d = blend(d, (42, 36, 26), np.clip((wrap(w, h, 10) - .58) * 2.4, 0, 1) * .5)
save('door', d + rng.normal(0, 5, (h, w, 1)))

# The doorway lining's paint: an older cream coat and bare grey wood under chipped dull green, hard edged. Repeats.
w, h = 512, 1024
grain = wrap(w, h, 90)[np.arange(h) // 14 % h, :]
d = flat(w, h, (60, 76, 60)) * (.9 + .2 * wrap(w, h, 7))[..., None]
chips = wrap(w, h, 150)[np.arange(h) // 4 % h, :] * .6 + wrap(w, h, 60) * .25 + wrap(w, h, 9) * .15
under = blend(flat(w, h, (116, 98, 76)), (62, 48, 34), np.clip((grain - .45) * 4, 0, 1))
d = np.where((chips > .63)[..., None], flat(w, h, (164, 156, 128)), d)
d = np.where((chips > .655)[..., None], under, d)
d = np.where(((chips > .618) & (chips <= .63))[..., None], flat(w, h, (30, 34, 26)), d)
d = blend(d, (38, 32, 24), np.clip((wrap(w, h, 12) - .55) * 2.2, 0, 1) * .55)
save('frame', d + rng.normal(0, 6, (h, w, 1)))

# Old reeded glass: grey-green, streaked by rain, dust thick along the foot and in the corners.
w, h = 256, 256
x, y = np.meshgrid(np.arange(w) / w, np.arange(h) / h)
d = flat(w, h, (66, 80, 72)) * (.82 + .36 * wrap(w, h, 5))[..., None]
d *= (.93 + .07 * np.sin(x * 130))[..., None]
d = blend(d, (132, 140, 126), np.clip((wrap(w, h, 40)[0:1, :] - .55) * 2.5, 0, 1) * (.15 + .5 * wrap(w, h, 7)))
edge = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
d = blend(d, (50, 42, 28), np.clip(1 - edge / (.06 + .12 * wrap(w, h, 14)), 0, 1) * .85)
d = blend(d, (74, 64, 44), np.clip((y - .62) * 2.6, 0, 1) * wrap(w, h, 30))
d = blend(d, (38, 34, 26), np.clip((wrap(w, h, 60) - .66) * 5, 0, 1) * .7)
# Four panes that weathered differently: clean middle, rain runs, dusty lower half, smeared.
q = [flat(w, h, (66, 80, 72)) * (.8 + .4 * wrap(w, h, n))[..., None] for n in (3, 4, 5, 6)]
q[0] = blend(q[0], (150, 160, 146), np.clip(1 - np.abs(x - y * .5 - .2) * 6, 0, 1) * .3)
q[1] = blend(q[1], (130, 138, 122), np.clip((wrap(w, h, 46)[0:1, :] - .55) * 2.6, 0, 1) * (.2 + .6 * y))
q[2] = blend(q[2], (96, 86, 62), np.clip((y - .4 + .3 * wrap(w, h, 9)) * 1.6, 0, 1) * .85)
q[3] = blend(q[3], (122, 126, 108), np.clip((wrap(w, h, 8) - .45) * 2, 0, 1) * .55)
q = [blend(p, (46, 38, 26), np.clip(1 - edge / (.04 + .14 * wrap(w, h, n)), 0, 1) * .85) for p, n in zip(q, (11, 16, 9, 20))]
save('glass', np.concatenate([np.concatenate(q[:2], 1), np.concatenate(q[2:], 1)], 0) + rng.normal(0, 4, (h * 2, w * 2, 1)))

# A flap of carton taped into an empty sash: flute ribs, a fold, a water stain and brown tape at the corners.
d = flat(w, h, (132, 100, 62)) * (.86 + .28 * wrap(w, h, 6))[..., None]
d *= (.93 + .07 * np.sin(x * 150))[..., None]
d *= (1 - .3 * np.clip(1 - np.abs(y - .62 - .08 * x) * 40, 0, 1))[..., None]
d = blend(d, (86, 62, 38), np.clip((wrap(w, h, 5) - .5) * 4, 0, 1) * np.clip((y - .35) * 2, 0, 1) * .8)
for u in (x + y, (1 - x) + y, x + (1 - y), 2 - x - y):
    d = blend(d, (162, 132, 74), ((u > .2) & (u < .34)) * .9)
save('card', d + rng.normal(0, 5, (h, w, 1)))

# Old gloss paint on water pipe: stone grey-green, rust bleeding through, dust, scale. Repeats.
w, h = 512, 1024
d = flat(w, h, (132, 130, 112)) * (.84 + .32 * wrap(w, h, 8))[..., None]
rust = np.clip((wrap(w, h, 12) * .6 + wrap(w, h, 50) * .4 - .56) * 6, 0, 1)
d = blend(d, (112, 62, 30), rust * .9)
d = blend(d, (58, 34, 20), np.clip((wrap(w, h, 70) - .66) * 6, 0, 1) * rust)
d = blend(d, (52, 46, 34), np.clip((wrap(w, h, 5) - .52) * 2.4, 0, 1) * .6)
d = blend(d, (176, 170, 150), np.clip((wrap(w, h, 90) - .72) * 6, 0, 1) * .5)
save('pipe', d + rng.normal(0, 6, (h, w, 1)))
