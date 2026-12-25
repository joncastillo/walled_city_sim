# The Kowloon Motor Bus Leyland Victory Mk2 with an Alexander-style body. Writes ../bus.glb and ../bus-low.glb.
#   blender -b --factory-startup --python components/vehicles/double-decker/model/build.py
# Game axes: x forward (nose +x), y up, z to the right of the driver (doors on -z). Metres. The road is at y = -0.07.
# Only material names travel to the game; index.ts gives each name its look. Dimensions: see ../README.md.
import bpy, bmesh, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
LOW = False
W, R, XF, XR, BOW = 1.22, .22, 5.10, -5.10, .045     # half width, corner radius, front and rear faces, front bow
FLAT_Z, SX0, SX1 = W - R, XR + R, XF - R             # ends of the straight runs
GROUND = -.07
AXLES = (-3.12, 3.31)
WHEEL_Y, WHEEL_R = GROUND + .525, .525
ARCH_R = .64
SILL = .30

parts = {}


def vec(p):
    return Vector((p[0], p[1], p[2]))


def face(mat, pts, out=None, uvs=None):
    """One polygon in game coordinates. `out` is a direction its front should look."""
    pts = [vec(p) for p in pts]
    if out is not None:
        n = Vector((0, 0, 0))
        for i, p in enumerate(pts):
            q = pts[(i + 1) % len(pts)]
            n += Vector(((p.y - q.y) * (p.z + q.z), (p.z - q.z) * (p.x + q.x), (p.x - q.x) * (p.y + q.y)))
        if n.dot(vec(out)) < 0:
            pts.reverse()
            if uvs:
                uvs = uvs[::-1]
    parts.setdefault(mat, []).append((pts, uvs or [(0, 0)] * len(pts)))


def box(mat, c, s, bevel=0.0, turn=None):
    """A box of size s at c, with its edges cut at 45 degrees when bevel is given. turn = (axis, angle)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    if bevel and not LOW:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect='EDGES', profile=.5)
    from mathutils import Matrix
    m = Matrix.Rotation(turn[1], 3, turn[0]) if turn else Matrix.Identity(3)
    bm.normal_update()
    for f in bm.faces:
        pts = [m @ v.co + vec(c) for v in f.verts]
        face(mat, pts, out=m @ f.normal, uvs=[(0, 0)] * len(pts))
    bm.free()


def tube(mat, path, r, n=6, caps=True):
    """A round bar along a list of points."""
    if LOW:
        n = max(4, n - 2)
    path = [vec(p) for p in path]
    rings = []
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        a = d.orthogonal().normalized()
        if rings:
            prev = rings[-1][0] - path[i - 1]
            a = (prev - d * prev.dot(d)).normalized()
        b = d.cross(a)
        rings.append([p + (a * math.cos(k * math.tau / n) + b * math.sin(k * math.tau / n)) * r for k in range(n)])
    for i in range(len(path) - 1):
        mid = (path[i] + path[i + 1]) / 2
        for k in range(n):
            q = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]
            face(mat, q, out=sum(q, Vector()) / 4 - mid)
    if caps:
        face(mat, rings[0], out=path[0] - path[1])
        face(mat, rings[-1], out=path[-1] - path[-2])


def revolve(mat, centre, axis, profile, n, mod=None):
    """Turn a profile of (radius, along-axis) points about `axis` (a unit vector) through centre.
    The front of each band looks to the left of the walk along the profile (outward for a rising walk)."""
    c, a = vec(centre), vec(axis).normalized()
    u = a.orthogonal().normalized()
    v = a.cross(u)

    def at(i, k):
        r, h = profile[i]
        if mod:
            r, h = mod(i, k, r, h)
        t = k * math.tau / n
        return c + a * h + (u * math.cos(t) + v * math.sin(t)) * r

    for i in range(len(profile) - 1):
        dr, dh = profile[i + 1][0] - profile[i][0], profile[i + 1][1] - profile[i][1]
        for k in range(n):
            t = (k + .5) * math.tau / n
            radial = u * math.cos(t) + v * math.sin(t)
            out = radial * dh - a * dr
            q = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)]
            keep = []
            for p in q:
                if not keep or (p - keep[-1]).length > 1e-6:
                    keep.append(p)
            if len(keep) > 2 and (keep[0] - keep[-1]).length < 1e-6:
                keep.pop()
            if len(keep) > 2:
                face(mat, keep, out=out)


# ---------------------------------------------------------------- the skin of the body

def ring(y):
    """Front, rear, half width and corner radius of the body at height y."""
    w = W - (.015 * max(0, (.62 - y) / .32)) - .03 * max(0, min(1, (y - 2.7) / 1.25))
    xf = XF - .055 * max(0, min(1, (y - 2.40) / 1.55))
    xr, r = XR, R
    if y > 3.95:
        s = min(1, (y - 3.95) / .46)
        d = 1 - math.sqrt(max(0, 1 - s * s))
        w -= .40 * d
        xf -= .52 * d
        xr += .40 * d
        r = R + .18 * d
    return xf, xr, w, r


def surf(seg, val, y, off=0.0, shrink=0.0):
    """A point of the skin. seg: F front, B rear (val = z), L left, K right (val = x), corners FL RL RR FR (val 0..1)."""
    xf, xr, w, r = ring(y)
    w -= shrink * w
    r = min(r, w) if w > 1e-4 else 0
    flat = max(0, w - r)
    f = val / FLAT_Z if seg in ('F', 'B') else 0
    g = (val - SX0) / (SX1 - SX0) if seg in ('L', 'K') else 0
    a = val * math.pi / 2
    if seg == 'F':
        x, z = xf + BOW * (1 - f * f) * (1 - shrink), f * flat
        n = Vector((1, 0, 2 * BOW * f / max(flat, .2))).normalized()
    elif seg == 'B':
        x, z = xr, f * flat
        n = Vector((-1, 0, 0))
    elif seg in ('L', 'K'):
        x = xr + r + g * (xf - r - xr - r)
        z = -w if seg == 'L' else w
        n = Vector((0, 0, -1 if seg == 'L' else 1))
    else:
        c, s = math.cos(a), math.sin(a)
        if seg == 'FL':
            x, z, n = xf - r + r * c, -flat - r * s, Vector((c, 0, -s))
        elif seg == 'RL':
            x, z, n = xr + r - r * s, -flat - r * c, Vector((-s, 0, -c))
        elif seg == 'RR':
            x, z, n = xr + r - r * c, flat + r * s, Vector((-c, 0, s))
        else:
            x, z, n = xf - r + r * s, flat + r * c, Vector((s, 0, c))
    if y > 3.95:
        s = min(.97, (y - 3.95) / .46)
        n = (n * math.sqrt(1 - s * s) + Vector((0, s, 0))).normalized()
    p = Vector((x, y, z))
    return p + n * off, n


def side_uv(x, y, left):
    u = (5.2 - x) / 10.4 if left else (x + 5.2) / 10.4
    v = (y - .25) / 4.2
    return (u, .5 + v * .5 if left else v * .5)


def ends_uv(z, y, front):
    u = (1.25 - z) / 2.5 if front else (z + 1.25) / 2.5
    return (u * .5 if front else .5 + u * .5, (y - .25) / 4.2)


def skin_look(seg, val, p):
    """Material and UV of a point of the skin."""
    if p.y > 4.20:
        return 'paint_roof', ((p.x + 5.2) / 10.4, (p.z + 1.25) / 2.5)
    if seg in ('L', 'K'):
        return 'paint_side', side_uv(p.x, p.y, p.z < 0)
    if seg in ('F', 'B'):
        return 'paint_ends', ends_uv(p.z, p.y, seg == 'F')
    front = seg[0] == 'F'
    # Corners: the half nearer the flank takes the flank's painting.
    toward_side = {'FL': val > .5, 'RL': val < .5, 'RR': val > .5, 'FR': val < .5}[seg]
    if toward_side:
        return 'paint_side', side_uv(p.x, p.y, p.z < 0)
    return 'paint_ends', ends_uv(p.z, p.y, front)


# Window and door openings: (segment, from, to, bottom, top, kind)
LO, HI, ULO, UHI = 1.46, 2.33, 3.04, 3.86
OPEN = []
PITCH = 9.62 / 9
for i in range(9):
    x0 = -4.79 + i * PITCH + .055
    for s in 'LK':
        OPEN.append((s, x0, x0 + PITCH - .11, ULO, UHI, 'window'))
for a, b in [(-4.74, -3.78), (-3.68, -2.55), (-2.45, -1.47), (-1.37, -.47), (1.07, 1.96), (2.06, 2.95), (3.05, 3.86)]:
    OPEN.append(('L', a, b, LO, HI, 'window'))
for a, b in [(-4.74, -3.66), (-3.56, -2.50), (-2.40, -1.38), (-1.28, -.28), (-.18, .84), (.94, 1.95), (2.05, 3.05), (3.15, 3.88)]:
    OPEN.append(('K', a, b, LO, HI, 'window'))
OPEN.append(('K', 3.99, 4.80, LO - .04, HI + .03, 'window'))
OPEN.append(('L', 3.99, 4.82, .40, 2.35, 'door'))
OPEN.append(('L', -.35, .97, .40, 2.35, 'door'))
for a, b in [(-.985, -.045), (.045, .985)]:
    OPEN.append(('F', a, b, 1.47, 2.36, 'screen'))
    OPEN.append(('F', a, b, ULO, UHI + .02, 'window'))
    OPEN.append(('B', a, b, ULO, UHI, 'window'))
OPEN.append(('B', -.80, .80, 1.62, 2.30, 'window'))

ORDER = ['F0', 'FL', 'L', 'RL', 'B', 'RR', 'K', 'FR', 'F1']


def columns(fine):
    """Perimeter as a list of (seg, val), going front centre, left flank, rear, right flank, front."""
    cols = []
    for part in ORDER:
        if part[0] == 'F' and part[-1] in '01':
            seg, a, b = 'F', (0, -FLAT_Z) if part == 'F0' else (FLAT_Z, 0), None
            lo, hi = a
        elif part in ('L', 'K'):
            seg = part
            lo, hi = (SX1, SX0) if part == 'L' else (SX0, SX1)
        elif part == 'B':
            seg, lo, hi = 'B', -FLAT_Z, FLAT_Z
        else:
            seg = part
            n = (6 if not LOW else 3) if fine else 2
            cols += [(seg, i / n) for i in range(n + 1)]
            continue
        cuts = {lo, hi}
        for o in OPEN:
            if o[0] == seg:
                for e in (o[1], o[2]):
                    if min(lo, hi) < e < max(lo, hi):
                        cuts.add(e)
        if fine:
            if seg in ('L', 'K'):
                for axle in AXLES:
                    n = 6 if LOW else 14
                    for i in range(n + 1):
                        e = axle + ARCH_R * -math.cos(i * math.pi / n)
                        if min(lo, hi) < e < max(lo, hi):
                            cuts.add(e)
            else:
                for e in (-.5, 0, .5):
                    if min(lo, hi) < e < max(lo, hi):
                        cuts.add(e)
        vals = sorted(cuts, reverse=lo > hi)
        # Long runs are split so the livery's bow and the roof stay smooth.
        out = [vals[0]]
        for v in vals[1:]:
            n = max(1, int(abs(v - out[-1]) / (1.1 if seg in ('L', 'K') else .6)) + 1) if fine else 1
            start = out[-1]
            out += [start + (v - start) * (i + 1) / n for i in range(n)]
        cols += [(seg, v) for v in out]
    return cols


def arch_floor(x):
    y = SILL
    for axle in AXLES:
        d = abs(x - axle)
        if d < ARCH_R:
            y = max(y, WHEEL_Y + math.sqrt(ARCH_R ** 2 - d * d))
    return y


ROWS = [SILL, .40, .62, .93, 1.35, LO, 1.47, 1.62, 2.30, HI, 2.35, HI + .03, 2.70, ULO, UHI, UHI + .02, 3.95]
LINING_ROWS = [1.12, LO, HI, 2.42, ULO, UHI, 3.95]
ROOF_ROWS = [3.95 + .46 * math.sin(a) for a in (.33, .7, 1.1, 1.42)]


def inside_opening(seg, val, y):
    for o in OPEN:
        if o[0] == seg and o[1] < val < o[2] and o[3] < y < o[4]:
            return True
    return False


def shell(off, fine, mat_of, flip=False, rows=None, top=True):
    cols = columns(fine)
    rows = sorted(set(rows or ROWS))
    levels = rows + (ROOF_ROWS if not LOW else ROOF_ROWS[1::2])
    for i in range(len(cols) - 1):
        (sa, va), (sb, vb) = cols[i], cols[i + 1]
        if sa != sb:
            continue
        mid = (va + vb) / 2

        def pt(seg, val, y):
            if seg in ('L', 'K') and y < 1.35:
                p0, _ = surf(seg, val, y)
                low = arch_floor(p0.x)
                if low > SILL:
                    y = low + (y - SILL) / (1.35 - SILL) * (1.35 - low)
            return surf(seg, val, y, off)

        for j in range(len(levels) - 1):
            ya, yb = levels[j], levels[j + 1]
            if yb <= 3.96 and sa in 'LKFB' and inside_opening(sa, mid, (ya + yb) / 2):
                continue
            q = [pt(sa, va, ya), pt(sa, vb, ya), pt(sa, vb, yb), pt(sa, va, yb)]
            pts = [p for p, n in q]
            out = sum((n for p, n in q), Vector()) / 4
            if (pts[0] - pts[1]).length < 1e-5 and (pts[2] - pts[3]).length < 1e-5:
                continue
            looks = [mat_of(sa, v, p) for (v, p) in zip((va, vb, vb, va), pts)]
            mat = looks[0][0] if len({m for m, u in looks}) == 1 else mat_of(sa, mid, sum(pts, Vector()) / 4)[0]
            uvs = []
            for m, u in looks:
                uvs.append(u)
            if len({m for m, u in looks}) > 1:
                uvs = []
                for p in pts:
                    if mat == 'paint_side':
                        uvs.append(side_uv(p.x, p.y, p.z < 0))
                    elif mat == 'paint_roof':
                        uvs.append(((p.x + 5.2) / 10.4, (p.z + 1.25) / 2.5))
                    else:
                        uvs.append(ends_uv(p.z, p.y, p.x > 0))
            face(mat, pts, out=-out if flip else out, uvs=uvs)
    if not top:
        return
    # The crowned roof closes in rings toward the middle line.
    top_y = levels[-1]
    steps = [0, .5, 1.0] if LOW else [0, .4, .75, 1.0]
    for i in range(len(cols) - 1):
        (sa, va), (sb, vb) = cols[i], cols[i + 1]
        if sa != sb:
            continue
        for k in range(len(steps) - 1):
            q = []
            for val, s in ((va, steps[k]), (vb, steps[k]), (vb, steps[k + 1]), (va, steps[k + 1])):
                p, _ = surf(sa, val, top_y, 0, s)
                if s >= 1:
                    p.z = 0
                p.y = top_y + .045 * math.sin(s * math.pi / 2) + off
                q.append(p)
            keep = []
            for p in q:
                if not keep or (p - keep[-1]).length > 1e-5:
                    keep.append(p)
            if len(keep) > 2:
                mat = 'lining' if flip else 'paint_roof'
                face(mat, keep, out=(0, -1 if flip else 1, 0), uvs=[((p.x + 5.2) / 10.4, (p.z + 1.25) / 2.5) for p in keep])


def loop(a, b, c, d, rad, n):
    """A rounded rectangle from (a, c) to (b, d) as (val, y) points; every loop with the same n has the same count."""
    rad = max(.004, min(rad, (b - a) / 2 - .001, (d - c) / 2 - .001))
    pts = []
    for (cx, cy, start) in ((b - rad, d - rad, 0), (a + rad, d - rad, 90), (a + rad, c + rad, 180), (b - rad, c + rad, 270)):
        for i in range(n + 1):
            t = math.radians(start + 90 * i / n)
            pts.append((cx + rad * math.cos(t), cy + rad * math.sin(t)))
    return pts


def band(mat, seg, outer, inner, off_o, off_i, out_sign=1):
    n = len(outer)
    for k in range(n):
        j = (k + 1) % n
        q = [surf(seg, *outer[k], off_o), surf(seg, *outer[j], off_o), surf(seg, *inner[j], off_i), surf(seg, *inner[k], off_i)]
        pts = [p for p, _ in q]
        if (pts[0] - pts[1]).length < 1e-5 and (pts[2] - pts[3]).length < 1e-5:
            continue
        face(mat, pts, out=sum((m for _, m in q), Vector()) * out_sign)


def pane(mat, seg, a, b, c, d, off):
    uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
    q = [surf(seg, v, y, off) for v, y in ((a, c), (b, c), (b, d), (a, d))]
    # U runs to the viewer's right.
    if seg in ('F', 'L'):
        uv = [(1, 0), (0, 0), (0, 1), (1, 1)]
    face(mat, [p for p, _ in q], out=sum((n for _, n in q), Vector()), uvs=uv)


def bar(mat, seg, a, b, c, d, off, depth=.012):
    """A flat strip of trim on the skin, standing `off` proud, with its four edges closed."""
    pts = [surf(seg, v, y, off) for v, y in ((a, c), (b, c), (b, d), (a, d))]
    back = [surf(seg, v, y, off - depth) for v, y in ((a, c), (b, c), (b, d), (a, d))]
    n = sum((m for _, m in pts), Vector()).normalized()
    face(mat, [p for p, _ in pts], out=n)
    centre = sum((p for p, _ in pts), Vector()) / 4
    for i in range(4):
        j = (i + 1) % 4
        q = [pts[i][0], pts[j][0], back[j][0], back[i][0]]
        face(mat, q, out=sum(q, Vector()) / 4 - centre)


def windows():
    n = 1 if LOW else 2
    for seg, a, b, c, d, kind in OPEN:
        if kind == 'door':
            continue
        outer = loop(a - .018, b + .018, c - .018, d + .018, .11, n)
        lip = loop(a - .006, b + .006, c - .006, d + .006, .10, n)
        inner = loop(a + .022, b - .022, c + .022, d - .022, .085, n)
        trim = 'alu' if seg in ('L', 'K') else 'rubber'
        # An aluminium or rubber surround: a narrow face, then the rubber seat down to the glass.
        if LOW:
            band('rubber', seg, outer, inner, .008, .004)
        else:
            band(trim, seg, outer, lip, .002, .012)
            band('rubber', seg, lip, inner, .012, .004)
            band('rubber', seg, inner, inner, .004, -.026)
        pane('glass_screen' if kind == 'screen' else 'glass', seg, a + .02, b - .02, c + .02, d - .02, -.018)
        if seg in ('L', 'K') and b - a > .8:
            # Sliding top lights, as these buses had before air conditioning.
            t = d - (d - c) * .30
            bar('alu', seg, a + .03, b - .03, t - .014, t + .014, .004)
            bar('alu', seg, (a + b) / 2 - .012, (a + b) / 2 + .012, t + .016, d - .03, .002)
            if not LOW:
                bar('black', seg, (a + b) / 2 + .05, (a + b) / 2 + .13, t + .03, t + .055, .004, .01)
        elif kind == 'screen' and seg == 'F' and a > 0:
            # The nearside screen has a sliding vent along its top.
            bar('rubber', seg, a + .03, b - .03, d - .17, d - .145, .006)


def doors():
    for seg, a, b, c, d, kind in OPEN:
        if kind != 'door':
            continue
        n = 2 if LOW else 4
        band('alu', seg, loop(a - .03, b + .03, c - .03, d + .03, .05, n), loop(a + .004, b - .004, c + .004, d - .004, .035, n), .002, .012)
        band('rubber', seg, loop(a + .004, b - .004, c + .004, d - .004, .035, n), loop(a + .012, b - .012, c + .012, d - .012, .03, n), .012, -.045)
        mid = (a + b) / 2
        for l, r in ((a + .014, mid - .006), (mid + .006, b - .014)):
            # A folding leaf: glass above and below a middle rail, in a painted frame.
            frame = loop(l, r, c + .02, d - .02, .03, n)
            for y0, y1 in ((c + .10, c + .66), (c + .80, d - .10)):
                pane('glass', seg, l + .055, r - .055, y0, y1, -.036)
                band('rubber', seg, loop(l + .045, r - .045, y0 - .012, y1 + .012, .07, n), loop(l + .075, r - .075, y0 + .02, y1 - .02, .05, n), -.026, -.030)
            for y0, y1, x0, x1 in ((c + .02, c + .09, l, r), (c + .67, c + .79, l, r), (d - .09, d - .02, l, r),
                                   (c + .09, c + .67, l, l + .05), (c + .09, c + .67, r - .05, r),
                                   (c + .79, d - .09, l, l + .05), (c + .79, d - .09, r - .05, r)):
                q = [surf(seg, v, y, -.028) for v, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
                pts = [p for p, _ in q]
                face('paint_side', pts, out=(0, 0, -1), uvs=[side_uv(p.x, p.y, True) for p in pts])
            box('rubber', (surf(seg, r - .012 if l < mid - .1 else l + .012, c + 1.0, -.01)[0].x, (c + d) / 2, -W + .016), (.02, d - c - .06, .02))
        # Grab rails inside and the step well.
        for x in (a + .1, b - .1):
            tube('chrome', [(x, c + .15, -W + .1), (x, d - .2, -W + .1)], .019, 6)
        box('floor', (mid, .40, -W + .24), (b - a - .06, .05, .36))
        box('floor', (mid, .60, -W + .60), (b - a - .06, .05, .34))
        box('alu', (mid, .434, -W + .075), (b - a - .08, .012, .03))


HATCHES = (('K', -1.9, -.75, .42, .86), ('K', .35, 1.05, .42, .86), ('L', -2.3, -1.6, .44, .84), ('L', 1.55, 2.35, .44, .84))


def mouldings():
    """Raised strips: the waist and skirt mouldings, the roof gutter and the panel joints."""
    for seg in 'LKB' if not LOW else 'LK':
        lo, hi = (SX0, SX1) if seg != 'B' else (-FLAT_Z, FLAT_Z)
        for y in (.935, 2.415, 3.975):
            cuts = [lo, hi]
            stops = []
            for o in OPEN:
                if o[0] == seg and o[3] < y < o[4]:
                    stops.append((o[1] - .035, o[2] + .035))
            if seg in 'LK' and y < ARCH_R + WHEEL_Y:
                # The waist moulding stops at each wheel arch.
                half = math.sqrt(ARCH_R ** 2 - (y - WHEEL_Y) ** 2) + .045
                stops += [(a - half, a + half) for a in AXLES]
            x = lo
            for s0, s1 in sorted(stops) + [(hi, hi)]:
                if s0 - x > .03:
                    h = .011 if y < 3 else .016
                    bar('alu' if y < 3 else 'rubber', seg, x, s0, y - h, y + h, .009 if y < 3 else .022, .02)
                x = max(x, s1)
    # Corner mouldings carry the same lines round the four corners.
    for seg in () if LOW else ('FL', 'RL', 'RR', 'FR'):
        for y, mat, h, off in ((.935, 'alu', .011, .009), (2.415, 'alu', .011, .009), (3.975, 'rubber', .016, .022)):
            n = 3 if LOW else 6
            for i in range(n):
                bar(mat, seg, i / n, (i + 1) / n, y - h, y + h, off, .02)
    for y, mat, h, off in ((3.975, 'rubber', .016, .022), (2.415, 'alu', .011, .009)):
        bar(mat, 'F', -FLAT_Z, FLAT_Z, y - h, y + h, off, .02)
    if LOW:
        return
    # Panel joints: a 4 mm shadow line, proud of the skin by 2 mm.
    for seg in 'LK':
        for x in (-4.79 + i * PITCH for i in range(10)):
            for y0, y1 in ((2.44, 2.99), (.43, .915), (.955, 1.40)):
                if x < SX0 + .02 or x > SX1 - .02:
                    continue
                if y0 < 2 and (arch_floor(x) > SILL or inside_opening(seg, x, 1.0)):
                    continue
                if y0 < 2 and y1 < .95 and any(h[0] == seg and h[1] - .01 < x < h[2] + .01 for h in HATCHES):
                    continue
                bar('gap', seg, x - .0022, x + .0022, y0, y1, .002, .004)
    # Hatches low on the flanks: battery box, fuel filler and the stair-side locker.
    for seg, a, b, c, d in HATCHES:
        for r in ((a, b, c, c + .006), (a, b, d - .006, d), (a, a + .006, c + .009, d - .009), (b - .006, b, c + .009, d - .009)):
            bar('gap', seg, *r, .0035, .004)
        for x in (a + .08, b - .08):
            bar('alu', seg, x - .03, x + .03, d - .055, d - .035, .012, .012)
    # A louvred engine vent behind the front door.
    for i in range(7):
        bar('gap', 'K', 3.98, 4.3, .98 + i * .045, 1.0 + i * .045, .004, .006)


def arches():
    n = 8 if LOW else 16
    for axle in AXLES:
        for s in (-1, 1):
            a0 = math.asin((SILL - WHEEL_Y) / ARCH_R)
            angles = [a0 + (math.pi - 2 * a0) * i / n for i in range(n + 1)]
            # A rolled black lip round the arch, then a deep dark well behind the wheel.
            tube('black', [(axle + (ARCH_R + .012) * math.cos(a), WHEEL_Y + (ARCH_R + .012) * math.sin(a), s * (W + .004)) for a in angles], .026, 6)
            inner = s * .60
            for i in range(n):
                p, q = angles[i], angles[i + 1]
                e = lambda t, z: (axle + ARCH_R * math.cos(t), WHEEL_Y + ARCH_R * math.sin(t), z)
                face('under', [e(p, s * (W - .01)), e(q, s * (W - .01)), e(q, inner), e(p, inner)],
                     out=(-math.cos((p + q) / 2), -math.sin((p + q) / 2), 0))
                face('under', [e(p, inner), e(q, inner), (axle, WHEEL_Y, inner)], out=(0, 0, s))


# ---------------------------------------------------------------- wheels

def wheel(x, z, side, inner=False, front=False):
    n = 16 if LOW else 28
    a = (0, 0, side)
    h = .14
    profile = [(.305, -h + .02), (.40, -h - .012), (.485, -h + .004), (.512, -h + .025), (.525, -.075), (.525, -.050),
               (.506, -.044), (.506, -.030), (.525, -.024), (.525, .024), (.506, .030), (.506, .044), (.525, .050),
               (.525, .075), (.512, h - .025), (.485, h - .004), (.452, h + .006), (.44, h + .015), (.428, h + .005), (.36, h + .009), (.305, h - .02)]
    if LOW or inner:
        profile = [(.305, -h + .02), (.43, -h - .012), (.512, -h + .025), (.525, -.07), (.525, .07), (.512, h - .025), (.43, h + .012), (.305, h - .02)]
        n = 14

    def tread(i, k, r, along):
        # Notched shoulders, so the tread breaks the silhouette.
        if not (LOW or inner) and i in (4, 13) and k % 2:
            r -= .012
        return r, along

    revolve('tyre', (x, WHEEL_Y, z), a, profile, n, tread)
    if inner:
        return
    # A pressed steel disc wheel: flange, deep well, dished centre and hub.
    if front:
        disc = [(.318, h - .03), (.308, h + .012), (.29, h + .016), (.278, h - .01), (.262, h - .04), (.24, h - .045), (.175, h - .01),
                (.16, h + .0), (.115, h + .002), (.11, h + .05), (.085, h + .085), (.04, h + .098), (.0, h + .1)]
    else:
        disc = [(.318, h - .03), (.308, h + .012), (.29, h + .016), (.278, h - .02), (.262, h - .09), (.23, h - .115), (.18, h - .12),
                (.165, h - .11), (.125, h - .105), (.118, h - .03), (.1, h - .012), (.05, h - .006), (.0, h - .004)]
    revolve('rim', (x, WHEEL_Y, z), a, disc, 14 if LOW else 24)
    if LOW:
        return
    face_h = h - .012 if front else h - .112
    for k in range(10):
        t = k * math.tau / 10
        p = (x + .145 * math.cos(t), WHEEL_Y + .145 * math.sin(t))
        revolve('chrome', (p[0], p[1], z + side * (face_h - .004)), a, [(.016, 0), (.016, .028), (.009, .034), (.0, .034)], 6)
    for k in range(8):
        t = (k + .5) * math.tau / 8
        rad, hh = (.212, h - .024) if front else (.212, h - .114)
        c = (x + rad * math.cos(t), WHEEL_Y + rad * math.sin(t), z + side * hh)
        revolve('gap', c, a, [(.032, 0), (.028, .004), (.0, .004)], 8)
    tube('rubber', [(x + .25, WHEEL_Y - .12, z + side * (h - .04)), (x + .29, WHEEL_Y - .15, z + side * (h + .02))], .008, 5)


def running_gear():
    for s in (-1, 1):
        wheel(AXLES[1], s * 1.035, s, front=True)
        wheel(AXLES[0], s * 1.05, s)
        wheel(AXLES[0], s * .73, s, inner=True)
    for x in AXLES:
        tube('under', [(x, WHEEL_Y, -.95), (x, WHEEL_Y, .95)], .07, 8)
    revolve('under', (AXLES[0], WHEEL_Y, -.2), (0, 0, 1), [(.0, 0), (.14, .05), (.19, .18), (.14, .31), (.0, .36)], 12)
    for s in (-.45, .45):
        box('under', (0, .33, s), (9.4, .14, .08))
        for x in AXLES:
            for i, ln in enumerate((1.1, .9, .7)):
                box('under', (x, .34 - i * .022, s * 1.45), (ln, .018, .08))
    for x in (-4.2, -1.8, -.4, 1.4, 2.4, 4.4):
        box('under', (x, .34, 0), (.09, .1, .9))
    box('under', (1.2, .26, .85), (1.1, .3, .45), .04)     # fuel tank
    box('under', (4.35, .36, 0), (.8, .34, .95), .06)      # sump and gearbox under the front engine
    tube('under', [(4.0, .30, .35), (2.0, .24, .45), (-1.0, .24, .55)], .05, 8)
    tube('under', [(-1.0, .24, .55), (-2.0, .24, .55)], .14, 10)
    tube('under', [(-2.0, .24, .55), (-2.5, .2, .35), (-3.6, .2, .35), (-4.4, .24, .7), (-5.14, .24, .72)], .048, 8, caps=False)
    revolve('black', (-5.14, .24, .72), (-1, 0, 0), [(.048, 0), (.056, .005), (.05, .05), (.034, .05), (.028, .0)], 10)
    for x in (AXLES[0] - .74, AXLES[1] - .74):
        for s in (-1, 1):
            box('rubber', (x, .25, s * 1.02), (.03, .42, .36), .006)
    # The floor of the lower saloon closes the underside.
    floor_plan('under', -5.0, 3.8, .52, .95)


# ---------------------------------------------------------------- inside

def floor_plan(mat, x0, x1, y, half):
    """A floor slab that runs between the wheel wells and only beside them where there is no wheel."""
    box(mat, ((x0 + x1) / 2, y, 0), (x1 - x0, .05, 1.176))
    gaps = [(a - ARCH_R - .03, a + ARCH_R + .03) for a in AXLES]
    x = x0
    for g0, g1 in gaps + [(x1, x1)]:
        end = min(g0, x1)
        if end - x > .05:
            for s in (-1, 1):
                box(mat, ((x + end) / 2, y, s * (.592 + half) / 2), (end - x, .05, half - .592))
        x = max(x, g1)


def seat(x, y, z, wide):
    """A forward-facing bench: cushion, shaped back, grab rail and frame."""
    if LOW:
        box('seat', (x, y + .42, z), (.4, .08, wide))
        box('seat', (x - .2, y + .7, z), (.07, .5, wide))
        return
    box('seat', (x, y + .43, z), (.4, .09, wide), .025)
    box('seat', (x - .215, y + .70, z), (.085, .50, wide), .028, turn=('Z', .09))
    tube('chrome', [(x - .235, y + .93, z - wide / 2 + .03), (x - .25, y + 1.005, z - wide / 2 + .07),
                    (x - .25, y + 1.005, z + wide / 2 - .07), (x - .235, y + .93, z + wide / 2 - .03)], .014, 5, caps=False)
    box('under', (x - .02, y + .197, z), (.05, .406, .05))


def person(x, y, z, shirt, turn=0.0, standing=False):
    """A plain seated passenger: hips, chest, neck, head with hair, and arms in the lap."""
    n = 6 if LOW else 9
    revolve(shirt, (x - .08, y + .48, z), (0.06, 1, 0), [(.0, 0), (.15, .02), (.14, .18), (.175, .38), (.19, .48), (.12, .56), (.05, .59)], n)
    revolve('skin', (x - .045, y + 1.06, z), (0, 1, 0), [(.048, -.02), (.048, .05), (.082, .09), (.098, .17), (.09, .23), (.05, .27), (.0, .28)], n)
    revolve('hair', (x - .058, y + 1.19, z), (-.25, 1, turn), [(.104, 0), (.103, .05), (.08, .11), (.04, .135), (.0, .14)], n)
    if LOW:
        return
    for s in (-1, 1):
        tube(shirt, [(x - .08, y + .99, z + s * .185), (x - .03, y + .72, z + s * .225), (x + .06, y + .62, z + s * .17)], .045, 6)
        tube('skin', [(x + .06, y + .62, z + s * .17), (x + .2, y + .6, z + s * .07)], .033, 6)
        tube('trousers', [(x - .03, y + .5, z + s * .09), (x + .3, y + .52, z + s * .1), (x + .34, y + .12, z + s * .1)], .07, 6)


def saloon():
    lining_look = lambda seg, v, p: ('lining', (0, 0))
    shell(-.045, False, lining_look, flip=True, rows=LINING_ROWS, top=not LOW)
    # Floors. The upper one stops short of the lining and leaves the stair well open.
    floor_plan('floor', -5.0, 3.8, .74, 1.15)
    for c, s in (((-.55, 2.50, 0), (8.9, .09, 2.34)), ((4.45, 2.50, -.30), (1.08, .09, 1.74))):
        box('floor', c, s)
    for x in AXLES:
        for s in (-1, 1):
            box('lining', (x, 1.14, s * .88), (1.33, .06, .54), .02)
            box('lining', (x, .94, s * .595), (1.33, .37, .02))
    # Upper deck: nine rows each side, an aisle between.
    for i in range(9):
        x = -4.35 + i * .96
        for s in (-1, 1):
            if i == 8 and s == 1:
                continue
            seat(x, 2.545, s * .66, .86)
    for x in (-4.45, -3.55, -2.6, -1.6, 1.55, 2.45):
        for s in (-1, 1):
            seat(x, .765 if abs(x - AXLES[0]) > .8 else 1.05, s * .70, .80)
    for x in (-.85,):
        seat(x, .765, .70, .80)
    # Stanchions, ceiling rails and the lamps along the roof.
    for x in (-3.6, -1.7, 1.2, 3.0):
        tube('chrome', [(x, .77, .24), (x, 2.45, .24)], .018, 6)
        tube('chrome', [(x, 2.55, -.24), (x, 4.24, -.24)], .018, 6)
    for y, s in ((2.38, -.3), (2.38, .3), (4.2, -.3), (4.2, .3)):
        tube('chrome', [(-4.6, y, s), (4.3, y, s)], .015, 6)
    for y in (2.44, 4.30):
        for i in range(6):
            box('lamp', (-3.8 + i * 1.4, y - .004, 0), (.5, .03, .14), .008)
    # Stairs rising forward to aft behind the driver.
    for i in range(8):
        box('floor', (4.0 - i * .22, .86 + i * .21, .66), (.24, .04, .78))
        box('lining', (3.9 - i * .22, .77 + i * .21, .66), (.03, .17, .772))
        box('alu', (4.115 - i * .22, .886 + i * .21, .66), (.02, .008, .76))
    tube('chrome', [(4.2, 1.6, .26), (2.2, 3.4, .26)], .02, 6)
    # The driver's cab on the right: partition, dash, wheel, column and seat.
    box('lining', (3.9, 1.2, .66), (.05, .9, .9))
    box('black', (4.93, 1.34, .55), (.16, .22, .95), .04)
    box('black', (4.86, 1.47, .55), (.1, .06, .3), .02)
    for z in (.42, .55, .68):
        revolve('alu', (4.775, 1.36, z), (-1, .35, 0), [(.045, 0), (.04, .008), (.0, .008)], 10)
    wc, tilt = Vector((4.58, 1.45, .55)), Vector((-.5, 1, 0)).normalized()
    u, v = tilt.orthogonal().normalized(), None
    v = tilt.cross(u)
    k = 12 if LOW else 28
    tube('black', [wc + (u * math.cos(i * math.tau / k) + v * math.sin(i * math.tau / k)) * .25 for i in range(k + 1)], .017, 6, caps=False)
    for i in range(3):
        t = i * math.tau / 3
        tube('black', [wc, wc + (u * math.cos(t) + v * math.sin(t)) * .25], .012, 5)
    tube('black', [wc, (4.82, 1.0, .55)], .03, 8)
    box('seat', (4.18, 1.22, .55), (.42, .1, .48), .03)
    box('seat', (3.99, 1.55, .55), (.09, .62, .48), .035)
    person(4.28, .84, .55, 'uniform')
    box('black', (4.23, 2.145, .55), (.2, .045, .2), .015)   # the driver's cap
    box('under', (4.3, 1.12, 0), (1.3, .6, .414), .08)        # engine cover beside the driver
    box('floor', (4.45, .74, .0), (1.2, .05, 1.16))
    # A few riders.
    for x, y, z, c in ((-4.3, 2.545, -.78, 'cloth'), (-2.4, 2.545, .8, 'uniform'), (-.5, 2.545, -.55, 'trousers'),
                       (1.4, 2.545, .75, 'cloth'), (3.3, 2.545, -.76, 'seatshirt'), (3.3, 2.545, -.42, 'cloth'),
                       (-2.6, .765, -.82, 'cloth'), (1.55, .765, .78, 'trousers')):
        person(x, y, z, c)


# ---------------------------------------------------------------- front, rear and fittings

def plane(mat, c, n, wide, high, uv):
    """A flat printed face at c looking along n (horizontal), with an atlas cell uv = (u0, v0, u1, v1)."""
    n = vec(n).normalized()
    right = Vector((0, 1, 0)).cross(n)
    c = vec(c)
    pts = [c - right * wide / 2 - Vector((0, high / 2, 0)), c + right * wide / 2 - Vector((0, high / 2, 0)),
           c + right * wide / 2 + Vector((0, high / 2, 0)), c - right * wide / 2 + Vector((0, high / 2, 0))]
    u0, v0, u1, v1 = uv
    face(mat, pts, out=n, uvs=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def cell(x, y, w, h):
    """A cell of the 1024 x 512 lettering sheet, given in its pixels from the top left."""
    return (x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512)


def lamp(p, r, lens, n=(1, 0, 0), deep=.07):
    """Chrome bezel, a dished reflector with its bulb, and a domed lens in front."""
    n = vec(n).normalized()
    p = vec(p)
    seg = 8 if LOW else 14
    revolve('chrome', p, n, [(r + .022, -.01), (r + .02, .024), (r + .004, .03), (r, .018)], seg)
    # Walked from the rim inward and back, so the dish faces forward.
    revolve('reflector', p, n, [(r, .018), (r * .8, -.006), (r * .5, -.024), (r * .2, -.033), (.0, -.035)], seg)
    if not LOW:
        revolve('lamp', p, n, [(.016, -.032), (.014, -.008), (.0, -.004)], 8)
    revolve(lens, p, n, [(r, .02), (r * .86, .034), (r * .55, .046), (.0, .053)], seg)


def front_and_rear():
    fx = lambda z: surf('F', z, 1.0)[0].x
    # Radiator grille: a dark recess, a frame and horizontal slats with two uprights.
    gx = XF + BOW + .004
    box('gap', (gx - .007, .93, 0), (.036, .62, 1.232))
    for y in (.612, 1.248):
        box('black', (gx + .022, y, 0), (.05, .035, 1.30), .008)
    for z in (-.628, .628):
        box('black', (gx + .019, .93, z), (.044, .59, .035), .008)
    for i in range(10):
        box('black', (gx + .026, .66 + i * .06, 0), (.022, .022, 1.2), .004)
    for z in (-.2, .2):
        box('black', (gx + .042, .93, z), (.012, .582, .03), .003)
    revolve('chrome', (gx + .048, 1.16, 0), (1, 0, 0), [(.06, 0), (.055, .012), (.02, .016), (.0, .016)], 14)
    for s in (-1, 1):
        x = fx(s * .87)
        box('black', (x + .004, .84, s * .865), (.035, .50, .25), .012)
        lamp((x + .03, .72, s * .865), .088, 'lens_clear')
        lamp((x + .026, .96, s * .83), .042, 'lens_clear', deep=.03)
        box('chrome', (x + .026, .985, s * .935), (.03, .12, .085), .012)
        box('lens_amber', (x + .046, .985, s * .935), (.016, .095, .062), .008)
        # Marker lamps high on the corners and lower reflectors.
        lamp((surf('F', s * .9, 2.52)[0].x + .012, 2.52, s * .9), .028, 'lens_amber')
    # Bumper: a rounded bar swept round both corners, with a rubber rubbing strip.
    n = 3 if LOW else 6
    path = [('FL', 1 - i / n) for i in range(n + 1)] + [('F', -FLAT_Z + i * FLAT_Z / 4) for i in range(1, 5)]
    # One half from the near flank to the middle, then its mirror image for the other side.
    pts = [surf(seg, v, .42, .035)[0] for seg, v in path]
    pts += [Vector((p.x, p.y, -p.z)) for p in pts[:-1]][::-1]
    tube('red', pts, .085, 8)
    tube('rubber', [p + Vector((.0, .0, 0)) + Vector((p.x - 4.85, 0, p.z)).normalized() * .083 for p in pts], .022, 5)
    # Number plate, white at the front, and the depot's fleet number.
    plane('letters', (XF + BOW + .014, 1.345, -.28), (1, 0, 0), .50, .115, cell(0, 256, 440, 100))
    box('black', (XF + BOW + .004, 1.345, -.28), (.012, .135, .52), .004)
    plane('letters', (XF + BOW + .004, 2.90, 0), (1, 0, 0), .34, .085, cell(440, 256, 240, 60))
    # Destination and route blinds in one glazed box between the decks.
    box('rubber', (surf('F', 0, 2.64)[0].x + .004, 2.66, 0), (.03, .42, 1.82), .012)
    bx = surf('F', 0, 2.64)[0].x + .022
    plane('blind', (bx, 2.66, .24), (1, 0, 0), 1.20, .34, cell(0, 0, 720, 200))
    plane('blind', (bx, 2.66, -.64), (1, 0, 0), .46, .34, cell(736, 0, 272, 200))
    # Windscreen wipers hang from above, as on the Alexander body.
    for a, b, c in (((2.40, -.42), (1.88, -.62), -.62), ((2.40, .52), (1.90, .34), .34)):
        x = surf('F', a[1], 2.36)[0].x + .05
        tube('black', [(x - .02, a[0], a[1]), (x, b[0], b[1])], .010, 5)
        tube('black', [(x, b[0] + .22, b[1] + .035), (x, b[0] - .24, b[1] - .05)], .008, 5)
        tube('rubber', [(x - .024, b[0] + .22, b[1] + .035), (x - .024, b[0] - .24, b[1] - .05)], .006, 4)
        revolve('chrome', (x - .045, a[0], a[1]), (1, 0, 0), [(.022, 0), (.018, .03), (.0, .032)], 8)
    # Mirrors on bent arms at both front corners.
    for s in (-1, 1):
        tube('black', [(5.0, 2.30, s * 1.19), (5.25, 2.34, s * 1.30), (5.33, 2.22, s * 1.36), (5.33, 1.98, s * 1.36)], .016, 6)
        tube('black', [(5.02, 1.58, s * 1.19), (5.25, 1.66, s * 1.32), (5.33, 1.78, s * 1.36)], .012, 5)
        box('white', (5.34, 1.93, s * 1.375), (.10, .40, .185), .035)
        plane('mirror', (5.288, 1.93, s * 1.375), (-1, 0, -s * .12), .15, .35, (0, 0, 1, 1))
    # Rear: engine-less tail with an emergency window, lamps, plate and route box.
    for s in (-1, 1):
        box('black', (XR - .012, .99, s * .95), (.03, .52, .17), .012)
        for y, m in ((1.13, 'lens_amber'), (.985, 'lens_red'), (.84, 'lens_red')):
            lamp((XR - .03, y, s * .95), .052, m, n=(-1, 0, 0))
        box('lens_red', (XR - .016, .58, s * .9), (.02, .07, .12), .006)
        box('lens_red', (XR - .015, 2.53, s * .9), (.02, .05, .09), .006)
    box('black', (XR - .010, .78, 0), (.016, .17, .56), .005)
    plane('letters', (XR - .019, .78, 0), (-1, 0, 0), .50, .13, cell(0, 372, 440, 112))
    box('rubber', (XR - .006, 2.66, 0), (.024, .36, .54), .01)
    plane('blind', (XR - .022, 2.66, 0), (-1, 0, 0), .46, .30, cell(736, 0, 272, 200))
    path = [('RL', i / n) for i in range(n + 1)] + [('B', -FLAT_Z + i * FLAT_Z / 2) for i in range(1, 4)] + [('RR', i / n) for i in range(n + 1)]
    pts = [surf(seg, v, .42, .035)[0] for seg, v in path]
    tube('red', pts, .072, 8)
    tube('rubber', [p + Vector((p.x + 4.85, 0, p.z)).normalized() * .070 for p in pts], .02, 5)
    # Engine bay flap on the tail.
    for r in ((-.72, .72, 1.24, 1.246), (-.72, .72, 1.45, 1.456), (-.72, -.714, 1.249, 1.447), (.714, .72, 1.249, 1.447)):
        bar('gap', 'B', *r, .0035, .004)


def fittings():
    # Advert boards between the decks, in thin alloy frames.
    for seg in 'LK':
        a, b, c, d = -3.55, 2.75, 2.47, 2.975
        left = seg == 'L'
        q = [surf(seg, v, y, .006)[0] for v, y in ((a, c), (b, c), (b, d), (a, d))]
        uv = [(1, 0), (0, 0), (0, 1), (1, 1)] if left else [(0, 0), (1, 0), (1, 1), (0, 1)]
        face('advert', q, out=(0, 0, -1 if left else 1), uvs=uv)
        for r in ((a - .02, b + .02, d, d + .02), (a - .02, b + .02, c - .02, c), (a - .02, a, c + .003, d - .003), (b, b + .02, c + .003, d - .003)):
            bar('alu', seg, *r, .012, .012)
    # Fleet number on each flank, side route box by the front door, side repeaters and fuel cap.
    plane('letters', (4.40, 2.90, -W - .006), (0, 0, -1), .34, .085, cell(440, 256, 240, 60))
    plane('letters', (4.40, 2.90, W + .006), (0, 0, 1), .34, .085, cell(440, 256, 240, 60))
    box('rubber', (3.45, 2.66, -W - .004), (.52, .36, .024), .01)
    plane('blind', (3.45, 2.66, -W - .02), (0, 0, -1), .44, .29, cell(736, 0, 272, 200))
    for x, y in ((4.93, 1.15), (.0, .62), (-4.9, 1.1)):
        for s in (-1, 1):
            box('lens_amber', (x, y, s * (W + .011)), (.1, .06, .018), .008)
    revolve('black', (.9, .62, W), (0, 0, 1), [(.075, 0), (.07, .02), (.03, .026), (.0, .026)], 14)
    # Roof hatches and vents.
    for x in (-3.2, -.3, 2.4):
        box('white', (x, 4.475, 0), (.78, .05, .66), .02)
        box('white', (x, 4.505, 0), (.62, .018, .5), .008)


def lean(p):
    return (p[0], -p[2], p[1])


def export(path):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    tris = 0
    for name, faces in parts.items():
        bm = bmesh.new()
        uvl = bm.loops.layers.uv.new('UVMap')
        for pts, uvs in faces:
            vs = [bm.verts.new(lean(p)) for p in pts]
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            for lp, uv in zip(f.loops, uvs):
                lp[uvl].uv = uv
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004)
        tris += sum(len(f.verts) - 2 for f in bm.faces)
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(38))
        mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        mesh.materials.append(mat)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, mesh))
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_normals=True,
                              export_texcoords=True, export_materials='EXPORT', export_animations=False)
    print('BUS', os.path.basename(path), 'triangles', tris, {n: sum(len(p) - 2 for p, _ in f) for n, f in parts.items()})


def build(low, name):
    global LOW
    LOW = low
    parts.clear()
    shell(0, True, skin_look)
    windows()
    doors()
    mouldings()
    arches()
    running_gear()
    saloon()
    front_and_rear()
    fittings()
    export(os.path.join(HERE, '..', name))


build(False, 'bus.glb')
build(True, 'bus-low.glb')
