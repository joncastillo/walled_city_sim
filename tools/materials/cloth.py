"""Cotton cloth weave for beds and quilts: a plain weave tile, 0.06 m at 256 px, normal and roughness only.

Estimated, no scan. 64 threads across the tile, each thread a rounded dome, with slubs and lint. The colour stays with
the printed pattern in game; this adds relief and a dull cloth roughness. Tileable in both axes.
"""
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

N = 256


def weave(out):
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N * 64
    ix, iy = np.floor(xx), np.floor(yy)
    over = (ix + iy) % 2
    fx, fy = xx - ix, yy - iy
    round_x, round_y = np.sin(np.pi * fx) ** .6, np.sin(np.pi * fy) ** .6
    height = np.where(over == 1, round_x * (.7 + .3 * round_y), round_y * (.7 + .3 * round_x)).astype(np.float32)
    slub = pbr.noise((N, N), (80, 80), 2, wrap_x=True, octaves=2)
    height = height * 2.2 + .5 * slub
    n = pbr.height_to_normal(gaussian_filter(height, .5, mode='wrap'), .9, wrap_x=True, wrap_y=True)
    rough = np.clip(.93 + .05 * slub - .04 * height / 3, .8, .98).astype(np.float32)
    b = str(out / 'prop-cotton-weave')
    return [pbr.save_webp(b + '-normal.webp', n, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]
