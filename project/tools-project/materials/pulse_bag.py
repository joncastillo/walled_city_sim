"""Bag of mung beans: bean filling maps (512 x 768, same UV as the bag face) and a clear film wrinkle tile.

Estimated, no scan. Each bean is a dome in the height map (beans overlap by max, not sum), so relief comes from the
bean shapes. Colour is neutral value variation tinted in the game by the shop palette. Roughness: wet-looking bean skin
is smooth, gaps between beans are dull. The film is transparent, so only its glints use the normal map.
"""
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

W, H = 512, 768


def beans(out):
    r = pbr.rng(981)
    height = np.zeros((H, W), np.float32)
    tone = np.zeros((H, W), np.float32)
    hilum = np.zeros((H, W), np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for j in range(-1, 62):
        for i in range(-1, 35):
            cx, cy = i * 15 + 7 * (j % 2) + 4 * r.random(), j * 13 + 4 * r.random()
            a = r.uniform(0, np.pi)
            x0, x1, y0, y1 = int(max(0, cx - 12)), int(min(W, cx + 13)), int(max(0, cy - 12)), int(min(H, cy + 13))
            if x0 >= x1 or y0 >= y1:
                continue
            dx, dy = xx[y0:y1, x0:x1] - cx, yy[y0:y1, x0:x1] - cy
            u, v = (dx * np.cos(a) + dy * np.sin(a)) / 8.8, (-dx * np.sin(a) + dy * np.cos(a)) / 6.7
            d = u * u + v * v
            dome = np.clip(1 - d, 0, 1) ** .6 * 3.5 * r.uniform(.8, 1.2)
            new = dome > height[y0:y1, x0:x1]
            height[y0:y1, x0:x1] = np.where(new, dome, height[y0:y1, x0:x1])
            tone[y0:y1, x0:x1] = np.where(new, r.uniform(.72, 1.1) - .12 * d, tone[y0:y1, x0:x1])
            if r.random() < .38:
                mark = (np.abs(u) < .35) & (np.abs(v + .3) < .12) & new
                hilum[y0:y1, x0:x1] = np.maximum(hilum[y0:y1, x0:x1], mark.astype(np.float32))
    gaps = (height < .25).astype(np.float32)
    colour = np.repeat((np.clip(tone, 0, 1) * .85)[..., None], 3, -1) * np.array([1, 1, .9], np.float32)
    colour = colour * (1 - hilum[..., None] * .8) + np.array([.94, .91, .68], np.float32) * hilum[..., None] * .8
    colour = colour * (1 - gaps[..., None]) + np.array([.12, .13, .07], np.float32) * gaps[..., None]
    rough = np.clip(.42 + .35 * gaps + .1 * hilum, .3, .9).astype(np.float32)
    n = pbr.height_to_normal(gaussian_filter(height, .6), .7)
    b = str(out / 'prop-pulse-bag')
    sizes = [pbr.save_webp(b + '-color.webp', colour, 'color', 86), pbr.save_webp(b + '-normal.webp', n, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]
    # Film: soft wrinkles, tileable, 256 px.
    film = np.zeros((256, 256), np.float32)
    for k in range(5):
        film += (pbr.noise((256, 256), (3 + 2 * k, 5 + 3 * k), 40 + k, wrap_x=True, octaves=2) - .5) * (1.5 / (k + 1))
    fn = pbr.height_to_normal(gaussian_filter(film, 1.0, mode='wrap'), 1.5, wrap_x=True, wrap_y=True)
    f = str(out / 'prop-pulse-film')
    sizes += [pbr.save_webp(f + '-color.webp', np.ones((256, 256), np.float32), 'color', 80), pbr.save_webp(f + '-normal.webp', fn, 'normal', 90), pbr.save_webp(f + '-rough.webp', np.full((256, 256), .12, np.float32), 'rough', 80)]
    return sizes
