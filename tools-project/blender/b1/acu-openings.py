# The doors and windows of the acupuncturist's home: panelled leaves with their hardware and a red couplet, and
# two green casement windows with glass, latches and a half curtain. No photo shows this home; the door and the
# window follow the period flat in public/references/study-6.jpg.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/acu-openings.py
# Maps come from acu-maps.py, and indoors a P-H3-Image wrap scored no higher in a blind comparison. The landing
# face of the home door scored higher painted: its maps (maps/*-h3.png) were made with tools-project/textures/h3.py.
import os, sys, math, random
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, bpy
from common import mesh

common.reset()
rnd = random.Random(12)
MAPS = os.environ.get('ACU_MAPS', 'tools-project/blender/b1/maps/')
# World numbers from world/kowloon/buildings/mei-building (the 1/F side home and the corner behind the stair).
Y, EAST, SOUTH, NORTH, HOMEN, WCN = 2.88, -5.05, 3.05, -4.15, -2.03, 1.8


def tex(name, color, rough, image, metal=0.0):
    return common.material(name, color, rough, metal, MAPS + image + '.png')


door = tex('acu-door', '#4e2a1e', .5, 'acu-door-fine')
trim = tex('acu-trim', '#4e2a1e', .46, 'acu-door-trim-fine')
paint = tex('acu-paint', '#47705a', .6, 'acu-paint')
paper = tex('acu-paper', '#a52a1e', .85, 'acu-paper')
steel = common.material('acu-steel', '#6f6a60', .38, .75)
brass = common.material('acu-brass', '#8c7038', .34, .8)
cloth = tex('acu-cloth', '#8a7862', .97, 'acu-cloth-khaki-window')
glass = common.material('acu-glass', '#77847e', .12)
gl = glass.node_tree.nodes['Principled BSDF']
im = glass.node_tree.nodes.new('ShaderNodeTexImage')
im.image = bpy.data.images.load(os.path.join(common.ROOT, MAPS + 'acu-glass.png'))
im.image.pack()
glass.node_tree.links.new(im.outputs['Color'], gl.inputs['Base Color'])
glass.node_tree.links.new(im.outputs['Alpha'], gl.inputs['Alpha'])
dark = common.material('acu-gap', '#1c130c', .9)
iron = common.material('acu-iron', '#4a2e22', .62, .5)
parts = []


def box(size, centre, finish, fit=None, scale=.6, bevel=.004, turn=None):
    if finish == paint:
        scale = (.08, .8)
    su, sv = scale if isinstance(scale, tuple) else (scale, scale)
    """An axis box in game coords. fit=(axis_u, axis_v) stretches the picture once over it; else it tiles by metres.
    turn=(pivot_x, pivot_z, angle) swings it about an upright axis."""
    sx, sy, sz = size
    faces = [((1, 0, 0), 2, 1), ((-1, 0, 0), 2, 1), ((0, 1, 0), 0, 2), ((0, -1, 0), 0, 2), ((0, 0, 1), 0, 1), ((0, 0, -1), 0, 1)]
    verts, polys, uvs = [], [], []
    for normal, u, v in faces:
        n = next(i for i in range(3) if normal[i])
        corners = []
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = [0, 0, 0]
            p[n] = normal[n] * size[n] / 2; p[u] = a * size[u] / 2; p[v] = b * size[v] / 2
            corners.append(p)
        # wind outward
        e1 = [corners[1][i] - corners[0][i] for i in range(3)]; e2 = [corners[2][i] - corners[0][i] for i in range(3)]
        cross = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
        if cross[n] * normal[n] < 0:
            corners.reverse()
        base = len(verts)
        off = (rnd.random(), rnd.random())
        coords = []
        for p in corners:
            # A face turned along one of the picture's axes (a leaf's edge or top) would smear one row of it: tile it.
            if fit and n not in fit:
                fu, fv = fit
                coords.append((p[fu] / size[fu] * (-1 if (fu == 0 and normal[2] < 0) or (fu == 2 and normal[0] > 0) else 1) + .5, p[fv] / size[fv] + .5))
            else:
                long = u if size[u] > size[v] else v
                short = v if long == u else u
                coords.append((p[short] / su + off[0], p[long] / sv + off[1]))
            q = [p[i] + centre[i] for i in range(3)]
            if turn:
                px, pz, ang = turn
                dx, dz = q[0] - px, q[2] - pz
                q[0] = px + dx * math.cos(ang) - dz * math.sin(ang)
                q[2] = pz + dx * math.sin(ang) + dz * math.cos(ang)
            verts.append(q)
        polys.append(tuple(range(base, base + 4)))
        uvs.append(coords)
    o = mesh('b', verts, polys, uvs, finish, smooth=False)
    if bevel and min(size) > bevel * 3:
        mod = o.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
    parts.append(o)
    return o


def rod(a, b, r, finish, n=10):
    a, b = common.Vector(a), common.Vector(b)
    d = (b - a).normalized()
    s = d.orthogonal().normalized(); t = d.cross(s)
    verts = [tuple(p + (s * math.cos(i / n * math.tau) + t * math.sin(i / n * math.tau)) * r) for p in (a, b) for i in range(n)]
    polys = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    run = (b - a).length / .6
    uvs = [[(i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, run), (i / n, run)] for i in range(n)] + [[(.5, .5)] * n, [(.5, .5)] * n]
    parts.append(mesh('r', verts, polys, uvs, finish))


def ball(c, r, finish, squash=(1, 1, 1)):
    verts, polys, n, m = [], [], 14, 8
    for j in range(m + 1):
        a = -math.pi / 2 + math.pi * j / m
        for i in range(n):
            b = i / n * math.tau
            verts.append((c[0] + r * squash[0] * math.cos(a) * math.cos(b), c[1] + r * squash[1] * math.sin(a), c[2] + r * squash[2] * math.cos(a) * math.sin(b)))
    for j in range(m):
        for i in range(n):
            polys.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n))
    parts.append(mesh('s', verts, polys, None, finish))


# A leaf standing in the plane x = const. side is the face it shows (+1 or -1); hinge_z and latch_z give its ends.
def leaf(x, hinge_z, latch_z, thick, sides, tall=2.0, latch=True, face_finish=None):
    z, wide = (hinge_z + latch_z) / 2, abs(latch_z - hinge_z)
    step = 1 if latch_z > hinge_z else -1
    box((thick, tall, wide), (x, Y + .012 + tall / 2, z), face_finish or door, fit=(2, 1), bevel=.003)
    for side in sides:
        face = x + side * thick / 2
        # Raised mouldings round two panels, where the painted picture draws them, and a fielded middle in each.
        for low, high in ((.155, .92), (1.09, 1.84)):
            w0, w1 = -wide * .36, wide * .36
            for y in (low, high):
                box((.016, .032, w1 - w0 + .032), (face + side * .006, Y + y, z), trim, scale=.5, bevel=.006)
            for dz in (w0, w1):
                box((.016, high - low - .032, .032), (face + side * .006, Y + (low + high) / 2, z + dz), trim, scale=.5, bevel=.006)
            box((.012, high - low - .13, wide * .72 - .11), (face + side * .004, Y + (low + high) / 2, z), trim, scale=.5, bevel=.01)
        if latch:
            at = latch_z - step * .07
            box((.008, .17, .045), (face + side * .004, Y + .99, at), brass, bevel=.002)
            rod((face, Y + 1.02, at), (face + side * .05, Y + 1.02, at), .009, brass)
            ball((face + side * .058, Y + 1.02, at), .027, brass, (.75, 1, 1))
            box((.004, .02, .012), (face + side * .009, Y + .945, at), dark, bevel=0)
    for side in sides:  # curls of paint standing off the flaked edges: they catch the light and cast shadow
        if face_finish:
            continue
        for i in range(30):
            cz = z + rnd.choice((-1, 1)) * (wide / 2 - rnd.uniform(.012, .05))
            cy = Y + (rnd.uniform(.03, .5) if i % 3 == 0 else rnd.uniform(.03, tall - .03))
            size, hinge, stand = rnd.uniform(.006, .019), rnd.uniform(0, math.tau), rnd.uniform(.0018, .0045)
            ring = []
            for k in range(9):
                a, q = k / 9 * math.tau, size * rnd.uniform(.5, 1)
                out = .0006 + stand * max(0, math.cos(a - hinge)) ** 1.5
                ring.append((x + side * (thick / 2 + out), cy + math.sin(a) * q * 1.7, cz + math.cos(a) * q * .75))
            order = ring if side < 0 else ring[::-1]
            parts.append(mesh('flake', order, [tuple(range(9))], [[((p[2] - z) / wide + .5, (p[1] - Y) / tall) for p in order]], door, smooth=False))
    for y in (.22, 1.0, 1.8):
        for k in range(3):
            rod((x + sides[0] * (thick / 2 + .004), Y + y + k * .035, hinge_z + step * .004), (x + sides[0] * (thick / 2 + .004), Y + y + k * .035 + .032, hinge_z + step * .004), .008, steel, 8)


# The home door stands open into the room, hinged on its south jamb: everything fixed to the leaf is collected in
# swing and turned once built. First the inside face: barrel bolt, chain, coat hooks and the couplet.
face = EAST + .01
painted = tex('acu-door-out', '#6a3a2c', .55, 'acu-door-out-h3')
leaf(face + .0113, -.83, -1.68, .0225, (-1,), 2.02)
leaf(face + .0338, -.83, -1.68, .0225, (1,), 2.02, latch=False, face_finish=painted)
front = face - .001
box((.008, .06, .17), (front - .008, Y + 1.36, -1.6), steel)
rod((front - .02, Y + 1.36, -1.67), (front - .02, Y + 1.36, -1.52), .009, steel)
rod((front - .02, Y + 1.36, -1.55), (front - .045, Y + 1.36, -1.55), .006, steel)
for z in (-1.57, -1.63):
    box((.022, .04, .014), (front - .014, Y + 1.36, z), steel, bevel=.002)
for i in range(14):
    k = i / 13
    at = (front - .02 - .006 * math.sin(k * math.pi), Y + 1.55 - .11 * math.sin(k * math.pi) - .03 * k, -1.6 + .2 * k)
    box((.005, .024 if i % 2 else .006, .006 if i % 2 else .024), at, steel, bevel=.001)
for z in (-1.0, -1.14):
    box((.008, .06, .03), (front - .006, Y + 1.72, z), steel)
    rod((front - .008, Y + 1.72, z), (front - .05, Y + 1.705, z), .005, steel)
    rod((front - .05, Y + 1.705, z), (front - .058, Y + 1.74, z), .005, steel)
box((.0015, .5, .14), (front - .017, Y + 1.5, -1.255), paper, fit=(2, 1), bevel=0)
swing = list(parts)
parts.clear()
# the casing on the inside face, and boards lining the thickness of the wall
for z in (-.83 + .028, -1.68 - .028):
    box((.045, 2.11, .07), (EAST - .02, Y + 1.055, z), trim, scale=.8, bevel=.008)
box((.047, .07, .99), (EAST - .022, Y + 2.085, -1.255), trim, scale=.8, bevel=.008)
for z in (-.836, -1.674):
    box((.1, 2.05, .012), (EAST + .05, Y + 1.025, z), trim, scale=.8, bevel=.002)
box((.1, .012, .85), (EAST + .05, Y + 2.044, -1.255), trim, scale=.8, bevel=.002)
# The corner door stands open against its jamb, painted on both faces, in a frame on both sides of the wall.
leaf(-7.63, HOMEN - .123, HOMEN - .93, .064, (1, -1), 2.0)
for z in (HOMEN + .014, HOMEN - .130):  # 4 mm proud of the wall face, or the two flicker
    for x in (-7.685, -6.765):
        box((.07, 2.11, .028), (x, Y + 1.055, z), trim, scale=.8, bevel=.008)
    box((.99, .07, .028), (-7.225, Y + 2.085, z), trim, scale=.8, bevel=.008)
for x in (-7.644, -6.806):
    box((.012, 2.05, .116), (x, Y + 1.025, HOMEN - .06), trim, scale=.8, bevel=.002)
box((.85, .012, .116), (-7.225, Y + 2.044, HOMEN - .06), trim, scale=.8, bevel=.002)
doors = list(parts)
parts.clear()


def casement(x0, x1, y0, y1, z, angle, hinge_left):
    """One opening light: stiles, rails, a glazing bar, glass and a hook. angle swings it into the room (-z side)."""
    px = x0 if hinge_left else x1
    turn = (px, z, -angle if hinge_left else angle) if angle else None
    w, h, mx = x1 - x0, y1 - y0, (x0 + x1) / 2
    for x in (x0 + .024, x1 - .024):
        box((.048, h, .03), (x, (y0 + y1) / 2, z), paint, turn=turn)
    for y, t in ((y0 + .034, .068), (y1 - .024, .048), (y0 + h * .55, .026)):
        box((w - .092, t, .028 if t > .03 else .022), (mx, y, z), paint, turn=turn)
    box((w - .08, h - .1, .004), (mx, (y0 + y1) / 2, z + .006), glass, fit=(0, 1), bevel=0, turn=turn)
    lx = x1 - .03 if hinge_left else x0 + .03
    box((.014, .11, .012), (lx, y0 + h * .42, z - .02), steel, turn=turn)
    box((.012, .012, .03), (lx, y0 + h * .42 - .05, z - .035), steel, turn=turn)
    for y in (y0 + .14, y1 - .14):
        box((.014, .09, .016), (px + (.008 if hinge_left else -.008), y, z - .018), steel)


def window(x0, x1, sill, head, z, out, open_right):
    """z is the wall face, out the direction from the room into the wall (+1 south, -1 north)."""
    w, mid = x1 - x0, (x0 + x1) / 2
    at = z - out * .022
    y0, y1 = Y + sill, Y + head
    top = y1 - (y1 - y0) * .26
    for x in (x0 + .028, x1 - .028):
        box((.056, y1 - y0, .05), (x, (y0 + y1) / 2, at), paint)
    for y in (y0 + .028, y1 - .028, top):
        box((w - .11, .056, .048), (mid, y, at), paint)
    box((.048, y1 - y0 - .11, .046), (mid, (y0 + y1) / 2, at), paint)
    # fixed top lights with a bar each
    for a, b in ((x0 + .056, mid - .024), (mid + .024, x1 - .056)):
        box((b - a, y1 - .056 - top - .028, .004), ((a + b) / 2, (y1 - .056 + top + .028) / 2, z - out * .012), glass, fit=(0, 1), bevel=0)
        box((.022, y1 - .056 - top - .028, .02), ((a + b) / 2, (y1 - .056 + top + .028) / 2, at), paint)
    light = at - out * .012
    for i in range(int(w / .13) + 1):
        x = x0 + .07 + i * (w - .14) / int(w / .13)
        rod((x, y0 + .02, z + out * .028), (x, y1 - .02, z + out * .028), .011, iron, 8)
        for y in (y0 + .062, y1 - .062):
            box((.036, .014, .022), (x, y, z + out * .022), iron, bevel=.002)
    for y in (y0 + (y1 - y0) * .3, y0 + (y1 - y0) * .72):
        rod((x0 + .03, y, z + out * .028), (x1 - .03, y, z + out * .028), .008, iron, 8)
    casement(x0 + .056, mid - .026, y0 + .058, top - .03, light, 0, True)
    casement(mid + .026, x1 - .056, y0 + .058, top - .03, light, open_right * out, False)
    box((w + .14, .042, .13), (mid, y0 - .02, z - out * .062), paint, bevel=.01)
    box((w + .08, .06, .02), (mid, y0 - .072, z - out * .012), paint)
    for x in (x0 - .045, x1 + .045):
        box((.05, y1 - y0 + .06, .022), (x, (y0 + y1) / 2 + .02, z - out * .012), paint)
    box((w + .14, .055, .024), (mid, y1 + .026, z - out * .013), paint)


for bx0, bx1, sill, head, z, out in ((-7.5, -6.3, .9, 2.15, SOUTH, 1), (-7.45, -6.45, 1.2, 2.1, NORTH, -1)):
    bm, yb, yt = (bx0 + bx1) / 2, Y + sill + .058, Y + head - (head - sill) * .26 - .03
    box((.042, yt - yb, .014), (bm, (yb + yt) / 2, z - out * .052), paint, bevel=.004)
    box((.028, .09, .012), (bm, yb + (yt - yb) * .45, z - out * .064), steel, bevel=.003)
    rod((bm, yb + (yt - yb) * .45, z - out * .07), (bm + .07, yb + (yt - yb) * .45 - .02, z - out * .075), .007, brass)
    for x in (bx0 + .12, bx1 - .12):
        rod((x, yb + .01, z - out * .045), (x + (.1 if x < bm else -.1), Y + sill + .005, z - out * .085), .005, steel, 6)
window(-7.5, -6.3, .9, 2.15, SOUTH, 1, .5)
window(-7.45, -6.45, 1.2, 2.1, NORTH, -1, 0)
# A half curtain on a wire across the left light of the south window, in soft uneven folds.
x0, x1, y0, y1 = -7.43, -6.96, Y + 1.05, Y + 1.8
verts, polys, uvs, n, m = [], [], [], 48, 10
for j in range(m + 1):
    v = j / m
    for i in range(n + 1):
        u = i / n
        fold = math.sin(u * math.tau * 6.5 + .9 * math.sin(u * 17)) * (.018 + .014 * (1 - v))
        verts.append((x0 + (x1 - x0) * u * (1 - .08 * (1 - v)), y0 + (y1 - y0) * v - .012 * math.sin(u * math.pi * 7) ** 2 * (v == 1) + .02 * math.sin(u * 9) * (v == 0), SOUTH - .12 + fold))
for j in range(m):
    for i in range(n):
        k = j * (n + 1) + i
        polys.append((k, k + 1, k + n + 2, k + n + 1))
        polys.append((k + n + 1, k + n + 2, k + 1, k))
        a, b, c, d = (i / n * 2, j / m * 2), ((i + 1) / n * 2, j / m * 2), ((i + 1) / n * 2, (j + 1) / m * 2), (i / n * 2, (j + 1) / m * 2)
        uvs += [[a, b, c, d], [d, c, b, a]]
cloth_mesh = mesh('c', verts, polys, uvs, cloth)
parts.append(cloth_mesh)
rod((-7.45, y1, SOUTH - .12), (-6.24, y1, SOUTH - .12), .004, steel, 6)
for i in range(8):
    x = x0 + .03 + i * .071
    rod((x, y1 - .012, SOUTH - .12), (x, y1 + .012, SOUTH - .12), .007, steel, 6)
windows = list(parts)


parts.clear()
# The landing face of the home door (seen from the stair): the same panelled leaf over the shell's plain board, a
# lock and number plate, red couplets and banner, a barred iron gate and the doorway shrine at its foot.
OUT = -4.95  # the landing face of the wall
couplets = tex('acu-couplets', '#d08a74', .9, 'acu-couplets-h3')
plate = tex('acu-plate', '#bebaaa', .45, 'acu-plate-h3', .3)
shrine = tex('acu-shrine', '#9c241c', .6, 'acu-shrine-h3')
gate = tex('acu-gate', '#8d9a8c', .48, 'acu-gate-h3', .45)
stone = common.material('acu-sill', '#7d786c', .85)
tin = common.material('acu-tin', '#8a6a34', .45, .7)
stick = common.material('acu-incense', '#9a4a2e', .9)
ash = common.material('acu-ash', '#b9b2a4', 1)
skin = face + .045  # the outer face of the leaf, which swings with the hardware on it
for z in (-.83 + .032, -1.68 - .032):
    box((.026, 2.11, .064), (OUT + .013, Y + 1.055, z), painted, scale=(.3, 1.6), bevel=.008)
    box((.008, 2.11, .014), (OUT + .029, Y + 1.055, z + (.022 if z < -1.2 else -.022)), trim, scale=.8, bevel=.003)
box((.03, .07, .98), (OUT + .015, Y + 2.09, -1.255), painted, scale=(.3, 1.6), bevel=.008)
box((.085, .04, .96), (OUT + .03, Y + .02, -1.255), stone, bevel=.012)  # the raised, worn threshold


def slip(size, centre, u0, u1, seed, torn=None):
    """A paper facing the landing with ragged edges that takes the strip u0..u1 of the couplet picture."""
    x, y, z = centre
    h, w = size[0] / 2, size[1] / 2
    jit = random.Random(seed)
    pts = []  # (across 0..1, up 0..1), anticlockwise from the foot
    for i in range(9):
        pts.append((i / 8, jit.random() * .012 + (.03 if torn == 'foot' and i in (5, 6) else 0)))
    for i in range(1, 16):
        pts.append((1 - jit.random() * .06, i / 16))
    for i in range(9):
        pts.append((1 - i / 8, 1 - jit.random() * .012 - (.04 if torn == 'head' and i in (1, 2) else 0)))
    for i in range(15, 0, -1):
        pts.append((jit.random() * .06, i / 16))
    verts = [(x + .006 * max(0, a - .75) * 4 * max(0, b - .9) * 10, y - h + 2 * h * b, z + w - 2 * w * a) for a, b in pts]
    parts.append(mesh('p', verts, [tuple(range(len(verts)))], [[(u0 + (u1 - u0) * a, b) for a, b in pts]], couplets, smooth=False))
    for a, b in ((.5, .99), (.5, .01)):  # old tape holding the ends
        box((.0012, .03, w * 1.3), (x + .0015, y - h + 2 * h * b, z), tape, bevel=0)


tape = common.material('acu-yellow-tape', '#a8925e', .35)
# hung on the casing and the wall, clear of the gate; the banner is the picture's third strip, turned flat
slip((1.3, .13), (OUT + .012, Y + 1.27, -.68), 0, 1 / 3, 5, 'foot')
slip((1.3, .13), (OUT + .012, Y + 1.27, -1.83), 1 / 3, 2 / 3, 6, 'head')
bx, by = OUT + .033, Y + 2.2
jit = random.Random(9)
edge = [(-.82 - .87 * i / 10, by - .065 + jit.random() * .006) for i in range(11)] + [(-1.69 + .87 * i / 10, by + .065 - jit.random() * .008) for i in range(11)]
parts.append(mesh('p', [(bx, y, z) for z, y in edge], [tuple(range(len(edge)))],
                  [[(2 / 3 + (by + .065 - y) / .13 / 3, (-.82 - z) / .87) for z, y in edge]], couplets, smooth=False))
landing = list(parts)
parts.clear()
box((.004, .09, .18), (skin + .016, Y + 1.66, -1.255), plate, fit=(2, 1), bevel=0)
# lock plate, keyway, pull and letter slot on the leaf
box((.012, .17, .07), (skin + .016, Y + 1.0, -1.6), brass, bevel=.003)
rod((skin + .02, Y + 1.04, -1.6), (skin + .03, Y + 1.04, -1.6), .018, steel)
box((.003, .024, .006), (skin + .0315, Y + 1.04, -1.6), dark, bevel=0)
rod((skin + .02, Y + .97, -1.6), (skin + .034, Y + .97, -1.6), .008, brass)
ball((skin + .038, Y + .97, -1.6), .014, brass)
box((.008, .05, .22), (skin + .016, Y + .9, -1.255), brass, bevel=.002)
box((.002, .014, .17), (skin + .021, Y + .9, -1.255), dark, bevel=0)
swing += parts
parts.clear()
# doorbell button on the casing, with its wire running up
box((.016, .07, .045), (OUT + .028, Y + 1.38, -1.71), steel, bevel=.004)
rod((OUT + .034, Y + 1.38, -1.71), (OUT + .042, Y + 1.38, -1.71), .01, stick)
rod((OUT + .024, Y + 1.41, -1.71), (OUT + .024, Y + 2.35, -1.70), .004, dark, 6)
landing += parts
parts.clear()
# the barred gate, swung back against the landing wall south of the door: a welded frame on three strap hinges, round bars, flat rails, sheet kick plate, lock box,
# handle, hasp and padlock, and the lugs that fix its post to the wall
g, z0, z1 = OUT + .052, -1.665, -.845
for z in (z0, z1):
    box((.03, 1.95, .036), (g, Y + 1.04, z), gate, scale=(.1, .9), bevel=.004)
for y in (.075, .32, .94, 1.14, 1.56, 2.0):
    box((.024, .036, z1 - z0), (g, Y + y, (z0 + z1) / 2), gate, scale=(.1, .9), bevel=.003)
box((.008, .23, z1 - z0 - .03), (g - .004, Y + .2, (z0 + z1) / 2), gate, scale=(.2, 1.4), bevel=.001)
for y in (.11, .29):  # a raised rim and its rivets round the dented kick sheet
    box((.008, .016, z1 - z0 - .06), (g + .004, Y + y, (z0 + z1) / 2), steel, bevel=.003)
    for i in range(9):
        ball((g + .009, Y + y, z0 + .05 + i * (z1 - z0 - .1) / 8), .006, steel)
for z in (z0 + .04, z1 - .04):
    box((.008, .18, .016), (g + .004, Y + .2, z), steel, bevel=.003)
for y, z in ((.19, -1.4), (.23, -1.05)):
    ball((g - .002, Y + y, z), .05, gate, (.12, .8, 1.3))
for i in range(1, 8):
    z = z0 + i * (z1 - z0) / 8
    rod((g, Y + .32, z), (g, Y + 1.99, z), .0095, gate, 8)
    ball((g, Y + 2.03, z), .014, gate, (1, 1.6, 1))
for i in range(8):  # a ring between each pair of bars in the middle band
    z = z0 + (i + .5) * (z1 - z0) / 8
    for k in range(10):
        a, b = k / 10 * math.tau, (k + 1) / 10 * math.tau
        rod((g + .004, Y + 1.04 + .045 * math.sin(a), z + .045 * math.cos(a)), (g + .004, Y + 1.04 + .045 * math.sin(b), z + .045 * math.cos(b)), .0055, gate, 5)
for y in (.3, 1.05, 1.8):
    rod((g, Y + y - .06, z1 + .028), (g, Y + y + .06, z1 + .028), .016, steel, 8)
    box((.01, .05, .11), (g + .012, Y + y, z1 - .03), gate, bevel=.002)
    for dy in (-.025, .025):
        ball((g + .02, Y + y + dy, z1 - .06), .007, steel)
box((.045, .16, .11), (g + .008, Y + 1.04, z0 + .072), gate, scale=.3, bevel=.006)
box((.004, .026, .008), (g + .032, Y + 1.07, z0 + .07), dark, bevel=0)
for a, b in (((0, .93), (.045, .93)), ((.045, .93), (.045, .85)), ((.045, .85), (0, .85))):
    rod((g + .016 + a[0], Y + a[1], z0 + .1), (g + .016 + b[0], Y + b[1], z0 + .1), .006, brass, 8)
box((.012, .035, .12), (g + .022, Y + 1.14, z0 + .03), steel, bevel=.003)
for k in range(8):
    a, b = k / 8 * math.pi, (k + 1) / 8 * math.pi
    rod((g + .036, Y + 1.11 + .022 * math.sin(a), z0 + .0 + .018 * math.cos(a)), (g + .036, Y + 1.11 + .022 * math.sin(b), z0 + .0 + .018 * math.cos(b)), .0035, steel, 5)
box((.022, .048, .046), (g + .036, Y + 1.085, z0), brass, bevel=.006)
swung_gate = list(parts)
parts.clear()
for y in (.3, 1.05, 1.8):  # the hinge leaves fixed to the casing
    box((.05, .08, .022), (OUT + .026, Y + y, z1 + .034), steel, bevel=.004)
# the doorway shrine: a hooded red niche on the floor with its tablet, a tin of ash, three burnt sticks and oranges
sz = -1.9
box((.012, .36, .24), (OUT + .006, Y + .2, sz), painted, scale=(.3, 1.2), bevel=.003)
box((.004, .3, .18), (OUT + .015, Y + .2, sz), shrine, fit=(2, 1), bevel=0)
for dz in (-.112, .112):
    box((.1, .36, .016), (OUT + .055, Y + .2, sz + dz), painted, scale=(.3, 1.2), bevel=.004)
box((.13, .024, .28), (OUT + .065, Y + .39, sz), painted, scale=(.3, 1.2), bevel=.006)
box((.13, .026, .26), (OUT + .065, Y + .013, sz), stone, bevel=.004)
rod((OUT + .085, Y + .026, sz), (OUT + .085, Y + .09, sz), .034, tin, 16)
rod((OUT + .085, Y + .09, sz), (OUT + .085, Y + .094, sz), .03, ash, 16)
for i, lean in enumerate((-.022, 0, .02)):
    foot, tip = (OUT + .085, Y + .09, sz + lean * .4), (OUT + .093 + abs(lean) * .3, Y + .25 - i * .022, sz + lean)
    rod(foot, tip, .003, stick, 5)
    rod(tip, (tip[0] + .001, tip[1] + .014, tip[2]), .0032, ash, 5)
fruit = common.material('acu-orange', '#c2701c', .6)
for dz, dx in ((-.07, .08), (-.05, .12), (.07, .1)):
    ball((OUT + dx, Y + .05, sz + dz), .027, fruit)
landing += parts
parts.clear()


def turn(objects, x, z, degrees):
    """Swings objects about an upright hinge at (x, z) in game coordinates."""
    pivot = common.at((x, 0, z))
    m = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(degrees), 4, 'Z') @ Matrix.Translation(-pivot)
    for o in objects:
        o.data.transform(m)


turn(swing, face, -.83, 90)
turn(swung_gate, OUT + .052, -.825, -176)
doors += swing
landing += swung_gate


def join(name, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)
        o.select_set(False)
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    objects[0].name = objects[0].data.name = name
    # The game merges meshes by material, so every part must carry the same attributes.
    if not objects[0].data.uv_layers:
        objects[0].data.uv_layers.new(name='UVMap')


join('acu-doors', doors)
join('acu-windows', windows)
join('acu-landing-door', landing)
common.export('acu-openings')
