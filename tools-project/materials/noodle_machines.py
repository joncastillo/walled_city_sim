"""Noodle factory machines and bench: sand-cast iron, brushed steel and a floury plank bench.

Estimated, no scan. Each is a tileable 512 px map set (0.6 m) shared by every machine.
Cast iron: sand-cast pebbling and pits in the height map, dark enamel with chips down to rust.
Steel: brushed streaks along u, fine scratches, polished wear. Bench: long grain along u, plank seams, knife cuts.
Flour drifts sit on all three: dust fills relief (normal softened) and raises roughness. Metalness is set in game.
"""
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

N = 512


def rgb(code):
    return np.array([int(code[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def drifts(seed, amount):
    big = pbr.noise((N, N), (4, 4), seed, wrap_x=True, octaves=3)
    return np.clip((big - (1 - amount)) * 5, 0, 1) ** 1.2 * (.75 + .25 * pbr.noise((N, N), (40, 40), seed + 1, wrap_x=True, octaves=2))


def finish(name, out, colour, rough, height, dust, strength):
    powder = rgb('#d6c9a8')
    colour = colour * (1 - .85 * dust[..., None]) + powder * .85 * dust[..., None]
    rough = np.clip(rough * (1 - dust) + .93 * dust, .2, .97).astype(np.float32)
    n = pbr.height_to_normal(gaussian_filter(height * (1 - .7 * dust), .6, mode='wrap'), strength, wrap_x=True, wrap_y=True)
    b = str(out / name)
    return [pbr.save_webp(b + '-color.webp', np.clip(colour, 0, 1), 'color', 86), pbr.save_webp(b + '-normal.webp', n, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]


def cast(out):
    sand = pbr.noise((N, N), (150, 150), 1, wrap_x=True, octaves=2)
    pits = np.clip((pbr.noise((N, N), (90, 90), 2, wrap_x=True, octaves=1) - .8) * 8, 0, 1)
    height = sand * 1.2 - pits * 2 + (pbr.noise((N, N), (8, 8), 3, wrap_x=True) - .5) * 3
    chips = np.clip((pbr.noise((N, N), (22, 22), 4, wrap_x=True, octaves=3) - .72) * 9, 0, 1)
    chips *= np.clip(pbr.noise((N, N), (5, 5), 5, wrap_x=True) * 2 - .5, 0, 1)
    height -= chips * 1.5
    tone = .9 + .2 * pbr.noise((N, N), (12, 12), 6, wrap_x=True)
    colour = rgb('#4a463e') * tone[..., None]
    colour = colour * (1 - chips[..., None]) + rgb('#5c3f2c') * chips[..., None]
    rough = .52 + .2 * sand + .25 * chips + .1 * pits
    return finish('prop-noodle-cast', out, colour, rough, height, drifts(11, .28), 1.1)


def steel(out):
    r = pbr.rng(29)
    brush = pbr.noise((N, N), (N, 6), 1, wrap_x=True, octaves=2) - .5
    height = brush * .8
    for _ in range(40):
        y0 = r.uniform(0, N)
        x0 = r.uniform(0, N)
        ln = r.uniform(40, 220)
        a = r.normal(0, .12)
        pbr.scratch(height, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), 1, -r.uniform(.3, .8))
    wear = np.clip((pbr.noise((N, N), (6, 6), 2, wrap_x=True) - .45) * 3, 0, 1)
    tone = .74 + .16 * brush + .1 * wear
    colour = np.repeat(tone[..., None], 3, -1) * np.array([.98, 1, .97], np.float32)
    rough = .34 + .2 * (1 - wear) + .15 * np.abs(brush)
    return finish('prop-noodle-steel', out, colour, rough, height, drifts(21, .2), .6)


def bench(out):
    r = pbr.rng(621)
    grain = pbr.noise((N, N), (N // 2, 5), 3, wrap_x=True, octaves=3)
    rings = np.sin((pbr.noise((N, N), (3, 3), 4, wrap_x=True) * 22 + grain * 2) * np.pi)
    height = grain * .8 + rings * .25
    yy = np.mgrid[0:N, 0:N][0]
    for seam in (0, N // 2):  # two planks across the tile
        height -= 2.2 * np.exp(-((yy - seam - .5) / 1.8) ** 2)
    for _ in range(36):  # knife cuts and chops
        x0, y0, ln, a = r.uniform(0, N), r.uniform(0, N), r.uniform(20, 120), r.uniform(0, 6.28)
        pbr.scratch(height, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), 1.1, -r.uniform(.4, 1.2))
    tone = .88 + .22 * grain + .08 * rings
    colour = rgb('#7a6248') * tone[..., None]
    colour = colour * (1 - .35 * (height < -1.5)[..., None])
    rough = .7 + .12 * grain
    return finish('prop-noodle-bench', out, colour, rough, height, drifts(31, .5), .9)


def run(out):
    return [cast(out), steel(out), bench(out)]
