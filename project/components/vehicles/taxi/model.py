# The 1980s Hong Kong taxi: a Nissan Cedric Y30 four-door sedan (see README.md for sources).
#   blender -b --factory-startup --python components/vehicles/taxi/model.py
# writes taxi.glb and taxi-phone.glb beside this file. Blender axes: +X is the nose, Z is up and -Y is the
# driver's side (right-hand drive; +Z in the game). Objects are named group_material; index.ts gives each
# material name its finish, so no colour or picture is stored in the file.
import bpy, bmesh, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
FRONT, REAR = 1.47, -1.26      # axles: 2.73 m wheelbase
TYRE, WELL = .318, .385        # tyre radius, wheel opening radius
NOSE, TAIL = 2.30, -2.29       # body ends; the bumpers reach 2.345
parts = {}                     # (group, material) -> (verts, faces, uvs)
LOW = False


def add(mat, verts, faces, uvs=None, group='body'):
    v, f, u = parts.setdefault((group, mat), ([], [], []))
    base = len(v)
    v.extend(Vector(p) for p in verts)
    for i, face in enumerate(faces):
        f.append([base + k for k in face])
        u.append(uvs[i] if uvs else [(0, 0)] * len(face))


def grid(mat, rows, flip=False, group='body', uv=False):
    n, m = len(rows), len(rows[0])
    verts = [p for row in rows for p in row]
    faces, uvs = [], []
    for i in range(n - 1):
        for j in range(m - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if flip:
                q.reverse()
            faces.append([a * m + b for a, b in q])
            uvs.append([(b / (m - 1), a / (n - 1)) for a, b in q])
    add(mat, verts, faces, uvs if uv else None, group)


def table(points, x):
    if x <= points[0][0]:
        return points[0][1]
    for (a, va), (b, vb) in zip(points, points[1:]):
        if x <= b:
            return va + (vb - va) * (x - a) / (b - a)
    return points[-1][1]


def lin(a, b, n):
    return [a + (b - a) * i / (n - 1) for i in range(n)]


# ---------------------------------------------------------------- the pressed lower body
def half_width(x):
    return table([(TAIL, .775), (-2.24, .808), (-2.1, .832), (-1.8, .845), (1.8, .845), (2.1, .832), (2.23, .812), (NOSE, .775)], x)


def top_edge(x):
    return table([(TAIL, .89), (-2.23, .958), (-1.9, .972), (-1.46, .978), (-1.36, .93), (.96, .922), (1.1, .915), (1.9, .868), (2.2, .835), (NOSE, .79)], x)


def sill(x):
    z = table([(TAIL, .37), (-2.05, .33), (-1.8, .25), (1.95, .235), (2.12, .31), (NOSE, .36)], x)
    for axle in (FRONT, REAR):
        d = abs(x - axle)
        if d < WELL:
            z = max(z, TYRE + math.sqrt(WELL * WELL - d * d))
    return z


def flank(x, z):
    """Half width of the body side at height z: tuck under, full at the waist, shoulder, then tumble in."""
    zt = top_edge(x)
    w = half_width(x)
    inset = table([(.22, .055), (.31, .018), (.48, .0), (.66, .0), (.73, .012), (.745, .004),
                   (zt - .06, .022), (zt - .02, .045), (zt, .082)], z)
    # A pressed hollow along the doors below the crease, so the street breaks across the side.
    if .5 < z < .64:
        inset += .008 * math.sin((z - .5) / .14 * math.pi)
    flare = 0
    for axle in (FRONT, REAR):
        r = math.hypot(x - axle, z - TYRE)
        if WELL - .01 <= r < WELL + .075:
            flare = max(flare, .012 * (1 - max(0, r - WELL) / .075))
    return w - inset + flare


def stations():
    xs = set()
    step = .3 if LOW else .13
    x = TAIL
    while x < NOSE:
        xs.add(round(x, 3))
        x += step
    for axle in (FRONT, REAR):
        for i in range(7 if LOW else 15):
            xs.add(round(axle - math.cos(math.pi * i / (6 if LOW else 14)) * WELL, 3))
        xs.update([round(axle - WELL - .005, 3), round(axle + WELL + .005, 3)])
    xs.update([NOSE, -2.24, -2.21, 2.22, 2.26, -1.46, -1.36, .96, 1.1])
    out = []
    for x in sorted(xs):
        if not out or x - out[-1] > .012:
            out.append(x)
    out[-1] = NOSE
    return out


def body():
    xs = stations()
    fr = [0, .07, .17, .3, .46, .6, .68, .74, .84, .92, .97, 1] if not LOW else [0, .1, .3, .55, .72, .88, .96, 1]
    for s in (-1, 1):
        rows = []
        for x in xs:
            zb, zt = sill(x), top_edge(x)
            rows.append([(x, s * flank(x, zb + (zt - zb) * f), zb + (zt - zb) * f) for f in fr])
        grid('paint', rows, flip=s > 0)
    # Bonnet and boot lid, crowned both ways. The cabin between them stays open.
    for lo, hi in ((TAIL, -1.36), (.96, NOSE)):
        rows = []
        for x in [x for x in xs if lo <= x <= hi]:
            ye, z = flank(x, top_edge(x)), top_edge(x)
            rows.append([(x, ye * u, z + crown(x, u)) for u in lin(-1, 1, 9 if LOW else 17)])
        grid('paint', rows, flip=False)
    # The two end faces, bowed a little in plan.
    for end, x0, sign in ((NOSE, NOSE, 1), (TAIL, TAIL, -1)):
        zb, zt = sill(x0), top_edge(x0)
        rows = []
        for f in fr:
            z = zb + (zt - zb) * f
            yy = flank(x0, z)
            rows.append([(end_x(x0, u), yy * u, z + (crown(x0, u) if f == 1 else crown(x0, u) * f ** 6))
                         for u in lin(-1, 1, 9 if LOW else 17)])
        grid('paint', rows, flip=sign > 0)


def crown(x, u):
    c = table([(TAIL, .012), (-2.0, .026), (-1.36, .018), (.96, .012), (1.5, .036), (2.2, .024), (NOSE, .012)], x)
    return c * max(0, 1 - u * u) ** .8


def end_x(x0, u):
    return x0 + (1 if x0 > 0 else -1) * .022 * max(0, 1 - u * u)


# ---------------------------------------------------------------- tubes, sweeps, boxes, turned parts
def tube(mat, pts, r, sides=6, closed=False, group='body'):
    pts = [Vector(p) for p in pts]
    sides = max(3, sides - 3) if LOW else max(3, sides - 1)
    n = len(pts)
    rows = []
    prev = None
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if closed or i else p
        b = pts[(i + 1) % n] if closed or i < n - 1 else p
        t = (b - a).normalized()
        ref = prev if prev is not None else (Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((0, 1, 0)))
        u = (ref - t * ref.dot(t)).normalized()
        prev = u
        v = t.cross(u)
        rows.append([p + (u * math.cos(k / sides * math.tau) + v * math.sin(k / sides * math.tau)) * r
                     for k in range(sides + 1)])
    if closed:
        rows.append(rows[0])
    grid(mat, rows, flip=True, group=group)
    if not closed:
        add(mat, rows[0][:-1], [list(range(sides))], group=group)
        add(mat, rows[-1][:-1], [list(range(sides))[::-1]], group=group)


def box(mat, at, size, bevel=.012, tilt=0, group='body', yaw=0, segs=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    b = min(bevel, min(size) * .45)
    if b > .001:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=1 if LOW else segs, affect='EDGES', profile=.5)
    bm.verts.index_update()
    ct, st, cy, sy = math.cos(tilt), math.sin(tilt), math.cos(yaw), math.sin(yaw)
    out = []
    for v in bm.verts:
        x, y, z = v.co
        x, z = x * ct - z * st, x * st + z * ct
        x, y = x * cy - y * sy, x * sy + y * cy
        out.append((x + at[0], y + at[1], z + at[2]))
    add(mat, out, [[v.index for v in f.verts] for f in bm.faces], group=group)
    bm.free()


def turn(mat, centre, profile, axis, segs, group='body', tread=0, flip=False):
    """Turn (radius, height) pairs about an axis ('y' or 'x'). tread notches every other rim row."""
    rows = []
    for i in range(segs + 1):
        a = i / segs * math.tau
        row = []
        for r, h, *t in profile:
            rr = r - (tread if t and t[0] and i % 2 else 0)
            c, s = math.cos(a) * rr, math.sin(a) * rr
            d = (c, h, s) if axis == 'y' else (h, c, s)
            row.append((centre[0] + d[0], centre[1] + d[1], centre[2] + d[2]))
        rows.append(row)
    grid(mat, rows, flip=flip, group=group)


def disc(mat, centre, radius, out, segs=12, group='body', rx=None):
    """A flat round face across Y, facing out (+1 or -1)."""
    ry = rx or radius
    pts = [(centre[0] + math.cos(k / segs * math.tau) * radius, centre[1], centre[2] + math.sin(k / segs * math.tau) * ry)
           for k in range(segs)]
    order = list(range(segs))
    add(mat, pts, [order if out < 0 else order[::-1]], group=group)


def ball(mat, centre, r, scale=(1, 1, 1), group='body', segs=12):
    if LOW:
        segs = 8
    rows = []
    for i in range(segs + 1):
        a = i / segs * math.tau
        rows.append([(centre[0] + r * scale[0] * math.cos(a) * math.sin(p), centre[1] + r * scale[1] * math.sin(a) * math.sin(p),
                      centre[2] - r * scale[2] * math.cos(p)) for p in lin(0, math.pi, segs // 2 + 2)])
    grid(mat, rows, flip=False, group=group)


# A gap, moulding or trim laid on the body side along (x, z) points, standing `lift` clear of the paint.
def on_side(mat, line, s, wide, lift=.0025, group='body'):
    dense = []
    for (xa, za), (xb, zb) in zip(line, line[1:]):
        n = max(2, int(math.hypot(xb - xa, zb - za) / (.12 if LOW else .07)) + 1)
        dense += [(xa + (xb - xa) * i / n, za + (zb - za) * i / n) for i in range(n)]
    dense.append(line[-1])
    rows = []
    for i, (x, z) in enumerate(dense):
        a, b = dense[max(0, i - 1)], dense[min(len(dense) - 1, i + 1)]
        t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        px, pz = -t.y * wide / 2, t.x * wide / 2
        rows.append([(x + px * k, s * (flank(x + px * k, z + pz * k) + lift), z + pz * k) for k in (1, -1)])
    grid(mat, rows, flip=s < 0)


def on_top(mat, line, wide=.0042, lift=.0025):
    dense = []
    for (xa, ua), (xb, ub) in zip(line, line[1:]):
        n = 4 if LOW else 10
        dense += [(xa + (xb - xa) * i / n, ua + (ub - ua) * i / n) for i in range(n)]
    dense.append(line[-1])
    rows = []
    for i, (x, u) in enumerate(dense):
        def point(x, u, dx=0, du=0):
            x, u = x + dx, u + du
            return Vector((x, flank(x, top_edge(x)) * u, top_edge(x) + crown(x, u) + (lift * 2.6 if LOW else lift)))
        a, b = dense[max(0, i - 1)], dense[min(len(dense) - 1, i + 1)]
        t = (point(*b) - point(*a)).normalized()
        side = Vector((-t.y, t.x, 0)).normalized() * wide / 2
        p = point(x, u)
        rows.append([p + side, p - side])
    grid(mat, rows, flip=True)


def panel_gaps():
    for s in (-1, 1):
        on_side('gap', [(.985, .915), (.975, .5), (.95, .275)], s, .007)
        on_side('gap', [(-.17, .915), (-.17, .275)], s, .007)
        on_side('gap', [(-1.22, .915), (-1.2, .76), (-1.06, .7), (-.9, .53), (-.86, .275)], s, .007)
        on_side('gap', [(.95, .275), (-.86, .275)], s, .006)
        # front wing and rear quarter seams to the bumpers
        on_side('gap', [(1.98, .53), (2.24, .53)], s, .005)
        # waist rubbing strips between the wheels and to the ends
        for a, b in ((REAR + .44, -.19), (-.15, FRONT - .44)):
            on_side('black', [(a, .575), (b, .575)], s, .048, .009)
            on_side('chrome', [(a, .577), (b, .577)], s, .008, .0115)
        on_side('black', [(REAR - .44, .575), (-2.18, .575)], s, .048, .009)
        on_side('black', [(FRONT + .44, .575), (2.18, .575)], s, .048, .009)
        on_side('chrome', [(-1.34, .915), (.96, .915)], s, .016, .006)
        # flush handles in their shallow cups, and the driver's key barrel
        for x in (-.05, -1.06):
            on_side('gap', [(x - .072, .775), (x + .072, .775)], s, .052, .002)
            y = flank(x, .775)
            box('chrome', (x, s * (y + .012), .782), (.125, .016, .026), .006)
            disc('chrome', (x + .095, s * (y + .004), .73), .012, s, 10)
        on_top('gap', [(1.05, s * .9), (1.7, s * .9), (2.27, s * .88)])
        on_top('gap', [(-1.44, s * .84), (-2.24, s * .83)])
        # arch lips
        for axle in (FRONT, REAR):
            pts = []
            a0 = math.asin((.255 - TYRE) / WELL)
            for i in range(13 if LOW else 25):
                a = a0 + (math.pi - 2 * a0) * i / (12 if LOW else 24)
                x, z = axle + math.cos(a) * (WELL + .004), TYRE + math.sin(a) * (WELL + .004)
                pts.append((x, s * (flank(x, z) - .002), z))
            tube('paint', pts, .009, 5)
    on_top('gap', [(1.05, -.9), (1.05, .9)])
    on_top('gap', [(2.27, -.88), (2.27, .88)])
    on_top('gap', [(-1.44, -.84), (-1.44, .84)])


# ---------------------------------------------------------------- greenhouse
BELT, EAVE = .93, 1.375


def side_y(z):
    return table([(BELT - .02, .757), (BELT, .752), (1.15, .712), (EAVE, .645)], z)


def screen_point(front, u, t):
    """A point on the windscreen (front) or rear window: u across -1..1, t up 0..1."""
    z = BELT + .004 + (EAVE + (.004 if front else .006) - BELT) * t
    y = u * (side_y(z) - .012)
    bow = max(0, 1 - u * u)
    if front:
        x = .975 + (.41 - .975) * t + (.085 - .03 * t) * bow
        z += .004 * bow + .022 * bow * t
    else:
        x = -1.375 + (-1.0 + 1.375) * t - (.075 - .035 * t) * bow
        z += .02 * bow * (t if t > 0 else 0) + .038 * bow * (1 - t)
    return Vector((x, y, z))


def roof_point(x, u):
    y = u * .655
    zc = table([(-1.05, 1.405), (-.85, 1.437), (-.35, 1.455), (.15, 1.442), (.47, 1.40)], x)
    return (x, y, zc - .034 * abs(u) ** 3.5 - .006 * u * u)


def greenhouse():
    n = 7 if LOW else 15
    for front in (True, False):
        rows = [[screen_point(front, u, t) for u in lin(-1, 1, n)] for t in lin(0, 1, 7)]
        grid('glass_screen' if front else 'glass_side', rows, flip=front, uv=True)
        ring = ([screen_point(front, u, 0) for u in lin(-1, 1, 9)] + [screen_point(front, 1, t) for t in lin(.2, 1, 5)]
                + [screen_point(front, u, 1) for u in lin(.8, -1, 10)] + [screen_point(front, -1, t) for t in lin(.8, .2, 4)])
        tube('black', ring, .013, 6, closed=True)
        inner = [Vector((p.x + (.012 if front else -.012), p.y * .975, p.z + (.006 if p.z < 1.1 else -.006))) for p in ring]
        tube('chrome', inner, .0045, 4, closed=True)
    # Roof skin with its turned-down edges and the headlining inside.
    xs = [-1.02, -.95, -.85, -.6, -.35, -.1, .15, .3, .4, .455]

    def roof_rows(drop, shrink):
        rows = []
        for x in xs:
            row = []
            for u in lin(-1, 1, 9 if LOW else 17):
                px, py, pz = roof_point(x, u)
                bow = max(0, 1 - u * u)
                # the front and back edges follow the bow of the glass
                k = max(0, (x - .15) / .305) if x > .15 else 0
                j = max(0, (-.7 - x) / .32) if x < -.7 else 0
                px += .048 * bow * k - .036 * bow * j
                row.append((px, py * shrink, pz + .012 - drop))
            rows.append(row)
        return rows
    top = roof_rows(0, 1)
    grid('roof', top)
    under = roof_rows(.045, .96)
    grid('lining', under, flip=True)
    for j, s in ((0, -1), (-1, 1)):
        grid('roof', [[top[i][j], (top[i][j][0], s * .662, 1.352)] for i in range(len(xs))], flip=s < 0)
        grid('lining', [[(top[i][j][0], s * .662, 1.352), under[i][j]] for i in range(len(xs))], flip=s < 0)
        tube('chrome', [(top[i][j][0], s * .668, 1.368) for i in range(len(xs))], .009, 6)
    for i, flip in ((0, True), (-1, False)):
        grid('roof', [[top[i][j], under[i][j]] for j in range(len(top[0]))], flip=flip)
    for s in (-1, 1):
        def P(x, z, lift=0):
            return Vector((x, s * (side_y(z) + lift), z))

        def quad(mat, corners, lift=0, uv=False):
            a, b, c, d = corners          # foot front, foot rear, head rear, head front
            rows = []
            for t in lin(0, 1, 5):
                l = Vector((a[0], a[1])).lerp(Vector((d[0], d[1])), t)
                r = Vector((b[0], b[1])).lerp(Vector((c[0], c[1])), t)
                rows.append([P(l.x + (r.x - l.x) * k, l.y + (r.y - l.y) * k, lift) for k in lin(0, 1, 4)])
            grid(mat, rows, flip=s > 0, uv=uv)

        def frame(corners, r=.013, mat='black', lift=.002):
            pts = []
            for a, b in zip(corners, corners[1:] + corners[:1]):
                for t in ((0,) if LOW else (0, .5)):
                    pts.append(P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, lift))
            tube(mat, pts, r, 6, closed=True)
        windows = [
            [(.90, .945), (-.135, .945), (-.135, 1.335), (.415, 1.335)],
            [(-.215, .945), (-1.035, .945), (-.875, 1.335), (-.215, 1.335)],
            [(-1.105, .965), (-1.27, .965), (-1.02, 1.29), (-.945, 1.315)],
        ]
        for w in windows:
            quad('glass_side', w, -.01, True)
            frame(w, .012)
        frame(windows[0], .0045, 'chrome', .012)
        frame(windows[1], .0045, 'chrome', .012)
        # A, B and C pillars and the head rail above the glass, all in the roof silver.
        quad('roof', [(1.005, BELT), (.9, BELT), (.415, 1.352), (.465, 1.372)], .004)
        quad('black', [(-.13, BELT), (-.22, BELT), (-.22, 1.352), (-.13, 1.352)], .004)
        quad('roof', [(-1.035, BELT), (-1.105, BELT), (-.945, 1.352), (-.875, 1.352)], .004)
        quad('roof', [(-1.27, BELT), (-1.40, BELT), (-1.035, 1.372), (-.945, 1.352)], .004)
        quad('roof', [(.415, 1.335), (-.945, 1.335), (-.945, 1.358), (.43, 1.358)], .0015)
        # the sill rail the glass drops into, and the rain channel down the A pillar
        tube('black', [P(1.0, BELT, .0), P(.0, BELT, .0), P(-1.38, BELT, .0)], .016, 6)
        tube('chrome', [P(1.0, .945, .012), P(.45, 1.37, .014)], .006, 5)
        # inner faces of the pillars and a plate closing the gap from the shoulder to the glass
        rows = [[(x, s * (flank(x, top_edge(x)) + .004), top_edge(x) - .002), (x, s * .742, BELT - .004)]
                for x in [-1.38, -1.2, -.8, -.4, 0, .4, .7, .98]]
        grid('black', rows, flip=s > 0)
    # Scuttle below the windscreen and the shelf below the rear window.
    for x0, front in ((.96, True), (-1.36, False)):
        rows = []
        for u in lin(-1, 1, 11):
            a = screen_point(front, u, 0)
            ye = flank(x0, top_edge(x0))
            rows.append([(x0, u * ye, top_edge(x0) + crown(x0, u)), (a.x, u * .75, a.z - .006)])
        grid('black' if front else 'paint', rows, flip=front)
    if not LOW:
        for k in range(14):
            box('gap', (1.02, -.5 + k * .077, .952), (.04, .05, .006), .001)


def wipers():
    # Parked at the foot of the screen, right-hand drive sweep.
    def lifted(u, t, h):
        return screen_point(True, u, t) + Vector((.02, 0, .022)) * h
    for base, tip in ((-.62, .0), (.12, .72)):
        tube('black', [lifted(base, .0, 1.3), lifted((base + tip) / 2, .085, 1.1), lifted(tip - .03, .13, 1)], .007, 5)
        tube('black', [lifted(base + .1, .045, .9), lifted(tip + .12, .15, .9)], .006, 4)
        tube('rubber', [lifted(base + .1, .036, .55), lifted(tip + .12, .141, .55)], .004, 4)
        ball('black', lifted(base, .0, 1), .018, segs=8)
    for y in (-.3, .35):
        box('black', (1.05, y, .957), (.03, .045, .014), .006)


# ---------------------------------------------------------------- front and rear
def nose_x(y, x0=NOSE):
    return end_x(x0, y / .775)


def lamp_housing(cy, cz, w, h, lens, ridged=True):
    """A headlamp: chrome bezel, a dished reflector with a bulb, and the clear lens proud of it."""
    x = nose_x(cy) + .006
    n = 5 if LOW else 9
    rows = []
    for v in lin(-1, 1, n):
        rows.append([(x + .03 - .026 * (1 - u * u) * (1 - v * v) + (nose_x(cy + u * w / 2) - nose_x(cy)),
                      cy + u * w / 2, cz + v * h / 2) for u in lin(-1, 1, n)])
    grid('reflector', rows, flip=True)
    ball('lens_clear' if LOW else 'reflector', (x + .012, cy, cz), .01, group='body', segs=8)
    ring = lambda d, gx, gz: [(nose_x(cy + u * (w / 2 + gx)) + d, cy + u * (w / 2 + gx), cz + v * (h / 2 + gz))
                              for u, v in ((-1, -1), (-.5, -1), (0, -1), (.5, -1), (1, -1), (1, 0), (1, 1), (.5, 1),
                                           (0, 1), (-.5, 1), (-1, 1), (-1, 0))]
    tube('chrome', ring(.04, .006, .006), .011, 6, closed=True)
    grid(lens, [[(nose_x(cy + u * w / 2) + .043 + .006 * (1 - u * u) * (1 - v * v), cy + u * w / 2, cz + v * h / 2)
                 for u in lin(-1, 1, n)] for v in lin(-1, 1, n)], flip=True, uv=True)


def front():
    for s in (-1, 1):
        lamp_housing(s * .555, .695, .225, .125, 'lens_clear')
        # the indicator wraps the corner
        rows = []
        for z in (.632, .66, .695, .73, .758):
            row = [(nose_x(s * y) + .045, s * y, z) for y in (.69, .72, .755)]
            row += [(2.33, s * .781, z), (2.3, s * (flank(2.3, z) + .016), z), (2.26, s * (flank(2.26, z) + .01), z), (2.23, s * (flank(2.23, z) + .009), z), (2.2, s * (flank(2.2, z) + .007), z)]
            rows.append(row)
        grid('lens_amber', rows, flip=s > 0, uv=True)
        box('black', (2.305, s * .725, .695), (.03, .07, .12), .006)
        tube('chrome', rows[0], .006, 5)
        tube('chrome', rows[-1], .006, 5)
    # Grille: a dark box behind a chrome frame with its bars.
    gy, lo, hi = .425, .625, .772
    rows = [[(nose_x(y) + .004, y, z) for y in lin(-gy, gy, 9)] for z in (lo, hi)]
    grid('gap', rows, flip=True)
    for z in lin(lo, hi, 4 if LOW else 6):
        r = .011 if z in (lo, hi) else .0052
        tube('chrome', [(nose_x(y) + .03, y, z) for y in lin(-gy, gy, 9)], r, 5)
    for y in lin(-gy, gy, 9 if LOW else 17):
        tube('chrome', [(nose_x(y) + .022, y, lo), (nose_x(y) + .022, y, hi)], .011 if abs(y) > gy - .01 or abs(y) < .01 else .0045, 4)
    turn('chrome', (nose_x(0) + .038, 0, .698), [(.001, .012), (.022, .009), (.032, .002), (.034, -.006)], 'x', 8 if LOW else 14)
    # valance below the bumper with its air slot
    rows = [[(nose_x(y) + .006, y, z) for y in lin(-.5, .5, 9)] for z in (.365, .405)]
    grid('gap', rows, flip=True)


def bumper(end):
    s = 1 if end > 0 else -1
    reach = 1.93 if end > 0 else -1.74
    path = []
    xa = abs(end)
    for y_s in (-1, 1):
        side = [(x, y_s * (flank(x, .51) + .012)) for x in lin(reach, s * (xa - .16), 4)]
        corner = [(s * (xa - .075), y_s * .822), (s * (xa - .018), y_s * .79), (s * (xa + .008), y_s * .74)]
        run = side + corner
        path.append(run)
    centre = [(nose_x(y, end) - s * .005, y) for y in lin(-.66, .66, 9)]
    line = path[0] + centre + path[1][::-1]

    def sweep(mat, section):
        rows = []
        for i, (x, y) in enumerate(line):
            a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
            t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
            n = Vector((t.y, -t.x))
            if n.dot(Vector((x - s * 1.2, y))) < 0:
                n = -n
            rows.append([(x + n.x * d, y + n.y * d, z) for d, z in section])
        grid(mat, rows, flip=s < 0)
        for r, f in ((rows[0], s > 0), (rows[-1], s < 0)):
            order = list(range(len(section)))
            add(mat, r, [order if f else order[::-1]])
    sweep('black', [(-.03, .425), (.006, .418), (.022, .432), (.026, .50), (.022, .542), (.008, .556), (-.03, .553)])
    sweep('chrome', [(.014, .553), (.03, .548), (.033, .535), (.027, .53)])
    sweep('rubber', [(.027, .482), (.034, .478), (.034, .462), (.027, .458)])
    for y in (-.36, .36):
        box('rubber', (end + s * .04, y, .49), (.03, .06, .125), .012)


def rear():
    def tx(y):
        return end_x(TAIL, y / .775)
    # One garnish across the tail: square lamps at the ends, a ribbed panel between.
    def band(mat, y0, y1, z0, z1, out, uv=False):
        rows = [[(tx(y) - out, y, z) for y in lin(y0, y1, 6)] for z in lin(z0, z1, 3)]
        grid(mat, rows, uv=uv)
        if not uv:
            return
        for edge in (rows[0], rows[-1]):
            tube('chrome', edge, .007, 5)
        for j in (0, -1):
            tube('chrome', [r[j] for r in rows], .007, 5)
    band('black', -.755, .755, .655, .845, .006)
    for s in (-1, 1):
        band('reflector', s * .47, s * .74, .675, .825, .012) if s > 0 else band('reflector', -.74, -.47, .675, .825, .012)
        a, b = sorted((s * .57, s * .745))
        band('lens_red', a, b, .672, .828, .026, True)
        a, b = sorted((s * .465, s * .562))
        band('lens_amber', a, b, .752, .828, .026, True)
        band('lens_white', a, b, .672, .744, .026, True)
    band('black', -.445, .445, .672, .828, .014)
    for z in lin(.69, .81, 5):
        tube('chrome' if abs(z - .75) < .01 else 'gap', [(tx(y) - .02, y, z) for y in lin(-.44, .44, 7)], .006, 4)
    on_y = lin(-.66, .66, 9)
    tube('gap', [(tx(y) - .004, y, .875) for y in on_y], .004, 4)
    turn('chrome', (tx(0) - .02, 0, .905), [(.001, -.008), (.014, -.006), (.018, .006)], 'x', 10, flip=True)


# ---------------------------------------------------------------- wheels, wells and underside
def wheel(x, s):
    cy = s * .715
    n = 18 if LOW else 24
    w = .0925

    def P(r, h, *t):
        return (r, cy * 0 + s * h) + t
    centre = (x, cy, TYRE)
    R = TYRE
    if LOW:
        tyre = [(.19, -.07), (.235, -w), (.29, -w * .95), (R, -w * .65), (R, w * .65), (.29, w * .95), (.235, w), (.19, .07)]
    else:
        tyre = [(.19, -.07), (.215, -.088), (.245, -w - .002), (.252, -w + .002), (.29, -w * .96),
                (R - .002, -w * .72, 1), (R, -w * .5, 1), (R - .012, -w * .46), (R - .012, -w * .38), (R, -w * .34),
                (R, -w * .08), (R - .012, -w * .05), (R - .012, w * .05), (R, w * .08), (R, w * .34), (R - .012, w * .38),
                (R - .012, w * .46), (R, w * .5, 1), (R - .002, w * .72, 1), (.29, w * .96),
                (.265, w + .004), (.258, w + .004), (.232, w - .001), (.228, w + .003),
                (.222, w - .002), (.215, .088), (.19, .07)]
    turn('tyre', centre, [(p[0], s * p[1]) + tuple(p[2:]) for p in tyre], 'y', n, tread=.0085, flip=s > 0)
    rim = [(.202, .068), (.197, .083), (.186, .084), (.178, .068), (.170, .045), (.150, .036), (.128, .042),
           (.112, .060), (.085, .064), (.001, .064)]
    turn('steel', centre, [(r, s * h) for r, h in rim], 'y', 16 if LOW else 30, flip=s > 0)
    # vent holes pressed through the disc, then the nuts and the small chromed hubcap
    for k in range(8):
        a = k / 8 * math.tau + .39
        px, pz = x + math.cos(a) * .14, TYRE + math.sin(a) * .14
        disc('gap', (px, cy + s * .046, pz), .019, s, 8 if LOW else 12)
    for k in range(5):
        a = k / 5 * math.tau + 1.57
        px, pz = x + math.cos(a) * .09, TYRE + math.sin(a) * .09
        turn('chrome', (px, cy + s * .064, pz), [(.013, 0), (.012, s * .012), (.006, s * .019), (.001, s * .019)], 'y', 6, flip=s > 0)
    turn('chrome', centre, [(.062, s * .064), (.06, s * .08), (.048, s * .095), (.025, s * .103), (.001, s * .105)], 'y', 10 if LOW else 20, flip=s > 0)
    if not LOW:
        tube('rubber', [(x + .186, s * .8, TYRE + .06), (x + .2, s * .82, TYRE + .07)], .006, 5)
    disc('under', (x, cy - s * .072, TYRE), .2, -s, 16)


def wells():
    a0 = math.asin((.235 - TYRE) / (WELL + .004))
    for x in (FRONT, REAR):
        for s in (-1, 1):
            rows = []
            for i in range(13):
                a = a0 + (math.pi - 2 * a0) * i / 12
                c, z = math.cos(a) * (WELL + .002), TYRE + math.sin(a) * (WELL + .002)
                rows.append([(x + c, s * (flank(x + c, z) - .006), z), (x + c, s * .5, z)])
            grid('under', rows, flip=s > 0)
            add('under', [r[1] for r in rows] + [(x, s * .5, .24)],
                [[i + 1, i, len(rows)] if s > 0 else [i, i + 1, len(rows)] for i in range(len(rows) - 1)])


def underside():
    # floor pan between the sills, open where the wheels turn
    for a, b, half in ((TAIL + .06, REAR - .4, .6), (REAR - .4, REAR + .4, .5), (REAR + .4, FRONT - .4, .8),
                       (FRONT - .4, FRONT + .4, .5), (FRONT + .4, NOSE - .06, .6)):
        add('under', [(a, -half, .262), (b, -half, .262), (b, half, .262), (a, half, .262)], [[3, 2, 1, 0]])
    box('under', (REAR - .72, 0, .3), (.44, .86, .14), .03)          # fuel tank
    box('under', (1.6, .0, .25), (.55, .5, .12), .04)                # sump and gearbox
    tube('under', [(1.3, 0, .25), (REAR, 0, .26)], .035, 8)
    tube('under', [(REAR, -.66, TYRE), (REAR, .66, TYRE)], .045, 8)
    ball('under', (REAR, 0, TYRE), .11, (1, 1.1, 1), segs=10)
    tube('under', [(FRONT, -.66, TYRE), (FRONT, .66, TYRE)], .03, 6)
    # exhaust along the near side (the game's -Z) to its tip under the bumper
    tube('exhaust', [(1.5, .14, .24), (.3, .34, .22), (-.9, .42, .23), (-1.6, .52, .25), (-2.15, .52, .27), (-2.315, .52, .27)], .028, 8)
    box('exhaust', (-1.75, .52, .26), (.46, .2, .11), .05)
    turn('gap', (-2.3155, .52, .27), [(.022, -.001), (.001, -.001)], 'x', 10, flip=True)
    for s in (-1, 1):
        box('rubber', (REAR - .415, s * .72, .265), (.018, .24, .21), .004)
        box('rubber', (FRONT - .415, s * .72, .265), (.018, .22, .17), .004)


# ---------------------------------------------------------------- cabin
def cabin():
    # floor, door cards and bulkheads
    add('carpet', [(-1.3, -.77, .42), (1.0, -.77, .42), (1.0, .77, .42), (-1.3, .77, .42)], [[0, 1, 2, 3]])
    for s in (-1, 1):
        rows = [[(x, s * .76, .42), (x, s * .745, .8), (x, s * .742, BELT - .004)] for x in (-1.36, -.8, -.2, .4, .98)]
        grid('trim', rows, flip=s < 0)
        for x in (.45, -.65):
            box('dash', (x, s * .725, .74), (.46, .04, .055), .018)
            box('chrome', (x + .2, s * .728, .82), (.09, .016, .022), .006)
    for x, flip in ((1.0, False), (-1.36, True)):
        add('trim', [(x, -.77, .42), (x, .77, .42), (x, .77, .925), (x, -.77, .925)], [[0, 1, 2, 3] if flip else [3, 2, 1, 0]])
    box('dash', (.875, 0, .865), (.24, 1.47, .13), .045)
    box('dash', (.89, -.36, .945), (.17, .38, .05), .022)
    box('trim', (.754, -.36, .875), (.008, .3, .07), .002)
    box('parcel', (-1.27, 0, .915), (.24, 1.42, .025), .008)
    # front bench seats with white covers, head restraints and the rear bench
    for y in (-.37, .37):
        box('seat', (.12, y, .57), (.5, .6, .16), .07, -.06, segs=3)
        box('seat', (-.14, y, .87), (.15, .56, .52), .065, .17, segs=3)
        box('cover', (-.176, y, 1.05), (.172, .5, .17), .065, .17, segs=3)
        for dy in (-.07, .07):
            tube('chrome', [(-.19, y + dy, 1.1), (-.205, y + dy, 1.19)], .007, 6)
        box('seat', (-.21, y, 1.215), (.095, .24, .12), .04, .1, segs=3)
        for dy in (-.17, 0, .17):
            tube('dash', [(-.068, y + dy, .66), (-.127, y + dy, 1.0)], .006, 4)
    box('seat', (-.84, 0, .59), (.46, 1.42, .18), .08, -.04, segs=3)
    box('seat', (-1.12, 0, .86), (.17, 1.4, .46), .07, .28, segs=3)
    box('cover', (-1.175, 0, 1.02), (.185, 1.34, .1), .045, .28, segs=3)
    # wheel, column, gear lever, interior mirror
    hub = Vector((.66, -.37, .93))
    n = 20 if LOW else 32
    up, across = Vector((.36, 0, .933)), Vector((0, 1, 0))
    ring = [hub + (across * math.cos(i / n * math.tau) + up * math.sin(i / n * math.tau)) * .185 for i in range(n)]
    tube('dash', ring, .015, 8, closed=True)
    for a in (-.12, math.pi + .12, -math.pi / 2):
        tube('dash', [hub, hub + (across * math.cos(a) + up * math.sin(a)) * .18], .014, 6)
    box('dash', hub, (.05, .12, .08), .025, -.36)
    tube('dash', [hub, (.86, -.37, .86)], .028, 8)
    tube('chrome', [(.55, .0, .45), (.47, .0, .7)], .01, 6)
    ball('dash', (.47, 0, .71), .028)
    tube('dash', [(.47, 0, 1.385), (.5, 0, 1.33)], .008, 5)
    box('dash', (.505, 0, 1.305), (.03, .23, .07), .014)
    box('reflector', (.487, 0, 1.305), (.004, .2, .052), .001)
    for s in (-1, 1):
        box('trim', (.36, s * .33, 1.365), (.13, .42, .018), .007, -.45)


def cab_fittings():
    # the taximeter on the dash, its flag lever, and the fare card holder behind the front seat
    box('meter', (.775, .045, 1.0), (.1, .2, .11), .014, group='cab')
    box('meter_face', (.722, .045, 1.005), (.006, .15, .065), .001, group='cab')
    box('sticker', (-.222, .37, .86), (.006, .26, .17), .001, group='cab', tilt=.17)
    # roof sign on two feet
    z = 1.462
    for y in (-.17, .17):
        box('black', (-.2, y, z + .014), (.09, .055, .035), .008, group='cab')
    box('sign_body', (-.2, 0, z + .097), (.155, .5, .132), .032, group='cab', segs=3)
    for s in (-1, 1):
        x = -.2 + s * .0795
        add('sign', [(x, -s * .21, z + .052), (x, s * .21, z + .052), (x, s * .21, z + .142), (x, -s * .21, z + .142)],
            [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]], 'cab')


def driver():
    g = 'driver'
    box('shirt', (.075, -.37, .89), (.21, .38, .44), .095, -.1, group=g, segs=3)
    box('trousers', (.19, -.37, .68), (.3, .34, .16), .07, group=g, segs=3)
    for y in (-.47, -.27):
        tube('trousers', [(.24, y, .68), (.55, y, .7), (.74, y, .47)], .065, 8, group=g)
    tube('skin', [(.08, -.37, 1.1), (.1, -.37, 1.17)], .048, 10, group=g)
    ball('skin', (.11, -.37, 1.225), .095, (1, .88, 1.14), g, 16)
    ball('hair', (.088, -.37, 1.252), .102, (1.02, .92, 1.0), g, 16)
    for y in (-.452, -.288):
        ball('skin', (.105, y, 1.22), .022, (1, .5, 1.4), g, 8)
    for s, y in ((-1, -.55), (1, -.19)):
        elbow = (.32, -.37 + s * .23, .86)
        tube('shirt', [(.1, -.37 + s * .2, 1.05), elbow], .052, 8, group=g)
        tube('skin', [elbow, (.625, -.37 + s * .165, .99)], .029, 8, group=g)
        ball('skin', (.645, -.37 + s * .165, .997), .036, (1, .9, 1.2), g, 8)


def mirrors():
    for s in (-1, 1):
        base = (.86, s * (side_y(BELT) + .03), .945)
        box('black', (.85, s * .775, .955), (.09, .05, .07), .016)
        tube('black', [base, (.84, s * .85, .985), (.835, s * .9, 1.0)], .02, 8)
        box('chrome', (.835, s * .945, 1.015), (.1, .16, .105), .036, segs=3)
        box('black', (.782, s * .945, 1.015), (.008, .14, .087), .003)
        box('reflector', (.775, s * .945, 1.015), (.003, .125, .074), .001)


def build(low, path):
    global LOW
    LOW = low
    parts.clear()
    body()
    panel_gaps()
    greenhouse()
    wipers()
    front()
    rear()
    bumper(NOSE)
    bumper(TAIL)
    for x in (FRONT, REAR):
        for s in (-1, 1):
            wheel(x, s)
    wells()
    underside()
    cabin()
    cab_fittings()
    driver()
    mirrors()
    tube('chrome', [(-1.62, .66, .985), (-1.7, .685, 1.6)], .0035, 4)
    turn('black', (-1.62, .66, .985), [(.012, 0), (.007, .02)], 'y', 8)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    total = 0
    for (group, name), (verts, faces, uvs) in sorted(parts.items()):
        me = bpy.data.meshes.new(group + '_' + name)
        me.from_pydata([tuple(v) for v in verts], [], faces)
        layer = me.uv_layers.new(name='UVMap')
        loop = 0
        for i, poly in enumerate(me.polygons):
            poly.use_smooth = True
            for k in range(poly.loop_total):
                layer.data[loop].uv = uvs[i][k]
                loop += 1
        me.set_sharp_from_angle(angle=math.radians(38))
        total += sum(len(f) - 2 for f in faces)
        if os.environ.get('COUNT'):
            print('PART', group, name, sum(len(f) - 2 for f in faces))
        ob = bpy.data.objects.new(group + '_' + name, me)
        bpy.context.scene.collection.objects.link(ob)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_materials='NONE', export_yup=True,
                              export_normals=True, export_texcoords=True)
    print('TRIANGLES', os.path.basename(path), total)


build(False, os.path.join(HERE, 'taxi.glb'))
build(True, os.path.join(HERE, 'taxi-phone.glb'))
