"""The second-generation Toyota Coaster (BB20, 1982 to 1992) as a Hong Kong public light bus.

    blender -b -P components/vehicles/minibus/model.py

Writes minibus.glb and minibus-phone.glb beside this file. Points below are in game axes: x forward, y up, z to the
driver's side (right-hand drive), metres, origin on the road under the middle. Window, door, lamp and wheel places
were read off a period-model photograph with a fitted camera; README.md names it. Meshes are named after their
finish, which index.ts supplies.
"""
import math
import os
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

HERE = os.path.dirname(os.path.abspath(__file__))
HALF, FRONT, REAR, RF, RR = 1.0, 3.09, -3.09, .15, .2
SILL, WALL = .43, 2.25
AXLE_F, AXLE_R, TYRE, ARCH = 1.96, -1.27, .375, .455

low = False
parts = {}
# Corner normals taken from the body's form, so uneven triangles do not show in the gloss. Keyed like `parts`.
forms = {}


def seg(n):
    """Fewer divisions on the phone model."""
    return max(3, n // 2) if low else n


def V(x, y, z):
    return Vector((x, y, z))


def tri(mat, a, b, c, out=None, normals=None):
    """One triangle, turned to face along `out`."""
    n = (b - a).cross(c - a)
    if n.length < 1e-10:
        return
    if out is not None and n.dot(out) < 0:
        b, c = c, b
        if normals:
            normals = (normals[0], normals[2], normals[1])
    parts.setdefault(mat, []).append((a.copy(), b.copy(), c.copy()))
    forms.setdefault(mat, []).append(normals)


def quad(mat, a, b, c, d, out=None):
    tri(mat, a, b, c, out)
    tri(mat, a, c, d, out)


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def lerp_table(t, table):
    if t <= table[0][0]:
        return table[0][1]
    for (a, va), (b, vb) in zip(table, table[1:]):
        if t <= b:
            return va + (vb - va) * (t - a) / (b - a)
    return table[-1][1]


# ---------------------------------------------------------------- the body's form

def front_x(y):
    return lerp_table(y, [(0, 3.075), (.55, FRONT), (1.30, FRONT), (1.37, 3.05), (1.43, 2.955), (2.15, 2.765), (2.25, 2.72)])


def rear_x(y):
    return lerp_table(y, [(0, -3.07), (.6, REAR), (1.45, REAR), (2.15, -3.03), (2.25, -3.0)])


def half_w(y):
    return lerp_table(y, [(0, .975), (.55, .99), (.95, HALF), (1.42, HALF), (2.15, .962), (2.25, .952)])


# The plan outline is walked from the middle of the tail, along the near (-z) side, round the nose and back.
ARC_F, ARC_R = math.pi / 2 * RF, math.pi / 2 * RR
LEGS = [HALF - RR, ARC_R, (FRONT - RF) - (REAR + RR), ARC_F, 2 * (HALF - RF), ARC_F, (FRONT - RF) - (REAR + RR), ARC_R, HALF - RR]
TOTAL = sum(LEGS)


def plan(s):
    s = max(0.0, min(TOTAL, s))
    for i, length in enumerate(LEGS):
        if s <= length or i == 8:
            break
        s -= length
    if i == 0:
        return REAR, -s
    if i == 1:
        a = s / RR
        return REAR + RR - RR * math.cos(a), -(HALF - RR) - RR * math.sin(a)
    if i == 2:
        return REAR + RR + s, -HALF
    if i == 3:
        a = s / RF
        return FRONT - RF + RF * math.sin(a), -(HALF - RF) - RF * math.cos(a)
    if i == 4:
        return FRONT, -(HALF - RF) + s
    if i == 5:
        a = s / RF
        return FRONT - RF + RF * math.cos(a), (HALF - RF) + RF * math.sin(a)
    if i == 6:
        return FRONT - RF - s, HALF
    if i == 7:
        a = s / RR
        return REAR + RR - RR * math.sin(a), (HALF - RR) + RR * math.cos(a)
    return REAR, (HALF - RR) - s


def s_near(x):
    """Perimeter position of x on the near side, the door side."""
    return LEGS[0] + LEGS[1] + (x - (REAR + RR))


def s_off(x):
    return sum(LEGS[:6]) + (FRONT - RF - x)


def s_front(z):
    return sum(LEGS[:4]) + (z + HALF - RF)


def s_rear(z):
    return -z if z <= 0 else TOTAL - z


def place(x, y, z):
    """A nominal plan point at height y, with the rake and the lean of the body."""
    x += (front_x(y) - FRONT) * smooth((x - 2.55) / .4)
    x += (rear_x(y) - REAR) * smooth((-2.55 - x) / .4)
    return V(x, y, z * half_w(y) / HALF)


def flank(y):
    """The pressed swage lines along the lower panels."""
    return -.009 * sum(max(0, 1 - abs(y - c) / .022) for c in (.66, .99))


def normal(s, y):
    e = .004
    ey = .02
    a = place(*((plan(s + e)[0], y, plan(s + e)[1]))) - place(*((plan(s - e)[0], y, plan(s - e)[1])))
    x, z = plan(s)
    b = place(x, y + ey, z) - place(x, y - ey, z)
    n = b.cross(a)
    out = V(x, 0, z * 3)
    if n.dot(out) < 0:
        n.negate()
    return n.normalized()


def shaded(s, y):
    """The wall's normal with the tilt of the swage lines."""
    n = normal(s, y)
    slope = (flank(y + .006) - flank(y - .006)) / .012
    return (n - V(0, slope, 0)).normalized()


def wall(s, y, d=0.0):
    x, z = plan(s)
    return place(x, y, z) + normal(s, y) * (d + flank(y))


# ---------------------------------------------------------------- flat drawing on the wall (s, y)

def rrect(s0, s1, y0, y1, r, n=4):
    """A rounded rectangle, anticlockwise."""
    pts = []
    r = min(r, (s1 - s0) / 2, (y1 - y0) / 2)
    for cx, cy, a0 in [(s1 - r, y0 + r, -90), (s1 - r, y1 - r, 0), (s0 + r, y1 - r, 90), (s0 + r, y0 + r, 180)]:
        for k in range(seg(n) + 1):
            a = math.radians(a0 + 90 * k / seg(n))
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def densify(loop, step=.18):
    out = []
    for i, a in enumerate(loop):
        b = loop[(i + 1) % len(loop)]
        k = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / (step * (1.6 if low else 1))))
        out += [(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k) for j in range(k)]
    return out


def thin(loop):
    """Drop points that lie on a straight run of the flat part of a flank; the curve there is slight."""
    out = [loop[0]]
    for i in range(1, len(loop)):
        a, b, c = out[-1], loop[i], loop[(i + 1) % len(loop)]
        cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(cross) > 1e-6 or math.hypot(c[0] - a[0], c[1] - a[1]) > .3:
            out.append(b)
    return out


def inside(p, loop):
    x, y, hit = p[0], p[1], False
    for i, a in enumerate(loop):
        b = loop[i - 1]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]:
            hit = not hit
    return hit


def near_edge(p, loops, gap):
    for loop in loops:
        for i, a in enumerate(loop):
            b = loop[i - 1]
            dx, dy = b[0] - a[0], b[1] - a[1]
            t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy + 1e-12)))
            if math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < gap:
                return True
    return False


bends = [(sum(LEGS[:i]), sum(LEGS[:i + 1])) for i in (1, 3, 5, 7)]


def fill(outline, holes, rows, cols):
    """Triangles of a drawing with holes, with points on the rows and columns so curved surfaces stay curved."""
    loops = [outline] + holes
    pts, edges = [], []
    for loop in loops:
        base = len(pts)
        pts += loop
        edges += [(base + i, base + (i + 1) % len(loop)) for i in range(len(loop))]
    for y in rows:
        for x in cols:
            p = (x, y)
            if inside(p, outline) and not any(inside(p, h) for h in holes) and not near_edge(p, loops, .018):
                pts.append(p)
    # Round the corners of the body each column of points is tied into a chain, or a long triangle from a window's
    # edge would cut the corner off as a chord.
    for lo, hi in bends:
        column = {}
        for i, (x, y) in enumerate(pts):
            if lo - 1e-4 <= x <= hi + 1e-4:
                column.setdefault(round(x, 4), []).append((y, i))
        for chain in column.values():
            chain.sort()
            for (y0, i), (y1, j) in zip(chain, chain[1:]):
                mid = (pts[i][0], (y0 + y1) / 2)
                if y1 - y0 < .5 and inside(mid, outline) and not any(inside(mid, h) for h in holes):
                    edges.append((i, j))
    # Heights are stretched while triangulating, so the triangles lie along the rows and the swage lines stay straight.
    verts, _, faces, *_ = delaunay_2d_cdt([Vector((x, y * 4)) for x, y in pts], edges, [], 0, 1e-6)
    out = []
    for f in faces:
        a, b, c = ((verts[i].x, verts[i].y / 4) for i in f[:3])
        m = ((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)
        if inside(m, outline) and not any(inside(m, h) for h in holes):
            out.append((a, b, c))
    return out


def columns():
    out, s = [], 0.0
    for i, length in enumerate(LEGS):
        step = .05 if i in (1, 3, 5, 7) else (.18 if i in (4, 0, 8) else .34)
        if low:
            step *= 2
        k = max(1, round(length / step))
        out += [s + length * j / k for j in range(k)]
        s += length
    return out[1:]


ROWS = [SILL, .638, .66, .682, .83, .968, .99, 1.012, 1.30, 1.335, 1.37, 1.40, 1.428, 1.62, 1.86, 2.08, 2.15, WALL]


def rows():
    return [.5, .66, .83, .99, 1.30, 1.37, 1.428, 1.8, 2.15] if low else ROWS[1:-1]


def patch(mat, tris, d, flip=False):
    """Lay drawn triangles on the wall, d proud of it."""
    cache = {}

    def at(p):
        if p not in cache:
            cache[p] = (wall(p[0], p[1], d), shaded(p[0], p[1]))
        return cache[p]
    for a, b, c in tris:
        (pa, na), (pb, nb), (pc, nc) = at(a), at(b), at(c)
        out = na + nb + nc
        tri(mat, pa, pb, pc, -out if flip else out, (-na, -nb, -nc) if flip else (na, nb, nc))


def reveal(mat, loop, d0, d1, inward=True):
    """The thickness round an opening: a ribbon from depth d0 to d1, facing the middle of the loop."""
    loop = thin(loop)
    cx = sum(p[0] for p in loop) / len(loop)
    cy = sum(p[1] for p in loop) / len(loop)
    centre = wall(cx, cy, (d0 + d1) / 2)
    for i, a in enumerate(loop):
        b = loop[(i + 1) % len(loop)]
        p, q, r, t = wall(*a, d0), wall(*b, d0), wall(*b, d1), wall(*a, d1)
        out = centre - (p + q) / 2
        quad(mat, p, q, r, t, out if inward else -out)


def bead(mat, loop, width, proud, depth):
    """A frame or rubber seal standing round an opening: front face and both edges."""
    loop = thin(loop)
    cx = sum(p[0] for p in loop) / len(loop)
    cy = sum(p[1] for p in loop) / len(loop)

    def grow(p, k):
        dx, dy = p[0] - cx, p[1] - cy
        return (p[0] + (k if dx > 0 else -k) * min(1, abs(dx) / .03), p[1] + (k if dy > 0 else -k) * min(1, abs(dy) / .03))
    inner = [grow(p, -width * .55) for p in loop]
    outer = [grow(p, width * .45) for p in loop]
    for i in range(len(loop)):
        j = (i + 1) % len(loop)
        n = normal(*loop[i])
        quad(mat, wall(*inner[i], proud), wall(*inner[j], proud), wall(*outer[j], proud), wall(*outer[i], proud), n)
        mid = wall(*loop[i], proud)
        quad(mat, wall(*inner[i], depth), wall(*inner[j], depth), wall(*inner[j], proud), wall(*inner[i], proud), wall(cx, cy) - mid + n * .1)
        quad(mat, wall(*outer[i], -.001), wall(*outer[j], -.001), wall(*outer[j], proud), wall(*outer[i], proud), mid - wall(cx, cy) + n * .1)


# ---------------------------------------------------------------- windows, doors, hatches

def span(side, x0, x1):
    """s from a length of body side, near (-1) or off (1)."""
    f = s_near if side < 0 else s_off
    a, b = f(x0), f(x1)
    return min(a, b), max(a, b)


def side_window(side, x0, x1, y0=1.455, y1=2.085, sliding=True):
    s0, s1 = span(side, x0, x1)
    loop = densify(rrect(s0, s1, y0, y1, .07))
    bead('alloy', loop, .034, .006, -.02)
    cols = [s0 + (s1 - s0) * k / 4 for k in range(1, 4)]
    if sliding:
        mid = (s0 + s1) / 2
        patch('glass', fill(densify(rrect(s0, mid + .02, y0, y1, .07)), [], [1.62, 1.86], cols), -.018)
        patch('glass', fill(densify(rrect(mid + .012, s1, y0, y1, .07)), [], [1.62, 1.86], cols), -.031)
        for y_a, y_b in zip([y0 + .012, 1.62, 1.86], [1.62, 1.86, y1 - .012]):
            quad('alloy', wall(mid - .008, y_a, -.012), wall(mid + .016, y_a, -.012), wall(mid + .016, y_b, -.012), wall(mid - .008, y_b, -.012), normal(mid, y_a))
        # The catch of the sliding light.
        rod('rubber', wall(mid + .035, 1.66, -.006), wall(mid + .035, 1.76, -.006), .008, 5)
    else:
        patch('glass', fill(loop, [], [1.62, 1.86], cols), -.018)
    return loop


def panel(side, x0, x1, y0, y1, r=.04, gap=.008, holes=(), mat='paint', d=-.004):
    """A separate pressed panel inside an opening of the wall, with its shadow gap."""
    s0, s1 = span(side, x0, x1)
    loop = densify(rrect(s0 + gap, s1 - gap, y0 + gap, y1 - gap, max(.01, r - gap)))
    cols = [s0 + (s1 - s0) * k / 5 for k in range(1, 5)]
    patch(mat, fill(loop, list(holes), rows(), cols), d)
    reveal(mat, loop, d, d - .02, inward=False)
    return densify(rrect(s0, s1, y0, y1, r))


# ---------------------------------------------------------------- solids

def rod(mat, a, b, radius, sides=8, caps=True):
    axis = b - a
    if axis.length < 1e-6:
        return
    u = axis.orthogonal().normalized()
    v = axis.normalized().cross(u)
    ring = [u * math.cos(k / sides * math.tau) * radius + v * math.sin(k / sides * math.tau) * radius for k in range(sides)]
    for i in range(sides):
        j = (i + 1) % sides
        quad(mat, a + ring[i], a + ring[j], b + ring[j], b + ring[i], ring[i] + ring[j])
        if caps:
            tri(mat, a, a + ring[j], a + ring[i], -axis)
            tri(mat, b, b + ring[i], b + ring[j], axis)


def pipe(mat, points, radius, sides=6):
    for a, b in zip(points, points[1:]):
        rod(mat, a, b, radius, sides)


def box(mat, c, size, r=0.0, rx=0.0, ry=0.0, rz=0.0):
    """A box with chamfered edges, turned about x, z (pitch) and y."""
    from mathutils import Euler
    turn = Euler((rx, ry, rz)).to_matrix()
    h = [s / 2 for s in size]
    r = min(r, min(h) * .7)

    def P(p):
        return c + turn @ Vector(p)
    for axis in range(3):
        u, w = (axis + 1) % 3, (axis + 2) % 3
        for sign in (-1, 1):
            face = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = [0, 0, 0]
                p[axis], p[u], p[w] = sign * h[axis], a * (h[u] - r), b * (h[w] - r)
                face.append(P(p))
            n = [0, 0, 0]
            n[axis] = sign
            quad(mat, *face, turn @ Vector(n))
    if r <= 0:
        return
    for axis in range(3):
        u, w = (axis + 1) % 3, (axis + 2) % 3
        for su in (-1, 1):
            for sw in (-1, 1):
                e = []
                for end, keep in ((-1, 0), (1, 0), (1, 1), (-1, 1)):
                    p = [0, 0, 0]
                    p[axis] = end * (h[axis] - r)
                    p[u] = su * (h[u] if keep == 0 else h[u] - r)
                    p[w] = sw * (h[w] - r if keep == 0 else h[w])
                    e.append(P(p))
                n = [0, 0, 0]
                n[u], n[w] = su, sw
                quad(mat, *e, turn @ Vector(n))
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                s = (sx, sy, sz)
                pts = []
                for axis in range(3):
                    p = [s[k] * (h[k] if k == axis else h[k] - r) for k in range(3)]
                    pts.append(P(p))
                tri(mat, *pts, turn @ Vector(s))


def sweep(mat, path, profile, cap=True):
    """A profile (out, up) carried along a plan path of (x, z, out x, out z)."""
    rings = [[V(x + nx * o, y, z + nz * o) for o, y in profile] for x, z, nx, nz in path]
    mo = sum(p[0] for p in profile) / len(profile)
    my = sum(p[1] for p in profile) / len(profile)
    for i in range(len(path) - 1):
        x, z, nx, nz = path[i]
        core = V(x + nx * mo, my, z + nz * mo)
        for k in range(len(profile)):
            j = (k + 1) % len(profile)
            a, b, c, d = rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]
            quad(mat, a, b, c, d, (a + b) / 2 - core)
    if cap:
        for ring, other in ((rings[0], rings[1]), (rings[-1], rings[-2])):
            centre = sum(ring, Vector()) / len(ring)
            out = centre - sum(other, Vector()) / len(other)
            for k in range(len(ring)):
                tri(mat, centre, ring[k], ring[(k + 1) % len(ring)], out)


def body_path(s0, s1, y, d, step=.09):
    k = max(2, int((s1 - s0) / (step * (2 if low else 1))))
    path = []
    for i in range(k + 1):
        s = s0 + (s1 - s0) * i / k
        p, n = wall(s, y, d), normal(s, y)
        flat = Vector((n.x, n.z)).normalized()
        path.append((p.x, p.z, flat.x, flat.y))
    return path


# ---------------------------------------------------------------- roof

def roof():
    """A rolled edge over the walls, a crowned top, and the hump that carries the destination board."""
    cols = [0.0] + columns() + [TOTAL]
    base = [wall(s, WALL) for s in cols]
    R, steps = .17, seg(6)

    def inset(p, k):
        x = p.x - k if p.x > 2.4 else p.x + k if p.x < -2.8 else p.x
        x = p.x - k * max(-1, min(1, (p.x - (-.15)) / 2.75)) if -2.8 <= p.x <= 2.4 else x
        z = p.z * (1 - k / .955)
        return x, z
    rings = []
    for i in range(steps + 1):
        a = i / steps * math.pi / 2
        k, y = R * (1 - math.cos(a)), WALL + R * math.sin(a)
        rings.append([V(inset(p, k)[0], y, inset(p, k)[1]) for p in base])
    for a, b in zip(rings, rings[1:]):
        for i in range(len(cols) - 1):
            mid = (a[i] + b[i]) / 2
            quad('paint', a[i], a[i + 1], b[i + 1], b[i], V(mid.x * .15, 1, mid.z))
    # The crown: rings drawn in toward the middle line.
    last = rings[-1]
    prev = last
    for f, rise in ((.8, .035), (.55, .068), (.28, .088), (0.0, .095)):
        ring = [V(-.15 + (p.x + .15) * (.9 + .1 * f), WALL + R + rise, p.z * f) for p in last]
        for i in range(len(cols) - 1):
            quad('paint', prev[i], prev[i + 1], ring[i + 1], ring[i], V(0, 1, 0))
        prev = ring
    # Rain gutter along both sides and round the tail.
    sweep('paint', body_path(0.02, s_near(2.62), 2.19, -.004, .25), [(0, 2.15), (.022, 2.148), (.026, 2.17), (0, 2.178)])
    sweep('paint', body_path(s_off(2.62), TOTAL - .02, 2.19, -.004, .25), [(0, 2.15), (.022, 2.148), (.026, 2.17), (0, 2.178)])
    hump()


def hump():
    """The raised box over the screen with the board let into its face."""
    def section(x, top, half):
        pts = []
        for k in range(9):
            t = k / 8
            z = half * (2 * t - 1)
            y = top - .06 * (abs(2 * t - 1) ** 4)
            pts.append(V(x, y, z))
        return [V(x, 2.29, -half - .05)] + pts + [V(x, 2.29, half + .05)]
    stations = [(2.84, 2.61, .41), (2.8, 2.64, .42), (2.6, 2.645, .43), (2.38, 2.6, .44), (2.14, 2.50, .5), (1.98, 2.44, .55)]
    secs = [section(*s) for s in stations]
    for a, b in zip(secs, secs[1:]):
        for i in range(len(a) - 1):
            mid = (a[i] + b[i + 1]) / 2
            quad('paint', a[i], a[i + 1], b[i + 1], b[i], V(0, mid.y - 2.25, mid.z))
    face = secs[0]
    centre = V(2.84, 2.4, 0)
    for i in range(len(face)):
        tri('paint', centre, face[i], face[(i + 1) % len(face)], V(1, 0, 0))
    box('rubber', V(2.846, 2.455, 0), (.016, .262, .75), .006)
    quad('sign', V(2.857, 2.343, .355), V(2.857, 2.343, -.355), V(2.857, 2.567, -.355), V(2.857, 2.567, .355), V(1, 0, 0))
    # Vent slots at the tail of the roof skirt, both sides.
    for side in (-1, 1):
        s0, s1 = span(side, -2.86, -2.6)
        for k in range(4):
            y = 2.172 + k * .019
            patch('black', fill(rrect(s0, s1, y, y + .009, .003), [], [], []), .004)


# ---------------------------------------------------------------- the shell

def arch_outline():
    """The wall drawing's edge: the sill, cut by the wheel arches, and the roof line."""
    cuts = []
    for side in (-1, 1):
        for x in (AXLE_F, AXLE_R):
            a0 = math.asin((SILL - TYRE) / ARCH)
            pts = []
            for k in range(seg(14) + 1):
                a = a0 + (math.pi - 2 * a0) * k / seg(14)
                f = s_near if side < 0 else s_off
                pts.append((f(x + math.cos(a) * ARCH), TYRE + math.sin(a) * ARCH))
            pts.sort()
            cuts.append(pts)
    cuts.sort()
    bottom = [(0.0, SILL)]
    for pts in cuts:
        bottom += pts
    bottom.append((TOTAL, SILL))
    ys = [y for y in ROWS if SILL < y < WALL]
    cols = columns()
    out = []
    for a, b in zip(bottom, bottom[1:]):
        out.append(a)
        if abs(a[1] - SILL) < 1e-6 and abs(b[1] - SILL) < 1e-6:
            out += [(s, SILL) for s in cols if a[0] + .02 < s < b[0] - .02]
    out.append(bottom[-1])
    out += [(TOTAL, y) for y in ys]
    out.append((TOTAL, WALL))
    out += [(s, WALL) for s in reversed(cols)]
    out.append((0.0, WALL))
    out += [(0.0, y) for y in reversed(ys)]
    return out, cuts


def shell():
    holes, windows = [], []
    # Off side: the driver's door and three sliding windows.
    for x0, x1 in ((.36, 1.66), (-1.14, .22), (-2.72, -1.28)):
        windows.append(side_window(1, x0, x1))
    driver_glass = densify(rrect(*span(1, 1.86, 2.68), 1.455, 2.085, .07))
    holes_door = driver_glass
    door = panel(1, 1.80, 2.74, .80, 2.135, .06, holes=[holes_door])
    holes.append(door)
    side_window(1, 1.86, 2.68)
    reveal('rubber', holes_door, -.004, -.04)
    # Near side: the passenger's window beside the driver, the folding door, two windows.
    windows.append(side_window(-1, 1.26, 2.68))
    for x0, x1 in ((-1.26, .2), (-2.74, -1.38)):
        windows.append(side_window(-1, x0, x1))
    door_x0, door_x1 = .34, 1.11
    holes.append(densify(rrect(*span(-1, door_x0, door_x1), .44, 2.145, .03)))
    mid = (door_x0 + door_x1) / 2
    for x0, x1 in ((door_x0, mid + .003), (mid - .003, door_x1)):
        glass = densify(rrect(*span(-1, x0 + .065, x1 - .065), 1.16, 2.07, .06))
        panel(-1, x0, x1, .44, 2.145, .03, gap=.007, holes=[glass], d=-.014)
        bead('rubber', glass, .03, -.008, -.03)
        patch('glass', fill(glass, [], [1.43, 1.8], []), -.03)
    s0, s1 = span(-1, mid - .016, mid + .016)
    patch('rubber', fill(densify(rrect(s0, s1, .45, 2.135, .004)), [], rows(), []), -.009)
    for y in (.62, 1.1, 2.02):
        box('alloy', wall(s_near(mid), y, -.004), (.06, .025, .012), .003)
    rod('alloy', wall(s_near(mid - .07), 1.0, .012), wall(s_near(mid - .07), 1.09, .012), .011, 6)
    box('black', wall(s_near(mid), .40, -.05), (.74, .05, .12), .008)
    box('alloy', wall(s_near(mid), .432, -.03), (.72, .014, .09), .003)
    # Low window at the near front corner, for the kerb.
    kerb = densify(rrect(*span(-1, 2.79, 2.93), .92, 1.27, .035))
    holes.append(kerb)
    bead('rubber', kerb, .032, .005, -.02)
    patch('glass', fill(kerb, [], [], []), -.012)
    reveal('black', kerb, 0, -.06)
    patch('black', fill(kerb, [], [], []), -.06)
    # Screen and rear window.
    screen = densify(rrect(s_front(-.80), s_front(.80), 1.435, 2.13, .09, 6), .09)
    rear = densify(rrect(0, 1, 1.44, 2.06, .1), .1)
    rear_parts = [densify(rrect(s_rear(.0) - .0 if False else .02, s_rear(-.72), 1.46, 2.05, .09), .1),
                  densify(rrect(s_rear(.72), TOTAL - .02, 1.46, 2.05, .09), .1)]
    holes.append(screen)
    bead('rubber', screen, .045, .008, -.02)
    patch('screen', fill(screen, [], [1.55, 1.7, 1.86, 2.0], [s_front(z) for z in (-.66, -.44, -.22, 0, .22, .44, .66)]), -.012)
    reveal('rubber', screen, 0, -.05)
    del rear
    # The rear window wraps the seam at the middle of the tail, so it is drawn as two halves with no bead between.
    for half in rear_parts:
        holes.append(half)
        patch('glass', fill(half, [], [1.65, 1.86], []), -.012)
        reveal('rubber', half, 0, -.05)
        bead('rubber', half, .022, .006, -.02)
    for loop in windows:
        holes.append(loop)
        reveal('rubber', loop, 0, -.05)
    # Hatches and flaps.
    holes.append(panel(-1, 1.12, 1.44, .46, .86, .05, gap=.006))
    holes.append(panel(1, -1.0, -.78, .72, .92, .05, gap=.005))
    holes.append(panel(1, .86, 1.34, .50, .80, .04, gap=.005))
    outline, cuts = arch_outline()
    tris = fill(outline, holes, rows(), columns())
    patch('paint', tris, 0)
    # The lining is seen only through the glass, so it is drawn on fewer points.
    patch('lining', fill(outline, [thin(h) for h in holes], [1.30, 1.43, 2.15], columns()[::2]), -.05, flip=True)
    for loop in holes[1:]:
        if loop not in windows and loop is not screen and loop not in rear_parts:
            reveal('black', loop, 0, -.045)
    # Arch lips rolled out from the panel, and the dark tubs behind them.
    for pts in cuts:
        for a, b in zip(pts, pts[1:]):
            n = normal(*a)
            cx = (pts[0][0] + pts[-1][0]) / 2

            def out(p, k):
                dx, dy = p[0] - cx, p[1] - TYRE
                L = math.hypot(dx, dy)
                return (p[0] + dx / L * k, p[1] + dy / L * k)
            quad('paint', wall(*a, .016), wall(*b, .016), wall(*out(b, .04), .002), wall(*out(a, .04), .002), n)
            quad('paint', wall(*a, -.03), wall(*b, -.03), wall(*b, .016), wall(*a, .016), wall(cx, TYRE) - wall(*a))
            zs = 1 if wall(*a).z > 0 else -1
            p, q = wall(*a, -.03), wall(*b, -.03)
            pin, qin = V(p.x, p.y, zs * .46), V(q.x, q.y, zs * .46)
            quad('black', p, q, qin, pin, wall(cx, TYRE) - p)
            tri('black', pin, qin, V((wall(cx, TYRE)).x, TYRE, zs * .46), V(0, 0, zs))
    # Wiper vents, hinges and handles.
    for side, x in ((1, 1.95), (-1, 1.32)):
        s = (s_off if side > 0 else s_near)(x)
        patch('black', fill(rrect(s - .06, s + .06, 1.265, 1.325, .02), [], [], []), .003)
        rod('alloy', wall(s - .045, 1.295, .012), wall(s + .045, 1.295, .012), .009, 6)
    for y in (.95, 1.35, 1.95):
        box('paint', wall(s_off(2.765), y, .004), (.03, .07, .012), .003)
    # Engine-side cooling grille, between the wheels on the off side.
    s0, s1 = span(1, .02, .66)
    patch('black', fill(densify(rrect(s0, s1, .53, .80, .02)), [], [.66], []), .003)
    for k in range(7):
        y = .55 + k * .036
        quad('paint', wall(s0 + .02, y, .006), wall(s1 - .02, y, .006), wall(s1 - .02, y + .016, .012), wall(s0 + .02, y + .016, .012), V(0, 0, 1))
    # Marker lamps and reflectors.
    for side in (-1, 1):
        f = s_near if side < 0 else s_off
        for x in (-2.95, -.35):
            box('amber', wall(f(x), .93 if x > -1 else .75, .005), (.07, .04, .016), .005)


# ---------------------------------------------------------------- the face and the tail

def dish(mat, c, w, h, depth, facing=1):
    """A rectangular pressed reflector: rim at c, back set in by depth."""
    rim = [V(c.x, c.y - h / 2, c.z - w / 2), V(c.x, c.y - h / 2, c.z + w / 2), V(c.x, c.y + h / 2, c.z + w / 2), V(c.x, c.y + h / 2, c.z - w / 2)]
    back = [c + (p - c) * .55 - V(depth * facing, 0, 0) for p in rim]
    for i in range(4):
        j = (i + 1) % 4
        quad(mat, rim[i], rim[j], back[j], back[i], c - (rim[i] + rim[j]) / 2 + V(facing * .05, 0, 0))
    quad(mat, *back, V(facing, 0, 0))


def lamp(c, w, h, lens, ribs=True, facing=1):
    """Reflector, bulb and the ribbed lens in front of them."""
    dish('mirror', c, w - .012, h - .012, .032, facing)
    rod('bulb', c - V(.028 * facing, 0, 0), c - V(.012 * facing, 0, 0), .016, seg(10))
    f = c + V(.008 * facing, 0, 0)
    bulge = V(.008 * facing, 0, 0)
    y0, y1, z0, z1 = f.y - h / 2, f.y + h / 2, f.z - w / 2, f.z + w / 2
    for i in range(3):
        a, b = z0 + (z1 - z0) * i / 3, z0 + (z1 - z0) * (i + 1) / 3
        ea, eb = (bulge if 0 < i else V(0, 0, 0)), (bulge if i < 2 else V(0, 0, 0))
        quad(lens, V(f.x, y0, a) + ea, V(f.x, y0, b) + eb, V(f.x, y1, b) + eb, V(f.x, y1, a) + ea, V(facing, 0, 0))
    if ribs and not low:
        for k in range(1, 4):
            y = y0 + h * k / 4
            rod('alloy', V(c.x - .012 * facing, y, z0 + .01), V(c.x - .012 * facing, y, z1 - .01), .0018, 4)


def face():
    F = FRONT
    # Lamp pods, their pressed surrounds, and the grille between them.
    for side in (-1, 1):
        box('paint', V(F + .006, .79, side * .665), (.03, .19, .44), .012)
        for z in (.545, .69):
            box('black', V(F + .024, .79, side * z), (.004, .134, .142))
            lamp(V(F + .058, .79, side * z), .128, .112, 'lens')
            for y, dz, hh, ww in ((.064, 0, .014, .142), (-.064, 0, .014, .142), (0, .0705, .114, .014), (0, -.0705, .114, .014)):
                box('bumper', V(F + .044, .79 + y, side * z + dz), (.046, hh, ww), .003)
                box('chrome', V(F + .069, .79 + y * .93, side * z + dz * .93), (.004, hh * .5, ww * .5) if hh > ww else (.004, .006, ww * .9))
        # Indicator, wrapping the corner.
        lamp(V(F + .05, .79, side * .833), .1, .112, 'amber', False)
        box('black', V(F + .024, .79, side * .833), (.008, .13, .114))
        box('amber', V(F + .008, .79, side * .893), (.05, .108, .016), .006)
        box('paint', V(F + .025, .71, side * .69), (.05, .022, .4), .006)
    box('black', V(F + .004, .775, 0), (.012, .18, .88))
    for k in range(6):
        y = .70 + k * .031
        box('paint', V(F + .022, y, 0), (.024, .013, .885), .003)
    for z in (-.44, -.22, .22, .44):
        box('paint', V(F + .016, .777, z), (.014, .178, .016), .002)
    quad('badge', V(F + .037, .752, .16), V(F + .037, .752, -.16), V(F + .037, .808, -.16), V(F + .037, .808, .16), V(1, 0, 0))
    # A pressed crease across the nose.
    box('paint', V(F + .001, 1.0, 0), (.012, .012, 1.66), .004)
    # Bumpers wrap the corners; the front one is painted, as on the photographed buses.
    profile = [(-.02, .485), (.055, .49), (.085, .515), (.085, .635), (.06, .66), (-.02, .665)]
    sweep('paint', body_path(s_near(2.66), s_off(2.66), .6, 0, .08), profile)
    tail = [(-.02, .48), (.05, .485), (.075, .505), (.075, .61), (.05, .635), (-.02, .64)]
    sweep('bumper', body_path(TOTAL - s_near(-2.72), TOTAL, .56, 0, .08), tail)
    sweep('bumper', body_path(0, s_near(-2.72), .56, 0, .08), tail)
    # Plates.
    box('black', V(F + .092, .565, 0), (.008, .135, .47), .003)
    quad('plate-front', V(F + .098, .507, .225), V(F + .098, .507, -.225), V(F + .098, .623, -.225), V(F + .098, .623, .225), V(1, 0, 0))
    box('black', V(REAR - .006, .79, 0), (.012, .15, .48), .004)
    quad('plate-rear', V(REAR - .014, .724, -.232), V(REAR - .014, .724, .232), V(REAR - .014, .856, .232), V(REAR - .014, .856, -.232), V(-1, 0, 0))
    for z in (-.15, .15):
        rod('alloy', V(REAR - .03, .875, z - .03), V(REAR - .03, .875, z + .03), .008, 6)
    # Tail lamp clusters: amber, red, clear.
    for side in (-1, 1):
        z = side * .82
        box('black', V(REAR - .006, 1.02, z), (.018, .44, .17), .008)
        for y, m in ((1.155, 'amber'), (1.02, 'red'), (.885, 'lens')):
            lamp(V(REAR - .034, y, z), .13, .122, m, True, -1)
            for dy, dz, hh, ww in ((.066, 0, .012, .15), (0, .072, .122, .012), (0, -.072, .122, .012)):
                box('black', V(REAR - .03, y + dy, z + dz), (.032, hh, ww), .002)
        box('black', V(REAR - .03, .816, z), (.032, .012, .15), .002)
    # Engine hatch joint and handle at the tail.
    box('black', V(REAR + .002, 1.27, 0), (.008, .009, 1.5))
    box('alloy', V(REAR - .012, 1.20, .35), (.022, .03, .13), .006)
    # Front towing eye and under-bumper valance.
    box('black', V(2.98, .44, 0), (.05, .09, 1.5), .008)


def mirrors():
    for side, x, y, z in ((-1, 3.05, 2.03, -1.2), (1, 2.99, 1.98, 1.14)):
        foot = V(2.74, 2.17, side * .94)
        elbow = V(x - .02, 2.19, z - side * .03)
        pipe('alloy', [foot, V(2.9, 2.21, side * 1.03), elbow, V(x, y + .12, z)], .013, seg(7))
        rod('alloy', V(2.82, 1.93, side * .96), V(x - .01, y - .06, z), .009, 6)
        yaw = side * .35
        box('bumper', V(x, y, z), (.07, .30, .165), .035, ry=yaw)
        back = V(x - .038 * math.cos(yaw), y, z + .038 * math.sin(yaw))
        box('mirror', back, (.004, .255, .128), ry=yaw)


def wipers():
    y0 = 1.40
    for z0, z1 in ((-.52, -.08), (.16, .60)):
        pivot = V(front_x(1.37) + .012, 1.375, z0)

        def on(z, y, d):
            return V(front_x(y) + d, y, z)
        rod('black', pivot, on(z0, y0, .03), .02, 6)
        end = on(z1, 1.535, .032)
        pipe('black', [on(z0, y0, .032), on(z0 + (z1 - z0) * .5, 1.485, .045), end], .008, 5)
        rod('black', on(z1 - .22, 1.505, .018), on(z1 + .2, 1.557, .018), .007, 5)
        rod('black', end, on(z1, 1.535, .018), .006, 5)


# ---------------------------------------------------------------- wheels

def lathe(mat, centre, side, profile, n, out_hint=True, offset=0.0):
    """Turn (radius, outward) points about the axle. side is the way out of the wheel."""
    def at(r, h, k):
        a = k / n * math.tau + offset
        return centre + V(math.cos(a) * r, math.sin(a) * r, side * h)
    for (r0, h0), (r1, h1) in zip(profile, profile[1:]):
        # The normal of the profile segment, out of the solid for a profile that runs outboard to inboard.
        nr, nh = h0 - h1, r1 - r0
        for k in range(n):
            a = (k + .5) / n * math.tau + offset
            want = V(math.cos(a) * nr, math.sin(a) * nr, side * nh)
            quad(mat, at(r0, h0, k), at(r0, h0, k + 1), at(r1, h1, k + 1), at(r1, h1, k), want)


def tyre(centre, side, n):
    """Ribbed tread with three grooves, a rounded shoulder and a moulded side wall."""
    R = TYRE
    prof = [(.22, .075), (.245, .093), (.285, .106), (.29, .111), (.298, .106), (.33, .108), (.337, .113), (.343, .106),
            (.355, .096), (.368, .083), (R, .068), (R, .048), (R - .012, .041), (R, .034),
            (R, .007), (R - .012, 0), (R, -.007), (R, -.034), (R - .012, -.041),
            (R, -.048), (R, -.068), (.368, -.083), (.33, -.105), (.245, -.093), (.22, -.075)]
    if low or n < 24:
        prof = [(.22, .075), (.29, .11), (.355, .096), (R, .066), (R, -.066), (.355, -.096), (.22, -.08)]

    def at(r, h, k):
        a = k / n * math.tau
        p = centre + V(math.cos(a) * r, math.sin(a) * r, side * h)
        # The load flattens the foot on the road and bellies the wall beside it.
        if p.y < .01:
            p.z += side * h * .12 * min(1, (.01 - p.y) / .02)
            p.y = .002
        return p
    for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
        nr, nh = h0 - h1, r1 - r0
        for k in range(n):
            a = (k + .5) / n * math.tau
            want = V(math.cos(a) * nr, math.sin(a) * nr, side * nh)
            quad('tyre', at(r0, h0, k), at(r0, h0, k + 1), at(r1, h1, k + 1), at(r1, h1, k), want)
    # Cross cuts in the shoulder blocks, standing a hair out of the rubber.
    if not low and n >= 24:
        for k in range(24):
            a = k / 24 * math.tau
            if math.sin(a) < -.93:
                continue
            u = V(math.cos(a), math.sin(a), 0)
            t = V(-math.sin(a), math.cos(a), 0) * .004
            for h0, h1 in ((.05, .066), (-.066, -.05)):
                p, q = centre + u * (R + .0012) + V(0, 0, side * h0), centre + u * (R + .0012) + V(0, 0, side * h1)
                quad('black', p - t, p + t, q + t, q - t, u)


def disc(mat, centre, side, profile, holes, n):
    """A pressed steel disc with hand holes: drawn flat, then dished by the profile (radius to outward)."""
    outer = profile[0][0]
    ring = [(math.cos(k / n * math.tau) * outer, math.sin(k / n * math.tau) * outer) for k in range(n)]
    cut = []
    for i in range(holes):
        a = (i + .5) / holes * math.tau
        cx, cy = math.cos(a) * .132, math.sin(a) * .132
        cut.append([(cx + math.cos(t / seg(10) * math.tau) * .027, cy + math.sin(t / seg(10) * math.tau) * .027) for t in range(seg(10))])
    pts, edges = [], []
    for loop in [ring] + cut:
        base = len(pts)
        pts += loop
        edges += [(base + i, base + (i + 1) % len(loop)) for i in range(len(loop))]
    for r, _ in profile[1:]:
        k = max(8, int(n * r / outer))
        pts += [(math.cos(i / k * math.tau) * r, math.sin(i / k * math.tau) * r) for i in range(k)]
    verts, _, faces, *_ = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 0, 1e-6)
    table = sorted(profile)

    def at(p):
        return centre + V(p.x, p.y, side * lerp_table(math.hypot(p.x, p.y), table))
    for f in faces:
        a, b, c = (verts[i] for i in f[:3])
        m = ((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3)
        if inside(m, ring) and not any(inside(m, h) for h in cut):
            tri(mat, at(a), at(b), at(c), V(0, 0, side))


def wheel(x, side, rear):
    n = seg(28)
    z = side * .83
    c = V(x, TYRE + .002, z)
    tyre(c, side, n)
    # The rim flange and well, cream like the photographed wheels.
    lathe('rim', c, side, [(.222, .074), (.238, .09), (.226, .1), (.214, .086), (.205, .06)], n)
    deep = .018 if rear else .058
    prof = [(.206, .06), (.17, .06 if not rear else .02), (.155, deep + .012 if not rear else 0), (.11, deep if not rear else 0), (.085, deep + .02), (.001, deep + .024)]
    disc('rim', c, side, prof, 6, n)
    lathe('black', c, side, [(.205, .062), (.2, -.07)], n)
    lathe('black', c, side, [(.2, -.06), (.001, -.06)], seg(12))
    # Hub, cap and the ring of nuts.
    h = deep + (.02 if rear else .024)
    out = V(0, 0, side)
    hub_len = .11 if rear else .05
    lathe('hub', c, side, [(.001, h + hub_len), (.035, h + hub_len - .004), (.045, h + hub_len - .025), (.05, h), (.066, h - .002)], seg(14))
    for k in range(6):
        a = k / 6 * math.tau
        p = c + V(math.cos(a) * .078, math.sin(a) * .078, 0)
        rod('hub', p + out * (deep + .012), p + out * (deep + .045), .011, 5)
    rod('rubber', c + V(.205, -.03, side * .098), c + V(.232, -.036, side * .12), .006, 5)
    if rear:
        tyre(V(x, TYRE + .002, side * .605), side, seg(18))


def running_gear():
    for x in (AXLE_F, AXLE_R):
        for side in (-1, 1):
            wheel(x, side, x == AXLE_R)
        rod('chassis', V(x, TYRE, -.72), V(x, TYRE, .72), .045, 8)
    rod('chassis', V(AXLE_R, TYRE, -.14), V(AXLE_R, TYRE, .14), .15, seg(14))
    for side in (-1, 1):
        box('chassis', V(-.1, .42, side * .42), (5.5, .11, .06), .008)
        for x in (AXLE_F, AXLE_R):
            for k, (a, b) in enumerate(((-.55, -.28), (-.28, .28), (.28, .55))):
                ya, yb = (.40 if k == 0 else .30), (.40 if k == 2 else .30)
                rod('chassis', V(x + a, ya, side * .5), V(x + b, yb, side * .5), .022, 5)
        # Mud flaps behind each wheel.
        box('rubber', V(AXLE_R - .53, .34, side * .74), (.022, .34, .42), .004)
        box('rubber', V(AXLE_F - .50, .39, side * .8), (.02, .2, .28), .004)
    box('chassis', V(.3, .41, -.68), (.9, .24, .34), .05)
    box('chassis', V(-.35, .40, .67), (.55, .2, .3), .06)
    box('chassis', V(1.6, .46, 0), (.8, .22, .5), .08)
    rod('chassis', V(1.3, .38, 0), V(AXLE_R, .38, 0), .035, 8)
    # Exhaust: pipe, silencer and tail.
    pipe('rust', [V(1.5, .34, .28), V(-1.0, .34, .28), V(-1.3, .50, .55), V(-1.7, .34, .6), V(-2.0, .34, .6)], .032, seg(8))
    rod('rust', V(-2.0, .34, .6), V(-2.62, .34, .6), .1, seg(14))
    pipe('rust', [V(-2.62, .34, .6), V(-3.19, .33, .62)], .032, seg(8))
    rod('black', V(-3.192, .33, .62), V(-3.18, .33, .62), .024, 8)
    for x in (-2.45, 1.0, -.6):
        box('chassis', V(x, .46, 0), (.07, .08, 1.5), .006)


# ---------------------------------------------------------------- the saloon

def seat(x, z, w, high=.62):
    """A high-backed vinyl bench or single seat facing forward, with its grab rail."""
    r = .04 if not low else 0
    box('vinyl', V(x + .2, 1.17, z), (.42, .1, w), r)
    box('vinyl', V(x - .03, 1.17 + high / 2, z), (.11, high, w), r, rz=.1)
    box('cover', V(x - .03 - high * .046, 1.1 + high, z), (.135, .16, w * .72), r * .6, rz=.1)
    if not low:
        t = x - .1
        pipe('chrome', [V(t, 1.73, z - w * .4), V(t - .03, 1.83, z - w * .36), V(t - .03, 1.83, z + w * .36), V(t, 1.73, z + w * .4)], .012, 6)
        rod('chassis', V(x + .2, .96, z), V(x + .2, 1.12, z), .04, 6)


def saloon():
    # Floor at seat-mount height, step well inside the folding door, headlining.
    box('floor', V(-.95, .94, 0), (4.16, .04, 1.86))
    box('floor', V(1.82, .94, .36), (1.38, .04, 1.14))
    box('floor', V(.72, .56, -.66), (.78, .04, .5))
    box('floor', V(1.82, .755, -.66), (1.38, .03, .52))
    box('floor', V(.72, .75, -.40), (.78, .34, .02))
    box('lining', V(-.2, 2.3, 0), (5.3, .02, 1.6))
    # Engine cover between the two front seats.
    box('vinyl', V(2.2, 1.14, .02), (.8, .36, .42), .08)
    # Four rows of pairs and singles and a bench across the back make sixteen seats with the one beside the driver.
    for k in range(4):
        x = -1.92 + k * .66
        seat(x, .50, .82)
        seat(x, -.66, .42)
    seat(-2.72, -.62, .5)
    seat(-2.72, .42, .9)
    seat(.72, .50, .82)
    seat(1.82, -.58, .5)
    seat(1.80, .52, .5, .66)
    # Dashboard, column, wheel, gear lever and hand brake.
    box('dash', V(2.78, 1.30, 0), (.3, .24, 1.8), .06)
    box('dash', V(2.72, 1.44, .55), (.22, .09, .46), .03)
    centre = V(2.46, 1.52, .55)
    ring = []
    for k in range(seg(24) + 1):
        a = k / seg(24) * math.tau
        ring.append(centre + V(math.sin(a) * .11, math.sin(a) * .15, math.cos(a) * .2))
    pipe('black', ring, .018, seg(8))
    for a in (.4, 2.75, 4.7):
        rod('black', centre, centre + V(math.sin(a) * .11, math.sin(a) * .15, math.cos(a) * .2), .012, 5)
    rod('black', centre, V(2.72, 1.33, .55), .028, 7)
    pipe('chrome', [V(2.45, 1.3, .14), V(2.42, 1.5, .17), V(2.36, 1.58, .2)], .012, 6)
    box('black', V(2.35, 1.6, .2), (.05, .05, .05), .022)
    # Meter box, coin tray and the cards a red minibus carried in the screen.
    box('dash', V(2.76, 1.45, -.12), (.16, .07, .3), .02)
    quad('card-route', V(2.875, 1.455, -.30), V(2.875, 1.455, -.72), V(2.84, 1.59, -.72), V(2.84, 1.59, -.30), V(1, .2, 0))
    quad('card-fare', V(2.872, 1.46, -.09), V(2.872, 1.46, -.25), V(2.827, 1.63, -.25), V(2.827, 1.63, -.09), V(1, .2, 0))
    # Hand rails along the ceiling and posts by the door.
    for z in (-.3, .18):
        rod('chrome', V(-2.5, 2.18, z), V(1.2, 2.18, z), .014, 6)
    for x in (1.13, .31):
        rod('chrome', V(x, .96, -.82), V(x, 2.18, -.82), .018, 8)
    # Screen pillars seen from inside, the sun strip and the interior mirror.
    box('black', V(2.82, 2.02, .1), (.04, .08, .24), .012)
    rod('black', V(2.8, 2.06, .1), V(2.73, 2.14, .1), .007, 5)


# ---------------------------------------------------------------- export

def projected(p, n):
    """Paint picture: the two flanks, the roof, the nose and the tail each have their own strip."""
    ax, ay, az = abs(n.x), n.y, abs(n.z)
    W, H = 2048.0, 2048.0
    if ay > max(ax, az) * 1.1 and p.y > 2.1:
        return ((p.x + 3.2) / 6.4, 1 - (1200 + (p.z + 1.05) / 2.1 * 480) / H)
    if az >= ax:
        u = (p.x + 3.2) / 6.4 if n.z > 0 else (3.2 - p.x) / 6.4
        row = 0 if n.z < 0 else 600
        return (u, 1 - (row + (2.75 - p.y) / 2.45 * 600) / H)
    u = (1.1 - p.z) / 2.2 * 800 if n.x > 0 else 800 + (p.z + 1.1) / 2.2 * 800
    return (u / W, 1 - (1696 + (2.75 - p.y) / 2.45 * 352) / H)


FLAT = {'sign', 'badge', 'plate-front', 'plate-rear', 'card-route', 'card-fare'}


def emit():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, tris in parts.items():
        verts, index, faces = [], {}, []
        for t, given in zip(tris, forms[name]):
            face = []
            for p in t:
                key = (round(p.x, 4), round(p.y, 4), round(p.z, 4))
                if key not in index:
                    index[key] = len(verts)
                    verts.append((p.x, -p.z, p.y))
                face.append(index[key])
            if len(set(face)) == 3:
                faces.append((face, t, given))
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], [f for f, _, _ in faces])
        mesh.update()
        for poly in mesh.polygons:
            poly.use_smooth = True
        mesh.set_sharp_from_angle(angle=math.radians(42))
        if any(g for _, _, g in faces):
            own = [c.vector.copy() for c in mesh.corner_normals]
            for poly, (_, _, given) in zip(mesh.polygons, faces):
                if given:
                    for loop, n in zip(poly.loop_indices, given):
                        own[loop] = Vector((n.x, -n.z, n.y))
            mesh.normals_split_custom_set(own)
        if name == 'paint' or name in FLAT or name == 'screen' or name in ('tyre', 'glass'):
            uv = mesh.uv_layers.new()
            if name in FLAT:
                pts = [p for _, t, _ in faces for p in t]
                lo = [min(p[i] for p in pts) for i in range(3)]
                hi = [max(p[i] for p in pts) for i in range(3)]
            for poly, (_, t, _) in zip(mesh.polygons, faces):
                n = (t[1] - t[0]).cross(t[2] - t[0]).normalized()
                for loop, p in zip(poly.loop_indices, t):
                    if name == 'paint':
                        uv.data[loop].uv = projected(p, n)
                    elif name in FLAT:
                        # Read from the front of the face: u runs to the viewer's right.
                        u = (hi[2] - p.z) / (hi[2] - lo[2]) if n.x > 0 else (p.z - lo[2]) / (hi[2] - lo[2])
                        uv.data[loop].uv = (u, (p.y - lo[1]) / (hi[1] - lo[1]))
                    elif name == 'screen':
                        uv.data[loop].uv = ((.85 - p.z) / 1.7, (p.y - 1.4) / .75)
                    elif name == 'glass':
                        uv.data[loop].uv = ((p.x + p.z + 4.5) / 9, (p.y - 1.1) / 1.0)
                    else:
                        uv.data[loop].uv = ((p.x % 1.0), p.y)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)


for low, path in ((False, 'minibus.glb'), (True, 'minibus-phone.glb')):
    parts.clear()
    forms.clear()
    shell()
    roof()
    face()
    mirrors()
    wipers()
    running_gear()
    saloon()
    emit()
    print(path, 'triangles', sum(len(t) for t in parts.values()), {k: len(v) for k, v in parts.items()})
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, path), export_format='GLB', export_yup=True,
                              export_materials='NONE', export_animations=False)
