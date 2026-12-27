# Builds red-lorry.glb and red-lorry-low.glb: a 1978-85 Mitsubishi Canter wide cab with a ribbed box body.
# Run from the project root:  blender -b --python components/vehicles/red-lorry/red-lorry.py
# Coordinates below are the game's: +x nose, +y up, +z the driver's (right) side, metres, tyres on y 0.
# Only shape, UVs and material names are exported. index.ts makes the materials, matched by name.
import bpy, bmesh, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
LOW = False
PARTS = {}
CALL = [0]
TAU = math.tau

# Main measures. index.ts repeats the ones its pictures need.
FRONT_AXLE, REAR_AXLE, R = 1.92, -1.45, .37
CAB_REAR, CAB_FRONT, HW, WAIST, BOTTOM = 1.17, 2.86, .975, 1.36, .56
RF, RR = .17, .07            # plan radius of the front and rear corners
ARCH = .455
BOX_REAR, BOX_FRONT, BOX_LOW, BOX_TOP, BOX_HW = -2.93, 1.06, .93, 2.84, 1.035


def lerp(a, b, t): return a + (b - a) * t
def clamp(v, a, b): return max(a, min(b, v))


# ---------- collecting geometry, one mesh per material ----------

def uv_of(mat, p, n):
    x, y, z = p
    ax, ay, az = abs(n[0]), abs(n[1]), abs(n[2])
    if mat == 'cabpaint':
        # Atlas: sides left half, front and back right half, roof along the top.
        if ay > ax and ay > az:
            return ((x - 1.0) / 2.0 * .5, .76 + (z + 1.0) / 2.0 * .23)
        if ax > az:
            return (.5 + (z + 1.0) / 2.0 * .5, (y - .4) / 2.0 * .75)
        return ((x - 1.0) / 2.0 * .5, (y - .4) / 2.0 * .75)
    if mat == 'boxside':
        u = (x - BOX_REAR) / (BOX_FRONT - BOX_REAR)
        return (u if z > 0 else 1 - u, (y - BOX_LOW) / (BOX_TOP - BOX_LOW))
    if ay > ax and ay > az: return (x / 2.0, z / 2.0)
    if ax > az: return (z / 2.0, y / 2.0)
    return (x / 2.0, y / 2.0)


def add(mat, verts, faces, uvs=None):
    part = PARTS.setdefault(mat, ([], [], [], []))
    V, F, U, ids = part
    CALL[0] += 1
    ids.extend([CALL[0]] * len(faces))
    base = len(V)
    V.extend(Vector(v) for v in verts)
    for i, f in enumerate(faces):
        F.append([base + k for k in f])
        if uvs:
            U.append(uvs[i])
        else:
            p = [Vector(verts[k]) for k in f]
            n = Vector((0, 0, 0))
            for j in range(len(p)):
                n += p[j].cross(p[(j + 1) % len(p)])
            n.normalize()
            U.append([uv_of(mat, v, n) for v in p])


def outward(verts, faces, ref):
    """Turn each face so that its normal points away from ref(centre)."""
    out = []
    for f in faces:
        p = [Vector(verts[k]) for k in f]
        n = Vector((0, 0, 0))
        for j in range(len(p)):
            n += p[j].cross(p[(j + 1) % len(p)])
        c = sum(p, Vector((0, 0, 0))) / len(p)
        out.append(list(f) if n.dot(c - ref(c)) >= 0 else list(reversed(f)))
    return out


def solid(mat, bm):
    bm.verts.index_update()
    add(mat, [v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces])
    bm.free()


def box(mat, c, size, round=0.0, rz=0.0, rx=0.0, ry=0.0, seg=1):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if round > 0 and min(size) > .019 and not (LOW and max(size) < .5):
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(round, min(size) * .45), segments=1 if LOW else seg,
                        profile=.5, affect='EDGES')
    from mathutils import Euler
    rot = Euler((rx, ry, rz)).to_matrix()
    for v in bm.verts:
        v.co = rot @ v.co + Vector(c)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    solid(mat, bm)


def frame_of(d):
    d = Vector(d).normalized()
    a = Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))
    u = d.cross(a).normalized()
    return d, u, d.cross(u)


def lathe(mat, centre, axis, profile, seg, wobble=None):
    """profile: (radius, along-axis) pairs. Faces look away from the axis for a profile running toward +axis."""
    seg = max(6, seg // 2) if LOW else seg
    if LOW and len(profile) > 6:
        profile = profile[::2] + ([] if len(profile) % 2 else [profile[-1]])
    d, u, v = frame_of(axis)
    c = Vector(centre)
    verts = []
    for i in range(seg):
        a = i / seg * TAU
        for j, (r, h) in enumerate(profile):
            rr = wobble(i, j, r) if wobble else r
            verts.append(c + d * h + (u * math.cos(a) + v * math.sin(a)) * rr)
    n = len(profile)
    faces = []
    for i in range(seg):
        k = (i + 1) % seg
        for j in range(n - 1):
            faces.append([i * n + j, k * n + j, k * n + j + 1, i * n + j + 1])
    add(mat, verts, faces)


def rod(mat, a, b, r, seg=8, r2=None, caps=True):
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    r2 = r if r2 is None else r2
    prof = [(r, 0), (r2, L)]
    if caps:
        prof = [(.0005, 0), (r, 0), (r2, L), (.0005, L)]
    lathe(mat, a, b - a, prof, seg + 4 if LOW else seg)


def tube(mat, pts, r, seg=6, closed=False):
    seg = 3 if LOW else min(seg, 6)
    if LOW and closed and len(pts) > 24:
        pts = pts[::2]
    pts = [Vector(p) for p in pts]
    n = len(pts)
    verts = []
    prev = None
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if closed or i > 0 else p
        b = pts[(i + 1) % n] if closed or i < n - 1 else p
        d = (b - a).normalized()
        if prev is None:
            _, u, _ = frame_of(d)
        else:
            u = (prev - d * prev.dot(d)).normalized()
        prev = u
        w = d.cross(u)
        for k in range(seg):
            t = k / seg * TAU
            verts.append(p + (u * math.cos(t) + w * math.sin(t)) * r)
    faces = []
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for k in range(seg):
            m = (k + 1) % seg
            faces.append([i * seg + k, i * seg + m, j * seg + m, j * seg + k])
    if not closed:
        faces.append([k for k in range(seg)][::-1])
        faces.append([(n - 1) * seg + k for k in range(seg)])
    add(mat, verts, faces)


# ---------- the cab surfaces ----------

def rake(y): return CAB_FRONT - max(0, y - WAIST) * .17
def half(y): return HW - max(0, y - WAIST) * .075
def front_x(y, z): return rake(y) - .045 * (z / half(y)) ** 2
def bottom_at(x):
    d = x - FRONT_AXLE
    if abs(d) < ARCH:
        return max(BOTTOM, R + math.sqrt(ARCH * ARCH - d * d))
    return BOTTOM


def on_front(z, y, lift=0.0): return Vector((front_x(y, z) + lift, y, z))
def on_side(x, y, s, lift=0.0): return Vector((x, y, s * (half(y) + lift)))
def side_x(f, y): return lerp(CAB_REAR + RR, rake(y) - RF - .02, f)


# Plan outline, anticlockwise seen from above starting at the rear end of the +z side.
ARC_R = [i / 6 for i in range(7)]
SIDE_F = [0, .05, .14, .2, .28, .36, .44, .52, .6, .68, .76, .84, .9, .95, 1]
FRONT_Z = [1, .9, .72, .5, .25, 0, -.25, -.5, -.72, -.9, -1]


def columns():
    cols = [('side', 1, f) for f in SIDE_F]
    cols += [('fc', 1, a) for a in ARC_R[1:-1]]
    cols += [('front', 0, t) for t in FRONT_Z]
    cols += [('fc', -1, a) for a in ARC_R[::-1][1:-1]]
    cols += [('side', -1, f) for f in SIDE_F[::-1]]
    cols += [('rc', -1, a) for a in (.33, .66)]
    cols += [('back', 0, t) for t in (-1, -.5, 0, .5, 1)]
    cols += [('rc', 1, a) for a in (.66, .33)]
    return cols


def outline(col, y, inset=0.0):
    kind, s, t = col
    hw = half(y) - inset
    nose = rake(y) - inset
    rear = CAB_REAR + inset
    rf = max(.03, RF - inset)
    zc = hw - rf
    xc = nose - rf
    bulge = lambda z: .045 * (z / half(y)) ** 2
    if kind == 'side':
        return Vector((side_x(t, y) if inset == 0 else clamp(side_x(t, y), rear + RR, xc - .02), y, s * hw))
    if kind == 'fc':
        a = t * math.pi / 2
        px = xc - .02 + (nose - bulge(zc) - (xc - .02)) * math.sin(a)
        pz = zc + rf * math.cos(a)
        return Vector((px, y, s * pz))
    if kind == 'front':
        z = t * zc
        return Vector((nose - bulge(z), y, z))
    if kind == 'rc':
        a = t * math.pi / 2
        return Vector((rear + RR - RR * math.sin(a), y, s * (hw - RR + RR * math.cos(a))))
    return Vector((rear, y, t * (hw - RR)))


LOWER_T = [0, .06, .25, .5, .72, .9, 1]
UPPER_Y = [WAIST, 1.43, 1.55, 1.75, 1.95, 2.08, 2.135, 2.17]
ROOF = [(2.215, .014), (2.25, .045), (2.272, .095)]


def is_window(c0, c1, y0, y1):
    if y0 < 1.43 - .001 or y1 > 2.08 + .001:
        return None
    k0, k1 = c0[0], c1[0]
    front = lambda c: c[0] == 'front' or (c[0] == 'fc' and c[2] >= .49)
    if front(c0) and front(c1):
        return 'screen'
    if k0 == 'side' and k1 == 'side' and c0[1] == c1[1]:
        lo, hi = sorted((c0[2], c1[2]))
        if lo >= .14 - .001 and hi <= .9 + .001:
            return 'door'
    if k0 == 'back' and k1 == 'back':
        lo, hi = sorted((c0[2], c1[2]))
        if lo >= -.5 and hi <= .5 and y0 >= 1.55 and y1 <= 1.95:
            return 'back'
    return None


def inward_ref(c):
    return Vector((clamp(c.x, CAB_REAR + .3, CAB_FRONT - .35), clamp(c.y, .9, 1.95), 0))


def cab_shell():
    cols = columns()
    n = len(cols)
    rows = []
    for t in LOWER_T:
        row = []
        for col in cols:
            x = outline(col, WAIST).x
            y = lerp(bottom_at(x) if col[0] in ('side', 'fc') else BOTTOM, WAIST, t)
            p = outline(col, y)
            # The lower edge tucks under a little.
            if t == 0 and col[0] != 'side':
                p = outline(col, y, .02)
            row.append(p)
        rows.append((None, row))
    for y in UPPER_Y[1:]:
        rows.append((y, [outline(col, y) for col in cols]))
    for y, inset in ROOF:
        rows.append((y, [outline(col, y, inset) for col in cols]))
    verts = [p for _, row in rows for p in row]
    faces, kinds = [], []
    ys = [WAIST] * len(LOWER_T) + UPPER_Y[1:]
    for r in range(len(rows) - 1):
        for i in range(n):
            j = (i + 1) % n
            win = None
            if r >= len(LOWER_T) - 1 and r + 1 < len(ys):
                win = is_window(cols[i], cols[j], ys[r], ys[r + 1])
            if win:
                continue
            faces.append([r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i])
    # Crowned roof: rings closing on a ridge.
    last = (len(rows) - 1) * n
    ring = [verts[last + i] for i in range(n)]
    cx = sum(p.x for p in ring) / n
    for k, (s, h) in enumerate(((.82, 2.292), (.55, 2.306), (.25, 2.314))):
        start = len(verts)
        verts += [Vector((cx + (p.x - cx) * s, h, p.z * s)) for p in ring]
        prev = last if k == 0 else start - n
        for i in range(n):
            j = (i + 1) % n
            faces.append([prev + i, prev + j, start + j, start + i])
    faces.append([len(verts) - n + i for i in range(n)])
    faces = outward(verts, faces, lambda c: Vector((inward_ref(c).x, min(c.y - .3, 1.9), 0)) if c.y > 2.1 else inward_ref(c))
    add('cabpaint', verts, faces)
    # Lining: the same shell pulled inward, facing in, so the cab looks solid through its glass.
    def inner(p):
        r = inward_ref(p)
        d = p - r
        if p.y > 2.1:
            return p - Vector((0, .035, 0))
        k = .03
        return Vector((p.x - math.copysign(min(k, abs(d.x)), d.x), p.y, p.z - math.copysign(min(k, abs(d.z)), d.z)))
    add('lining', [inner(p) for p in verts], [list(reversed(f)) for f in faces])
    # Underside of the cab.
    box('under', ((CAB_REAR + 1.45) / 2, .63, 0), (1.45 - CAB_REAR - .02, .05, 1.8))
    box('under', (FRONT_AXLE, .88, 0), (.95, .04, 1.2))
    box('under', (2.6, .62, 0), (.42, .05, 1.8))


def rounded_rect(u0, v0, u1, v1, r, per=5):
    """Points round a rounded rectangle, matched one for one with the square one (r = 0)."""
    pts, sq = [], []
    corners = [(u1, v1, 0), (u0, v1, 1), (u0, v0, 2), (u1, v0, 3)]
    per = 1 if LOW else 3
    for cu, cv, q in corners:
        su = 1 if cu == u1 else -1
        sv = 1 if cv == v1 else -1
        for k in range(per + 1):
            a = (q + k / per) * math.pi / 2
            pts.append((cu - su * r + r * math.cos(a), cv - sv * r + r * math.sin(a)))
            sq.append((cu, cv))
        # Points along the edge to the next corner, so the ring follows the curve of the body.
        nu, nv, _ = corners[(q + 1) % 4]
        nsu = 1 if nu == u1 else -1
        nsv = 1 if nv == v1 else -1
        a = (q + 1) * math.pi / 2
        p0 = (cu - su * r + r * math.cos(a), cv - sv * r + r * math.sin(a))
        p1 = (nu - nsu * r + r * math.cos(a), nv - nsv * r + r * math.sin(a))
        for k in range(1, 3 if LOW else 5):
            t = k / (3 if LOW else 5)
            pts.append((lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)))
            sq.append((lerp(cu, nu, t), lerp(cv, nv, t)))
    return pts, sq


def window(mapf, u0, v0, u1, v1, r, glass, ref):
    """Fill the square hole's corners with paint, seal it with rubber and set the glass just inside."""
    inner, sq = rounded_rect(u0, v0, u1, v1, r)
    n = len(inner)
    for mat, a, b, lift_a, lift_b in (('cabpaint', sq, inner, .002, .004),):
        verts = [mapf(u, v, lift_a) for u, v in a] + [mapf(u, v, lift_b) for u, v in b]
        faces = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)
                 if (Vector(verts[i]) - Vector(verts[(i + 1) % n])).length > 1e-5
                 or (Vector(verts[n + i]) - Vector(verts[n + (i + 1) % n])).length > 1e-5]
        add(mat, verts, outward(verts, faces, ref))
    tube('rubber', [mapf(u, v, .004) for u, v in inner], .014, 6, closed=True)
    if glass:
        cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
        rings = [1, .5] if LOW else [1, .66, .33]
        verts, uvs_at = [], []
        for k in rings:
            for u, v in inner:
                pu, pv = cu + (u - cu) * k, cv + (v - cv) * k
                verts.append(mapf(pu, pv, -.006))
                uvs_at.append(((pu - u0) / (u1 - u0), (pv - v0) / (v1 - v0)))
        centre = len(verts)
        verts.append(mapf(cu, cv, -.006))
        uvs_at.append((.5, .5))
        faces = []
        for q in range(len(rings) - 1):
            faces += [[q * n + i, q * n + (i + 1) % n, (q + 1) * n + (i + 1) % n, (q + 1) * n + i] for i in range(n)]
        faces += [[(len(rings) - 1) * n + i, (len(rings) - 1) * n + (i + 1) % n, centre] for i in range(n)]
        faces = [f for f in faces if len({tuple(round(c, 5) for c in verts[k]) for k in f}) >= 3]
        faces = outward(verts, faces, ref)
        add(glass, verts, faces, [[uvs_at[k] for k in f] for f in faces])


def strip(pts, lift_normal, width=.007, mat='gap'):
    """A thin dark line laid along the body: a panel gap."""
    verts = []
    n = len(pts)
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        d = (b - a).normalized()
        nn = lift_normal(p)
        w = d.cross(nn).normalized() * width / 2
        verts += [p + nn * .0062 + w, p + nn * .0062 - w]
    faces = [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(n - 1)]
    faces = outward(verts, faces, lambda c: c - lift_normal(c))
    add(mat, verts, faces)


def line(a, b, k=12):
    return [(lerp(a[0], b[0], i / k), lerp(a[1], b[1], i / k)) for i in range(k + 1)]


def cab_glazing():
    # Windscreen: one wide pane wrapping a little into the corners.
    zw = half(1.75) - RF + .12
    def screen_map(u, v, lift):
        y = v
        hw = half(y)
        z = u / zw * (hw - RF + .12)  # as wide as the hole at this height
        zc = hw - RF
        if abs(z) <= zc:
            return on_front(z, y, lift)
        a = math.acos(clamp((abs(z) - zc) / RF, -1, 1))
        t = a / (math.pi / 2)
        p = outline(('fc', 1 if z > 0 else -1, t), y)
        nrm = Vector((math.sin(a), 0, math.copysign(math.cos(a), z)))
        return p + nrm * lift
    window(screen_map, -zw, 1.43, zw, 2.08, .1, 'screen', inward_ref)
    for s in (1, -1):
        def side_map(u, v, lift, s=s): return on_side(side_x(u, v), v, s, lift)
        window(side_map, .14, 1.43, .9, 2.08, .08, 'glass', inward_ref)
        # The quarter light's bar.
        tube('rubber', [on_side(side_x(.74, y), y, s, .006) for y in (1.44, 1.75, 2.07)], .011, 5)
        tube('chrome', [on_side(side_x(.74, 1.43), 1.45, s, .016), on_side(side_x(.74, 1.5), 1.52, s, .016)], .006, 5)
    def back_map(u, v, lift): return Vector((CAB_REAR - lift, v, u))
    back_half = (half(1.75) - RR) * .5
    window(back_map, -back_half, 1.55, back_half, 1.95, .07, 'glass', inward_ref)


def doors():
    for s in (1, -1):
        nrm = lambda p, s=s: Vector((0, .07 if p.y > WAIST else 0, s)).normalized()
        front_low = [(side_x(.945, y), y) for y in [2.12, 1.9, 1.7, 1.5, 1.36]]
        fx = side_x(.945, 1.0)
        pts = [(side_x(.08, 2.12), 2.12)] + [(side_x(f, 2.12), 2.12) for f in (.3, .55, .8)] + front_low
        x = fx
        down = []
        for i in range(29):
            x = lerp(fx, side_x(.08, 1.0), i / 28)
            down.append((x, max(.66, bottom_at(x) + .05 if abs(x - FRONT_AXLE) < ARCH else .66)))
        pts += [(fx, 1.2), (fx, 1.0)] + down
        pts += [(side_x(.08, y), y) for y in (1.0, 1.36, 1.7, 2.12)]
        strip([on_side(x, y, s) for x, y in pts], nrm)
        # Handle in its recess, key barrel, hinges.
        hx = side_x(.16, 1.24)
        box('gap', on_side(hx + .04, 1.25, s, .002), (.2, .085, .006), .02)
        box('chrome', on_side(hx + .04, 1.262, s, .018), (.14, .03, .022), .01)
        rod('chrome', on_side(hx + .16, 1.21, s, -.002), on_side(hx + .16, 1.21, s, .012), .015, 10)
        for y in (.92, 1.3):
            box('cabpaint', on_side(side_x(.945, y) + .012, y, s, .009), (.035, .1, .016), .006)
        # Drip rail over the door and the seam behind the cab's side.
        tube('cabpaint', [on_side(side_x(f, 2.15), 2.152, s, .012) for f in (0, .25, .5, .75, 1)], .013, 6)
        strip([on_side(side_x(.02, y), y, s) for y in (.62, 1.0, 1.36, 1.7, 2.12)], nrm, .005)
        # Arch flare and the dark liner that gives the wheel opening its depth.
        arc = [math.radians(a) for a in range(12, 169, 12)]
        def arch_y(a, r): return max(BOTTOM - .02, R + math.sin(a) * r)
        tube('bumper', [on_side(FRONT_AXLE + math.cos(a) * (ARCH + .012), arch_y(a, ARCH + .012), s, .006) for a in arc], .022, 6)
        verts = []
        for a in arc:
            for zz in (half(.8) - .01, .56):
                verts.append(Vector((FRONT_AXLE + math.cos(a) * ARCH, arch_y(a, ARCH), s * zz)))
        faces = [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(len(arc) - 1)]
        add('under', verts, outward(verts, faces, lambda c: c + (c - Vector((FRONT_AXLE, R, c.z)))))
        # Step under the rear of the door.
        box('bumper', (1.34, .5, s * .9), (.26, .045, .16), .012)
        for dx in (-.08, 0, .08):
            box('steel', (1.34 + dx, .526, s * .9), (.022, .007, .12), .002)
        box('under', (1.34, .57, s * .83), (.05, .12, .03))
        # Side repeater.
        box('amber', on_side(side_x(.985, 1.12) - .02, 1.12, s, .012), (.07, .045, .022), .01)


def front_end():
    nrm = lambda p: Vector((1, .0 if p.y < WAIST else .17, .09 * p.z)).normalized()
    # Lower edge of the lift panel under the screen and the seam over the grille.
    for y, w in ((1.375, .86), (1.02, .8)):
        strip([on_front(z, y) for z in [lerp(-w, w, i / 16) for i in range(17)]], nrm, .006)
    # Grille housing: a silver surround, dark back, horizontal slats.
    def bar(mat, y, z0, z1, h, deep, lift, round=.006):
        k = 6
        for i in range(k):
            a, b = lerp(z0, z1, i / k), lerp(z0, z1, (i + 1) / k)
            pa, pb = on_front(a, y, lift), on_front(b, y, lift)
            mid = (pa + pb) / 2
            box(mat, mid, (deep, h, (pb - pa).length + .001), 0, ry=math.atan2((pb - pa).x, (pb - pa).z))
    bar('gap', .845, -.86, .86, .245, .006, .004)
    bar('chrome', .978, -.875, .875, .022, .04, .016)
    bar('chrome', .712, -.875, .875, .022, .04, .016)
    for s in (1, -1):
        box('chrome', on_front(s * .872, .845, .014), (.03, .281, .03), .008)
    for i in range(5):
        bar('chrome' if i % 2 == 0 else 'steel', .755 + i * .045, -.45, .45, .012, .016, .016)
    for z in (-.45, -.15, .15, .45):
        box('steel', on_front(z, .845, .012), (.012, .23, .012))
    # Twin round lamps: bezel, reflector bowl, bulb, then the lens in front.
    for s in (1, -1):
        for z in (.57, .755):
            c = on_front(s * z, .845, .012)
            axis = (1, 0, .06 * s)
            lathe('chrome', c, axis, [(.088, -.004), (.09, .022), (.083, .032), (.075, .026), (.073, .012)], 22)
            lathe('reflector', c, axis, [(.074, .014), (.06, .004), (.038, -.006), (.016, -.012), (.001, -.013)], 24)
            rod('bulb', c + Vector((-.006, 0, 0)), c + Vector((.012, 0, 0)), .011, 8)
            lathe('lens', c, axis, [(.001, .043), (.025, .041), (.052, .035), (.074, .022)][::-1], 22)
    # Indicator and vent units below the screen corners.
    for s in (1, -1):
        c = on_front(s * .7, 1.19, .0)
        ry = math.atan2(.09 * s * .7, 1)
        box('bumper', c + Vector((.006, 0, 0)), (.022, .15, .33), .012, ry=ry)
        box('amber', on_front(s * .78, 1.19, .026), (.022, .12, .15), .014, ry=ry)
        box('chrome', on_front(s * .78, 1.19, .018), (.012, .134, .164), .004, ry=ry)
        for i in range(5):
            box('gap', on_front(s * .625, 1.14 + i * .025, .02), (.008, .011, .14), ry=ry)
            box('bumper', on_front(s * .625, 1.152 + i * .025, .022), (.014, .007, .14), ry=ry)
    # The maker's three diamonds.
    for k in range(3):
        a = math.pi / 2 + k * TAU / 3
        d = Vector((0, math.sin(a), math.cos(a)))
        q = Vector((0, math.cos(a), -math.sin(a)))
        c = on_front(0, 1.2, .007)
        verts = [c, c + d * .036 + q * .021, c + d * .072, c + d * .036 - q * .021]
        verts = [v + Vector((.001, 0, 0)) for v in verts]
        add('badge', verts, outward(verts, [[0, 1, 2, 3]], lambda p: p - Vector((1, 0, 0))))
    # Bumper wrapping round the corners, its fog lamps and the plate's backing.
    path = [(2.6, .985), (2.8, .975), (2.885, .9), (2.905, .6), (2.918, .3), (2.922, 0)]
    path += [(x, -z) for x, z in path[::-1][1:]]
    verts = []
    prof = [(0, .5), (.022, .53), (.028, .575), (.022, .66), (0, .685), (-.092, .685), (-.092, .5)]
    for x, z in path:
        for dx, y in prof:
            verts.append(Vector((x + dx, y, z)))
    m = len(prof)
    faces = []
    for i in range(len(path) - 1):
        for j in range(m):
            k = (j + 1) % m
            faces.append([i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j])
    faces.append([j for j in range(m)])
    faces.append([(len(path) - 1) * m + j for j in range(m)])
    add('bumper', verts, outward(verts, faces, lambda c: Vector((c.x - .5 if abs(c.z) < .9 else 2.6, .59, c.z * .93))))
    for s in (1, -1):
        box('chrome', (2.926, .59, s * .68), (.02, .075, .15), .012)
        box('lens', (2.94, .59, s * .68), (.012, .055, .128), .005)
        rod('gap', (2.93, .59, s * .42), (2.952, .59, s * .42), .022, 10)


def mirrors_wipers():
    for s in (1, -1):
        root = on_front(s * (half(1.5) - .06), 1.46, .01)
        low = Vector((2.9, 1.5, s * 1.09))
        high = Vector((2.87, 1.93, s * 1.11))
        tube('steel', [root, root + Vector((.09, .02, s * .08)), low, Vector((2.9, 1.62, s * 1.115)), high,
                       Vector((2.78, 2.02, s * 1.04)), on_side(2.64, 2.0, s, 0)], .011, 7)
        head = Vector((2.85, 1.74, s * 1.13))
        box('bumper', head, (.065, .34, .18), .03, ry=-.2 * s)
        box('mirror', head + Vector((-.036, 0, -.006 * s)), (.005, .3, .15), .002, ry=-.2 * s)
        rod('chrome', root + Vector((-.01, 0, 0)), root + Vector((.02, 0, 0)), .026, 10)
    # A convex kerb mirror at the near-side corner, as the period photographs show.
    stalk = on_front(-.84, 1.38, .006)
    tube('steel', [stalk, Vector((2.99, 1.47, -.95)), Vector((3.0, 1.62, -1.0))], .009, 6)
    lathe('bumper', (2.985, 1.66, -1.0), (1, 0, 0), [(.001, .05), (.05, .04), (.085, .01), (.09, -.012)][::-1], 20)
    lathe('mirror', (2.985, 1.66, -1.0), (-1, 0, 0), [(.087, .012), (.06, .03), (.025, .042), (.001, .045)], 20)
    # Wipers parked along the foot of the screen.
    for z in (.62, -.12):
        pivot = on_front(z, 1.41, .006)
        rod('steel', pivot, pivot + Vector((.035, 0, 0)), .018, 10)
        a = [on_front(z - t * .42, 1.45 + .075 * t, .032 - .008 * t) for t in (0, .5, 1)]
        tube('steel', [pivot + Vector((.03, 0, 0))] + a, .006, 5)
        blade = [on_front(z - .13 - t * .45, 1.47 + .085 * t, .017) for t in (0, .33, .66, 1)]
        tube('rubber', blade, .008, 5)
        tube('steel', [p + Vector((.011, 0, 0)) for p in blade], .004, 4)


def interior():
    for zc, w in ((.47, .6), (-.34, .95)):
        box('seat', (1.55, 1.3, zc), (.46, .15, w), .06)
        box('seat', (1.35, 1.6, zc), (.13, .52, w), .055, rz=.12)
        for k in (-.3, -.1, .1, .3):
            rod('seatseam', (1.43, 1.4, zc + k * w), (1.385, 1.82, zc + k * w), .005, 5)
    for z in (.47, -.47):
        box('seat', (1.31, 1.98, z), (.09, .15, .26), .045)
        for dz in (-.06, .06):
            rod('steel', (1.31, 1.84, z + dz), (1.31, 1.93, z + dz), .008, 6)
    box('cloth', (1.375, 1.79, .47), (.15, .13, .34), .03, rz=.12)
    # Dashboard with its instrument hood, the wheel on the right, gear lever.
    box('dash', (2.6, 1.36, 0), (.34, .2, 1.76), .07)
    box('dash', (2.52, 1.485, .47), (.18, .09, .42), .04)
    for z in (.39, .55):
        lathe('gauge', (2.425, 1.475, z), (-1, .15, 0), [(.052, 0), (.045, .008), (.001, .008)], 16)
    c = Vector((2.3, 1.5, .47))
    tilt = Vector((-.5, .87, 0))
    d, u, v = frame_of(tilt)
    ring = [c + (u * math.cos(a) + v * math.sin(a)) * .215 for a in [i / 32 * TAU for i in range(32)]]
    tube('dash', ring, .017, 7, closed=True)
    for a in (0, TAU / 3, 2 * TAU / 3):
        tube('dash', [c - d * .02, c + (u * math.cos(a + .5) + v * math.sin(a + .5)) * .205], .012, 6)
    rod('dash', c - d * .04, c + d * .03, .055, 14)
    rod('dash', c - d * .03, c - d * .32, .03, 10)
    tube('steel', [(2.25, .9, .08), (2.22, 1.33, .08)], .011, 6)
    lathe('dash', (2.22, 1.34, .08), (0, 1, 0), [(.001, -.02), (.028, 0), (.001, .028)], 12)
    # A flask and a folded newspaper on the dashboard.
    rod('flask', (2.55, 1.46, -.45), (2.55, 1.66, -.45), .045, 14)
    rod('chrome', (2.55, 1.66, -.45), (2.55, 1.705, -.45), .03, 12)
    box('paper', (2.57, 1.47, -.12), (.2, .014, .3), .003, ry=.16)
    box('paper', (2.58, 1.484, -.11), (.15, .01, .26), .002, ry=-.1)
    box('lining', (1.95, .92, 0), (1.45, .03, 1.82))
    box('bumper', (2.4, 2.14, .45), (.14, .02, .34), .006, rz=-.2)
    box('bumper', (2.4, 2.14, -.45), (.14, .02, .34), .006, rz=-.2)


def headboard():
    """The painted board hood over the cab roof, as in the road photograph (P06)."""
    x0, x1, hw, y0, y1 = 1.26, 2.34, .84, 2.4, 2.86
    seg = 2 if LOW else 6
    outline_pts = [(x0, -hw)]
    for i in range(seg + 1):
        a = -math.pi / 2 + i / seg * math.pi / 2
        outline_pts.append((x1 - .2 + .2 * math.cos(a), -hw + .2 + .2 * math.sin(a)))
    for i in range(seg + 1):
        a = i / seg * math.pi / 2
        outline_pts.append((x1 - .2 + .2 * math.cos(a), hw - .2 + .2 * math.sin(a)))
    outline_pts.append((x0, hw))
    n = len(outline_pts)
    levels = [(y0, .03), (y0 + .025, 0), (y1 - .08, 0), (y1 - .03, .02), (y1, .07)]
    verts = []
    cx = (x0 + x1) / 2
    for y, inset in levels:
        for x, z in outline_pts:
            verts.append(Vector((x - inset if x > cx else x + inset, y, z * (1 - inset / hw))))
    faces = []
    for r in range(len(levels) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append([r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i])
    faces.append([i for i in range(n)])
    faces.append([(len(levels) - 1) * n + i for i in range(n)])
    add('cabpaint', verts, outward(verts, faces, lambda c: Vector((clamp(c.x, x0 + .15, x1 - .25), clamp(c.y, y0 + .1, y1 - .15), c.z * .8))))
    # The lettered face, its rolled edge and the feet it stands on.
    fy0, fy1, fz = y0 + .05, y1 - .09, hw - .22
    face = [Vector((x1 + .004, fy0, fz)), Vector((x1 + .004, fy0, -fz)), Vector((x1 + .004, fy1, -fz)), Vector((x1 + .004, fy1, fz))]
    add('headboard', face, [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]])
    tube('cabpaint', [(x1 + .006, fy0 - .012, fz + .012), (x1 + .006, fy0 - .012, -fz - .012),
                      (x1 + .006, fy1 + .012, -fz - .012), (x1 + .006, fy1 + .012, fz + .012)], .011, 6, closed=True)
    for s in (1, -1):
        for x in (1.45, 2.14):
            rod('steel', (x, 2.24, s * .66), (x, 2.41, s * .66), .018, 8)
            box('steel', (x, 2.292, s * .66), (.09, .016, .07), .004)
    for z in (-.5, 0, .5):
        box('amber', (x1 - .06, y1 + .016, z), (.06, .035, .11), .012)


def box_body():
    x0, x1, lo, hi, hw = BOX_REAR, BOX_FRONT, BOX_LOW, BOX_TOP, BOX_HW
    # Pressed sides: flat bays with trapezoid ribs standing out.
    prof = [(x0 + .09, 0)]
    x = x0 + .22
    while x < x1 - .2:
        prof += [(x, 0), (x + .018, .017), (x + .062, .017), (x + .08, 0)]
        x += .29
    prof.append((x1 - .09, 0))
    for s in (1, -1):
        verts = []
        for px, d in prof:
            for y, k in ((lo + .08, 0), (lo + .11, 1), (hi - .11, 1), (hi - .08, 0)):
                verts.append(Vector((px, y, s * (hw - .022 + d * k))))
        faces = [[4 * i + r, 4 * i + 4 + r, 4 * i + 5 + r, 4 * i + 1 + r] for i in range(len(prof) - 1) for r in range(3)]
        add('boxside', verts, outward(verts, faces, lambda c: Vector((c.x, c.y, 0))))
        # Rails and corner posts.
        box('rail', ((x0 + x1) / 2, lo + .045, s * (hw - .016)), (x1 - x0 - .006, .09, .045), .012)
        box('rail', ((x0 + x1) / 2, hi - .045, s * (hw - .016)), (x1 - x0 - .006, .09, .045), .012)
        for px in (x0 + .045, x1 - .045):
            box('rail', (px, (lo + hi) / 2, s * (hw - .034)), (.09, hi - lo - .004, .075), .022)
        # Rivet heads.
        if not LOW:
            px = x0 + .14
            while px < x1 - .1:
                for y in (lo + .045, hi - .045):
                    lathe('rail', (px, y, s * (hw + .006)), (0, 0, s), [(.012, 0), (.009, .006), (.001, .008)], 6)
                px += .3
        # Clearance lamps and the reflective strip low at the back.
        for px, m in ((x0 + .12, 'redlens'), (x1 - .12, 'amber')):
            box(m, (px, hi - .045, s * (hw + .014)), (.07, .04, .018), .008)
        for k in range(8):
            box('redlens' if k % 2 else 'paper', (x0 + .2 + k * .085, lo + .047, s * (hw + .0095)), (.083, .046, .005))
    # Floor, its cross bearers, front wall and crowned roof.
    box('boxskin', ((x0 + x1) / 2, lo + .02, 0), (x1 - x0 - .04, .03, 2 * hw - .1))
    for k in range(8):
        box('under', (x0 + .25 + k * .5, lo - .045, 0), (.07, .09, 1.9), .006)
    box('boxskin', (x1 - .05, (lo + hi) / 2, 0), (.03, hi - lo - .1, 2 * hw - .09))
    z = -.8
    while z < .85:
        box('boxskin', (x1 - .026, (lo + hi) / 2, z), (.018, hi - lo - .25, .06), .008)
        z += .27
    for px in (x0 + .045, x1 - .045):
        box('rail', (px, hi - .045, 0), (.085, .085, 2 * hw - .11), .02)
        box('rail', (px, lo + .045, 0), (.085, .085, 2 * hw - .11), .02)
    zs = [-hw + .06, -hw + .2, -.5, 0, .5, hw - .2, hw - .06]
    hs = [-.018, .004, .016, .021, .016, .004, -.018]
    verts = []
    for px in (x0 + .09, x1 - .09):
        verts += [Vector((px, hi - .012 + h, zz)) for zz, h in zip(zs, hs)]
    faces = [[i, i + 1, 8 + i, 7 + i] for i in range(6)]
    add('boxskin', verts, outward(verts, faces, lambda c: Vector((c.x, 0, c.z))))
    for k in range(1, 4):
        px = x0 + k * (x1 - x0) / 4
        tube('rail', [(px, hi - .012 + h + .006, zz) for zz, h in zip(zs, hs)], .012, 5)
    # Roll door: curved slats in side channels, bottom bar, latch, pull strap.
    y = lo + .1
    while y < hi - .13:
        verts = []
        for dy, dx in ((0, 0), (.015, -.014), (.085, -.014), (.104, 0)):
            verts += [Vector((x0 + .035 + dx, y + dy, zz)) for zz in (-hw + .1, hw - .1)]
        faces = [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(3)]
        add('rolldoor', verts, outward(verts, faces, lambda c: c + Vector((1, 0, 0))))
        y += .11
    box('gap', (x0 + .06, (lo + hi) / 2, 0), (.01, hi - lo - .16, 2 * hw - .18))
    for s in (1, -1):
        box('rail', (x0 + .03, (lo + hi) / 2, s * (hw - .09)), (.05, hi - lo - .1, .05), .01)
    box('rail', (x0 + .006, lo + .13, 0), (.02, .07, 2 * hw - .2), .006)
    box('chrome', (x0 - .006, lo + .19, .2), (.02, .1, .06), .008)
    tube('steel', [(x0 - .004, lo + .2, -.14), (x0 - .03, lo + .2, -.1), (x0 - .03, lo + .2, .08), (x0 - .004, lo + .2, .12)], .01, 6)
    box('strap', (x0 - .002, lo + .02, -.42), (.01, .26, .045), .003, rx=.06)


def wheel(x, z, s, width, outer=True):
    """A cross-ply tyre with rib tread on a six-stud steel disc wheel; s is the side its face looks to."""
    w = width / 2
    c = (x, R, z)
    ax = (0, 0, s)
    seg = 32 if outer else 16
    prof = [(.215, -w * .7), (.25, -w * .93), (.3, -w), (.338, -w * .95), (.361, -w * .82), (.37, -w * .66),
            (.37, -w * .4), (.357, -w * .35), (.37, -w * .3), (.37, -w * .05),
            (.357, 0), (.37, w * .05), (.37, w * .3), (.357, w * .35), (.37, w * .4), (.37, w * .66), (.361, w * .82), (.338, w * .95), (.318, w * .985), (.3, w * 1.03), (.27, w * .97), (.255, w * 1.01), (.215, w * .7)]
    if not outer or LOW:
        prof = [(.215, -w * .7), (.3, -w), (.361, -w * .8), (.37, -w * .4), (.37, w * .4), (.361, w * .8), (.3, w), (.215, w * .7)]
    # Notches in the shoulder give the tread its blocks.
    def notch(i, j, r):
        if LOW: return r
        return r - .008 if i % 2 and prof[j][0] > .355 and abs(prof[j][1]) > w * .6 else r
    lathe('tyre', c, ax, prof, seg, notch)
    # Rim flange, dished disc, hub and cap.
    lathe('rim', c, ax, [(.222, w * .66), (.232, w * .86), (.215, w * .9), (.198, w * .72), (.19, w * .2),
                         (.16, w * .28), (.135, w * .55), (.095, w * .6), (.09, w * .5), (.001, w * .5)], 24 if outer else 12)
    if not outer:
        return
    front_axle = x > 0
    if front_axle:
        lathe('rim', c, ax, [(.085, w * .5), (.08, w * .9), (.055, w * 1.05), (.04, w * 1.2), (.001, w * 1.22)], 20)
    else:
        lathe('rim', c, ax, [(.088, w * .5), (.084, w * .66), (.06, w * .7), (.052, w * .95), (.001, w * .97)], 20)
    for k in range(6):
        a = k / 6 * TAU
        px, py = x + math.cos(a) * .115, R + math.sin(a) * .115
        rod('nut', (px, py, z + s * w * .55), (px, py, z + s * w * .8), .016, 6)
        rod('rim', (px, py, z + s * w * .78), (px, py, z + s * w * .92), .008, 6)
        a += TAU / 12
        px, py = x + math.cos(a) * .164, R + math.sin(a) * .164
        lathe('gap', (px, py, z + s * w * .315), ax, [(.024, 0), (.001, .002)], 12)
    rod('rubber', (x, R - .205, z + s * w * .75), (x, R - .165, z + s * w * .9), .006, 6)


def running_gear():
    for s in (1, -1):
        wheel(FRONT_AXLE, s * .815, s, .2)
        wheel(REAR_AXLE, s * .84, s, .19)
        wheel(REAR_AXLE, s * .615, s, .19, False)
        # Chassis rails, leaf springs and shackles.
        box('under', ((BOX_REAR + 2.7) / 2, .66, s * .4), (2.7 - BOX_REAR - .02, .15, .07), .008)
        for ax in (FRONT_AXLE, REAR_AXLE):
            for k, L in enumerate((1.0, .66) if LOW else (1.0, .72, .46)):
                pts = [(ax + (i / 4 - .5) * L, .47 - k * .028 + .11 * (i / 4 - .5) ** 2 * 4 * (L / 1.0) ** 2, s * .46) for i in range(5)]
                tube('under', pts, .012, 4)
            for d in (-.5, .5):
                box('under', (ax + d, .59, s * .46), (.05, .1, .06), .006)
        # Mud flap and its hanger behind each rear pair, a small one behind the front wheel.
        box('flap', (REAR_AXLE - .5, .4, s * .73), (.02, .4, .42), .006, rz=-.05)
        box('steel', (REAR_AXLE - .48, .62, s * .73), (.03, .04, .44), .006)
        box('under', (REAR_AXLE - .48, .75, s * .73), (.04, .24, .05), .004)
        # Rear mudguard over the pair.
        arc = [math.radians(a) for a in range(28, 153, 14)]
        verts = []
        for a in arc:
            for zz in (.5, 1.0):
                verts.append(Vector((REAR_AXLE + math.cos(a) * .45, R + math.sin(a) * .45, s * zz)))
        faces = [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(len(arc) - 1)]
        add('under', verts, outward(verts, faces, lambda c: Vector((REAR_AXLE, R, c.z))))
        add('under', verts, outward(verts, faces, lambda c: c + (c - Vector((REAR_AXLE, R, c.z)))))
    for x in (BOX_REAR + .15, -2.1, -.7, .2, 1.1, 2.55):
        box('under', (x, .66, 0), (.08, .1, .74), .006)
    rod('under', (FRONT_AXLE, R, -.74), (FRONT_AXLE, R, .74), .045, 10)
    rod('under', (REAR_AXLE, R, -.74), (REAR_AXLE, R, .74), .07, 12)
    lathe('under', (REAR_AXLE - .13, R, 0), (1, 0, 0), [(.001, 0), (.11, .03), (.15, .11), (.12, .2), (.06, .25)], 18)
    rod('under', (REAR_AXLE + .1, R + .02, 0), (1.4, .56, 0), .038, 10)
    # Engine sump and gearbox under the cab.
    box('under', (2.28, .53, 0), (.55, .28, .42), .07)
    box('under', (1.78, .55, 0), (.45, .22, .3), .07)
    # Fuel tank with straps and cap on the near side, battery box on the off side.
    box('steel', (.45, .6, -.72), (.8, .36, .4), .09)
    for x in (.2, .7):
        box('under', (x, .6, -.72), (.035, .375, .415), .09)
    rod('chrome', (.45, .7, -.92), (.45, .7, -.945), .045, 14)
    box('under', (.45, .6, .72), (.52, .3, .36), .03)
    box('steel', (.45, .762, .72), (.54, .025, .38), .008)
    for x in (.3, .6):
        rod('gap', (x, .66, .9), (x, .66, .905), .012, 8)
    # Exhaust: pipe back from the engine, silencer, tail pipe out past the rear axle.
    tube('rust', [(2.1, .5, -.28), (1.3, .47, -.3), (.3, .5, -.3), (-.2, .5, -.3)], .036, 9)
    rod('rust', (-.2, .5, -.3), (-.8, .5, -.3), .095, 14)
    tube('rust', [(-.8, .5, -.3), (-1.05, .64, -.3), (-1.45, .74, -.28), (-1.9, .56, -.3), (-2.4, .48, -.5),
                  (-2.86, .46, -.62)], .033, 9)
    lathe('gap', (-2.858, .46, -.62), (-1, -.08, -.22), [(.025, 0), (.001, .003)], 10)
    # Side guard rails between the axles.
    for s in (1, -1):
        for y in (.5, .72):
            if s > 0 or y > .6:
                box('steel', (-.35, y, s * .98), (1.05 if s < 0 else 1.0, .07, .025), .008)
        for x in (-.8, .1):
            box('under', (x, .72, s * .94), (.04, .35, .04), .004)
    box('steel', (-.35, .5, -.98), (1.05, .07, .025), .008)
    # Rear: cross member, lamp clusters, under-run bar, towing eye.
    box('under', (BOX_REAR + .09, .65, 0), (.09, .114, 1.72), .01)
    for s in (1, -1):
        box('under', (BOX_REAR + .03, .62, s * .72), (.07, .15, .4), .02)
        box('redlens', (BOX_REAR - .012, .62, s * .8), (.022, .11, .12), .012)
        box('amber', (BOX_REAR - .012, .62, s * .665), (.022, .11, .11), .012)
        box('paper', (BOX_REAR - .01, .62, s * .565), (.018, .11, .055), .008)
        box('under', (BOX_REAR + .1, .54, s * .42), (.06, .26, .07), .008)
    box('steel', (BOX_REAR + .05, .42, 0), (.09, .09, 1.6), .016)
    # The rear plate's backing and the arm that holds it.
    box('under', (BOX_REAR + .03, .54, 0), (.02, .14, .45), .004)
    box('under', (BOX_REAR + .07, .571, 0), (.082, .02, .064))
    tube('steel', [(BOX_REAR + .02, .66, -.1), (BOX_REAR - .015, .66, -.06), (BOX_REAR - .015, .66, .06), (BOX_REAR + .02, .66, .1)], .014, 6)


def overlaps():
    """Report triangles of different pieces that lie in one plane, face the same way and cover each other."""
    buckets = {}
    for name, (V, F, _, ids) in PARTS.items():
        for f, call in zip(F, ids):
            for k in range(1, len(f) - 1):
                t = [V[f[0]], V[f[k]], V[f[k + 1]]]
                n = (t[1] - t[0]).cross(t[2] - t[0])
                if n.length < 2e-6:
                    continue
                n.normalize()
                d = n.dot(t[0])
                key = (round(n.x * 40), round(n.y * 40), round(n.z * 40))
                buckets.setdefault(key, []).append((d, t, n, call, name))
    found = {}
    for tris in buckets.values():
        tris.sort(key=lambda t: t[0])
        for i, (d, t, n, call, name) in enumerate(tris):
            _, u, w = frame_of(n)
            a = [(p.dot(u), p.dot(w)) for p in t]
            for d2, t2, n2, call2, name2 in tris[i + 1:]:
                if d2 - d > .2:
                    break
                if call2 == call or n.dot(n2) < .999 or max(abs(n.dot(q - t[0])) for q in t2) > .0012:
                    continue
                b = [(p.dot(u), p.dot(w)) for p in t2]
                apart = False
                for poly in (a, b):
                    for j in range(3):
                        ex, ey = poly[(j + 1) % 3][0] - poly[j][0], poly[(j + 1) % 3][1] - poly[j][1]
                        L = math.hypot(ex, ey) or 1
                        pa = [(-ey * x + ex * y) / L for x, y in a]
                        pb = [(-ey * x + ex * y) / L for x, y in b]
                        if max(pa) < min(pb) + .002 or max(pb) < min(pa) + .002:
                            apart = True
                            break
                    if apart:
                        break
                if not apart:
                    c = sum(t, Vector((0, 0, 0))) / 3
                    found.setdefault((name, name2), []).append(tuple(round(x, 3) for x in c))
    for pair, at in found.items():
        print('OVERLAP', pair, len(at), at[:3])


def export(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    total = 0
    for name, (V, F, U, _) in sorted(PARTS.items()):
        mesh = bpy.data.meshes.new(name)
        # The game's (x, y, z) is Blender's (x, -z, y); the exporter turns it back.
        mesh.from_pydata([(v.x, -v.z, v.y) for v in V], [], F)
        layer = mesh.uv_layers.new(name='UVMap')
        i = 0
        for f, uv in zip(F, U):
            for k in range(len(f)):
                layer.data[i].uv = (uv[k][0], 1 - uv[k][1])  # the exporter turns v over once more
                i += 1
        for p in mesh.polygons:
            p.use_smooth = True
        mesh.set_sharp_from_angle(angle=math.radians(42))
        mesh.materials.append(bpy.data.materials.new(name))
        ob = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(ob)
        total += sum(len(f) - 2 for f in F)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=False,
                              export_materials='EXPORT', export_image_format='NONE')
    print('EXPORTED', path, total, 'triangles', {k: sum(len(f) - 2 for f in v[1]) for k, v in PARTS.items()})


for low, name in ((False, 'red-lorry.glb'), (True, 'red-lorry-low.glb')):
    LOW = low
    PARTS = {}
    cab_shell(); cab_glazing(); doors(); front_end(); mirrors_wipers(); interior(); headboard(); box_body(); running_gear()
    overlaps()
    export(os.path.join(HERE, name))
