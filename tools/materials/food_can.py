"""Printed food can: wrap-around label strips (6 products x 3 wear variants), shared relief per
variant, and a tinplate lid map per variant.

Label strip 768 x 320 covers the whole circumference (0.41 m on the shop can, 0.17 m tall).
Seam at the back (u = 0 and 1), product on the front (u = 0.5). Artwork pictures come from
components/retail/goods/art (Krea, fictional). Everything printed stays flat: relief comes only
from the seam, creases, dents, scratches, tears and rust pits. Fonts are used only to draw the
original lettering into the image. Mirror of stockLabels() in world/kowloon/kwong-ming/workshop/stock.ts.
"""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
import pbr

W, H, SS = 768, 320, 2
FONTS = Path('C:/Windows/Fonts')
ART = pbr.ROOT / 'components/retail/goods/art'


def cjk(*codes):
    return ''.join(chr(c) for c in codes)


LABELS = [  # slug, name, caption, ground, accent, finish
    ('tea', cjk(0x9999, 0x8336), 'CHINESE TEA', '#943526', '#d9a441', 'litho'),
    ('biscuits', cjk(0x9905, 0x4e7e), 'BISCUITS', '#b07a2c', '#7c2a1c', 'litho'),
    ('beans', cjk(0x7da0, 0x8c46), 'MUNG BEANS', '#386457', '#e0b65a', 'paper'),
    ('chips', cjk(0x85af, 0x7247), 'POTATO CHIPS', '#b5481f', '#f0c04c', 'paper'),
    ('peanuts', cjk(0x82b1, 0x751f), 'PEANUTS', '#6b3a1e', '#d99a3a', 'paper'),
    ('milk', cjk(0x725b, 0x5976), 'MILK', '#2f5479', '#e6cf8a', 'paper'),
]
PAPER = '#f3e6c8'
VARIANTS = {
    1: dict(seed=101, tint='#ffffff', dust=.35, scuffs=10, creases=2, stains=1, scratches=3, dents=1, tears=0, rust=0),
    2: dict(seed=202, tint='#d9c8a6', dust=.55, scuffs=22, creases=6, stains=4, scratches=8, dents=2, tears=0, rust=.25),
    3: dict(seed=303, tint='#c8b18c', dust=.7, scuffs=38, creases=9, stains=7, scratches=12, dents=3, tears=2, rust=1.0),
}


def rgb(code):
    return np.array([int(code[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size * SS)


def draw_label(slug, name, caption, ground, accent, index):
    """Flat artwork: returns colour (float RGB) and a paper mask (unprinted paper)."""
    s = lambda v: int(v * SS)  # noqa: E731
    img = Image.new('RGB', (W * SS, H * SS), ground)
    paper = Image.new('L', img.size, 0)
    x0, layout = 256, index % 3
    if layout == 0:
        for i in range(40):
            a0, a1 = i * math.pi / 20, (i + .5) * math.pi / 20
            pts = [(s(x0 + 128), s(178))] + [(s(x0 + 128 + 600 * math.cos(a0 + (a1 - a0) * k / 4)), s(178 + 600 * math.sin(a0 + (a1 - a0) * k / 4))) for k in range(5)]
            ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
            ImageDraw.Draw(ov).polygon(pts, fill=tuple(int(c * 255) for c in rgb(accent)) + (71,))
            img.paste(ov, (0, 0), ov)
    d, dp = ImageDraw.Draw(img), ImageDraw.Draw(paper)
    for y in (84, 268):
        d.rectangle([0, s(y), s(W), s(y + 4)], fill=accent)
    if layout == 0:
        d.ellipse([s(x0 + 24), s(96), s(x0 + 232), s(260)], fill=PAPER, outline=accent, width=s(3))
        dp.ellipse([s(x0 + 24), s(96), s(x0 + 232), s(260)], fill=255)
    elif layout == 1:
        d.rectangle([s(x0), s(92), s(x0 + 256), s(264)], fill=PAPER, outline=accent, width=s(3))
        dp.rectangle([s(x0), s(92), s(x0 + 256), s(264)], fill=255)
    else:
        d.rounded_rectangle([s(x0 + 16), s(98), s(x0 + 240), s(258)], radius=s(26), fill=PAPER, outline=accent, width=s(3))
        dp.rounded_rectangle([s(x0 + 16), s(98), s(x0 + 240), s(258)], radius=s(26), fill=255)
    # The picture prints over the paper panel (multiply), clipped to the panel shape.
    pic = Image.open(ART / ('art-' + slug + '.webp')).convert('RGB').resize((s(180), s(180)), Image.Resampling.LANCZOS)
    box = (s(x0 + 38), s(88), s(x0 + 218), s(268))
    under = np.asarray(img.crop(box), np.float32) / 255
    inside = np.asarray(paper.crop(box), np.float32)[..., None] / 255
    mult = under * np.asarray(pic, np.float32) / 255
    img.paste(Image.fromarray((np.clip(under * (1 - inside) + mult * inside, 0, 1) * 255).astype(np.uint8)), box[:2])
    d = ImageDraw.Draw(img)
    big = font('msjhbd.ttc', 60)
    for i, ch in enumerate(name):
        x = x0 + 128 + (i - (len(name) - 1) / 2) * 84
        d.text((s(x), s(64)), ch, font=big, fill=PAPER, anchor='ms', stroke_width=s(4), stroke_fill='#2a140c')
    d.text((s(x0 + 128), s(295)), caption, font=font('georgiab.ttf', 21), fill=PAPER, anchor='ms')
    d.text((s(x0 + 128), s(310)), 'NET WT. 227 g    8 OZ.', font=font('georgia.ttf', 9), fill=PAPER, anchor='ms')
    # Back panel: product text, so the seam side is not blank.
    for k, line in enumerate(['INGREDIENTS', caption + ', SALT, WATER', 'PACKED IN HONG KONG', 'KEEP IN A COOL DRY PLACE']):
        for cx in (60, W - 60):
            d.text((s(cx), s(120 + k * 16)), line, font=font('georgiab.ttf' if k == 0 else 'georgia.ttf', 10 if k == 0 else 9), fill=PAPER, anchor='mm')
    # Unprinted paper selvedge along the outer seam edge.
    d.rectangle([0, 0, s(10), s(H)], fill=PAPER)
    dp.rectangle([0, 0, s(10), s(H)], fill=255)
    return np.asarray(img.resize((W, H), Image.Resampling.LANCZOS), np.float32) / 255, np.asarray(paper.resize((W, H), Image.Resampling.LANCZOS), np.float32) / 255


def build(index, spec, p):
    slug, name, caption, ground, accent, finish = spec
    base, paper = draw_label(slug, name, caption, ground, accent, index)
    r = pbr.rng(p['seed'])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Roughness from layers, never from brightness: paper, printed ink, lacquered litho ink.
    rough = np.where(paper > .5, .78, .62 if finish == 'paper' else .34).astype(np.float32)
    relief = np.zeros((H, W), np.float32)
    # The overlap at the seam: the outer layer ends 10 px in and stands a hair proud.
    relief += .35 * np.clip(1 - (xx - 10) / 1.6, 0, 1) * (xx < 12)
    for _ in range(p['creases']):
        cx, cy = r.uniform(30, W - 30), r.uniform(10, H - 10)
        ln, ang = r.uniform(25, 90), r.uniform(0, np.pi)
        pbr.scratch(relief, cx, cy, cx + ln * np.cos(ang), cy + ln * np.sin(ang), .9, -r.uniform(.2, .45))
        pbr.scratch(relief, cx + 2, cy + 1.5, cx + 2 + ln * np.cos(ang), cy + 1.5 + ln * np.sin(ang), .9, r.uniform(.1, .25))
    scuff = np.zeros((H, W), np.float32)
    for _ in range(p['scuffs']):
        cx = r.normal(W / 2, 110) if r.random() < .6 else r.uniform(0, W)
        pbr.stamp(scuff, r.uniform(8, H - 8), cx, r.uniform(1.5, 4), r.uniform(2, 7), .9, angle=r.uniform(0, np.pi), profile=1.6)
    scuff = np.clip(scuff, 0, 1) * (1 - .5 * paper)
    scr = np.zeros((H, W), np.float32)
    for _ in range(p['scratches']):
        cx, cy = r.uniform(0, W - 80), r.uniform(5, H - 5)
        ln, ang = r.uniform(6, 34), r.uniform(-1.2, 1.2)
        pbr.scratch(scr, cx, cy, cx + ln * np.cos(ang), cy + ln * np.sin(ang), .8, 1)
        pbr.scratch(relief, cx, cy, cx + ln * np.cos(ang), cy + ln * np.sin(ang), .8, -.3)
    scr = np.clip(scr, 0, 1)
    for _ in range(p['dents']):
        cy, cx, rad = r.uniform(60, H - 60), r.uniform(120, W - 120), r.uniform(22, 55)
        pbr.stamp(relief, cy, cx, rad * .8, rad, -r.uniform(1.2, 2.6), angle=r.uniform(0, 3), profile=2.0)
        pbr.stamp(relief, cy, cx, rad * 1.5, rad * 1.8, .25, profile=1.4)
    stain = np.zeros((H, W), np.float32)
    for _ in range(p['stains']):
        pbr.stamp(stain, r.uniform(0, H), r.uniform(0, W), r.uniform(10, 40), r.uniform(10, 50), r.uniform(.25, .5), angle=r.uniform(0, 3), profile=1.5)
    dirt = p['dust'] * (.3 + .7 * np.clip((yy - H * .55) / (H * .45), 0, 1)) * (.6 + .8 * pbr.noise((H, W), (4, 12), p['seed'] + index, wrap_x=True))
    rust_mask, exposed = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    if p['rust'] > 0:
        edge = np.clip((yy - H * (1 - .22 * p['rust'])) / (H * .22), 0, 1) ** 1.4
        grow = pbr.noise((H, W), (5, 14), p['seed'] + 7, wrap_x=True)
        rust_mask = np.clip(edge * (.3 + 1.1 * grow) * p['rust'], 0, 1) * (grow > .36)
        relief += -.25 * rust_mask * pbr.noise((H, W), (60, 200), p['seed'] + 9, wrap_x=True)
    for _ in range(p['tears']):
        cx, cy = r.uniform(80, W - 80), r.uniform(.15, .85) * H
        torn = np.zeros((H, W), np.float32)
        pbr.stamp(torn, cy, cx, r.uniform(6, 14), r.uniform(14, 34), 1.0, angle=r.uniform(0, 3), profile=1.3)
        torn = (np.clip(torn * (.7 + .6 * pbr.noise((H, W), (30, 90), p['seed'] + int(cx))), 0, 1) > .45).astype(np.float32)
        exposed = np.maximum(exposed, torn)
        relief += -.5 * torn
    exposed = np.maximum(exposed, scr * .85)
    bare, rustc = rgb('#b4b1a6'), rgb('#7a3f1d')
    colour = base * rgb(p['tint'])
    colour = colour * (1 - .45 * stain[..., None]) + rgb('#5b3c1c') * .45 * stain[..., None]
    colour = colour * (1 - dirt[..., None] * .5) + rgb('#3a2a1a') * dirt[..., None] * .5
    wear_to = rgb(PAPER) if finish == 'paper' else bare
    colour = colour * (1 - .55 * scuff[..., None]) + wear_to * .55 * scuff[..., None]
    colour = colour * (1 - exposed[..., None]) + bare * exposed[..., None]
    colour = colour * (1 - rust_mask[..., None] * .85) + rustc * rust_mask[..., None] * .85
    rough = rough + .1 * dirt + .08 * stain
    rough = rough * (1 - .5 * scuff) + .7 * .5 * scuff * (finish == 'paper') + .4 * .5 * scuff * (finish != 'paper')
    rough = rough * (1 - exposed) + .32 * exposed
    rough = rough * (1 - rust_mask * .9) + .9 * rust_mask * .9
    return np.clip(colour, 0, 1), np.clip(rough, .2, .95), relief


def lid(v, p):
    """Tinplate end, 512 px across 0.105 m. Concentric seam ring and panel groove, scratches, pits, rust."""
    n = 512
    r = pbr.rng(p['seed'] + 5000)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    rad = np.hypot(xx - n / 2, yy - n / 2) / (n / 2)
    relief = 3.0 * np.exp(-((rad - .95) / .06) ** 2) - 2.2 * np.exp(-((rad - .76) / .022) ** 2) - .8 * np.exp(-((rad - .58) / .015) ** 2)
    relief = (relief + .6 * np.clip((rad - .76) / .24, 0, 1) * (rad < 1)).astype(np.float32)
    scr = np.zeros((n, n), np.float32)
    for _ in range(18 + 8 * v):
        a = r.uniform(0, 6.28)
        cx, cy = n / 2 + r.uniform(0, .9) * n / 2 * np.cos(a), n / 2 + r.uniform(0, .9) * n / 2 * np.sin(a)
        ln, b = r.uniform(10, 45), r.uniform(0, 6.28)
        pbr.scratch(scr, cx, cy, cx + ln * np.cos(b), cy + ln * np.sin(b), .7, 1)
        pbr.scratch(relief, cx, cy, cx + ln * np.cos(b), cy + ln * np.sin(b), .7, -.35)
    scr = np.clip(scr, 0, 1)
    for _ in range(v):
        pbr.stamp(relief, r.uniform(120, 390), r.uniform(120, 390), r.uniform(25, 60), r.uniform(25, 60), -r.uniform(1.5, 3.5), profile=2.0)
    grain = pbr.noise((n, n), (6, 6), p['seed'] + 3)
    rust = np.clip((grain - (.78 - .12 * v)) * 6, 0, 1) * (rad > .5) * (v > 1)
    relief += -.3 * rust * pbr.noise((n, n), (90, 90), p['seed'] + 4)
    colour = np.tile(rgb('#aeaba0'), (n, n, 1)) * (.9 + .2 * pbr.noise((n, n), (3, 3), p['seed'] + 6))[..., None]
    colour = colour * (1 - scr[..., None] * .4) + rgb('#d6d3c8') * scr[..., None] * .4
    colour = colour * (1 - rust[..., None] * .85) + rgb('#7a3f1d') * rust[..., None] * .85
    grime = np.clip(pbr.noise((n, n), (4, 4), p['seed'] + 8) - .45, 0, 1) * .6 * (v / 3 + .3)
    colour = colour * (1 - grime[..., None]) + rgb('#4a3a2a') * grime[..., None]
    rough = np.clip(.4 + .25 * grime + .5 * rust - .1 * scr, .22, .95).astype(np.float32)
    return np.clip(colour, 0, 1), rough, relief


def run(out):
    sizes = {}
    for v, p in VARIANTS.items():
        shared = None
        for index, spec in enumerate(LABELS):
            colour, rough, relief = build(index, spec, p)
            shared = relief if shared is None else shared  # damage comes from the seed, so relief is the same per product
            base = str(out / ('prop-food-can-' + spec[0] + '-v%d' % v))
            sizes[spec[0] + str(v)] = [pbr.save_webp(base + '-color.webp', colour, 'color', 86), pbr.save_webp(base + '-rough.webp', rough, 'rough', 88)]
        sizes['normal%d' % v] = pbr.save_webp(out / ('prop-food-can-v%d-normal.webp' % v), pbr.height_to_normal(gaussian_filter(shared, .6), 1.0, wrap_x=True), 'normal', 90)
        c, g, h = lid(v, p)
        lb = str(out / ('prop-food-can-lid-v%d' % v))
        sizes['lid%d' % v] = [pbr.save_webp(lb + '-color.webp', c, 'color', 86), pbr.save_webp(lb + '-normal.webp', pbr.height_to_normal(gaussian_filter(h, .5), .8), 'normal', 90), pbr.save_webp(lb + '-rough.webp', g, 'rough', 88)]
    return sizes
