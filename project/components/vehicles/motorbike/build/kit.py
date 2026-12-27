"""Shared geometry for the motorbike models. Points are in game axes: x forward, y up, z to the rider's right,
metres, origin on the road under the middle. Triangles are collected under the name of their finish. A part may belong
to the steered front end; the steering turn and the lean onto the side stand are applied when the mesh is written,
after the texture coordinates have been worked out."""
import math
from contextlib import contextmanager
from mathutils import Matrix, Vector

LEAN = 0.13
STEER = 0.24

parts = {}
state = {'low': False, 'turn': None}


def V(x, y, z=0.0):
    return Vector((x, y, z))


def low():
    return state['low']


def seg(n):
    """Fewer divisions on the phone model."""
    return max(4, n // 2) if state['low'] else n


def reset(is_low):
    parts.clear()
    state.update(low=is_low, turn=None)


@contextmanager
def steered(low_point, high_point):
    """Everything built inside turns with the handlebars about the steering axis."""
    axis = (high_point - low_point).normalized()
    state['turn'] = (low_point, Matrix.Rotation(STEER, 3, axis))
    yield
    state['turn'] = None


def tri(mat, a, b, c, out=None):
    n = (b - a).cross(c - a)
    if n.length < 1e-11:
        return
    if out is not None and n.dot(out) < 0:
        b, c = c, b
    parts.setdefault(mat, []).append((a.copy(), b.copy(), c.copy(), state['turn']))


def quad(mat, a, b, c, d, out=None):
    tri(mat, a, b, c, out)
    tri(mat, a, c, d, out)


def loft(mat, sections, caps=(True, True), closed=True):
    """A skin over a run of cross-sections with the same number of points, facing out from each section's middle."""
    mids = [sum(s, Vector()) / len(s) for s in sections]
    n = len(sections[0])
    for i in range(len(sections) - 1):
        a, b = sections[i], sections[i + 1]
        for k in range(n if closed else n - 1):
            j = (k + 1) % n
            face = (a[k] + a[j] + b[j] + b[k]) / 4
            quad(mat, a[k], a[j], b[j], b[k], face - (mids[i] + mids[i + 1]) / 2)
    for end, other, wanted in ((0, 1, caps[0]), (-1, -2, caps[1])):
        if wanted:
            ring, out = sections[end], mids[end] - mids[other]
            for k in range(n):
                tri(mat, mids[end], ring[k], ring[(k + 1) % n], out)


def frames(path):
    """A side and an up vector at each point of a path, carried along it without twisting."""
    out = []
    u = None
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        if u is None:
            u = d.orthogonal().normalized()
        u = (u - d * u.dot(d)).normalized()
        out.append((u, d.cross(u).normalized()))
    return out


def tube(mat, path, radius, sides=8, caps=True):
    """A round bar along a path. radius may be one number or one for each point."""
    sides = seg(sides) if sides > 6 else sides
    radii = radius if isinstance(radius, (list, tuple)) else [radius] * len(path)
    rings = [[p + (u * math.cos(k / sides * math.tau) + v * math.sin(k / sides * math.tau)) * r for k in range(sides)]
             for p, r, (u, v) in zip(path, radii, frames(path))]
    loft(mat, rings, (caps, caps))


def rod(mat, a, b, radius, sides=8, caps=True):
    if (b - a).length > 1e-5:
        tube(mat, [a, b], radius, sides, caps)


def bezier(points, n=12):
    """A smooth curve through control points (Catmull-Rom)."""
    n = max(2, n // 2) if state['low'] else max(3, n - 2)
    pts = [points[0] * 2 - points[1]] + list(points) + [points[-1] * 2 - points[-2]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(points[-1])
    return out


def spline(table, x):
    """Smooth interpolation in a table of (x, value) rising in x."""
    if x <= table[0][0]:
        return table[0][1]
    for i in range(len(table) - 1):
        (x0, y0), (x1, y1) = table[i], table[i + 1]
        if x <= x1:
            (xa, ya), (xb, yb) = table[max(i - 1, 0)], table[min(i + 2, len(table) - 1)]
            t, h = (x - x0) / (x1 - x0), x1 - x0
            m0, m1 = (y1 - ya) / (x1 - xa) * h, (yb - y0) / (xb - x0) * h
            t2, t3 = t * t, t * t * t
            return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1
    return table[-1][1]


def ring(centre, a, b, ra, rb, n, power=2.0):
    """A superellipse in the plane of the unit vectors a and b. A higher power makes it squarer."""
    out = []
    for k in range(n):
        t = k / n * math.tau
        c, s = math.cos(t), math.sin(t)
        x = math.copysign(abs(c) ** (2 / power), c)
        y = math.copysign(abs(s) ** (2 / power), s)
        out.append(centre + a * (x * ra) + b * (y * rb))
    return out


def body(mat, xs, top, bottom, half, power=2.6, n=28, z=0.0, caps=(True, True)):
    """A pressed shell along x: tables give its top, bottom and half width."""
    n = seg(n)
    secs = []
    for x in xs:
        t, b, w = spline(top, x), spline(bottom, x), spline(half, x)
        secs.append(ring(V(x, (t + b) / 2, z), V(0, 0, 1), V(0, 1, 0), w, (t - b) / 2, n, power))
    loft(mat, secs, caps)


def lathe(mat, centre, axis, profile, n=24, turn=0.0):
    """Turn (radius, along-axis) points about an axis. Faces point away from the solid when the profile runs
    from the far end of the axis to the near one round the outside."""
    axis = axis.normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    n = seg(n)

    def at(r, h, k):
        a = k / n * math.tau + turn
        return centre + (u * math.cos(a) + v * math.sin(a)) * r + axis * h
    for (r0, h0), (r1, h1) in zip(profile, profile[1:]):
        nr, nh = h0 - h1, r1 - r0
        for k in range(n):
            a = (k + .5) / n * math.tau + turn
            want = (u * math.cos(a) + v * math.sin(a)) * nr + axis * nh
            quad(mat, at(r0, h0, k), at(r0, h0, k + 1), at(r1, h1, k + 1), at(r1, h1, k), want)


def box(mat, c, size, r=0.01, pitch=0.0, yaw=0.0):
    """A box with softly rounded edges."""
    turn = Matrix.Rotation(yaw, 3, 'Y') @ Matrix.Rotation(pitch, 3, 'Z')
    hx, hy, hz = (s / 2 for s in size)
    r = min(r, hx * .9, hy * .9, hz * .9)
    secs = []
    steps = 1
    stops = [(-hx + r - r * math.cos(a), math.sin(a)) for a in (i / steps * math.pi / 2 for i in range(steps + 1))]
    stops += [(-x, s) for x, s in reversed(stops)]
    per = 3
    for x, s in stops:
        grow = r * s
        outline = []
        for cy, cz, a0 in ((hy - r, hz - r, 0), (-(hy - r), hz - r, 90), (-(hy - r), -(hz - r), 180), (hy - r, -(hz - r), 270)):
            for k in range(per):
                a = math.radians(a0 + 90 * k / (per - 1))
                y = cy + grow * math.cos(a) * (1 if a0 in (0, 270) else 1)
                zz = cz + grow * math.sin(a)
                outline.append(c + turn @ Vector((x, y, zz)))
        secs.append(outline)
    loft(mat, secs)


def plate(mat, outline, z0, z1, bevel=.006):
    """A side outline (x, y) given thickness from z0 to z1, its edges rolled."""
    cx = sum(p[0] for p in outline) / len(outline)
    cy = sum(p[1] for p in outline) / len(outline)

    def at(z, inset):
        out = []
        for x, y in outline:
            d = math.hypot(x - cx, y - cy) or 1
            out.append(V(x - (x - cx) / d * inset, y - (y - cy) / d * inset, z))
        return out
    mid = (z1 - z0) * .5
    b = min(bevel, mid * .9)
    loft(mat, [at(z0, b), at(z0 + b, 0), at(z1 - b, 0), at(z1, b)])


def sheet(mat, grid, thick, rim=True):
    """A pressed panel from a grid of points (rows of equal length), given a back face and closed edges."""
    rows, cols = len(grid), len(grid[0])
    normals = []
    for i in range(rows):
        line = []
        for j in range(cols):
            du = grid[min(i + 1, rows - 1)][j] - grid[max(i - 1, 0)][j]
            dv = grid[i][min(j + 1, cols - 1)] - grid[i][max(j - 1, 0)]
            line.append(du.cross(dv).normalized())
        normals.append(line)
    back = [[grid[i][j] - normals[i][j] * thick for j in range(cols)] for i in range(rows)]
    for i in range(rows - 1):
        for j in range(cols - 1):
            n = normals[i][j] + normals[i + 1][j + 1]
            quad(mat, grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1], n)
            quad(mat, back[i][j], back[i + 1][j], back[i + 1][j + 1], back[i][j + 1], -n)
    if not rim:
        return
    edges = [[(i, 0) for i in range(rows)], [(rows - 1, j) for j in range(cols)],
             [(i, cols - 1) for i in reversed(range(rows))], [(0, j) for j in reversed(range(cols))]]
    mid = sum((p for row in grid for p in row), Vector()) / (rows * cols)
    for edge in edges:
        for (a, b), (c, d) in zip(edge, edge[1:]):
            p, q, r, s = grid[a][b], grid[c][d], back[c][d], back[a][b]
            quad(mat, p, q, r, s, (p + q) / 2 - mid)


def settle(p, turn):
    """A model point moved to where it stands: handlebars turned, then the whole bike leant on its stand."""
    if turn:
        pivot, matrix = turn
        p = pivot + matrix @ (p - pivot)
    c, s = math.cos(-LEAN), math.sin(-LEAN)
    return Vector((p.x, p.y * c - p.z * s, p.y * s + p.z * c))


def unlean(y, z):
    """The model height that ends up at height y once leant, for a point at model z."""
    return (y + z * math.sin(-LEAN)) / math.cos(LEAN)
