# The Elf's wide forward-control cab: a lofted skin with window openings and wheel arches, then everything that sits
# on it. All fittings are placed with the skin's own functions, so they lie on its curves.
import math
import kit
from kit import face, grid, rbox, tube

NOSE, BACK, HALF, CORNER = 2.875, 1.2, 0.975, 0.15
AXLE, WHEEL_Y, ARCH = 1.86, 0.385, 0.47
SILL, SCREEN_FOOT, SCREEN_HEAD, SHOULDER = 1.47, 1.53, 2.12, 2.17
SCREEN_Z = 0.87
WINDOW = (1.43, 2.56)


def taper(y):
    return 1 - 0.05 * max(0, min(1, (y - 1.3) / 0.9))


def setback(y):
    # The front leans back: a little below the screen, more up the glass.
    if y < 1.05:
        return 0
    if y < SILL:
        return 0.035 * ((y - 1.05) / (SILL - 1.05)) ** 2
    return 0.035 + (y - SILL) * 0.2


def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def front_x(z, y):
    # The front face, bowed a little across.
    return NOSE - setback(y) + 0.028 * (1 - (z / (HALF - CORNER)) ** 2)


def side_z(x, y):
    return HALF * taper(y)


def path():
    # The plan outline at sill height: (x, z) from the back right corner, round the nose, to the back left.
    flat = HALF - CORNER
    pts = []
    xs = [BACK, 1.24, 1.32, WINDOW[0], 1.62, 1.82, 2.02, 2.22, 2.42, WINDOW[1], 2.64, NOSE - CORNER]
    pts += [(x, HALF) for x in xs]
    n = kit.steps(6, 3)
    for i in range(1, n):
        t = i / n * math.pi / 2
        pts.append((NOSE - CORNER + CORNER * math.sin(t), flat + CORNER * math.cos(t)))
    zs = [flat, SCREEN_Z - 0.04, 0.63, 0.47, 0.31, 0.16, 0]
    zs += [-z for z in zs[-2::-1]]
    pts += [(NOSE, z) for z in zs]
    pts += [(x, -z) for x, z in reversed(pts[:len(xs) + n - 1])]
    return pts


def skin(x, z, y):
    # Where a point of the plan outline stands at height y.
    lean = setback(y) * smooth(NOSE - 0.55, NOSE - CORNER, x)
    bow = 0.028 * max(0, 1 - (z / (HALF - CORNER)) ** 2) if x >= NOSE - 0.001 else 0
    return (x + bow - lean, y, z * taper(y))


def cab_uv(quad):
    a, b, c = quad[0], quad[1], quad[2]
    u = [b[i] - a[i] for i in range(3)]
    v = [c[i] - a[i] for i in range(3)]
    n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    size = [abs(k) for k in n]
    out = []
    for x, y, z in quad:
        if size[1] >= size[0] and size[1] >= size[2]:
            i, j, s, t = 1, 0, (x - 1.1) / 2, (z + 1.1) / 2.2
        elif size[2] >= size[0]:
            i, j, t = (0 if n[2] > 0 else 1), 1, (y - 0.35) / 2
            s = (x - 1.1) / 2 if n[2] > 0 else (3.1 - x) / 2
        else:
            i, j, s, t = 0, 0, (1.1 - z) / 2.2, (y - 0.35) / 2
        out.append(((i + max(0.002, min(0.998, s))) / 2, (j + max(0.002, min(0.998, t))) / 2))
    return out


def bottom(x):
    low = 0.6 + 0.08 * smooth(2.45, 2.75, x)
    d = abs(x - AXLE)
    return max(low, WHEEL_Y + math.sqrt(ARCH * ARCH - d * d)) if d < ARCH else low


def lower_path():
    # The outline with more columns over the wheel arches, so their edges curve.
    out = []
    pts = path()
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        out.append((x0, z0))
        if abs(z0) == HALF and abs(z1) == HALF:
            n = max(1, int(abs(x1 - x0) / (0.11 if kit.low else 0.055)))
            out += [(x0 + (x1 - x0) * k / n, z0) for k in range(1, n)]
    out.append(pts[-1])
    return out


def shell():
    low_pts = lower_path()
    rows = []
    for k in (0, 0.12, 0.3, 0.55, 0.78, 1):
        rows.append([skin(x, z, bottom(x) + (SILL - bottom(x)) * k) for x, z in low_pts])
    grid('cab', rows, cab_uv)
    pts = path()
    levels = [SILL, SCREEN_FOOT, 1.72, 1.94, SCREEN_HEAD, SHOULDER]

    def glazed(p):
        x, y, z = p
        screen = x > 2.5 and abs(z) < SCREEN_Z - 0.04 and SCREEN_FOOT < y < SCREEN_HEAD
        side = abs(z) > 0.85 and WINDOW[0] < x + setback(y) * smooth(2.32, 2.72, x) < WINDOW[1] and SILL < y < SCREEN_HEAD
        return not (screen or side)
    upper = [[skin(x, z, y) for x, z in pts] for y in levels]
    grid('cab', upper, cab_uv, keep=glazed)
    # The inner lining of the pillars and header, seen through the glass.
    inner = [[(p[0] - 0.035 * (p[0] - 2.0), p[1], p[2] * 0.95) for p in row] for row in upper]
    grid('liner', inner, None, flip=True, keep=glazed)
    roof(upper[-1])
    back()


def roof(ring):
    cx = (BACK + NOSE - setback(SHOULDER)) / 2
    hx = (NOSE - setback(SHOULDER) - BACK) / 2
    w = HALF * taper(SHOULDER)

    def inset(p, d, y):
        return (cx + (p[0] - cx) * (1 - d / hx), y, p[2] * (1 - d / w))
    rows = [ring]
    for i in range(1, 4):
        a = i / 3 * math.pi / 2
        rows.append([inset(p, 0.085 * (1 - math.cos(a)), SHOULDER + 0.075 * math.sin(a)) for p in ring])
    for d, rise in ((0.2, 0.018), (0.4, 0.033), (0.62, 0.042), (0.84, 0.046)):
        rows.append([inset(p, min(d, hx * 0.95), SHOULDER + 0.075 + rise) for p in ring])
    grid('cab', rows, cab_uv)
    last = rows[-1]
    for i in range(len(last) // 2):
        a, b, c, d = last[i], last[i + 1], last[-2 - i], last[-1 - i]
        face('cab', [a, b, c, d], cab_uv([a, b, c, d]))
    # Headlining under the roof.
    face('liner', [(BACK + 0.02, 2.135, -0.9), (2.68, 2.135, -0.9), (2.68, 2.135, 0.9), (BACK + 0.02, 2.135, 0.9)])
    # Three pressed ribs along the roof.
    for z in (-0.36, 0, 0.36):
        tube('cab', [(x, SHOULDER + 0.108 - 0.012 * abs(x - cx) ** 2, z) for x in (1.42, 1.62, 1.9, 2.15, 2.4)], 0.016, 6)


def back():
    x = BACK
    for y0, y1 in ((0.6, SILL), (SILL, SHOULDER)):
        w0, w1 = HALF * taper(y0), HALF * taper(y1)
        quad = [(x, y0, -w0), (x, y0, w0), (x, y1, w1), (x, y1, -w1)]
        face('cab', quad, cab_uv([(x, q[1], q[2]) for q in quad]))


def on_side(s, x, y, out=0.0):
    p = skin(x, HALF * s, y)
    return (p[0], p[1], p[2] + s * out)


def on_front(z, y, out=0.0):
    return (front_x(z, y) + out, y, z * taper(y))


def ribbon(pts, width, nudge, mat='gap'):
    # A flat strip along points lying on the skin, lifted by nudge (a vector), for panel gaps and seals.
    for a, b in zip(pts, pts[1:]):
        d = [b[i] - a[i] for i in range(3)]
        n = nudge
        side = (d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0])
        length = math.sqrt(sum(k * k for k in side)) or 1
        h = [k / length * width / 2 for k in side]
        up = [k * 0.0025 for k in n]
        face(mat, [tuple(a[i] + h[i] + up[i] for i in range(3)), tuple(b[i] + h[i] + up[i] for i in range(3)),
                   tuple(b[i] - h[i] + up[i] for i in range(3)), tuple(a[i] - h[i] + up[i] for i in range(3))])


def line(a, b, n=8):
    return [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n + 1)]


def gaps():
    for s in (-1, 1):
        nudge = (0, 0, s)
        # Door: front edge follows the screen rake, the foot steps up round the wheel.
        arch = []
        for k in range(13):
            x = 2.2 - (2.2 - 1.5) * k / 12
            arch.append((x, max(0.72, bottom(x) + 0.075)))
        door = line((1.36, 2.13), (2.36, 2.13)) + line((2.36, 2.13), (2.47, 2.09), 2)[1:] + line((2.47, 2.09), (2.66, 1.45))[1:] \
            + line((2.66, 1.45), (2.64, 0.74))[1:] + line((2.64, 0.74), arch[0], 4)[1:] + arch[1:] \
            + line(arch[-1], (1.36, 1.0), 2)[1:] + line((1.36, 1.0), (1.36, 2.13))[1:]
        ribbon([on_side(s, x, y) for x, y in door], 0.012, nudge)
        # Pressed swage under the window, running into the corner.
        tube('cab', [on_side(s, x, 1.37, -0.004) for x in (1.38, 1.8, 2.2, 2.62)], 0.012, 6)
        # Roof gutter.
        tube('alu', [on_side(s, x, 2.165, 0.008) for x in (1.22, 1.6, 2.0, 2.35, 2.55)], 0.012, 6)
    nudge = (1, 0, 0)
    # The lift-up front panel between screen and grille.
    panel = [(-0.8, 1.16), (-0.8, 1.43), (0.8, 1.43), (0.8, 1.16)]
    pts = []
    for a, b in zip(panel, panel[1:]):
        pts += [on_front(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8) for k in range(9)]
    ribbon(pts, 0.008, nudge)


def window_seals():
    for s in (-1, 1):
        # Front corners follow the lean of the screen; corners are rounded by cutting them.
        pts = [(1.47, 1.47), (2.5, 1.47), (2.545, 1.52), (2.56 - (2.08 - 1.55) * 0.2, 2.06), (2.38, 2.12), (1.47, 2.12), (1.43, 2.07),
               (1.43, 1.52)]
        real = []
        for a, b in zip(pts, pts[1:] + pts[:1]):
            for k in range(4):
                x, y = a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4
                real.append(on_side(s, x, y, 0.004))
        tube('rubber', real, 0.021, 6, closed=True)
        # Glass, its foot just inside the skin, and the sliding quarter light's bar.
        glass = [on_side(s, x, y, -0.008) for x, y in pts]
        face('glass', glass if s < 0 else glass[::-1])
        tube('black', [on_side(s, 2.21, 1.48, 0.002), on_side(s, 2.21, 2.11, 0.002)], 0.011, 6)
    # Windscreen: one bowed pane and its thick seal.
    zs = [-0.87, -0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66, 0.87]
    ys = [1.525, 1.72, 1.94, 2.125]
    rows = [[on_front(z * (1 if y < 2 else 0.99), y, -0.006) for z in zs] for y in ys]

    def screen_uv(q):
        return [((0.9 - p[2]) / 1.8, (p[1] - 1.5) / 0.65) for p in q]
    grid('screen', rows, screen_uv, flip=True)
    film = [[(p[0] + 0.004, p[1], p[2]) for p in row] for row in rows]
    grid('film', film, screen_uv, flip=True)
    edge = [on_front(z, 1.522, 0.006) for z in zs] + [on_front(0.875, y, 0.006) for y in (1.72, 1.94)] \
        + [on_front(z, 2.128, 0.006) for z in reversed(zs)] + [on_front(-0.875, y, 0.006) for y in (1.94, 1.72)]
    tube('rubber', edge, 0.024, 6, closed=True)


def wipers():
    for z0 in (0.56, -0.28):
        foot = on_front(z0, 1.475, 0.02)
        mid = on_front(z0 - 0.3, 1.575, 0.045)
        tube('black', [foot, on_front(z0 - 0.08, 1.53, 0.05), mid], 0.009, 5)
        tube('rubber', [on_front(z0 - 0.02, 1.56, 0.022), on_front(z0 - 0.3, 1.575, 0.022), on_front(z0 - 0.56, 1.59, 0.022)], 0.008, 4)
        tube('black', [on_front(z0 - 0.04, 1.561, 0.034), mid, on_front(z0 - 0.54, 1.589, 0.034)], 0.005, 4)
        rbox('black', (foot[0] - 0.006, foot[1], foot[2]), (0.035, 0.035, 0.05), 0.012)


def doors_and_arches():
    for s in (-1, 1):
        # Handle: a recess with a pull across it, and the key barrel.
        h = on_side(s, 1.5, 1.27)
        rbox('black', (h[0] + 0.03, h[1], h[2] + s * 0.001), (0.15, 0.075, 0.012), 0.006)
        rbox('alu', (h[0] + 0.035, h[1] + 0.008, h[2] + s * 0.016), (0.11, 0.026, 0.02), 0.009)
        kit.lathe('chrome', (h[0] + 0.135, h[1], h[2]), (0, 0, s), [(0.017, 0), (0.015, 0.007), (0.001, 0.008)], 12)
        # Black plastic flare over the wheel.
        arc = []
        for k in range(kit.steps(24, 12) + 1):
            a = math.radians(8) + (math.radians(166)) * k / kit.steps(24, 12)
            x, y = AXLE + math.cos(a) * (ARCH + 0.012), WHEEL_Y + math.sin(a) * (ARCH + 0.012)
            arc.append((x, max(0.58, y)))
        outer = [on_side(s, x, y, 0.028) for x, y in arc]
        inner = [on_side(s, AXLE + (x - AXLE) * 1.14, WHEEL_Y + (y - WHEEL_Y) * 1.14, 0.004) for x, y in arc]
        lip = [on_side(s, AXLE + (x - AXLE) * 0.975, WHEEL_Y + (y - WHEEL_Y) * 0.975, -0.03) for x, y in arc]
        grid('plastic', [lip, outer, inner], flip=s > 0)
        # The wheel well behind it.
        well = [[(AXLE + math.cos(a / 10 * math.pi) * 0.475, WHEEL_Y + math.sin(a / 10 * math.pi) * 0.475, s * z) for a in range(11)]
                for z in (0.5, HALF - 0.02)]
        grid('underside', well, flip=s > 0)
        face('underside', [(AXLE - 0.48, 0.6, s * 0.5), (AXLE + 0.48, 0.6, s * 0.5), (AXLE + 0.34, 0.86, s * 0.5),
                           (AXLE - 0.34, 0.86, s * 0.5)][::s])
        # Mud flap behind the front wheel and a step under the door's rear.
        rbox('rubber', (AXLE - 0.5, 0.45, s * 0.83), (0.022, 0.34, 0.27), 0.006, 1)
        rbox('chassis', (1.33, 0.47, s * 0.87), (0.2, 0.035, 0.16), 0.01, 1)


def build():
    shell()
    gaps()
    window_seals()
    wipers()
    doors_and_arches()
