"""The forward-control cab: one pressed shell with its openings cut in, glazing, seals and panel gaps.

The shell is a surface S(s, y): s runs round the plan outline, y is height. Openings are drawn flat in (s, y)
and triangulated, so windows keep rounded corners and follow the curve of the body."""
import math
import geo
from geo import V, add, box, cdt, paint_uv, patch, rod, rounded_rect, tube, grid, inside
from dims import CAB_BACK, NOSE, CAB_FOOT, SHOULDER, ROOF, FRONT_AXLE, WHEEL_R, ARCH_R

FRONT_R, BACK_R, EDGE_R = .17, .075, .12
TOP = SHOULDER + EDGE_R


def lerp(a, b, t):
    return a + (b - a) * t


def curve(y, keys):
    if y <= keys[0][0]:
        return keys[0][1]
    for (y0, v0), (y1, v1) in zip(keys, keys[1:]):
        if y <= y1:
            return lerp(v0, v1, (y - y0) / (y1 - y0))
    return keys[-1][1]


# Front face: upright below the waist, the screen raked a little, rolling back into the roof.
def nose_x(y):
    return curve(y, [(CAB_FOOT, NOSE - .075), (.80, NOSE - .05), (1.30, NOSE - .05), (1.40, NOSE - .085),
                     (2.04, NOSE - .2), (2.10, NOSE - .22)])


def half_width(y):
    return curve(y, [(CAB_FOOT, .975), (.82, .995), (1.36, .995), (2.10, .935)])


def section(y):
    """Half width, front and back x and corner radii at height y, pulled in over the rounded roof edge."""
    base = min(y, SHOULDER)
    w, xf, xb, rf, rb = half_width(base), nose_x(base), CAB_BACK, FRONT_R, BACK_R
    if y > SHOULDER:
        a = math.asin(min(1, (y - SHOULDER) / EDGE_R))
        inset = EDGE_R * (1 - math.cos(a))
        w, xf, xb = w - inset, xf - inset * 1.7, xb + inset * .6
        rf, rb = rf - inset * .2, rb
    return w, xf, xb, rf, rb


# The outline in nine runs, back centre round to back centre. Lengths are taken at the waist, so s is in metres there.
def runs(y):
    w, xf, xb, rf, rb = section(y)

    def line(x0, z0, x1, z1, bow=0):
        return lambda t: (lerp(x0, x1, t) + (bow * (1 - (lerp(z0, z1, t) / w) ** 2) if bow else 0), lerp(z0, z1, t))

    def arc(cx, cz, r, a0, a1):
        return lambda t: (cx + r * math.cos(math.radians(lerp(a0, a1, t))),
                          cz + r * math.sin(math.radians(lerp(a0, a1, t))))

    bow = .028
    return [line(xb, 0, xb, w - rb), arc(xb + rb, w - rb, rb, 180, 90), line(xb + rb, w, xf - rf, w),
            arc(xf - rf, w - rf, rf, 90, 0), line(xf, w - rf, xf, -(w - rf), bow),
            arc(xf - rf, -(w - rf), rf, 0, -90), line(xf - rf, -w, xb + rb, -w),
            arc(xb + rb, -(w - rb), rb, -90, -180), line(xb, -(w - rb), xb, 0)]


def _lengths():
    w, xf, xb, rf, rb = section(1.3)
    side = xf - rf - xb - rb
    q = math.pi / 2
    return [w - rb, q * rb, side, q * rf, 2 * (w - rf), q * rf, side, q * rb, w - rb]


LEN = _lengths()
START = [sum(LEN[:i]) for i in range(10)]
ROUND = START[9]


def S(s, y, off=0.0):
    """The body at s round and y up, moved off the surface by off."""
    s = max(0, min(ROUND - 1e-6, s))
    i = next(k for k in range(9) if s < START[k + 1])
    t = (s - START[i]) / LEN[i]
    x, z = runs(y)[i](t)
    p = V(x, y, z)
    return p + normal(s, y) * off if off else p


def normal(s, y):
    e = .004
    a, b = max(0, s - e), min(ROUND - 2e-6, s + e)
    y0, y1 = max(CAB_FOOT, y - e), min(TOP, y + e)
    ds = S(b, y) - S(a, y)
    dy = S(s, y1) - S(s, y0)
    n = ds.cross(dy).normalized()
    c = S(s, y) - V(1.9, 1.4, 0)
    return n if n.dot(c) > 0 else -n


def outward(p):
    return p - V(1.95, min(p.y, 1.9), 0) if p.x > CAB_BACK + .05 else V(-1, 0, 0)


# Places given as they are seen: (x, y) on a side, (z, y) on the front or back.
def side(x, y, right=1):
    w, xf, xb, rf, rb = section(y)
    t = (x - xb - rb) / (xf - rf - xb - rb)
    return (START[2] + t * LEN[2] if right > 0 else START[6] + (1 - t) * LEN[6], y)


def front(z, y):
    w, xf, xb, rf, rb = section(y)
    t = (w - rf - z) / (2 * (w - rf))
    return (START[4] + t * LEN[4], y)


def back(z, y):
    w, xf, xb, rf, rb = section(y)
    u = z / (w - rb)
    return (u * LEN[0] if u >= 0 else ROUND + u * LEN[8], y)


def densify(loop, step=.11):
    out = []
    for i, a in enumerate(loop):
        b = loop[(i + 1) % len(loop)]
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)) for k in range(n)]
    return out


# The openings, each as a loop in (s, y).
def windscreen(grow=0):
    return [front(z, y) for z, y in densify(rounded_rect(-.875 - grow, 1.40 - grow, .875 + grow, 2.035 + grow, .09 + grow, 3))]


def rear_window():
    loop = densify(rounded_rect(-.56, 1.56, .56, 1.93, .08))
    # The back is one run from -z to +z but the domain starts in its middle, so keep it as two panes.
    return [[back(z, y) for z, y in densify(rounded_rect(a, 1.56, b, 1.93, .07))] for a, b in ((.03, .56), (-.56, -.03))]


def door_window(right, grow=0):
    """The front edge leans with the screen pillar."""
    shape = densify(rounded_rect(0, 0, 1, 1, .12, 3))
    out = []
    for u, v in shape:
        y = lerp(1.41 - grow, 1.99 + grow, v)
        x0, x1 = 1.73 - grow, lerp(2.60, 2.47, v) + grow
        out.append(side(lerp(x0, x1, u), y, right))
    return out


def arch_floor(x):
    d = x - FRONT_AXLE
    return max(CAB_FOOT, WHEEL_R + math.sqrt(max(0, ARCH_R ** 2 - d * d)))


def outline():
    """The shell's edge: the foot with the two wheel openings, up the seam at the back, and along the roof edge."""
    reach = math.sqrt(ARCH_R ** 2 - (CAB_FOOT - WHEEL_R) ** 2)
    xs = [FRONT_AXLE + reach * math.cos(math.pi * i / 22) for i in range(23)]  # front to back
    foot = [(0, CAB_FOOT)]
    for x in reversed(xs):
        foot.append(side(x, arch_floor(x), 1))
    foot += [(START[3] + LEN[3] * k / 4, CAB_FOOT) for k in range(5)]
    foot += [(START[4] + LEN[4] * k / 12, CAB_FOOT) for k in range(1, 12)]
    foot += [(START[5] + LEN[5] * k / 4, CAB_FOOT) for k in range(5)]
    for x in xs:
        foot.append(side(x, arch_floor(x), -1))
    foot.append((ROUND, CAB_FOOT))
    up = [(ROUND, lerp(CAB_FOOT, SHOULDER, k / 10)) for k in range(1, 10)]
    top = [(s, SHOULDER) for s in reversed(ring())]
    down = [(0, lerp(SHOULDER, CAB_FOOT, k / 10)) for k in range(1, 10)]
    return foot + up + top + down


def ring():
    """Stations round the outline, close on the corners."""
    out = []
    for i in range(9):
        n = (3 if geo.light else 6) if i in (1, 3, 5, 7) else max(2, int(LEN[i] / (.3 if geo.light else .17)))
        out += [START[i] + LEN[i] * k / n for k in range(n)]
    return out + [ROUND]


def heights():
    return [CAB_FOOT, .82, 1.0, 1.18, 1.36, 1.56, 1.78, 2.0]


def view_uv(flat, points):
    """Which view of the paint picture a triangle takes. It goes by where the triangle stands, not by how it leans,
    so the change from one view to the next is a straight line and not a row of teeth."""
    s = sum(p[0] for p in flat) / 3
    if START[3] + LEN[3] / 2 < s < START[5] + LEN[5] / 2:
        towards = V(1, 0, 0)
    elif START[1] + LEN[1] / 2 < s < START[3] + LEN[3] / 2 or START[5] + LEN[5] / 2 < s < START[7] + LEN[7] / 2:
        towards = V(0, 0, 1)
    else:
        towards = V(-1, 0, 0)
    return [paint_uv(p, towards) for p in points]


def shell(phone):
    holes = [windscreen(), door_window(1), door_window(-1)] + rear_window()
    extra = [(s, y) for s in ring()[1:-1] for y in heights()[1:]]
    pts, tris = cdt(outline(), holes, extra)
    patch('paint', pts, tris, S, outward, normal=normal, face_uv=view_uv)
    # The lining, seen through the glass: the same pressing 2.5 cm inside, facing inward.
    patch('lining', pts, tris, lambda s, y: S(s, y, -.025), lambda p: -outward(p), normal=lambda s, y: -normal(s, y))
    roof()
    for loop in holes:
        # The return of the pressing round each opening, and its rubber seal.
        rows = [[S(s, y, o) for s, y in loop + [loop[0]]] for o in (0, -.026)]
        grid('rubber', rows)
        tube('rubber', [S(s, y, .002) for s, y in loop], .013 if phone else .016, 5 if phone else 6, loop=True)


def roof():
    """The rounded edge, turned evenly, and a crowned pressing inside it."""
    ss = ring()
    turns = [math.radians(a) for a in ((0, 45, 90) if geo.light else (0, 22, 45, 68, 90))]
    for material, off in (('paint', 0), ('lining', -.025)):
        heights_ = [SHOULDER + EDGE_R * math.sin(a) for a in turns]
        pts = [S(s, y, off) for y in heights_ for s in ss]
        n = len(ss)
        faces = [[r * n + i, r * n + i + 1, (r + 1) * n + i + 1, (r + 1) * n + i]
                 for r in range(len(turns) - 1) for i in range(n - 1)]
        normals = []
        for r, a in enumerate(turns):
            for s in ss:
                flat = normal(s, SHOULDER - .01)
                flat.y = 0
                normals.append((flat.normalized() * math.cos(a) + V(0, math.sin(a), 0)) * (1 if off == 0 else -1))
        if off:
            faces = [f[::-1] for f in faces]
        tex = None
        if material == 'paint':
            tex = [[paint_uv(pts[k], V(0, 1, 0) if f[2] // n > len(turns) // 2 else normals[f[0]]) for k in f] for f in faces]
        add(material, pts, faces, tex, normals=normals)
    ss = ss[:-1]
    edge = [S(s, TOP) for s in ss]
    cx = sum(p.x for p in edge) / len(edge)
    rows = []
    for k in (1, .93, .8, .62, .4, .18, 0.0001):
        rows.append([V(cx + (p.x - cx) * k, TOP + (ROOF - TOP) * (1 - k ** 2), p.z * k) for p in edge + [edge[0]]])
    grid('paint', rows, flip=True)
    grid('lining', [[p - V(0, .03, 0) for p in r] for r in rows])
    # Three swaged ribs that stiffen the roof.
    for z in (-.45, 0, .45):
        path = []
        for i in range(9):
            x = lerp(1.35, 2.42, i / 8)
            k = max(abs(z) / .84, abs(x - cx) / (.77))
            path.append(V(x, TOP + (ROOF - TOP) * max(0, 1 - k ** 2) - .009, z))
        tube('paint', path, .012, 6)


def glazing():
    """Glass just inside the pressing; the screen also carries a film of dirt with the arcs the wipers clear."""
    def pane(material, loop, off, uv=None):
        s0, s1 = min(p[0] for p in loop), max(p[0] for p in loop)
        y0, y1 = min(p[1] for p in loop), max(p[1] for p in loop)
        extra = [(lerp(s0, s1, i / 8), lerp(y0, y1, j / 3)) for i in range(1, 8) for j in range(1, 3)]
        pts, tris = cdt(loop, [], extra)
        patch(material, pts, tris, lambda s, y: S(s, y, off), outward,
              uv and (lambda s, y: ((s - s0) / (s1 - s0), (y - y0) / (y1 - y0))), normal)

    pane('glass', windscreen(.006), -.008)
    pane('screenfilm', windscreen(.004), -.005, True)
    for right in (1, -1):
        pane('glass', door_window(right, .006), -.008)
    for loop in rear_window():
        pane('glass', loop, -.008)


def seam(points, width=.0042, off=.0022):
    """A panel gap: a dark line lying just proud of the paint."""
    path = densify_open(points, .05)
    tube('gap', [S(s, y, off - width * .45) for s, y in path], width, 4)


def densify_open(points, step):
    out = []
    for a, b in zip(points, points[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)) for k in range(n)]
    return out + [points[-1]]


def gaps():
    for right in (1, -1):
        top = [side(x, y, right) for x, y in
               [(1.66, 1.30), (1.66, 1.94), (1.69, 2.02), (1.76, 2.045), (2.46, 2.045), (2.53, 2.02), (2.56, 1.95),
                (2.66, 1.38), (2.67, 1.0)]]
        seam(top)
        # The door's foot follows the wheel opening.
        xs = [lerp(2.29, 1.66, i / 14) for i in range(15)]
        foot = [(2.67, 1.0), (2.64, .80), (2.58, .755), (2.34, .755)]
        foot += [(x, max(.755, arch_floor(x) + .05)) for x in xs]
        seam([side(x, y, right) for x, y in foot + [(1.66, 1.30)]])
        # The joint between the side pressing and the rear corner.
        seam([side(1.22, y, right) for y in (.72, 1.3, 2.06)])
        # Drip rail over the door.
        tube('paint', [S(*side(x, 2.075, right), .012) for x in (1.2, 1.6, 2.0, 2.4, 2.56)], .012, 6)
    # The front lid under the screen.
    seam([front(z, y) for z, y in [(-.72, 1.33), (.72, 1.33)]])
    seam([front(z, y) for z, y in rounded_rect(-.72, 1.14, .72, 1.33, .04)] + [front(.68, 1.14)])
