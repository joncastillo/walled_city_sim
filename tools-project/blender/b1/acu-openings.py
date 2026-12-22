# The doors and windows of the acupuncturist's home: panelled leaves with their hardware and a red couplet, and
# two green casement windows with glass, latches and a half curtain. No photo shows this home; the door and the
# window follow the period flat in public/references/study-6.jpg.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/acu-openings.py
# Maps come from acu-maps.py. A P-H3-Image wrap of the same meshes scored no higher in a blind comparison.
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, bpy
from common import mesh

common.reset()
rnd = random.Random(12)
MAPS = 'tools-project/blender/b1/maps/'
# World numbers from world/kowloon/buildings/mei-building (the 1/F side home and the corner behind the stair).
Y, EAST, SOUTH, NORTH, HOMEN, WCN = 2.88, -5.05, 3.05, -4.15, -2.03, 1.8


def tex(name, color, rough, image, metal=0.0):
    return common.material(name, color, rough, metal, MAPS + image + '.png')


door = tex('acu-door', '#4e2a1e', .5, 'acu-door')
trim = tex('acu-trim', '#4e2a1e', .46, 'acu-door-trim')
paint = tex('acu-paint', '#47705a', .6, 'acu-paint')
paper = tex('acu-paper', '#a52a1e', .85, 'acu-paper')
steel = common.material('acu-steel', '#6f6a60', .38, .75)
brass = common.material('acu-brass', '#8c7038', .34, .8)
cloth = common.material('acu-cloth', '#8a7862', .97)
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
            if fit:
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
    parts.append(mesh('r', verts, polys, None, finish))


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
def leaf(x, hinge_z, latch_z, thick, sides, tall=2.0, latch=True):
    z, wide = (hinge_z + latch_z) / 2, abs(latch_z - hinge_z)
    step = 1 if latch_z > hinge_z else -1
    box((thick, tall, wide), (x, Y + .012 + tall / 2, z), door, fit=(2, 1), bevel=.003)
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
    for y in (.22, 1.0, 1.8):
        for k in range(3):
            rod((x + sides[0] * (thick / 2 + .004), Y + y + k * .035, hinge_z + step * .004), (x + sides[0] * (thick / 2 + .004), Y + y + k * .035 + .032, hinge_z + step * .004), .008, steel, 8)


# The landing door, shut, seen from inside: barrel bolt, chain, coat hooks, casing and the couplet.
face = EAST + .01
leaf(face + .012, -.83, -1.68, .024, (-1,), 2.02)
front = face - .001
for z in (-.83 + .028, -1.68 - .028):
    box((.045, 2.11, .07), (EAST - .02, Y + 1.055, z), trim, scale=.8, bevel=.008)
box((.047, .07, .99), (EAST - .022, Y + 2.085, -1.255), trim, scale=.8, bevel=.008)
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
# The washroom and corner doors stand open against their jambs, painted on both faces.
leaf(-6.012, WCN + .05, WCN + .71, .064, (1, -1), 2.0)
leaf(-7.63, HOMEN - .12, HOMEN - .93, .064, (1, -1), 2.0)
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
x0, x1, y0, y1 = -7.54, -6.98, Y + 1.05, Y + 1.8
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
cloth_mesh = mesh('c', verts, polys, None, cloth)
parts.append(cloth_mesh)
rod((-7.6, y1, SOUTH - .12), (-6.24, y1, SOUTH - .12), .004, steel, 6)
for i in range(8):
    x = x0 + .03 + i * .071
    rod((x, y1 - .012, SOUTH - .12), (x, y1 + .012, SOUTH - .12), .007, steel, 6)
windows = list(parts)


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
common.export('acu-openings')
