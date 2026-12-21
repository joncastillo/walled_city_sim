"""The toddler's head, made from nothing but this file: a latitude and longitude grid of my own, pushed onto a
signed-distance sculpt of soft forms fitted by eye to the photograph. No stock head mesh, texture or shape is used.
Coordinates are metres in the figure's space: feet at 0, +Z up, +Y the way the face looks."""
import math

import numpy as np

CENTRE = np.array([0, -.008, .872])
EYE = np.array([.0268, .0400, .862])
BALL = .0118          # eyeball radius
LID = BALL + .0017    # outer radius of the lids
MOUTH = .8185


def smooth_min(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def cut(a, b, k):
    return -smooth_min(-a, b, k)


def ellipsoid(p, centre, radii):
    q = (p - np.array(centre)) / np.array(radii)
    r = np.linalg.norm(p - np.array(centre), axis=1) / 1.0
    k0 = np.linalg.norm(q, axis=1)
    k1 = np.linalg.norm(q / np.array(radii), axis=1)
    return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), r - min(radii))


def capsule(p, a, b, ra, rb):
    a, b = np.array(a), np.array(b)
    t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1) - (ra + (rb - ra) * t)


def field(points):
    """Distance to the skin. Both sides share every stroke by mirroring x."""
    p = points.copy()
    p[:, 0] = np.abs(p[:, 0])
    # Cranium: a large round skull and high full forehead.
    d = ellipsoid(p, (0, -.012, .889), (.0785, .0770, .0800))
    d = smooth_min(d, ellipsoid(p, (0, -.024, .877), (.074, .073, .072)), .02)
    # Face mass, broad soft jaw, very full low cheeks and a small round chin.
    d = smooth_min(d, ellipsoid(p, (0, .001, .840), (.0595, .053, .052)), .022)
    d = smooth_min(d, ellipsoid(p, (.0308, .0235, .8350), (.0268, .0292, .0260)), .022)
    d = smooth_min(d, ellipsoid(p, (0, .0365, .8035), (.0215, .0182, .0158)), .016)
    # Short thick neck.
    d = smooth_min(d, capsule(p, (0, -.014, .840), (0, -.028, .735), .039, .041), .010)
    # Shallow wide eye sockets, then the lids wrapped over the eyeballs.
    d = cut(d, ellipsoid(p, (.0280, .0648, .8628), (.0185, .0150, .0130)), .011)
    d = smooth_min(d, np.linalg.norm(p - EYE, axis=1) - LID, .0045)
    # Heavy upper lid fold and a soft pad under the eye.
    d = smooth_min(d, capsule(p, (.0145, .0520, .8697), (.0400, .0485, .8690), .0026, .0022), .004)
    d = smooth_min(d, capsule(p, (.0160, .0500, .8535), (.0375, .0470, .8542), .0022, .0022), .005)
    # Button nose: low bridge, round tip, small wings and nostrils.
    d = smooth_min(d, capsule(p, (0, .0475, .862), (0, .0590, .8420), .0042, .0064), .008)
    d = smooth_min(d, ellipsoid(p, (0, .0605, .8385), (.0088, .0083, .0075)), .005)
    d = smooth_min(d, ellipsoid(p, (.0088, .0540, .8362), (.0062, .0070, .0054)), .0035)
    d = cut(d, ellipsoid(p, (.0048, .0610, .8315), (.0031, .0042, .0020)), .0012)
    # Pouting mouth: a pointed upper lip over a short full lower lip, corners tucked down.
    d = smooth_min(d, ellipsoid(p, (0, .0481, .8285), (.0150, .0085, .0085)), .008)
    d = smooth_min(d, ellipsoid(p, (.0040, .0532, .8214), (.0078, .0064, .0038)), .0025)
    d = smooth_min(d, ellipsoid(p, (0, .0506, .8142), (.0094, .0068, .0043)), .0025)
    d = cut(d, capsule(p, (0, .0611, .8183), (.0122, .0538, .8156), .0013, .0010), .001)
    d = cut(d, capsule(p, (0, .0650, .8320), (0, .0655, .8265), .0009, .0012), .002)
    d = cut(d, ellipsoid(p, (0, .0600, .8060), (.0100, .0050, .0026)), .004)
    # Ears.
    ear = ellipsoid(p, (.0755, -.012, .852), (.0085, .0150, .0215))
    ear = cut(ear, ellipsoid(p, (.0845, -.009, .850), (.0060, .0085, .0130)), .003)
    return smooth_min(d, ear, .004)


DROP = .013  # the finished head sits this much lower, so the short neck is buried in the collar


def steps(spans):
    """Angles in degrees from (end, step) pairs."""
    out, start = [], spans[0]
    for end, step in spans[1:]:
        n = max(1, round((end - start) / step))
        out.extend(start + (end - start) * np.arange(n) / n)
        start = end
    out.append(start)
    return np.radians(np.array(out))


def narrow(points):
    """Draw the sides of the head in to the photo outline. Eyes and lids stay where they are."""
    p = points.copy()
    x, z = np.abs(p[:, 0]), p[:, 2]
    high, neck = soft(z, .825, .900), soft(z, .755, .815)
    start = .014 + .014 * high
    keep = 1 - (1 - (.75 + .02 * high)) * neck
    # One smooth fall-off round each eye, so no crease forms across the cheek.
    keep = 1 - (1 - keep) * soft(np.hypot(x - EYE[0], z - EYE[2]), .012, .040)
    over = np.maximum(x - start, 0)
    p[:, 0] = np.sign(p[:, 0]) * (x - (1 - keep) * over ** 2 / (over + .005))
    return p


def surface(fine=1.0):
    """The grid on the sculpt. Columns run round the head from the back, rows from under the neck to the crown."""
    s = 1 / fine
    theta = steps([-180, (-60, 5 * s), (-34, 1.6 * s), (34, .62 * s), (60, 1.6 * s), (180, 5 * s)])
    phi = steps([-90, (-62, 4 * s), (-48, 1.6 * s), (8, .62 * s), (24, 1.8 * s), (90, 4 * s)])
    T, P = np.meshgrid(theta, phi, indexing='ij')
    directions = np.stack([np.sin(T) * np.cos(P), np.cos(T) * np.cos(P), np.sin(P)], axis=2).reshape(-1, 3)
    # March inwards to the outermost skin, then halve the gap.
    far, near, open_ = np.full(len(directions), .19), np.zeros(len(directions)), np.arange(len(directions))
    t = .19
    while len(open_) and t > .004:
        t -= .0025
        inside = field(CENTRE + directions[open_] * t) < 0
        near[open_[inside]] = t
        far[open_[~inside]] = t
        open_ = open_[~inside]
    for _ in range(12):
        middle = (near + far) / 2
        inside = field(CENTRE + directions * middle[:, None]) < 0
        near, far = np.where(inside, middle, near), np.where(inside, far, middle)
    return (CENTRE + directions * near[:, None]).reshape(len(theta), len(phi), 3)


def lids(x):
    """Upper and lower edge of the eye opening at x from the eye centre, outer corner a touch higher."""
    u = np.clip(x / .0128, -1, 1)
    arch = np.maximum(0, 1 - u ** 2)
    tilt = .0011 * u
    return .0034 * arch ** .65 + tilt, -.0037 * arch ** .8 + tilt


def eye_parts(p):
    """For points near an eye: offset from its centre, mirrored so +x is outwards, and the openness mask."""
    side = np.where(p[:, 0] >= 0, 1, -1)
    q = p - EYE * np.stack([side, np.ones_like(side), np.ones_like(side)], axis=1)
    q[:, 0] *= side
    up, low = lids(q[:, 0])
    near = (q[:, 1] > .004) & (np.abs(q[:, 0]) < .0128) & (np.linalg.norm(q, axis=1) < .022)
    return q, side, near, up, low


def on_ball(q, side, radius):
    out = q / np.linalg.norm(q, axis=1)[:, None] * radius
    out[:, 0] *= side
    return out + EYE * np.stack([side, np.ones_like(side), np.ones_like(side)], axis=1)


def open_eyes(points):
    """The skin inside the lid opening drops behind the eyeball. A blink is the same skin brought back out, so
    the lash line of a closed eye is painted low inside the opening, where it is hidden while the eye is open."""
    q, side, near, up, low = eye_parts(points)
    opened, closed = points.copy(), points.copy()
    edge_up = near & (np.abs(q[:, 2] - up) < .00055)
    edge_low = near & (np.abs(q[:, 2] - low) < .00055)
    q[:, 2] = np.where(edge_up, up, np.where(edge_low, low, q[:, 2]))
    rim = edge_up | edge_low
    inside = near & (q[:, 2] < up - 1e-6) & (q[:, 2] > low + 1e-6) & ~rim
    opened[rim] = on_ball(q[rim], side[rim], LID)
    closed[rim] = opened[rim]
    opened[inside] = on_ball(q[inside], side[inside], BALL - .0024)
    closed[inside] = on_ball(q[inside], side[inside], LID)
    return opened, closed


def shapes(points, closed):
    """Simple face shapes as displacement fields over the sculpt."""
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    front = np.clip((y - .025) / .02, 0, 1)

    def near(cx, cz, rx, rz):
        return np.exp(-(((np.abs(x) - cx) / rx) ** 2 + ((z - cz) / rz) ** 2)) * front

    def moved(*strokes):
        out = points.copy()
        for weight, dx, dy, dz in strokes:
            out += weight[:, None] * np.stack([np.sign(x) * dx * np.ones_like(x), dy * np.ones_like(x), dz * np.ones_like(x)], axis=1)
        return out

    part = .0012 + .014 * soft(np.abs(x), .009, .022)  # a sharp parting between the lips only, soft across the cheeks
    jaw = np.clip((MOUTH - z) / part + .5, 0, 1) * np.clip((z - .775) / .014, 0, 1) * np.exp(-(x / .022) ** 2) * front
    corner, lips, brow = near(.015, MOUTH - .001, .007, .006), near(0, MOUTH, .012, .008), near(.026, .878, .016, .007)
    return {'blink': closed, 'aa': moved((jaw, 0, -.0006, -.0062)), 'pp': moved((lips, 0, .0036, 0), (corner, -.0024, 0, 0)),
            'smile': moved((corner, .002, -.001, .0032)), 'frown': moved((corner, 0, 0, -.0038)),
            'brows': moved((brow, 0, 0, .0044)), 'knit': moved((near(.014, .877, .01, .007), -.0022, 0, -.0022)),
            'worry': moved((near(.012, .879, .01, .008), 0, 0, .0042))}


# ---- paint, worked out in 3D so that it follows the sculpt ----
def noise(p, scale, seed):
    """Smooth value noise at world points."""
    g = np.random.default_rng(seed).random((64, 64, 64)).astype(np.float32)
    q = p / scale
    i = np.floor(q).astype(int)
    f = (q - i).astype(np.float32)
    f = f * f * (3 - 2 * f)
    out = np.zeros(len(p), dtype=np.float32)
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                out += w * g[(i[:, 0] + dx) % 64, (i[:, 1] + dy) % 64, (i[:, 2] + dz) % 64]
    return out - .5


SKIN = np.array([.72, .50, .36], dtype=np.float32)


def soft(v, lo, hi):
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(p):
    """Skin colour at world points on the unopened sculpt. Invented: warm young skin, no likeness texture."""
    x, z, ax = p[:, 0], p[:, 2], np.abs(p[:, 0])
    front = soft(p[:, 1], .02, .04)
    colour = np.tile(SKIN, (len(p), 1))

    def mix(mask, tone, amount=1.0):
        colour[:] += (np.array(tone, dtype=np.float32) - colour) * (np.clip(mask, 0, 1) * amount)[:, None]

    def spot(cx, cz, rx, rz, lo=.4, hi=1.0):
        return (1 - soft(np.hypot((ax - cx) / rx, (z - cz) / rz), lo, hi)) * front

    colour *= 1 + (noise(p, .011, 1) * .06 + noise(p, .0028, 2) * .04 + noise(p, .0008, 3) * .04)[:, None]
    # Uneven warmth and a few small marks, so the skin is not one flat tone.
    mix(soft(noise(p, .0055, 5), 0, .45) * front, (.72, .41, .30), .08)
    mix(soft(-noise(p, .0042, 6), .05, .5) * front, (.60, .39, .28), .08)
    mix(soft(noise(p, .0011, 7), .34, .5) * soft(noise(p, .012, 8), 0, .25) * front, (.46, .28, .19), .2)
    mix(spot(.035, .831, .026, .020, .1), (.76, .42, .30), .15)
    mix(spot(0, .838, .010, .009, .1), (.70, .36, .28), .30)
    mix(spot(.027, .8625, .017, .012, .2), (.55, .34, .27), .30)
    mix(spot(0, .806, .016, .008, .1), (.74, .47, .35), .25)
    # Nostrils.
    mix(spot(.0048, .8318, .0034, .0024, .5), (.18, .07, .05), .85)
    # Lips: a cupid's bow above, round below, and the dark line between.
    top = MOUTH + .0064 * np.clip(1 - (ax / .0120) ** 2, 0, 1) - .0012 * np.exp(-(ax / .0028) ** 2)
    low = MOUTH - .0072 * np.clip(1 - (ax / .0108) ** 2, 0, 1) ** .7
    line = MOUTH - .0022 * (ax / .014) ** 2
    lips = soft(z, low - .0008, low + .0008) * (1 - soft(z, top - .0007, top + .0007)) * (1 - soft(ax, .0104, .0124)) * front
    mix(lips, (.64, .29, .25), .75)
    mix(lips * (z < line), (.74, .37, .31), .45)
    mix((1 - soft(np.abs(z - line), .0004, .0012)) * (1 - soft(ax, .0115, .0140)) * front, (.33, .12, .09), .75)
    # Brows: short, soft and sparse.
    arc = .8795 + .0022 * np.clip(1 - ((ax - .028) / .017) ** 2, -1, 1) - .0006
    hairs = soft(noise(p * np.array([3, 1, 1]), .0016, 4), -.15, .2)
    mix((1 - soft(np.abs(z - arc), .0006, .0042)) * soft(ax, .009, .015) * (1 - soft(ax, .038, .046)) * front * (.45 + .55 * hairs), (.17, .10, .07), .42)
    # Lid edges, lashes and the crease above.
    q, _, near, up, lo_edge = eye_parts(p)
    reach = near & (np.abs(q[:, 0]) < .0127)
    # The closed lid is a shade deeper than the cheek.
    mix(soft(up - q[:, 2], 0, .0008) * soft(q[:, 2] - lo_edge, 0, .0008) * reach, (.40, .23, .18), .62)
    mix((1 - soft(np.abs(q[:, 2] - up - .0003), .0006, .0014)) * reach, (.06, .03, .025), .95)
    mix((1 - soft(np.abs(q[:, 2] - lo_edge - .0014), .0003, .0010)) * reach, (.12, .07, .05), .9)
    mix((1 - soft(np.abs(q[:, 2] - lo_edge), .0003, .0010)) * reach, (.35, .17, .14), .6)
    mix((1 - soft(np.abs(q[:, 2] - up - .0042), .0003, .0014)) * reach, (.36, .19, .14), .62)
    # Scalp under the hair.
    off = np.degrees(np.abs(np.arctan2(p[:, 0], p[:, 1] - CENTRE[1])))
    hairline = np.where(off < 55, .925, np.where(off < 100, .893, .835))
    mix(soft(z, hairline - .004, hairline + .004), (.035, .022, .018), 1)
    return np.clip(colour, 0, 1)


def texture(grid, size=1536):
    """The head painting laid out as the grid: u round the head, v from neck to crown."""
    n, m = grid.shape[:2]
    a = (np.arange(size) + .5) / size * (n - 1)
    b = (np.arange(size) + .5) / size * (m - 1)
    i, j = np.minimum(a.astype(int), n - 2), np.minimum(b.astype(int), m - 2)
    fa, fb = (a - i)[None, :, None], (b - j)[:, None, None]
    I, J = i[None, :], j[:, None]
    where = (grid[I, J] * (1 - fa) * (1 - fb) + grid[I + 1, J] * fa * (1 - fb)
             + grid[I, J + 1] * (1 - fa) * fb + grid[I + 1, J + 1] * fa * fb)
    out = np.ones((size, size, 4), dtype=np.float32)
    flat = where.reshape(-1, 3)
    out[:, :, :3] = np.concatenate([paint(flat[k:k + 400000]) for k in range(0, len(flat), 400000)]).reshape(size, size, 3)
    return out


def eyeball(side, rows=28, cols=40, gaze=(-.06, -.17)):
    """A sphere with its pole along the gaze, so the iris is a ring of rows. Returns points, faces and uvs."""
    yaw, pitch = gaze[0], gaze[1]
    f = np.array([math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch)])
    r = np.cross(f, [0, 0, 1])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    centre = EYE * np.array([side, 1, 1])
    points, faces, uvs = [], [], []
    for j in range(rows + 1):
        t = math.pi * (j / rows) ** 1.25
        for i in range(cols):
            a = i / cols * math.tau
            points.append(centre + BALL * (f * math.cos(t) + (r * math.cos(a) + u * math.sin(a)) * math.sin(t)))
    for j in range(rows):
        for i in range(cols):
            k = (i + 1) % cols
            faces.append([j * cols + i, j * cols + k, (j + 1) * cols + k, (j + 1) * cols + i])
            v0, v1 = (j / rows) ** 1.25, ((j + 1) / rows) ** 1.25
            uvs.append([(i / cols, v0), ((i + 1) / cols, v0), ((i + 1) / cols, v1), (i / cols, v1)])
    return np.array(points), faces, uvs


def eye_picture(size=512):
    """u round the gaze, v the angle from it over pi."""
    rng = np.random.default_rng(5)
    a, t = np.meshgrid((np.arange(size) + .5) / size, (np.arange(size) + .5) / size * 180)
    streak = rng.random(96)[(a * 96).astype(int)]
    out = np.ones((size, size, 4), dtype=np.float32)
    colour = np.tile(np.array([.62, .54, .50], dtype=np.float32), (size, size, 1))
    colour -= (soft(t, 40, 90) * .18)[:, :, None]

    def mix(mask, tone):
        colour[:] += (np.array(tone, dtype=np.float32) - colour) * mask[:, :, None]

    mix(1 - soft(t, 32, 35), (.075, .038, .022))
    mix((1 - soft(t, 26, 31)) * soft(t, 13, 19) * streak * .6, (.24, .12, .05))
    mix(1 - soft(t, 12.5, 15), (.008, .006, .005))
    # A small window reflection, so the eye does not read as a flat dark disc.
    spot = np.hypot((a - .17) * 360 * np.sin(np.radians(t)), t - 17)
    mix((1 - soft(spot, 2.2, 4.2)) * .9, (.78, .80, .84))
    out[:, :, :3] = colour
    return out
