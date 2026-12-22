# The medicine stock in the corner behind the stair of the acupuncturist's home: plank shelves of labelled jars and
# cartons, stacked supply cartons, sacks of dried herbs, herb bunches on a rail, drying trays and a brass mortar.
# Inferred from the family's trade; no photo shows this room. The sack is shaped on a Hunyuan3D 2.1 draft.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/acu-stock.py -- sack-draft.glb [maps dir]
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, bpy
from common import mesh
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
MAPS = args[1] if len(args) > 1 else 'tools-project/blender/b1/maps/'
common.reset()
rnd = random.Random(31)
# World numbers: the floor of 1/F and the corner's inside faces.
Y, WEST, EAST, NORTH, SOUTH = 2.88, -8.35, -6.07, -4.15, -2.15


def tex(name, image, rough, metal=0.0):
    return common.material(name, '#808080', rough, metal, MAPS + image + '.png')


sacking, card, label, weave = tex('acu-sacking', 'acu-sack', .98), tex('acu-card', 'acu-carton', .9), tex('acu-label', 'acu-labels', .85), tex('acu-weave', 'acu-weave', .7)
wood = common.material('acu-wood', '#54381f', .72)
tape = common.material('acu-tape', '#b7a477', .45)
tie = common.material('acu-tie', '#54401f', .95)
brass = common.material('acu-mortar', '#a98a45', .3, .85)
glazes = [common.material('acu-glaze%d' % i, c, .22) for i, c in enumerate(('#5b2c1c', '#8a877a', '#2f4d62', '#6b4a22'))]
lid = common.material('acu-lid', '#3b2416', .5)
stalks = [common.material('acu-stalk%d' % i, c, .95) for i, c in enumerate(('#6a6534', '#83602f', '#4e4524'))]
parts = []


def add(o):
    parts.append(o)
    return o


def box(centre, size, finish, yaw=0.0, bevel=.005, face_uv=True):
    sx, sy, sz = (s / 2 for s in size)
    pts = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)]
    uvs = []
    for f in faces:
        a, b = Vector(pts[f[1]]) - Vector(pts[f[0]]), Vector(pts[f[3]]) - Vector(pts[f[0]])
        ua = [(0, 0), (1, 0), (1, 1), (0, 1)]
        if abs(a.y) > abs(b.y):
            ua = [(0, 0), (0, 1), (1, 1), (1, 0)]
        uvs.append(ua)
    c, s = math.cos(yaw), math.sin(yaw)
    verts = [(centre[0] + p[0] * c - p[2] * s, centre[1] + p[1], centre[2] + p[0] * s + p[2] * c) for p in pts]
    o = mesh('b', verts, faces, uvs if face_uv else None, finish, smooth=False)
    if bevel and min(size) > bevel * 3:
        mod = o.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
    return add(o)


def turned(profile, at, finish, n=20, uv=None, squash=1.0):
    """A lathed shape. profile is (radius, height); uv=(u0, u1) wraps that stretch of the picture round it."""
    verts, faces, uvs = [], [], []
    for i in range(n + 1):
        a = i / n * math.tau
        for radius, h in profile:
            verts.append((at[0] + radius * math.cos(a), at[1] + h, at[2] + radius * squash * math.sin(a)))
    m = len(profile)
    top = max(h for _, h in profile) or 1
    low = min(h for _, h in profile)
    for i in range(n):
        for j in range(m - 1):
            faces.append((i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j))
            u0, u1 = uv or (0, 1)
            us = lambda k: u0 + (u1 - u0) * k / n
            vs = lambda k: (profile[k][1] - low) / max(top - low, 1e-6)
            uvs.append([(us(i), vs(j)), (us(i), vs(j + 1)), (us(i + 1), vs(j + 1)), (us(i + 1), vs(j))])
    return add(mesh('t', verts, faces, uvs, finish))


def rod(a, b, r, finish, r2=None, n=6):
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    s = d.orthogonal().normalized(); t = d.cross(s)
    verts = [tuple(p + (s * math.cos(i / n * math.tau) + t * math.sin(i / n * math.tau)) * rr) for p, rr in ((a, r), (b, r2 or r)) for i in range(n)]
    faces = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    return add(mesh('r', verts, faces, None, finish))


def jar(at, tall, k):
    r = .052 + (k % 3) * .006
    shape = [(0, 0), (r * .82, 0), (r, .018), (r * 1.04, tall * .5), (r * .98, tall * .74), (r * .62, tall * .86), (r * .6, tall * .93), (r * .7, tall * .95)]
    turned(shape, at, glazes[k % len(glazes)])
    turned([(r * .7, tall * .95), (r * .72, tall), (r * .5, tall * 1.04), (r * .16, tall * 1.05), (r * .2, tall * 1.09), (0, tall * 1.1)], at, lid)
    # the paper label, facing east into the room
    verts, faces, uvs = [], [], []
    y0, y1, n = tall * .2, tall * .66, 6
    skew = (rnd.random() - .5) * .25
    for i in range(n + 1):
        a = -.75 + 1.5 * i / n + skew
        for y in (y0, y1):
            verts.append((at[0] + r * 1.06 * math.cos(a), at[1] + y, at[2] + r * 1.06 * math.sin(a)))
    u0 = (k % 8) / 8
    for i in range(n):
        faces.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
        ua, ub = u0 + .125 * (1 - i / n), u0 + .125 * (1 - (i + 1) / n)
        uvs.append([(ua, 0), (ua, 1), (ub, 1), (ub, 0)])
    add(mesh('l', verts, faces, uvs, label))


def carton(centre_x, base, z, w, h, d, yaw):
    box((centre_x, base + h / 2, z), (w, h, d), card, yaw, .012)
    c, s = math.cos(yaw), math.sin(yaw)
    box((centre_x, base + h + .0015, z), (w * .98, .003, .06), tape, yaw, 0)
    for sign in (-1, 1):
        off = sign * (w / 2 + .0015)
        box((centre_x + off * c, base + h - .05, z + off * s), (.003, .1, .06), tape, yaw, 0)


# ---- shelves along the west wall ----
z0, depth = NORTH + .25, SOUTH - NORTH - .5
for y in (.5, .98, 1.46, 1.94):
    box((WEST + .15, Y + y, z0 + depth / 2), (.3, .028, depth), wood, bevel=.004)
    for z in (z0 + .12, z0 + depth - .12):
        rod((WEST + .002, Y + y - .15, z), (WEST + .2, Y + y - .016, z), .009, wood)
for z in (z0 + .03, z0 + depth - .03):
    box((WEST + .285, Y + 1.0, z), (.036, 2.0, .036), wood)
k = 0
for y in (.515, .995, 1.475):
    z = z0 + .11
    while z < z0 + depth - .09:
        if k % 6 == 4:
            carton(WEST + .15, Y + y, z + .02, .2, .11 + rnd.random() * .04, .15, (rnd.random() - .5) * .2)
            z += .19
        else:
            jar((WEST + .15 + (rnd.random() - .5) * .05, Y + y, z), .15 + rnd.random() * .06, k)
            z += .135 + rnd.random() * .02
        k += 1
z = z0 + .2
for i in range(4):
    carton(WEST + .15, Y + 1.955, z, .26, .24 - (i % 2) * .06, .32 - (i % 3) * .03, (rnd.random() - .5) * .14)
    z += .4
shelves = list(parts); parts.clear()

# ---- cartons stacked against the east side ----
for i, (w, h, d, z, y) in enumerate(((.42, .34, .46, .3, 0), (.38, .3, .4, .29, .34), (.3, .2, .34, .31, .64), (.44, .4, .4, .76, 0),
                                     (.34, .24, .36, .75, .4), (.36, .3, .38, 1.19, 0), (.28, .18, .28, 1.2, .3))):
    carton(EAST - w / 2 - .06 - (i % 3) * .012, Y + y, NORTH + z, w, h, d, (rnd.random() - .5) * .28)
cartons = list(parts); parts.clear()

# ---- sacks: the Hunyuan draft, thinned and set down three times ----
bpy.ops.import_scene.gltf(filepath=os.path.abspath(args[0]))
draft = [o for o in bpy.context.selected_objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = draft
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=.002)
bpy.ops.object.mode_set(mode='OBJECT')
mod = draft.modifiers.new('whole', 'REMESH'); mod.mode = 'VOXEL'; mod.voxel_size = .028
bpy.ops.object.modifier_apply(modifier='whole')
mod = draft.modifiers.new('thin', 'DECIMATE'); mod.ratio = 3200 / max(1, len(draft.data.polygons) * 2)
print('remeshed', len(draft.data.polygons))
bpy.ops.object.modifier_apply(modifier='thin')
co = [v.co for v in draft.data.vertices]
lo = Vector([min(c[i] for c in co) for i in range(3)]); hi = Vector([max(c[i] for c in co) for i in range(3)])
for v in draft.data.vertices:
    v.co -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    v.co /= (hi.z - lo.z)
draft.data.materials.clear(); draft.data.materials.append(sacking)
while draft.data.uv_layers:
    draft.data.uv_layers.remove(draft.data.uv_layers[0])
layer = draft.data.uv_layers.new(name='UVMap')
for poly in draft.data.polygons:
    n = poly.normal
    axis = max(range(3), key=lambda i: abs(n[i]))
    for li in poly.loop_indices:
        p = draft.data.vertices[draft.data.loops[li].vertex_index].co
        a, b = [p[i] for i in range(3) if i != axis]
        layer.data[li].uv = (a * 1.3, b * 1.3)
    poly.use_smooth = True
sacks = []
for x, z, tall, yaw, wide in ((.47, .26, .68, .15, .62), (.87, .25, .61, -.35, .6), (1.22, .28, .54, .5, .66)):
    o = draft.copy(); o.data = draft.data.copy(); bpy.context.scene.collection.objects.link(o)
    o.scale = (tall * wide, tall * wide / .62 * .55, tall)
    o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, yaw)
    o.location = common.at((WEST + x, Y, NORTH + z))
    sacks.append(o)
bpy.data.objects.remove(draft)
# one stands open with dried root spilling from the neck
parts.clear()
for i in range(34):
    a = Vector((WEST + 1.22 + (rnd.random() - .5) * .16, Y + .005 + rnd.random() * .03, NORTH + .5 + (rnd.random() - .5) * .14))
    d = Vector((rnd.random() - .5, (rnd.random() - .5) * .3, rnd.random() - .5)).normalized() * (.05 + rnd.random() * .04)
    rod(a, a + d, .007, tie, .003)
sacks += parts; parts.clear()

# ---- bunches hung to dry from a rail ----
rod((WEST + .42, Y + 2.3, NORTH + .5), (WEST + 2.0, Y + 2.3, NORTH + .5), .012, wood, n=10)
for x in (WEST + .46, WEST + 1.96):
    rod((x, Y + 2.3, NORTH + .5), (x, Y + 2.52, NORTH + .5), .003, tie)
for b in range(8):
    x = WEST + .55 + b * .18
    neck = Vector((x, Y + 2.19, NORTH + .5))
    rod((x, Y + 2.31, NORTH + .5), neck, .0025, tie)
    finish = stalks[b % 3]
    for i in range(26):
        a, spread = rnd.random() * math.tau, rnd.random() ** .5 * (.05 + .02 * (b % 2))
        long = .18 + rnd.random() * .16
        end = neck + Vector((math.cos(a) * spread, -long, math.sin(a) * spread * .8))
        rod(neck + Vector((0, .02, 0)), end, .0028, finish, .0016, 4)
        for j in range(3):
            q = neck.lerp(end, .45 + j * .2 + rnd.random() * .08)
            leaf = Vector((rnd.random() - .5, rnd.random() - .7, rnd.random() - .5)).normalized() * .035
            side = leaf.orthogonal().normalized() * .007
            vs = [tuple(q), tuple(q + leaf * .5 + side), tuple(q + leaf), tuple(q + leaf * .5 - side)]
            add(mesh('f', vs, [(0, 1, 2, 3), (3, 2, 1, 0)], None, finish, smooth=False))
    rod(neck + Vector((0, .012, 0)), neck + Vector((0, -.012, 0)), .014, tie, n=8)
herbs = list(parts); parts.clear()


# ---- round bamboo trays on edge, a crate and the mortar ----
def tray(at, radius, lean, turn):
    n = 36
    verts, faces, uvs = [], [], []
    ct, st, cl, sl = math.cos(turn), math.sin(turn), math.cos(lean), math.sin(lean)

    def place(x, y, z):
        y, z = y * cl - z * sl, y * sl + z * cl
        x, z = x * ct - z * st, x * st + z * ct
        return (at[0] + x, at[1] + radius * cl + y, at[2] + z)
    rings = [(0, 0), (radius * .9, 0), (radius * .93, .02), (radius, .035), (radius * 1.04, .02), (radius, -.008), (0, -.008)]
    for i in range(n):
        a = i / n * math.tau
        for r, z in rings:
            verts.append(place(r * math.cos(a), r * math.sin(a), z))
    m = len(rings)
    for i in range(n):
        for j in range(m - 1):
            f = (i * m + j, i * m + j + 1, ((i + 1) % n) * m + j + 1, ((i + 1) % n) * m + j)
            faces.append(tuple(reversed(f)))
            cs = []
            for idx in reversed(f):
                ii, jj = idx // m, idx % m
                a = ii / n * math.tau
                cs.append((.5 + rings[jj][0] * math.cos(a) * 1.8, .5 + rings[jj][0] * math.sin(a) * 1.8))
            uvs.append(cs)
    add(mesh('y', verts, faces, uvs, weave))
    for r, z in ((radius * .99, .034), (radius * .93, .022)):
        pts = [Vector(place(r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), z)) for i in range(n + 1)]
        for a, b in zip(pts, pts[1:]):
            rod(a, b, .009, wood, n=6)


# they lean back against the north wall, faces to the room
for i in range(3):
    tray((WEST + 1.6 + i * .02, Y, NORTH + .09 + i * .055), .27 - i * .015, -.16, (i - 1) * .06)
crate = (WEST + .55, NORTH + .74)
for y in (.02, .11, .2):
    for dz in (-.13, .13):
        box((crate[0], Y + y, crate[1] + dz), (.34, .05, .016), wood)
    for dx in (-.165, .165):
        box((crate[0] + dx, Y + y, crate[1]), (.016, .05, .25), wood)
for dx in (-.15, .15):
    for dz in (-.115, .115):
        box((crate[0] + dx, Y + .125, crate[1] + dz), (.026, .25, .026), wood)
for i in range(4):
    box((crate[0] - .128 + i * .085, Y + .255, crate[1]), (.075, .016, .28), wood)
at = (crate[0], Y + .264, crate[1])
turned([(0, 0), (.07, 0), (.072, .012), (.048, .026), (.052, .04), (.086, .08), (.09, .14), (.102, .152), (.1, .16), (.08, .158), (.066, .08), (.05, .05), (0, .046)], at, brass, 28)
rod((at[0] + .01, at[1] + .07, at[2]), (at[0] + .08, at[1] + .25, at[2] + .02), .012, brass, n=12)
turned([(0, -.02), (.022, -.012), (.024, .008), (.012, .022), (0, .025)], (at[0] + .083, at[1] + .258, at[2] + .021), brass, 12)
trays = list(parts); parts.clear()


def join(name, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        bpy.context.view_layer.objects.active = o
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    objects[0].name = objects[0].data.name = name
    # The game merges meshes by material, so every part must carry the same attributes.
    if not objects[0].data.uv_layers:
        objects[0].data.uv_layers.new(name='UVMap')


for name, group in (('acu-corner-shelves', shelves), ('acu-corner-cartons', cartons), ('acu-corner-sacks', sacks), ('acu-corner-herbs', herbs), ('acu-corner-trays', trays)):
    join(name, group)
if len(args) > 1:
    common.OUT = os.path.join(common.ROOT, '.local', 'wrap')
common.export('acu-stock')
