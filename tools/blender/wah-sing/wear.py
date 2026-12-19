# Unique worn walls and floor from the Krea art, plus the wood, counter and steel maps.  python wear.py
# walls.png quadrants: back wall (top left), left wall (top right), right wall (bottom left), floor (bottom right).
import os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
data = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '.local', 'wah-sing')
art, out = os.path.join(data, 'art'), os.path.join(data, 'surfaces', 'shop'); os.makedirs(out, exist_ok=True)
rng = random.Random(21); np.random.seed(21)
W, D, H, DADO, Q = 3.2, 3.8, 2.75, 1.01, 1024
load = lambda n: np.asarray(Image.open(os.path.join(art, n + '.png')).convert('RGB'), np.float32) / 255
img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
def blur(a, r): return np.asarray(img(a).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
def noise(w, h, cells):
    a = np.random.rand(max(2, int(cells * h / w)), cells).astype(np.float32)
    return np.asarray(Image.fromarray(a, mode='F').resize((w, h), Image.BICUBIC))
def fbm(w, h): return noise(w, h, 4) * .5 + noise(w, h, 12) * .3 + noise(w, h, 48) * .2
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

grime = load('grime'); grime = np.clip(grime / np.percentile(grime, 80, axis=(0, 1)), 0, 1)
paper = load('wallpaper'); paper = paper / blur(paper, 120) * paper.mean((0, 1))
tiles = [load('dado_a'), load('dado_b')]

def wall(width, seed, stains, pictures):
    ppm_x, ppm_y = Q / width, Q / H
    a = np.zeros((Q, Q, 3), np.float32)
    # wallpaper: one repeat is 0.6 m
    rw, rh = int(.8 * ppm_x), int(.8 * ppm_y)
    rep = np.asarray(img(paper).resize((rw, rh), Image.LANCZOS), np.float32) / 255
    a[:] = np.tile(rep, (Q // rh + 1, Q // rw + 1, 1))[:Q, :Q]
    a = a * .55 + a.mean((0, 1)) * .45                      # faded
    a = a * .8 + a.mean(2, keepdims=True) * .2
    a *= np.array([.9, .86, .75])
    for x0, y0, w, h in pictures:                           # paler ghosts where something once hung
        x, y = int(x0 * ppm_x), int(y0 * ppm_y); r = a[y:y + int(h * ppm_y), x:x + int(w * ppm_x)]
        r[:] = np.clip(r * 1.1, 0, 1)
    yy = np.linspace(H, 0, Q)[:, None] * np.ones((1, Q))    # height above the floor
    xx = np.ones((Q, 1)) * np.linspace(0, width, Q)[None]
    corner = np.exp(-np.minimum(xx, width - xx) / .28)
    f = fbm(Q, Q)
    dirt = smooth(yy + (f - .5) * .9, 2.05, H) * .34 + corner * .3 + np.exp(-np.abs(yy - DADO) / .09) * .22
    a *= 1 - (dirt * (.55 + f))[..., None] * np.array([.55, .66, .82])
    for cx, cy, sw, sh, k in stains:                        # water and mould from the painted plaster
        w, h = int(sw * ppm_x), int(sh * ppm_y)
        g = np.asarray(img(grime).resize((w, h), Image.LANCZOS), np.float32) / 255
        if k < 0: g = g[:, ::-1]
        ex = np.minimum(np.linspace(0, 1, w), np.linspace(1, 0, w))[None] * 2; ey = smooth(np.linspace(1, 0, h), 0, .5)[:, None]
        m = (smooth(ex + (noise(w, h, 7) - .5) * 1.2, 0, .8) * smooth(ex, 0, .3) * ey * abs(k))[..., None]
        x, y = int(cx * ppm_x), int(cy * ppm_y)
        x1, y1 = min(Q, x + w), min(Q, y + h)
        a[y:y1, x:x1] *= (1 - m * (1 - g))[:y1 - y, :x1 - x]
    # dado tiles, six inches square, with grout, odd tints, chips and cracks
    side = .152; tw, th = side * ppm_x, side * ppm_y
    top = int((H - DADO) * ppm_y); r = random.Random(seed)
    tile_im = [img(t).resize((int(tw) + 1, int(th) + 1), Image.LANCZOS) for t in tiles]
    base = img(a); d = ImageDraw.Draw(base)
    d.rectangle((0, top, Q, Q), fill=(112, 100, 80))
    rows, cols = int(DADO / side) + 1, int(width / side) + 1
    for j in range(rows):
        for i in range(cols):
            x0, y0 = int(i * tw), int(Q - (j + 1) * th)
            flower = (i + 2 * j) % 4 == 0 and j < 6
            t = np.asarray(tile_im[0 if flower else 1], np.float32) / 255
            t = t * np.array([.93, .9, .82]) * r.uniform(.86, 1.02)
            if flower: t = t * .8 + t.mean((0, 1)) * .2
            piece = img(t).crop((1, 1, int(tw) - 1, int(th) - 1))
            if y0 + th > top: 
                clip = max(0, top - y0); base.paste(piece.crop((0, clip, piece.width, piece.height)), (x0 + 1, y0 + 1 + clip))
    d = ImageDraw.Draw(base, 'RGBA')
    for _ in range(9):                                       # cracks
        x, y = r.random() * Q, r.uniform(top + 30, Q - 20); pts = [(x, y)]
        for _ in range(5): x += r.uniform(-14, 14); y += r.uniform(4, 16); pts.append((x, y))
        d.line(pts, fill=(70, 56, 40, 150), width=1)
    for _ in range(26):                                      # chipped corners
        x, y = int(r.randrange(cols) * tw), r.uniform(top + 6, Q - 6)
        d.polygon([(x, y), (x + r.randint(4, 11), y + r.randint(-3, 3)), (x + r.randint(0, 5), y + r.randint(4, 12))], fill=(96, 82, 62, 210))
    a = np.asarray(base, np.float32) / 255
    low = smooth(.55 - yy + (f - .5) * .55, 0, .55) * (yy < DADO) + corner * (yy < DADO) * .35
    a *= 1 - (low * .62)[..., None] * np.array([.7, .82, 1])
    rail = (np.abs(yy - DADO) < .024)[..., None]
    a = np.where(rail, np.array([.22, .12, .08]) * (.6 + noise(Q, Q, 160)[..., None] * .7), a)
    return a

# Prints pasted to the plaster: yellowed, taped at the corners, with a thin shadow.
def paste(a, width, name, x, top, w, h, words):
    ppm_x, ppm_y = Q / width, Q / H
    art_ = Image.open(os.path.join(art, name + '.png')).convert('RGB').resize((600, 800), Image.LANCZOS); d = ImageDraw.Draw(art_)
    for text_, xy, size, fill in words: d.text(xy, text_, font=ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', size), fill=fill, anchor='mm')
    p = np.asarray(art_, np.float32) / 255
    p = (p * .8 + p.mean(2, keepdims=True) * .2) * np.array([.9, .84, .68]) * (.82 + fbm(600, 800)[..., None] * .3)
    pw, ph = int(w * ppm_x), int(h * ppm_y); px, py = int(x * ppm_x), int((H - top) * ppm_y)
    a[py + 5:py + ph + 5, px + 3:px + pw + 3] *= .62
    base = img(a); base.paste(img(p).resize((pw, ph), Image.LANCZOS), (px, py)); d = ImageDraw.Draw(base, 'RGBA')
    for cx, cy in ((px, py), (px + pw, py)): d.polygon([(cx - 12, cy), (cx, cy - 10), (cx + 12, cy), (cx, cy + 10)], fill=(190, 165, 105, 190))
    return np.asarray(base, np.float32) / 255

def floor():
    t = load('floor')[300:, :724]
    t = t / blur(t, 60) * t.mean((0, 1))
    rep = np.asarray(img(t).resize((int(1.1 * Q / W), int(1.1 * Q / D)), Image.LANCZOS), np.float32) / 255
    rep = np.concatenate([rep, rep[::-1]], 0); rep = np.concatenate([rep, rep[:, ::-1]], 1)   # mirrored, so no seams
    a = np.tile(rep, (Q // rep.shape[0] + 1, Q // rep.shape[1] + 1, 1))[:Q, :Q] * np.array([1.05, .96, .88])
    x = np.ones((Q, 1)) * np.linspace(-W / 2, W / 2, Q)[None]; y = np.linspace(D, 0, Q)[:, None] * np.ones((1, Q))
    f = fbm(Q, Q)
    edge = np.exp(-np.minimum(W / 2 - np.abs(x), D - y) / .2)
    path = np.exp(-(((x + .72) / .3) ** 2)) * (y < 2.9) + np.exp(-((x / .9) ** 2 + ((y - 1.0) / .7) ** 2))
    a = a * (1 - (edge * .55 + (f - .45) * .6)[..., None])
    a += (path * (.4 + f) * .085)[..., None] * np.array([1, .86, .7])
    return np.clip(a, 0, 1)

atlas = np.zeros((2 * Q, 2 * Q, 3), np.float32)
# stains: left edge (m), top (m), width, height, strength (negative mirrors the art)
atlas[:Q, :Q] = wall(W, 1, [(.0, 0, .9, 1.5, .8), (2.35, 0, .8, .75, -.6)], [(2.55, .75, .34, .46)])
atlas[:Q, Q:] = wall(D, 2, [(1.9, 0, 1.3, 1.75, -.95), (.2, 0, .7, .6, .5)], [(2.95, .9, .3, .4)])
atlas[:Q, Q:] = paste(atlas[:Q, Q:].copy(), D, 'poster_carp', 1.2, 2.0, .48, .64, [('恭喜發財', (300, 764), 62, '#ffe9a0')])
atlas[Q:, :Q] = wall(D, 3, [(.1, 0, 1.0, 1.2, .7), (2.6, 0, 1.1, 1.7, .85)], [(1.2, .6, .42, .3)])
atlas[Q:, :Q] = paste(atlas[Q:, :Q].copy(), D, 'poster_drink', D - 1.08, 1.98, .48, .64, [('橙寶', (156, 100), 130, '#c4521a'), ('汽水  冰凍更好飲', (156, 232), 33, '#1d3f7f')])
atlas[Q:, Q:] = floor()
img(atlas).save(os.path.join(out, 'walls.png'))

def level(name, size, tint=(1, 1, 1), crop=None):
    a = load(name)
    if crop: a = a[crop]
    a = a / blur(a, 90) * a.mean((0, 1))
    img(a * np.array(tint)).resize((size, size), Image.LANCZOS).save(os.path.join(out, name + '.png'))
level('mahogany', 512, (.8, .84, .84), np.s_[40:-40, 40:-40])
level('steel', 512, (.9, .9, .88), np.s_[300:, :])
# the counter top: the painted stains, darkened so they read from the road
a = load('formica'); a = np.clip((a - a.mean((0, 1))) * 1.8 + a.mean((0, 1)), 0, 1)
a *= 1 - (smooth(fbm(1024, 1024), .45, .75) * .22)[..., None] * np.array([.6, .75, 1])
g = Image.fromarray((a * 255).astype('uint8')); d = ImageDraw.Draw(g, 'RGBA')
for _ in range(120):
    x, y, t, l = rng.random() * 1024, rng.random() * 1024, rng.uniform(-.5, .5), rng.uniform(8, 80)
    d.line((x, y, x + l, y + l * t), fill=(110, 96, 74, rng.randint(30, 110)), width=1)
g.crop((0, 0, 1024, 384)).save(os.path.join(out, 'top.png'))
print('ok walls')
