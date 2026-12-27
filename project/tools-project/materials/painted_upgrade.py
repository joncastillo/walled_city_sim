"""Add roughness maps and fine relief to the Krea painted surfaces in materials/painted.

The Krea colour picture is kept as it is. Roughness and the added micro relief come from material rules and
procedural fields that do not read the picture, so no gloss or depth is guessed from colour brightness. The picture's
own normal map (derived earlier from the art) stays as the large-scale relief; the micro relief is added to it.
Estimated, no scan. Tileable: all fields wrap. Output: painted-<name>-rough.webp and a rewritten painted-<name>-normal.webp.
The original normal is saved once to .local/scans/painted-normals so the tool can be re-run without stacking relief.

Recipe fields: rough = (base, spread, cells) is a rule value plus a low-frequency variation; damp = (amount, cells)
lowers roughness in wet or polished patches; dry raises it in dusty patches; micro = (kind, strength).
"""
from pathlib import Path
import shutil
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

N = 1024
SRC = pbr.ROOT / 'materials' / 'painted'
KEEP = pbr.SCANS / 'painted-normals'

RECIPES = {
    'barecement': dict(rough=(.9, .06, 7), dry=.25, micro=('pores', 1.2)),
    'grimycream': dict(rough=(.82, .08, 6), dry=.2, micro=('plaster', .8)),
    'hollowblock': dict(rough=(.92, .05, 9), dry=.2, micro=('pores', 1.5)),
    'iron': dict(rough=(.62, .18, 8), rust=.4, micro=('metal', .8)),
    'gate': dict(rough=(.55, .15, 8), rust=.35, micro=('metal', .8)),
    'teal': dict(rough=(.5, .12, 8), rust=.2, micro=('metal', .6)),
    'roof': dict(rough=(.6, .2, 6), rust=.3, micro=('metal', 1.0)),
    'plaster': dict(rough=(.86, .06, 7), dry=.2, micro=('plaster', .8)),
    'stairplaster': dict(rough=(.88, .06, 7), dry=.2, micro=('plaster', 1.0)),
    'oldhall': dict(rough=(.8, .12, 6), damp=(.25, 5), micro=('plaster', .7)),
    'lanefloor': dict(rough=(.8, .08, 6), damp=(.3, 4), micro=('pores', 1.0)),
    'patchwork': dict(rough=(.58, .18, 7), rust=.35, micro=('metal', 1.0)),
    'redtile': dict(rough=(.38, .08, 6), dry=.25, micro=('peel', .5)),
    'pigskin': dict(rough=(.5, .08, 8), micro=('flesh', .6)),
    'porkflesh': dict(rough=(.36, .1, 8), micro=('flesh', .8)),
    'litter': dict(rough=(.78, .12, 8), micro=('plaster', .5)),
    'carton': dict(rough=(.86, .05, 9), micro=('grain', .6)),
    'filmwrap': dict(rough=(.32, .12, 8), micro=('peel', .4)),
    'papersack': dict(rough=(.85, .05, 9), micro=('grain', .7)),
    'sacking': dict(rough=(.9, .05, 9), micro=('grain', .6)),
    'flourfloor': dict(rough=(.85, .08, 6), dry=.4, micro=('pores', .8)),
}


def field(seed, cells, octaves=3):
    return pbr.noise((N, N), (cells, cells), seed, wrap_x=True, octaves=octaves)


def micro_height(kind, strength, seed):
    r = pbr.rng(seed)
    if kind == 'pores':
        pits = np.clip((field(seed, 260, 2) - .7) * 6, 0, 1)
        return (field(seed + 1, 120) - .5) * 1.5 - pits * 2.0
    if kind == 'plaster':
        return (field(seed, 220) - .5) * 1.6 + (field(seed + 1, 50) - .5) * 2.5
    if kind == 'grain':
        return (field(seed, 380, 2) - .5) * 2
    if kind == 'peel':
        return (field(seed, 170, 2) - .5) * 1.4
    if kind == 'flesh':
        return (field(seed, 40, 3) - .5) * 3 + (field(seed + 1, 160, 2) - .5) * .6
    h = (field(seed, 200, 2) - .5) * .8  # metal: orange peel, pits, scratches
    h -= np.clip((field(seed + 2, 140, 2) - .72) * 7, 0, 1) * 1.5
    for _ in range(40):
        x0, y0, ln, a = r.uniform(0, N), r.uniform(0, N), r.uniform(40, 220), r.normal(0, .25)
        pbr.scratch(h, x0, y0, x0 + ln * np.cos(a), y0 + ln * np.sin(a), 1, -r.uniform(.3, .9))
    return h


def run_one(name, recipe, seed):
    base, spread, cells = recipe['rough']
    rough = base + spread * 2 * (field(seed, cells) - .5)
    if 'damp' in recipe:
        amount, dc = recipe['damp']
        rough -= amount * np.clip((field(seed + 5, dc) - .55) * 4, 0, 1)
    if 'dry' in recipe:
        rough += recipe['dry'] * (1 - base) * np.clip((field(seed + 6, 4) - .45) * 3, 0, 1)
    if 'rust' in recipe:
        rust = np.clip((field(seed + 7, 5) - (1 - recipe['rust'])) * 6, 0, 1)
        rough = rough * (1 - rust) + .92 * rust
    rough = np.clip(rough + .03 * (field(seed + 8, 300, 1) - .5), .15, .97).astype(np.float32)
    normal_file = SRC / ('painted-%s-normal.webp' % name)
    KEEP.mkdir(parents=True, exist_ok=True)
    kept = KEEP / normal_file.name
    if not kept.exists():
        shutil.copy(normal_file, kept)
    base_normal = pbr.load_rgb(kept)
    kind, strength = recipe['micro']
    detail = pbr.height_to_normal(gaussian_filter(micro_height(kind, strength, seed + 11), .6, mode='wrap'), .5 * strength, wrap_x=True, wrap_y=True)
    normal = pbr.blend_normals(base_normal, detail)
    return [pbr.save_webp(SRC / ('painted-%s-rough.webp' % name), rough, 'rough', 88),
            pbr.save_webp(normal_file, normal, 'normal', 90)]


def run(names=None):
    out = {}
    for i, (name, recipe) in enumerate(RECIPES.items()):
        if names and name not in names:
            continue
        out[name] = run_one(name, recipe, 100 + i * 13)
    return out


def street():
    """Roughness for the road and paving pictures in materials/street (rules plus procedural fields, not colour)."""
    dest = pbr.ROOT / 'materials' / 'street'
    asphalt = .9 + .05 * 2 * (field(301, 9) - .5)
    asphalt -= .2 * np.clip((field(302, 4) - .55) * 4, 0, 1)  # polished wheel paths and worn patches
    asphalt -= .5 * np.clip((field(303, 40, 2) - .78) * 9, 0, 1)  # oil and wet spots
    paving = .82 + .07 * 2 * (field(311, 7) - .5)
    paving -= .3 * np.clip((field(312, 5) - .58) * 4, 0, 1)  # damp slabs
    paving += .1 * np.clip((field(313, 30, 2) - .7) * 6, 0, 1)  # dust in the joints
    return [pbr.save_webp(dest / 'asphalt-rough.webp', np.clip(asphalt, .2, .97), 'rough', 88),
            pbr.save_webp(dest / 'paving-rough.webp', np.clip(paving, .2, .97), 'rough', 88)]
