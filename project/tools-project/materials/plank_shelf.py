"""Plank shelf boards: three board strips from the Weathered Brown Planks scan plus local wear.

Strip layout (2048 x 256 px, 800 px per metre, grain along the long side):
  rows 0-168    top face, row = metres from the wall x 800 (shelf depth up to 0.21 m)
  rows 184-205  front edge, 26 mm of sawn board
Scan scale: 2048 px = 1.8 m (Poly Haven). Detail from the scan: colour, normal,
roughness and displacement. Estimated here: dirt, polish, tin rings, dents, gouges, chips.
"""
import numpy as np
from scipy.ndimage import gaussian_filter
import pbr

W, H, PPM = 2048, 256, 800
TOP, EDGE0, EDGE1 = 168, 184, 206
SCAN = pbr.SCANS / 'weathered_brown_planks'
SCAN_PPM = 2048 / 1.8

VARIANTS = {
    'v1': dict(seed=11, tint='#d8c3a5', planks=(2, 7), front_narrow=True, rings=7, dents=34, gouges=14, dirt=.45, polish=.8, joint=1024),
    'v2': dict(seed=23, tint='#c0a98c', planks=(9, 4), front_narrow=False, rings=13, dents=52, gouges=22, dirt=.75, polish=.5, joint=1210),
    'v3': dict(seed=37, tint='#cdb595', planks=(5, 11), front_narrow=True, rings=4, dents=26, gouges=9, dirt=.3, polish=1.0, joint=880),
}


def hex_rgb(code):
    return np.array([int(code[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def plank_rows(disp):
    """Find the 13 gaps between planks from the scan displacement (darkest rows)."""
    profile = gaussian_filter(disp.mean(1), 2)
    period, n = disp.shape[0] / 13, disp.shape[0]
    # The scan is a regular 13-plank grid. Fit the offset on the deepest gap, then refine each one.
    start = int(np.argmin(profile)) % int(round(period))
    gaps = []
    for k in range(13):
        c = int(round(start + k * period))
        idx = np.arange(c - 6, c + 7)
        gaps.append(int(idx[np.argmin(profile[idx % n])]))
    return gaps


def band(scan, lo, hi, u0):
    """Cut rows lo..hi from the scan, cycling horizontally from u0, at true scale."""
    n = scan.shape[0]
    idx = np.arange(lo, hi) % n
    cols = (np.arange(int(W * SCAN_PPM / PPM)) + u0) % scan.shape[1]
    cut = scan[idx][:, cols]
    return pbr.resample(cut, (W, int(round((hi - lo) * PPM / SCAN_PPM))))


def build(p):
    r = pbr.rng(p['seed'])
    diff = pbr.load_rgb(SCAN / 'diff_2k.jpg')
    rough = pbr.load_gray(SCAN / 'rough_2k.jpg')
    nor = pbr.load_rgb(SCAN / 'nor_gl_2k.jpg')
    disp = np.asarray(__import__('PIL.Image', fromlist=['Image']).open(SCAN / 'disp.png').convert('L'), np.float32) / 255
    gaps = plank_rows(disp)

    def plank(k, u0):
        a = gaps[k % 13] + 3
        b = (gaps[k % 13 + 1] if k % 13 < 12 else gaps[0] + 2048) - 3
        return [band(m, a, b, u0) for m in (diff, nor, rough[..., None], disp[..., None])]

    # Two planks side by side make the 0.21 m board. One is the full plank (0.13 m), one a narrow offcut.
    a_idx, b_idx = p['planks']
    wide, narrow = plank(a_idx, int(r.integers(0, 2048))), plank(b_idx, int(r.integers(0, 2048)))
    full = int(.002 * PPM)
    rows_narrow = TOP - wide[0].shape[0] - full
    chans = []
    for c in range(4):
        w_, n_ = wide[c], narrow[c][:rows_narrow]
        if p['front_narrow']:
            parts = [w_, np.full((full,) + w_.shape[1:], .04 if c != 1 else .5, np.float32), n_]
        else:
            parts = [n_, np.full((full,) + w_.shape[1:], .04 if c != 1 else .5, np.float32), w_]
        chans.append(np.concatenate(parts, 0)[:TOP])
    top_c, top_n, top_r, top_h = chans
    # Front edge: a slice through the middle of the wide plank, a little paler and cleaner.
    edge = [band(m, gaps[a_idx % 13] + 60, gaps[a_idx % 13] + 60 + 34, int(r.integers(0, 2048))) for m in (diff, nor, rough[..., None], disp[..., None])]
    edge = [e[:EDGE1 - EDGE0] for e in edge]

    color = np.zeros((H, W, 3), np.float32)
    normal = np.tile(np.array([.5, .5, 1], np.float32), (H, W, 1))
    rgh = np.full((H, W), .8, np.float32)
    height = np.zeros((H, W), np.float32)
    color[:TOP], normal[:TOP], rgh[:TOP], height[:TOP] = top_c, top_n, top_r[..., 0], top_h[..., 0]
    color[EDGE0:EDGE1] = np.clip(edge[0] * 1.12 + .02, 0, 1)
    normal[EDGE0:EDGE1], rgh[EDGE0:EDGE1], height[EDGE0:EDGE1] = edge[1], edge[2][..., 0], edge[3][..., 0]
    # Fill unused rows by repeating the nearest used row so mipmaps do not bleed pure black.
    for a, b, src in ((TOP, EDGE0, TOP - 1), (EDGE1, H, EDGE1 - 1)):
        color[a:b] = gaussian_filter(color[src], (60, 0), mode='wrap')[None]
        rgh[a:b] = gaussian_filter(rgh[src], 60, mode='wrap')[None]
    scan_normal = normal.copy()

    # Local relief in px of the strip (1 px = 1.25 mm): added to the scan normal.
    relief = np.zeros((H, W), np.float32)
    colour_mult = np.ones((H, W, 3), np.float32)
    rough_add = np.zeros((H, W), np.float32)
    rows_ = np.arange(H, dtype=np.float32)[:, None] * np.ones((1, W), np.float32)
    in_top, in_edge = rows_ < TOP, (rows_ >= EDGE0) & (rows_ < EDGE1)
    to_front = np.clip((TOP - rows_) / (.03 * PPM), 0, 1)  # 0 at the front edge, 1 at 30 mm back
    to_back = np.clip(rows_ / (.04 * PPM), 0, 1)           # 0 at the wall
    lowf = pbr.noise((H, W), (3, 14), p['seed'] + 1, wrap_x=True, octaves=4)
    fine = pbr.noise((H, W), (24, 120), p['seed'] + 2, wrap_x=True, octaves=3)

    # Dirt gathers at the wall and in the grain; hands keep the front edge clean and polished.
    dirt = p['dirt'] * (.35 + .65 * (1 - to_back) ** .7) * (.4 + .9 * lowf) * (.8 + .4 * fine) * in_top
    dirt = np.clip(dirt, 0, .85)
    soot = hex_rgb('#3a2b1f')
    colour_mult = colour_mult * (1 - dirt[..., None]) + soot * dirt[..., None] * 1.0
    polish = p['polish'] * (1 - to_front) ** 1.5 * (.5 + .7 * lowf) * in_top
    colour_mult *= (1 + .28 * polish)[..., None]
    rough_add += .16 * dirt - .30 * polish
    rough_add[in_edge] -= .12

    # Rings left by tins and flat cans: damp and rust, mostly where stock sits.
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rust = hex_rgb('#6a3a20')
    for _ in range(p['rings']):
        cx, cy = r.uniform(70, W - 70), r.uniform(.45, .62) * TOP * 1 + r.uniform(-8, 8)
        rad = r.choice([.037, .042]) * PPM + r.uniform(-1, 1)
        d = np.hypot(xx - cx, yy - cy)
        ring = np.exp(-((d - rad) / 1.5) ** 2) * (.5 + .5 * r.random()) * (.35 + .65 * fine)
        inside = (d < rad - 2) * .08
        colour_mult = colour_mult * (1 - .5 * ring[..., None]) + rust * (ring[..., None] * .45)
        colour_mult *= (1 - inside)[..., None]
        rough_add += .12 * ring + .05 * inside
        relief += .22 * ring

    # Dents from dropped tins and tools. Their lips rise slightly. Colour is untouched except where the grain breaks.
    for _ in range(p['dents']):
        edge_hit = r.random() < .25
        cx = r.uniform(10, W - 10)
        cy = r.uniform(EDGE0 + 3, EDGE1 - 3) if edge_hit else r.uniform(6, TOP - 6)
        ry = r.uniform(1.4, 4.5)
        rx = ry * r.uniform(.8, 2.4)
        pbr.stamp(relief, cy, cx, ry, rx, -r.uniform(.35, 1.2), angle=r.normal(0, .25))
        pbr.stamp(relief, cy, cx, ry * 1.7, rx * 1.7, r.uniform(.05, .12), angle=0, profile=1.5)
        pbr.stamp(rough_add, cy, cx, ry, rx, .12)
        if edge_hit:
            pbr.stamp(colour_mult[..., 0], cy, cx, ry, rx, .2)
            pbr.stamp(colour_mult[..., 1], cy, cx, ry, rx, .14)

    # Gouges and knife cuts expose paler wood. Mostly along the grain.
    bare = hex_rgb('#c9a070')
    scr = np.zeros((H, W), np.float32)
    for _ in range(p['gouges']):
        x0, y0 = r.uniform(0, W - 130), r.uniform(4, TOP - 4)
        ln = r.uniform(18, 130)
        ang = r.normal(0, .06) if r.random() < .75 else r.uniform(-1, 1)
        pbr.scratch(relief, x0, y0, x0 + ln * np.cos(ang), y0 + ln * np.sin(ang), .7, -r.uniform(.25, .6))
        pbr.scratch(scr, x0, y0, x0 + ln * np.cos(ang), y0 + ln * np.sin(ang), .8, 1)
    scr = np.clip(scr, 0, 1)
    colour_mult = colour_mult * (1 - .5 * scr[..., None]) + (bare / np.maximum(.35, np.mean(color, 2)[..., None] + .15)) * .5 * scr[..., None]
    rough_add += .1 * scr

    # Butt joint where two boards meet: a dark gap with a stepped face.
    j = p['joint']
    gap = np.exp(-((xx - j) / 1.1) ** 2) * in_top
    colour_mult *= (1 - .6 * gap)[..., None]
    relief += -.9 * gap
    pbr.stamp(relief, TOP / 2, j + 3, TOP, 3, .25, profile=2)

    final_color = np.clip(color * colour_mult * hex_rgb(p['tint']), 0, 1)
    final_rough = np.clip(rgh * .85 + .12 + rough_add, .28, .95)
    # Combine: scan slope plus local wear slope. Strength 0.9 px relief matches mm-scale dents.
    wear_n = pbr.height_to_normal(gaussian_filter(relief, .5), .9)
    final_normal = pbr.blend_normals(scan_normal, wear_n)
    return final_color, final_normal, final_rough


def run(out):
    sizes = {}
    for name, p in VARIANTS.items():
        c, n, g = build(p)
        base = out / ('prop-plank-shelf-' + name)
        sizes[name] = [pbr.save_webp(str(base) + '-color.webp', c, 'color', 84),
                       pbr.save_webp(str(base) + '-normal.webp', n, 'normal', 90),
                       pbr.save_webp(str(base) + '-rough.webp', g, 'rough', 88)]
    return sizes
