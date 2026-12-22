# Procedural maps for the unpainted side of the toilet comparison: python wc_flat_maps.py makes maps/wcf-<name>.png.
# Colours are matched by eye to photo U15.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
rng = np.random.default_rng(1989)


def noise(w, h, cells, octaves=5):
    """Fractal value noise in 0..1. cells is how many lumps span the width."""
    total, weight = np.zeros((h, w)), 0
    for o in range(octaves):
        n = cells * 2 ** o
        small = rng.random((max(2, int(n * h / w)), n)).astype(np.float32)
        total += np.asarray(Image.fromarray(small, 'F').resize((w, h), Image.BICUBIC)) * .55 ** o
        weight += .55 ** o
    return total / weight


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lay(base, color, mask):
    m = np.clip(mask, 0, 1)[..., None]
    return base * (1 - m) + np.array(color, float) * m


def flat(w, h, color):
    return np.ones((h, w, 3)) * np.array(color, float)


def save(name, a):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'wcf-%s.png' % name), optimize=True)


def grain(a, amount):
    return a + (rng.random(a.shape[:2])[..., None] - .5) * amount


def wall(k):
    w, h = 512, 1024
    y = np.linspace(1, 0, h)[:, None] * np.ones((1, w))  # 1 at the ceiling
    a = flat(w, h, (188, 176, 148))
    a = lay(a, (170, 150, 112), ramp(noise(w, h, 4), .45, .75) * .7)
    a = lay(a, (168, 148, 140), ramp(noise(w, h, 3), .5, .75) * .5)
    # Damp climbing in uneven tongues, mouldy at the foot.
    tide = y + (noise(w, h, 6) - .5) * .32
    damp = 1 - ramp(tide, .2, .36)
    a = lay(a, (128, 122, 118), damp * (.55 + noise(w, h, 9) * .5))
    a = lay(a, (84, 88, 74), damp * ramp(noise(w, h, 14), .52, .7))
    a = lay(a, (52, 50, 40), (1 - ramp(tide, .02, .14)) * (.4 + ramp(noise(w, h, 30), .4, .6) * .6))
    # Flaked paint: ragged holes thickest low and in the middle of the wall, with a pale lifted edge.
    field = noise(w, h, 12, 6) + noise(w, h, 3, 2) * .35 + np.exp(-((y - .34) / .22) ** 2) * .1 - ramp(y, .6, .9) * .08
    hole = ramp(field, .905, .915)
    a = lay(a, (206, 198, 178), ramp(field, .885, .9) * (1 - hole))
    a = lay(a, (68, 66, 66), hole)
    a = lay(a, (118, 112, 104), hole * ramp(noise(w, h, 40), .5, .65))
    speck = ramp(noise(w, h, 90, 2), .8, .84) * (1 - ramp(y, .55, .95))
    a = lay(a, (84, 80, 74), speck)
    drip = ramp(noise(w, h // 8, 40, 2), .62, .8)
    a = lay(a, (130, 112, 84), np.asarray(Image.fromarray(drip.astype(np.float32), 'F').resize((w, h))) * ramp(noise(w, h, 3), .4, .7) * .5)
    save('wall%d' % k, grain(a, 12))


def floor():
    w = h = 1024
    a = flat(w, h, (40, 37, 31))
    a = lay(a, (66, 60, 48), ramp(noise(w, h, 5), .45, .75) * .8)
    a = lay(a, (20, 19, 17), ramp(noise(w, h, 3), .42, .62))
    a = lay(a, (84, 76, 60), ramp(noise(w, h, 24), .62, .8) * ramp(noise(w, h, 4), .45, .65) * .7)
    a = lay(a, (112, 104, 86), ramp(noise(w, h, 200, 2), .76, .84) * .5)
    save('floor', grain(a, 9))


def ceil():
    w = h = 1024
    a = flat(w, h, (176, 166, 140))
    a = lay(a, (158, 142, 108), ramp(noise(w, h, 3), .45, .75))
    stain = noise(w, h, 4, 6)
    a = lay(a, (132, 108, 72), ramp(stain, .6, .66) * .6)
    a = lay(a, (94, 72, 44), np.exp(-((stain - .61) / .008) ** 2) * .7)
    a = lay(a, (52, 52, 44), ramp(noise(w, h, 60, 3), .66, .76) * ramp(noise(w, h, 3), .48, .66))
    peel = noise(w, h, 9, 6)
    a = lay(a, (202, 194, 172), ramp(peel, .7, .72))
    a = lay(a, (114, 108, 98), ramp(peel, .73, .74))
    board = np.abs((np.linspace(0, 1, h)[:, None] * 5 + noise(w, h, 3) * .08) % 1 - .5)
    a = lay(a, (128, 116, 92), (board > .494) * .6)
    a = lay(a, (90, 80, 62), np.exp(-((noise(w, h, 5, 4) - .5) / .0025) ** 2) * ramp(noise(w, h, 2), .55, .7))
    save('ceil', grain(a, 12))


def door():
    w, h = 512, 1024
    y = np.linspace(1, 0, h)[:, None] * np.ones((1, w))
    streak = np.asarray(Image.fromarray(noise(w, 16, 90, 3).astype(np.float32), 'F').resize((w, h), Image.BICUBIC))
    a = flat(w, h, (196, 180, 140)) + ((streak - .5) * 26)[..., None]
    a = lay(a, (160, 138, 100), ramp(noise(w, h, 4), .5, .75) * .6)
    a = lay(a, (120, 100, 72), np.exp(-((y - .48) / .09) ** 2) * ramp(noise(w, h, 12), .42, .7) * .6)
    a = lay(a, (92, 74, 52), (1 - ramp(y + (noise(w, h, 14) - .5) * .12, .02, .14)) * .8)
    a = lay(a, (98, 74, 50), ramp(noise(w, h, 30, 5), .78, .8) * (1 - ramp(y, .25, .7)))
    save('door', grain(a, 9))


def pan():
    w, h = 1024, 512
    v = np.linspace(1, 0, h)[:, None] * np.ones((1, w))  # 0 outside the rim, 1 at the drain
    a = flat(w, h, (206, 200, 180))
    for at, color in ((.4, (188, 174, 138)), (.7, (132, 108, 68)), (.92, (60, 48, 30))):
        a = lay(a, color, ramp(v + (noise(w, h, 12) - .5) * .3, at - .12, at + .1))
    run = np.asarray(Image.fromarray(noise(w, 8, 70, 3).astype(np.float32), 'F').resize((w, h), Image.BICUBIC))
    a = lay(a, (148, 112, 66), ramp(run, .58, .75) * ramp(v, .25, .6) * .7)
    a = lay(a, (110, 100, 80), ramp(noise(w, h, 90, 3), .7, .8) * .5)
    save('pan', grain(a, 7))


def cistern():
    w, h = 1024, 672
    y = np.linspace(0, 1, h)[:, None] * np.ones((1, w))  # 1 at the bottom
    a = flat(w, h, (218, 214, 200))
    a = lay(a, (196, 184, 150), ramp(noise(w, h, 4), .5, .8) * .5)
    a = lay(a, (150, 130, 96), ramp(y + (noise(w, h, 16) - .5) * .25, .86, 1.0) * .6)
    a = lay(a, (164, 140, 100), ramp(noise(w, h, 60, 3), .74, .82) * ramp(y, .5, 1) * .6)
    im = Image.fromarray(np.clip(grain(a, 4), 0, 255).astype(np.uint8))
    ImageDraw.Draw(im).text((110, 120), 'Shanks', font=ImageFont.truetype('C:/Windows/Fonts/georgiaz.ttf', 54), fill=(150, 52, 40))
    save('cistern', np.asarray(im, float))


def metal(name, base, patches, size=512):
    a = flat(size, size, base)
    for color, cells, lo, hi, strength in patches:
        a = lay(a, color, ramp(noise(size, size, cells), lo, hi) * strength)
    save(name, grain(a, 14))


def flush():
    w, h = 136, 1600
    a = flat(w, h, (132, 124, 108))
    run = np.asarray(Image.fromarray(noise(w, 40, 24, 3).astype(np.float32), 'F').resize((w, h), Image.BICUBIC))
    a = lay(a, (104, 80, 56), ramp(run, .52, .72) * .7)
    a = lay(a, (96, 90, 78), ramp(noise(w, h, 3), .48, .7) * .7)
    a = lay(a, (118, 78, 46), ramp(noise(w, h, 7), .68, .76))
    save('flush', grain(a, 12))


def enamel():
    a = flat(512, 512, (214, 210, 194))
    a = lay(a, (184, 170, 134), ramp(noise(512, 512, 4), .48, .76) * .8)
    a = lay(a, (152, 108, 62), ramp(noise(512, 512, 7), .64, .76) * .7)
    a = lay(a, (110, 100, 82), ramp(noise(512, 512, 80, 2), .74, .82) * .5)
    a = lay(a, (32, 30, 30), ramp(noise(512, 512, 16, 5), .79, .805))
    save('enamel', grain(a, 6))


wall(0)
wall(1)
floor()
ceil()
door()
pan()
cistern()
enamel()
flush()
metal('iron', (58, 50, 44), [((92, 60, 40), 14, .55, .72, .7), ((38, 34, 32), 6, .5, .66, .8)])
metal('galv', (122, 122, 114), [((96, 96, 92), 6, .45, .65, .9), ((172, 170, 158), 22, .62, .74, .8), ((124, 82, 50), 12, .66, .74, .9)])
metal('plastic', (164, 62, 46), [((190, 118, 100), 5, .5, .75, .7), ((206, 192, 172), 26, .68, .78, .6), ((96, 56, 42), 9, .62, .74, .7)])
print('ok')
