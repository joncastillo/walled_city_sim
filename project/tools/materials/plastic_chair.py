"""Moulded polypropylene chair resin: one shared 512 px tile, 0.3 m across, tinted per chair in the game.

Colour is near white mottling (dirt and fading) so the chair colour comes from the material tint.
Estimated, no scan: orange-peel mould texture, hairline scratches, scuffs where bodies and shoes rub.
Heights are authored; roughness comes from the layers (mould surface, scuffed and dirty plastic).
"""
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

N = 512


def run(out):
    r = pbr.rng(77)
    peel = pbr.noise((N, N), (64, 64), 1, wrap_x=True, octaves=3)
    relief = (peel - .5) * .7
    scr = np.zeros((N, N), np.float32)
    for _ in range(40):
        x0, y0, ln, a = r.uniform(0, N), r.uniform(0, N), r.uniform(15, 80), r.uniform(0, 6.28)
        pbr.scratch(scr, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), .7, 1)
        pbr.scratch(relief, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), .7, -.25)
    scr = np.clip(scr, 0, 1)
    scuff = np.clip((pbr.noise((N, N), (5, 5), 3, wrap_x=True) - .62) * 4, 0, 1)
    dirt = np.clip((pbr.noise((N, N), (4, 4), 5, wrap_x=True) - .35) * 1.6, 0, 1)
    mottle = .96 + .04 * pbr.noise((N, N), (8, 8), 7, wrap_x=True)
    colour = np.clip(mottle * (1 - .1 * dirt) + .08 * scr + .04 * scuff, 0, 1)
    colour = np.repeat(colour[..., None], 3, -1) * np.array([1, .97, .92], np.float32)
    rough = np.clip(.48 + .22 * scuff + .15 * dirt + .12 * scr + .06 * (peel - .5), .3, .9).astype(np.float32)
    normal = pbr.height_to_normal(gaussian_filter(relief, .5, mode='wrap'), .8, wrap_x=True, wrap_y=True)
    base = str(out / 'prop-plastic-chair')
    return [pbr.save_webp(base + '-color.webp', colour, 'color', 86), pbr.save_webp(base + '-normal.webp', normal, 'normal', 90), pbr.save_webp(base + '-rough.webp', rough, 'rough', 88)]
