"""The helper's own head (a fictional child, about eight): a surface built from profile curves and feature reliefs, not from a stock mesh.
Source units as in helper-woman.py (before the body scale): front +Y, z up, soles at 0, crown of the skull 1.728.
head_point(a, t) is the one definition; the high resolution master and the game mesh both sample it."""
import math
import numpy as np


def curve(z, stops):
    """Smooth monotone interpolation through (z, value) stops."""
    xs, ys = np.array([s[0] for s in stops]), np.array([s[1] for s in stops])
    d = np.diff(ys) / np.diff(xs)
    m = np.concatenate([[d[0]], np.where(d[1:] * d[:-1] > 0, 2 / (1 / np.where(d[1:] == 0, 1, d[1:]) + 1 / np.where(d[:-1] == 0, 1, d[:-1])), 0), [d[-1]]])
    z = np.clip(z, xs[0], xs[-1])
    i = np.clip(np.searchsorted(xs, z, 'right') - 1, 0, len(xs) - 2)
    h = xs[i + 1] - xs[i]
    t = (z - xs[i]) / h
    return (ys[i] * (1 + 2 * t) * (1 - t) ** 2 + m[i] * h * t * (1 - t) ** 2 + ys[i + 1] * t * t * (3 - 2 * t) + m[i + 1] * h * t * t * (t - 1))


CROWN = 1.728
AXIS = -.04
# Side view: the midline of the face, the back of the skull. Front view: half widths.
FRONT = [(1.508, .040), (1.516, .050), (1.529, .052), (1.545, .058), (1.56, .058), (1.574, .0575), (1.59, .056), (1.602, .057), (1.618, .064), (1.645, .068), (1.675, .064), (1.70, .047), (1.715, .025), (1.724, 0), (1.728, AXIS)]
BACK = [(1.508, -.075), (1.55, -.092), (1.575, -.112), (1.605, -.132), (1.64, -.143), (1.67, -.141), (1.695, -.127), (1.712, -.104), (1.722, -.078), (1.728, AXIS)]
WIDTH = [(1.508, .035), (1.518, .051), (1.53, .063), (1.545, .070), (1.565, .0735), (1.59, .0735), (1.612, .071), (1.635, .073), (1.66, .075), (1.685, .072), (1.702, .062), (1.715, .047), (1.724, .028), (1.728, 0)]
EYE_X, EYE_Z, EYE_W = .032, 1.599, .0152
BALL = .0122
MOUTH_Z, MOUTH_W = 1.5438, .019


def jaw_line(a):
    """Lowest height of the face and skull at azimuth a: chin in front, jaw angle at the side, nape behind."""
    deg = np.degrees(np.abs(np.arctan2(np.sin(a), np.cos(a))))
    return curve(deg, [(0, 1.511), (25, 1.515), (55, 1.527), (80, 1.541), (100, 1.56), (130, 1.566), (180, 1.568)])


def section(a, z):
    """Cross section of the skull: a rounded oval, flatter across the face."""
    s, c = np.sin(a), np.cos(a)
    n = np.where(c > 0, 2.25, 2.05)
    norm = (np.abs(s) ** n + np.abs(c) ** n) ** (-1 / n)
    w = curve(z, WIDTH)
    reach = np.where(c > 0, curve(z, FRONT) - AXIS, AXIS - curve(z, BACK))
    return w * s * norm, AXIS + reach * c * norm


def g(v, at, width):
    return np.exp(-((v - at) / width) ** 2)


def step(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def eye_edge(u):
    """Upper and lower lid margins across the opening, u from -1 to 1; the outer corner sits a little higher."""
    bend = np.clip(1 - u * u, 0, 1)
    tilt = .0006 * u
    return EYE_Z + tilt + .0062 * bend ** .75, EYE_Z + tilt - .0038 * bend ** .9


def relief(x, z):
    """Features of the face, as forward offsets in metres."""
    ax = np.abs(x)
    y = 0
    # A child's face: shallow sockets, hardly any brow ridge, full round cheeks.
    y = y - .0054 * g(ax, EYE_X, .0165) * g(z, EYE_Z + .001, .0105)
    y = y + .0008 * g(ax, .03, .024) * g(z, 1.619, .006)
    y = y + .0042 * g(ax, .042, .018) * g(z, 1.567, .016)
    # A small nose with a low bridge and a short, soft tip.
    under = step(z, 1.5635, 1.5715)
    ridge = curve(z, [(1.555, .0095), (1.573, .0118), (1.585, .007), (1.597, .0032), (1.608, .0012), (1.62, 0)])
    y = y + ridge * g(x, 0, .0068) * under
    y = y + .0028 * g(x, 0, .0058) * g(z, 1.5735, .0045) * under
    y = y + .0062 * g(ax, .0092, .0042) * g(z, 1.5715, .0042) * step(z, 1.5645, 1.5695)
    y = y - .0028 * g(ax, .0056, .0028) * g(z, 1.5662, .0017)
    # Small full lips, the line between and the hollow under them.
    line = mouth_line(x)
    spread = np.clip(1 - (x / (MOUTH_W * 1.15)) ** 2, 0, 1) ** .7
    bow = 1 - .2 * g(x, 0, .004)
    y = y + .0028 * spread * bow * g(z, line + .0044, .0034)
    y = y + .0031 * spread * g(z, line - .0049, .0036)
    y = y - .0027 * spread * g(z, line, .0015)
    y = y - .0016 * g(ax, MOUTH_W, .003) * g(z, line, .0032)
    y = y - .001 * g(x, 0, .0027) * g(z, 1.556, .0048)
    y = y - .0016 * g(x, 0, .015) * g(z, 1.531, .0042)
    y = y + .0016 * g(x, 0, .012) * g(z, 1.519, .0062)
    return y


def mouth_line(x):
    u = np.clip(x / MOUTH_W, -1.3, 1.3)
    return MOUTH_Z - .0005 + .0012 * g(np.abs(u), .42, .25) - .0005 * g(u, 0, .16) + .0017 * u * u


def ball_front(x, z):
    """Forward position of the eyeball surface at (x, z), for lids that wrap round it."""
    cx = np.sign(x) * EYE_X
    d = BALL ** 2 - (x - cx) ** 2 - (z - EYE_Z) ** 2
    centre = curve(EYE_Z, FRONT) - AXIS
    # The centre of the ball, set back from the socket's surface.
    at = ball_centre_y()
    return np.where(d > 0, at + np.sqrt(np.maximum(d, 0)), -1)


def ball_centre_y():
    x, y = section(np.arcsin(min(.99, EYE_X / .068)), EYE_Z)
    return float(y) + float(relief(np.array(EYE_X), np.array(EYE_Z))) - BALL - .0004


def lids(x, y, z):
    """Wrap the surface near each eye round the ball, with the lid's thickness and crease."""
    u = (np.abs(x) - EYE_X) / EYE_W
    top, low = eye_edge(u)
    ball = ball_front(x, z)
    near = np.clip(1 - np.abs(u) ** 4 * .7, 0, 1) * (np.abs(u) < 1.4)
    above = g(np.maximum(z - top, 0), 0, .0042) * (z >= (top + low) / 2)
    below = g(np.maximum(low - z, 0), 0, .0032) * (z < (top + low) / 2)
    weight = np.clip((above + below) * near, 0, 1) * (ball > 0)
    y = y + (np.maximum(ball + .0017, y - .001) - y) * weight
    y = y - .0011 * near * g(z, top + .0042, .0013) + .0006 * near * g(z, top + .0012, .0014)
    return y


NECK_RADIUS = .051


def nape(a, z):
    """The back of the head draws in towards the neck below the ears."""
    back = step(-np.cos(a), -.35, .45)
    return 1 - .3 * back * (1 - step(z, jaw_line(a), jaw_line(a) + .048)) ** 1.4


def head_point(a, t):
    """a: azimuth from the face, t: 0 at the foot of the neck to 1 at the crown. Arrays of one shape."""
    a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float))
    jaw = jaw_line(a)
    s, c = np.sin(a), np.cos(a)
    # Part one, the neck: t below .2.
    low = 1.425
    k = np.clip(t / .2, 0, 1)
    top_z = np.minimum(jaw + .004, 1.548 + .012 * step(-c, -.2, .8))
    nz = low + (np.minimum(top_z, 1.548) - low) * k
    ny = np.interp(nz, [1.425, 1.47, 1.51, 1.55], [-.066, -.054, -.042, -.04])
    r = NECK_RADIUS * (1 + .16 * (1 - step(k, 0, .45)) - .02 * np.sin(k * math.pi)) * (1 + .03 * g(np.abs(np.abs(a) - .62), 0, .2) * np.sin(k * math.pi))
    neck = np.stack([r * s, ny + r * c * (1 + .03 * g(a, 0, .25) * g(nz, 1.482, .012) * 0), nz], -1)
    # Part two, under the jaw: .2 to .3 runs from the neck out to the jaw line.
    jx, jy = section(a, jaw)
    jx, jy = jx * nape(a, jaw), AXIS + (jy - AXIS) * nape(a, jaw)
    jy = jy + np.where(c > 0, relief(jx, jaw), 0) * step(c, 0, .5)
    edge = np.stack([jx, jy, jaw], -1)
    k2 = np.clip((t - .2) / .1, 0, 1)[..., None]
    under = neck * (1 - k2) + edge * k2
    under[..., 2] = neck[..., 2] + (edge[..., 2] - neck[..., 2]) * (k2[..., 0] ** 1.7)
    # Part three, face and skull, with more rows where the features are.
    k3 = np.clip((t - .3) / .7, 0, 1)
    z = jaw + (CROWN - jaw) * np.interp(k3, [0, .28, .58, .72, 1], [0, .22, .52, .7, 1])
    x, y = section(a, z)
    x, y = x * nape(a, z), AXIS + (y - AXIS) * nape(a, z)
    front = step(c, .05, .55)
    y = y + relief(x, z) * front
    # Ease the chin and jaw edge round instead of creasing them.
    y = np.where(front > 0, lids(x, y, z) * front + y * (1 - front), y)
    face = np.stack([x, y, z], -1)
    return np.where((t < .2)[..., None], neck, np.where((t < .3)[..., None], under, face))


def t_of(z, a=0.0):
    """t of a height on the face part at azimuth a."""
    jaw = jaw_line(a)
    f = (z - jaw) / (CROWN - jaw)
    return .3 + .7 * np.interp(f, [0, .22, .52, .7, 1], [0, .28, .58, .72, 1])


def smooth_noise(rng, shape, cell):
    h, w = shape
    small = rng.random((h // cell + 2, w // cell + 2))
    y, x = np.linspace(0, h / cell, h, endpoint=False), np.linspace(0, w / cell, w, endpoint=False)
    i, j = y.astype(int), x.astype(int)
    f, k = (y - i)[:, None], (x - j)[None, :]
    a = small[i][:, j] * (1 - k) + small[i][:, j + 1] * k
    b = small[i + 1][:, j] * (1 - k) + small[i + 1][:, j + 1] * k
    return a * (1 - f) + b * f


def paint(size, skin, rng):
    """Skin colour and pore relief in the head's own layout. Returns colour and height, rows from t = 0."""
    a = (np.linspace(0, 1, size, endpoint=False) + .5 / size) * 2 * math.pi - math.pi
    t = np.linspace(0, 1, size)
    p = head_point(a[None, :], t[:, None])
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    face = (t[:, None] > .3) & (np.cos(a)[None, :] > .2)
    ax = np.abs(x)
    base = np.array(skin)
    mottle = smooth_noise(rng, x.shape, 24) - .5
    fine = smooth_noise(rng, x.shape, 4) - .5
    col = base * (1 + .09 * mottle + .05 * fine)[..., None]

    def blend(weight, rgb):
        nonlocal col
        w = np.clip(weight, 0, 1)[..., None]
        col = col * (1 - w) + np.array(rgb) * w

    f = face.astype(float)
    blend(.22 * g(ax, .042, .018) * g(z, 1.567, .016) * f, (.72, .36, .30))
    blend(.2 * g(x, 0, .01) * g(z, 1.573, .006) * f, (.68, .37, .31))
    blend(.25 * g(ax, EYE_X, .015) * g(z, 1.589, .005) * f, (.45, .29, .26))
    # Lips.
    line = mouth_line(x)
    spread = np.clip(1 - (x / MOUTH_W) ** 2, 0, 1)
    upper = line + .0057 * spread ** .55 * (1 - .2 * g(x, 0, .003))
    lower = line - .0072 * spread ** .65
    lip = step(z, lower - .001, lower + .0012) * (1 - step(z, upper - .001, upper + .0008)) * (ax < MOUTH_W) * f
    blend(lip * .42, (.72, .40, .36))
    blend(g(z, line, .0008) * (ax < MOUTH_W) * f * .65, (.36, .17, .14))
    blend(g(ax, .0056, .0024) * g(z, 1.5662, .0014) * f, (.16, .07, .05))
    # Brows: separate fine strokes along a low arch.
    u = (ax - .0145) / .035
    arch = 1.6175 + .0036 * np.sin(np.clip(u, 0, 1) * 2.2)
    thick = .0017 * (1 - .5 * np.clip(u, 0, 1))
    strokes = smooth_noise(rng, x.shape, 2)
    brow = g(z, arch, thick) * step(u, -.05, .12) * (1 - step(u, .85, 1.05)) * f
    blend(brow * (.25 + .65 * strokes), (.11, .075, .055))
    # Lid margins and lashes.
    e = (ax - EYE_X) / EYE_W
    top, low = eye_edge(e)
    inside = np.abs(e) < 1.12
    blend(g(z, top + .0004, .0008) * inside * f * .95, (.06, .035, .03))
    blend(g(z, low - .0003, .0006) * inside * f * .45, (.20, .10, .08))
    blend(.3 * g(z, top + .0043, .001) * inside * f, (.36, .21, .17))
    # Scalp under the hair, soft at the hairline.
    deg = np.degrees(np.abs(a))[None, :]
    hairline = curve(deg, [(0, 1.678), (35, 1.672), (55, 1.648), (70, 1.612), (100, 1.608), (125, 1.568), (180, 1.556)])
    hair = step(z - hairline + .006 * (strokes - .5), -.003, .004) * (t[:, None] > .3)
    blend(hair * .97, (.075, .055, .045))
    pores = smooth_noise(rng, x.shape, 3) - .5
    height = .00008 * pores + .00006 * fine + .00008 * np.sin(x * 900 + 3 * mottle) * lip - .00006 * np.clip(pores - .2, 0, 1)
    height = height * (1 - hair)
    return np.clip(col, 0, 1), height


def normal_map(height, size):
    """Tangent space normals from the pore relief, using the size of a texel on the surface."""
    a = (np.linspace(0, 1, size, endpoint=False) + .5 / size) * 2 * math.pi - math.pi
    t = np.linspace(0, 1, size)
    p = head_point(a[None, :], t[:, None])
    du = np.maximum(np.linalg.norm(np.gradient(p, axis=1), axis=-1), 2e-4)
    dv = np.maximum(np.linalg.norm(np.gradient(p, axis=0), axis=-1), 2e-4)
    n = np.dstack([-np.gradient(height, axis=1) / du, -np.gradient(height, axis=0) / dv, np.ones_like(height)])
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * .5 + .5


def morphs(p, a, t):
    """Expression shapes as moved copies of the grid points p."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    face = step(np.cos(a), .15, .6) * (t > .3)
    ax = np.abs(x)
    out = {}
    u = (ax - EYE_X) / EYE_W
    top, low = eye_edge(u)
    upper = (z >= (top + low) / 2) & (np.abs(u) < 1.25)
    reach = np.clip(1 - np.maximum(z - top, 0) / .010, 0, 1) ** 1.5 * np.clip((1.25 - np.abs(u)) / .25, 0, 1)
    drop = np.where(upper, (top - low + .0004) * reach * face, 0)
    moved = p.copy()
    moved[..., 2] = z - drop
    ball = ball_front(x, moved[..., 2])
    moved[..., 1] = np.where((drop > 0) & (ball > 0), np.maximum(y, ball + .0016), y)
    out['blink'] = moved
    line = mouth_line(x)
    # She does not speak: a blink, a smile and raised brows only.
    corner = face * g(ax, MOUTH_W, .013) * g(z, line, .012)
    cheek = face * g(ax, .042, .018) * g(z, 1.567, .016)
    moved = p.copy()
    moved[..., 2] = z + .004 * corner + .002 * cheek
    moved[..., 0] = x + np.sign(x) * .0028 * corner
    moved[..., 1] = y - .0016 * corner + .0014 * cheek
    out['smile'] = moved
    moved = p.copy()
    moved[..., 2] = z + .0035 * face * g(ax, .03, .025) * g(z, 1.619, .011) * (z > top + .004)
    out['brows'] = moved
    return out
