"""Noodle factory props: paper flour sack, jute sack and the flour-dusted floor.

Flour sack paper (estimated, no scan): kraft fibre relief, long creases, flour dust that raises roughness. Tile 0.9 m.
Jute weave (estimated): plain weave built from thread cross-sections, slubs and uneven thread tone. Tile 0.25 m.
Flour floor: Poly Haven Concrete Floor Worn 001 (CC0, 3 m span, 1k maps from public/surfaces) with flour drifts
added. Dust fills pores, so the scan slope is softened under flour and roughness rises there.
"""
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

N = 512


def rgb(code):
    return np.array([int(code[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def flour_bag(out):
    r = pbr.rng(5)
    fibre = pbr.noise((N, N), (140, 20), 1, wrap_x=True, octaves=3)  # long fibres run along u
    relief = (fibre - .5) * .5
    relief += (pbr.noise((N, N), (6, 6), 11, wrap_x=True, octaves=4) - .5) * 5  # soft crumpling
    for _ in range(26):  # creases and folds
        x0, y0, ln, a = r.uniform(0, N), r.uniform(0, N), r.uniform(60, 260), r.uniform(0, 6.28)
        pbr.scratch(relief, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), 1.2, -r.uniform(.8, 1.8))
    dust = np.clip((pbr.noise((N, N), (5, 5), 3, wrap_x=True) - .5) * 3, 0, 1)
    stain = np.clip((pbr.noise((N, N), (3, 3), 9, wrap_x=True) - .62) * 4, 0, 1)
    tone = .94 + .06 * pbr.noise((N, N), (10, 10), 4, wrap_x=True)
    colour = (tone[..., None] * rgb('#c9aa7c')) * (1 - .35 * stain[..., None]) + rgb('#4a3a28') * .35 * stain[..., None] * 0
    colour = colour * (1 - .5 * dust[..., None]) + rgb('#efe6d4') * .5 * dust[..., None]
    colour = colour * (1 - .3 * stain[..., None]) + rgb('#a88c64') * .3 * stain[..., None]
    rough = np.clip(.84 + .1 * dust + .04 * (fibre - .5) - .05 * stain, .6, .97).astype(np.float32)
    n = pbr.height_to_normal(gaussian_filter(relief, .6, mode='wrap'), .9, wrap_x=True, wrap_y=True)
    b = str(out / 'prop-flour-bag')
    return [pbr.save_webp(b + '-color.webp', colour, 'color', 86), pbr.save_webp(b + '-normal.webp', n, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]


def jute_sack(out):
    r = pbr.rng(8)
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N * 40  # 40 threads across 0.25 m
    ix, iy = np.floor(xx), np.floor(yy)
    over = (ix + iy) % 2  # warp over weft on alternate cells
    fx, fy = xx - ix, yy - iy
    round_x = np.sin(np.pi * fx) ** .6  # thread running along y has a round section across x
    round_y = np.sin(np.pi * fy) ** .6
    warp_tone, weft_tone = r.random(40), r.random(40)
    tone = np.where(over == 1, warp_tone[ix.astype(int) % 40], weft_tone[iy.astype(int) % 40])
    height = np.where(over == 1, round_x * (.65 + .35 * round_y), round_y * (.65 + .35 * round_x)).astype(np.float32)
    slub = pbr.noise((N, N), (60, 60), 2, wrap_x=True, octaves=2)
    height = height * 3 + .6 * slub
    n = pbr.height_to_normal(gaussian_filter(height, .5, mode='wrap'), 1.0, wrap_x=True, wrap_y=True)
    colour = rgb('#b9a77e') * (.84 + .3 * tone)[..., None] * (.92 + .16 * slub)[..., None]
    rough = np.clip(.88 + .08 * slub - .05 * tone, .75, .97).astype(np.float32)
    b = str(out / 'prop-jute-sack')
    return [pbr.save_webp(b + '-color.webp', np.clip(colour, 0, 1), 'color', 86), pbr.save_webp(b + '-normal.webp', n, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]


def flour_floor(out):
    s = pbr.ROOT / 'public/surfaces/concrete_floor_worn_001'
    colour, nor, rgh = pbr.load_rgb(s / 'Diffuse.jpg'), pbr.load_rgb(s / 'nor_gl.jpg'), pbr.load_gray(s / 'Rough.jpg')
    n = colour.shape[0]
    r = pbr.rng(21)
    drift = pbr.noise((n, n), (6, 6), 3, wrap_x=True, octaves=4)
    dust = np.clip((drift - .5) * 3.0, 0, 1)
    for _ in range(8):  # sacks dragged, feet crossing: streaks of cleared floor
        x0, y0, ln, a = r.uniform(0, n), r.uniform(0, n), r.uniform(120, 420), r.uniform(0, 6.28)
        clear = np.zeros((n, n), np.float32)
        pbr.scratch(clear, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), r.uniform(3, 7), 1)
        dust = np.clip(dust - .5 * np.clip(clear, 0, 1), 0, 1)
    dust = gaussian_filter(dust, 1.0, mode='wrap')
    flour = rgb('#ece6d8')
    out_c = colour * (1 - .85 * dust[..., None]) + flour * .85 * dust[..., None]
    out_r = np.clip(rgh * (1 - dust) + .95 * dust, .3, .98)
    soft = nor * (1 - .6 * dust[..., None]) + np.array([.5, .5, 1], np.float32) * .6 * dust[..., None]
    b = str(out / 'prop-flour-floor')
    return [pbr.save_webp(b + '-color.webp', np.clip(out_c, 0, 1), 'color', 86), pbr.save_webp(b + '-normal.webp', soft, 'normal', 90), pbr.save_webp(b + '-rough.webp', out_r.astype(np.float32), 'rough', 88)]


def rice(out):
    """Heap of polished rice, 0.31 m tile at 512 px: each grain is a 6 x 2 mm dome, overlap by max, wrapped at the edges."""
    r = pbr.rng(12)
    height = np.zeros((N, N), np.float32)
    tone = np.zeros((N, N), np.float32)
    ar = np.arange(-9, 10)
    for _ in range(15000):
        cx, cy, a = r.uniform(0, N), r.uniform(0, N), r.uniform(0, 3.1416)
        ix, iy = (int(cx) + ar) % N, (int(cy) + ar) % N
        dx, dy = (int(cx) + ar - cx)[None, :], (int(cy) + ar - cy)[:, None]
        u, v = (dx * np.cos(a) + dy * np.sin(a)) / 4.8, (-dx * np.sin(a) + dy * np.cos(a)) / 1.7
        dome = np.clip(1 - u * u - v * v, 0, 1) ** .5 * r.uniform(.8, 1.3)
        sub = np.ix_(iy, ix)
        new = dome > height[sub]
        height[sub] = np.where(new, dome, height[sub])
        tone[sub] = np.where(new, r.uniform(.8, 1.0), tone[sub])
    gaps = (height < .15).astype(np.float32)
    colour = np.repeat((.9 * tone + .04)[..., None], 3, -1) * np.array([1, .97, .88], np.float32)
    colour = colour * (1 - .5 * gaps[..., None])
    rough = np.clip(.5 + .3 * gaps + .1 * (1 - tone), .35, .9).astype(np.float32)
    n = pbr.height_to_normal(gaussian_filter(height * 3, .5, mode='wrap'), .8, wrap_x=True, wrap_y=True)
    b = str(out / 'prop-rice-heap')
    return [pbr.save_webp(b + '-color.webp', np.clip(colour, 0, 1), 'color', 86), pbr.save_webp(b + '-normal.webp', n, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]


def fridge_enamel(out):
    """Enamelled steel of the drinks cooler, 0.8 m tile at 512 px. Estimated: glossy enamel with orange peel, chips down
    to rust, vertical grime streaks, scuffs. Colour is near-white; the game tints it."""
    r = pbr.rng(44)
    peel = pbr.noise((N, N), (150, 150), 1, wrap_x=True, octaves=2) - .5
    height = peel * .35
    chips = np.zeros((N, N), np.float32)
    for _ in range(60):
        cy, cx = r.uniform(0, N), r.uniform(0, N)
        rad = r.uniform(2, 9)
        pbr.stamp(chips, cy, cx, rad, rad * r.uniform(.6, 1.4), 1.0, r.uniform(0, 3.14))
    chips = np.clip(chips * 2, 0, 1)
    height -= chips * 1.2
    for _ in range(14):  # scuffs and scratches
        x0, y0, ln, a = r.uniform(0, N), r.uniform(0, N), r.uniform(30, 130), r.uniform(0, 6.28)
        pbr.scratch(height, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), 1, -r.uniform(.3, .8))
    streak = np.clip((pbr.noise((N, N), (3, 60), 2, wrap_x=True, octaves=2) - .5) * 3, 0, 1)
    grime = np.clip(streak * pbr.noise((N, N), (4, 4), 3, wrap_x=True) * 1.6, 0, 1)
    tone = .93 + .05 * pbr.noise((N, N), (10, 10), 5, wrap_x=True)
    colour = np.repeat(tone[..., None], 3, -1) * np.array([1, .99, .95], np.float32)
    colour = colour * (1 - .3 * grime[..., None]) + np.array([.42, .34, .24], np.float32) * .3 * grime[..., None]
    colour = colour * (1 - chips[..., None]) + np.array([.36, .2, .12], np.float32) * chips[..., None]
    rough = np.clip(.28 + .3 * grime + .1 * np.abs(peel) + .5 * chips, .2, .9).astype(np.float32)
    n = pbr.height_to_normal(gaussian_filter(height, .5, mode='wrap'), 1.0, wrap_x=True, wrap_y=True)
    b = str(out / 'prop-fridge-enamel')
    return [pbr.save_webp(b + '-color.webp', np.clip(colour, 0, 1), 'color', 86), pbr.save_webp(b + '-normal.webp', n, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]
