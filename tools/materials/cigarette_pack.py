"""Cigarette packs for the counter cabinet: five invented brands, 192 x 288 px, one shared relief.

Estimated, no scan. Colour is the original flat print (ground, band, disc, name) redrawn at twice the size, with a faint
edge wear. Relief is shared: cellophane wrap crinkles plus a fold line where the lid closes; ink stays flat.
Roughness: glossy wrap (0.3), duller along crinkles and worn edges.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
import pbr

W, H = 192, 288
FONT = 'C:/Windows/Fonts/msjhbd.ttc'
BRANDS = [('', '#b3271e', '#f4e3ae'), ('', '#e9e2d0', '#1d4c86'), ('', '#e8dfc9', '#b02a22'),
          ('', '#2c6a4b', '#eddcaa'), ('', '#c9a03a', '#5f1d16')]  # names come from code points in run()


def draw(name, ground, ink):
    im = Image.new('RGB', (W, H), ground)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 72, W, 82], fill=ink)
    d.ellipse([96 - 40, 144 - 40, 96 + 40, 144 + 40], fill=ink)
    f = ImageFont.truetype(FONT, 64)
    d.text((96, 252), name, font=f, fill=ink, anchor='mm')
    return np.asarray(im, np.float32) / 255


def run(out):
    names = [''.join(chr(c) for c in cs) for cs in [(0x91d1, 0x7345), (0x6d77, 0x71d5), (0x7d05, 0x68c9), (0x7fe0, 0x7389), (0x96d9, 0x9db4)]]
    crinkle = np.zeros((H, W), np.float32)
    r = pbr.rng(7)
    crinkle += (pbr.noise((H, W), (9, 6), 1, wrap_x=True, octaves=3) - .5) * 1.2
    for _ in range(18):
        x0, y0, ln, a = r.uniform(0, W), r.uniform(0, H), r.uniform(20, 90), r.uniform(0, 6.28)
        pbr.scratch(crinkle, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), 1.1, r.uniform(-.5, .5))
    pbr.scratch(crinkle, 0, 40, W, 40, 1.4, -.8)  # lid fold line
    wear = np.clip((pbr.noise((H, W), (6, 4), 2, wrap_x=True) - .6) * 3, 0, 1)
    sizes = []
    for (_, ground, ink), name in zip(BRANDS, names):
        base = draw(name, ground, ink)
        base = base * (1 - .12 * wear[..., None]) + np.array([.85, .82, .74], np.float32) * .12 * wear[..., None]
        sizes.append(pbr.save_webp(str(out / ('prop-cigarette-pack-%d-color.webp' % len(sizes))), base, 'color', 88))
    rough = np.clip(.3 + .25 * np.abs(crinkle) + .25 * wear, .2, .8).astype(np.float32)
    n = pbr.height_to_normal(gaussian_filter(crinkle, .7), .6)
    sizes += [pbr.save_webp(str(out / 'prop-cigarette-pack-normal.webp'), n, 'normal', 90), pbr.save_webp(str(out / 'prop-cigarette-pack-rough.webp'), rough, 'rough', 88)]
    return sizes
