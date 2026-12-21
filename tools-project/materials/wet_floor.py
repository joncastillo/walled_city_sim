"""Butcher floor: Poly Haven Concrete Floor Worn 001 (CC0, 3 m span, 1k maps) made dark, wet and stained.

Scanned: colour, normal and roughness base. Estimated: standing water (low roughness, flattened normal because water fills
the relief), blood and grease stains, soot darkening. Reference: Greg Girard's barbecue meat factory and carcass
photographs in public/references. Everything wraps. 1024 px for 3 m.
"""
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

N = 1024
SRC = pbr.ROOT / 'public/surfaces/concrete_floor_worn_001'


def field(seed, cells, octaves=3):
    return pbr.noise((N, N), (cells, cells), seed, wrap_x=True, octaves=octaves)


def butcher_floor(out):
    colour = pbr.resample(pbr.load_rgb(SRC / 'Diffuse.jpg'), (N, N))
    rough = pbr.resample(pbr.load_gray(SRC / 'Rough.jpg'), (N, N))
    normal = pbr.resample(pbr.load_rgb(SRC / 'nor_gl.jpg'), (N, N))
    # Water collects in low areas; use independent low-frequency fields so pools are broad and uneven.
    pool = np.clip((field(3, 5) * .7 + field(4, 12) * .3 - .55) * 7, 0, 1)
    film = np.clip((field(5, 6) - .4) * 3, 0, 1)
    blood = np.clip((field(6, 4) - .6) * 5, 0, 1) * np.clip(pool * 1.2 + film * .4, 0, 1)
    soot = .55 + .25 * field(7, 9)
    grease = np.clip((field(8, 15) - .62) * 6, 0, 1)
    colour = colour * soot[..., None] * np.array([.8, .76, .72], np.float32)
    colour = colour * (1 - .55 * grease[..., None])
    stain = np.array([.18, .035, .03], np.float32)
    colour = colour * (1 - .75 * blood[..., None]) + stain * .75 * blood[..., None]
    wet = np.clip(pool + .45 * film, 0, 1)
    colour = colour * (1 - .35 * wet[..., None])  # wet surfaces read darker
    rough = rough * .9 * (1 - wet) + (.06 + .08 * field(9, 90, 2)) * wet
    rough = np.clip(rough + .1 * grease, .05, .95).astype(np.float32)
    flat = np.array([.5, .5, 1], np.float32)
    k = (pool * .9)[..., None]
    normal = normal * (1 - k) + flat * k
    ripple = pbr.height_to_normal(gaussian_filter((field(10, 70, 2) - .5) * 1.5, .8, mode='wrap'), .2, wrap_x=True, wrap_y=True)
    normal = pbr.blend_normals(normal, flat * (1 - k) + ripple * k)
    b = str(out / 'prop-butcher-floor')
    return [pbr.save_webp(b + '-color.webp', colour, 'color', 88), pbr.save_webp(b + '-normal.webp', normal, 'normal', 90), pbr.save_webp(b + '-rough.webp', rough, 'rough', 88)]
