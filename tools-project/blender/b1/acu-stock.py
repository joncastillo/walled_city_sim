# The medicine stock in the corner behind the stair of the acupuncturist's home: plank shelves of labelled jars and
# cartons, stacked supply cartons, sacks of dried herbs, herb bunches on a rail, drying trays and a brass mortar.
# Inferred from the family's trade; no photo shows this room. The sack is shaped on a Hunyuan3D 2.1 draft.
# The carton print is painted with H3-Image (maps/acu-carton-h3.png); other maps come from acu-stock-maps.py.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/acu-stock.py -- sack-draft.glb [maps dir]
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, bpy, bmesh
from common import mesh
from mathutils.bvhtree import BVHTree
from mathutils import Vector, Matrix, noise

args = sys.argv[sys.argv.index('--') + 1:]
MAPS = args[1] if len(args) > 1 else 'tools-project/blender/b1/maps/'
common.reset()
rnd = random.Random(31)
# World numbers: the floor of 1/F and the corner's inside faces.
Y, WEST, EAST, NORTH, SOUTH = 2.88, -8.35, -6.07, -4.15, -2.15


def tex(name, image, rough, metal=0.0):
    return common.material(name, '#808080', rough, metal, MAPS + image + '.png')


# The game dresses the sacking in the jute maps of components/props/sack (see acupuncturist-finish.ts).
sacking = common.material('acu-sacking', '#b29c6e', 1)
# wired into the colour so the exporter keeps the grime painted on its corners
nodes = sacking.node_tree
grimed = nodes.nodes.new('ShaderNodeVertexColor'); grimed.layer_name = 'Color'
nodes.links.new(grimed.outputs['Color'], nodes.nodes['Principled BSDF'].inputs['Base Color'])
card, label, weave = tex('acu-card', 'acu-carton', .9), tex('acu-label', 'acu-labels', .85), tex('acu-weave', 'acu-weave', .7)
# the floor cartons take the H3 print, which scored higher there; the shelf cartons keep the procedural one
printed = common.material('acu-card-printed', '#808080', .97, 0.0, 'tools-project/blender/b1/maps/acu-carton-h3.png')
kraft = [common.material('acu-kraft%d' % i, c, .97) for i, c in enumerate(('#7a5c38', '#8e7350'))]
wood = common.material('acu-wood', '#54381f', .72)
tape = common.material('acu-tape', '#b7a477', .45)
tie = common.material('acu-tie', '#54401f', .95)
brass = common.material('acu-mortar', '#d6a94e', .34, .45)
paper = [common.material('acu-paper%d' % i, c, .92) for i, c in enumerate(('#a5865a', '#bfae86', '#7d2f24'))]
clear = common.material('acu-jar-glass', '#b9c8b8', .06)
clear.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .32
tin = common.material('acu-tinware', '#7f837a', .38, .7)
dried = [common.material('acu-dried%d' % i, c, .96) for i, c in enumerate(('#b08a4c', '#7a3b22', '#9a9466', '#d2bd8e'))]
bamboo = common.material('acu-bamboo', '#6e5a30', .6)
glazes = [common.material('acu-glaze%d' % i, c, .22) for i, c in enumerate(('#5b2c1c', '#8a877a', '#2f4d62', '#6b4a22'))]
lid = common.material('acu-lid', '#3b2416', .5)
stalks = [common.material('acu-stalk%d' % i, c, .95) for i, c in enumerate(('#6a6534', '#83602f', '#4e4524'))]
leaves = [common.material('acu-leaf%d' % i, '#808080', .95, 0, 'tools-project/blender/b1/maps/acu-%s.jpg' % n) for i, n in enumerate(('leaf', 'leaf-dry'))]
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


def ring(centre, rx, rz, r, finish, n=20, tilt=0.0):
    pts = [Vector((centre[0] + rx * math.cos(i / n * math.tau), centre[1] + tilt * math.cos(i / n * math.tau), centre[2] + rz * math.sin(i / n * math.tau))) for i in range(n + 1)]
    for a, b in zip(pts, pts[1:]):
        rod(a, b, r, finish, n=5)


def bits(centre, spread, n, finishes, long=.035, thick=.006):
    """A loose heap of cut roots, peel and slices."""
    for i in range(n):
        a, q = rnd.random() * math.tau, rnd.random() ** .5
        p = Vector((centre[0] + math.cos(a) * spread * q, centre[1] + (1 - q) * spread * .45 + rnd.random() * .012, centre[2] + math.sin(a) * spread * q))
        d = Vector((rnd.random() - .5, (rnd.random() - .5) * .4, rnd.random() - .5)).normalized() * long * (.6 + rnd.random() * .7)
        rod(p - d / 2, p + d / 2, thick * (.6 + rnd.random()), finishes[rnd.randrange(len(finishes))], thick * .5, 5)


def carton(centre_x, base, z, w, h, d, yaw, finish=None, string=False, open_top=False):
    finish = finish or card
    o = box((centre_x, base + h / 2, z), (w, h, d), finish, yaw, .012)
    for v in o.data.vertices:  # knocked and damp: the corners give, the top ones most
        v.co.x += (rnd.random() - .5) * .02
        v.co.y += (rnd.random() - .5) * .02
        v.co.z += (rnd.random() - .5) * .016 - (.012 if rnd.random() < .12 else 0)
    c, s = math.cos(yaw), math.sin(yaw)

    def p(x, y, zz):
        return (centre_x + x * c - zz * s, base + y, z + x * s + zz * c)
    if open_top:
        for sign in (-1, 1):
            a, b = p(sign * w / 2, h, -d / 2 + .01), p(sign * w / 2, h, d / 2 - .01)
            e, f = p(sign * (w / 2 + .1), h + .09, d / 2 - .02), p(sign * (w / 2 + .1), h + .07, -d / 2 + .02)
            uv = [(.02, .1), (.3, .1), (.3, .4), (.02, .4)]
            add(mesh('flap', [a, b, e, f], [(0, 1, 2, 3), (3, 2, 1, 0)], [uv, uv[::-1]], finish, smooth=False))
        bits(p(0, h - .005, 0), min(w, d) * .38, 40, paper[:2] + dried[:2], .05, .008)
    else:
        box(p((rnd.random() - .5) * .05, h + .004, 0), (w * .97, .003, .055), tape, yaw, 0)
        for sign in (-1, 1):
            box(p(sign * (w / 2 + .003), h - .03 - rnd.random() * .04, 0), (.003, .05 + rnd.random() * .09, .055), tape, yaw, 0)
    if string:
        for dx in (-w * .22, w * .2):
            loop = [p(dx, h + .009, -d / 2 - .007), p(dx, h + .009, d / 2 + .007), p(dx, -.002, d / 2 + .007), p(dx, -.002, -d / 2 - .007)]
            for a, b in zip(loop, loop[1:] + loop[:1]):
                rod(a, b, .0035, tie)


def packet(at, w, h, d, yaw, k):
    """A paper parcel of weighed herbs, tied across with string."""
    box((at[0], at[1] + h / 2, at[2]), (w, h, d), paper[k % 3 if k % 5 == 0 else k % 2], yaw, .014)
    for a, b in (((-w / 2 - .003, 0), (w / 2 + .003, 0)), ((0, -d / 2 - .003), (0, d / 2 + .003))):
        rod((at[0] + a[0], at[1] + h + .002, at[2] + a[1]), (at[0] + b[0], at[1] + h + .002, at[2] + b[1]), .0022, tie)


def glass_jar(at, tall, k):
    r = .05 + (k % 2) * .012
    turned([(0, .004), (r * .86, .004), (r * .88, tall * .5 + rnd.random() * tall * .2), (0, tall * .62)], at, dried[k % 4], 14)
    turned([(0, 0), (r, 0), (r * 1.02, tall * .78), (r * .7, tall * .9), (r * .72, tall)], at, clear, 18)
    turned([(r * .76, tall), (r * .78, tall * 1.08), (0, tall * 1.09)], at, tin if k % 3 else lid, 16)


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
    z = z0 + .1
    while z < z0 + depth - .09:
        x = WEST + .19 + (rnd.random() - .5) * .04
        kind = k % 7
        if kind == 4:
            carton(WEST + .15, Y + y, z + .02, .2, .1 + rnd.random() * .05, .14, (rnd.random() - .5) * .3)
            packet((WEST + .15, Y + y + .15, z + .02), .13, .06, .11, rnd.random() * .5 - .25, k)
            z += .18
        elif kind == 2:
            for j in range(3):
                packet((WEST + .17 + (rnd.random() - .5) * .03, Y + y + j * .056, z), .16 - j * .015, .056, .1, (rnd.random() - .5) * .5, k + j)
            z += .13
        elif kind in (1, 5):
            glass_jar((x, Y + y, z), .14 + rnd.random() * .08, k)
            z += .128
        elif kind == 6:
            turned([(0, 0), (.055, 0), (.056, .15), (.05, .155), (.05, .17), (0, .172)], (x, Y + y, z), tin, 16)
            turned([(.0575, .04), (.0575, .11)], (x, Y + y, z), paper[2], 16)
            z += .125
        else:
            jar((x, Y + y, z), .11 + rnd.random() * .12, k)
            z += .128 + rnd.random() * .016
        # a second row behind, half hidden
        if k % 3 != 2:
            jar((WEST + .07, Y + y, min(z - .06, z0 + depth - .09)), .14 + rnd.random() * .09, k + 3)
        k += 1
z = z0 + .18
for i in range(4):
    carton(WEST + .15, Y + 1.955, z, .26, .24 - (i % 2) * .08, .3 - (i % 3) * .03, (rnd.random() - .5) * .3, string=i % 2 == 0)
    z += .39
shelves = list(parts); parts.clear()

# ---- cartons stacked against the east side, unevenly ----
for i, (w, h, d, x, z, y, yaw) in enumerate(((.46, .34, .46, .3, .3, 0, .06), (.34, .28, .4, .27, .33, .34, -.22), (.26, .16, .3, .33, .27, .62, .35),
                                              (.4, .42, .38, .27, .78, 0, -.1), (.36, .22, .34, .3, .74, .42, .18), (.34, .3, .42, .25, 1.22, 0, .3),
                                              (.3, .2, .26, .6, 1.06, 0, -.6))):
    carton(EAST - x, Y + y, NORTH + z, w, h, d, yaw, (printed, card, kraft[0], printed, kraft[1], card, printed)[i], string=i in (1, 2, 4))
    for dz in (-d * .28, d * .3):  # flap seams and a damp tide at the foot
        c, s = math.cos(yaw), math.sin(yaw)
        if y == 0:
            box((EAST - x, Y + .03, NORTH + z), (w + .006, .05, d + .006), kraft[0], yaw, .006)
cartons = list(parts); parts.clear()

# ---- sacks: the Hunyuan draft, set down upright, slumped, open and lying ----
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
        layer.data[li].uv = (a * 2.6, b * 2.6)
    poly.use_smooth = True
base = Vector(common.at((0, Y, 0))).z


def place_sack(x, z, tall, yaw, wide, lie=0.0, cut=None):
    o = draft.copy(); o.data = draft.data.copy(); bpy.context.scene.collection.objects.link(o)
    if cut:
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_outer=True)
        bm.to_mesh(o.data); bm.free()
    for v in o.data.vertices:  # the weight settles: the foot spreads and flattens
        low = max(0.0, 1 - v.co.z / .35)
        v.co.x *= 1 + .22 * low; v.co.y *= 1 + .22 * low
        v.co.z = max(v.co.z, .03) - .03
    o.scale = (tall * wide, tall * wide * .9, tall)
    o.rotation_mode = 'XYZ'; o.rotation_euler = (lie, 0, yaw)
    o.location = common.at((WEST + x, Y, NORTH + z))
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    o.location.z += base - min(p.z for p in pts)
    bpy.context.view_layer.update()
    return o


def crease(o, seed):
    """Weight-driven folds: gathered under the neck, sagging bands low down, a few lumps from what is inside."""
    top = max(v.co.z for v in o.data.vertices)
    normals = [v.normal.copy() for v in o.data.vertices]
    for v, n in zip(o.data.vertices, normals):
        a, h = math.atan2(v.co.y, v.co.x), v.co.z / top
        gather = max(0.0, 1 - abs(h - .72) / .22) * math.sin(a * 9 + seed + h * 7)
        sag = max(0.0, 1 - h / .5) * math.sin(h * 46 + math.sin(a * 3 + seed) * 2.2)
        lump = noise.noise(v.co * 7 + Vector((seed, 0, 0)))
        v.co += n * (gather * .016 + sag * .011 + lump * .02)
    o.data.update()


def shade(o):
    """Grime on the cloth, carried as vertex colour: damp browning at the foot, handled patches and stains."""
    me = o.data
    layer = me.color_attributes.get('Color') or me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
    for loop in me.loops:
        p = o.matrix_world @ me.vertices[loop.vertex_index].co
        high = p.z - base
        foot = max(0.0, 1 - high / .34) * (.8 + .4 * noise.noise(p * 11))
        stain = max(0.0, noise.noise(p * 5.3 + Vector((3, 7, 1))) - .05) * 1.9
        k = 1 - min(.65, foot * .72) - min(.45, stain * .7) + noise.noise(p * 23) * .12
        layer.data[loop.index].color = (min(1, k), min(1, k * (.98 - foot * .04)), min(1, k * (.94 - foot * .08)), 1)


def roll(centre, rx, rz, thick, finish, n=48, m=10):
    """The open mouth's cloth rolled down: one soft, uneven tube."""
    verts, faces = [], []
    for i in range(n):
        a = i / n * math.tau
        fat = thick * (1 + .35 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, 1))))
        sag = .014 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, 4)))
        out = Vector((math.cos(a), 0, math.sin(a)))
        for j in range(m):
            b = j / m * math.tau
            verts.append(tuple(Vector(centre) + Vector((math.cos(a) * rx, sag, math.sin(a) * rz)) + out * (math.cos(b) * fat) + Vector((0, math.sin(b) * fat * 1.3, 0))))
    for i in range(n):
        for j in range(m):
            p, q = i * m, (i + 1) % n * m
            faces.append((p + j, p + (j + 1) % m, q + (j + 1) % m, q + j))
    return add(mesh('roll', verts, faces, None, finish))


def neck(o):
    """Twine wound twice tight round the neck of a tied sack, at its narrowest."""
    bpy.context.view_layer.update()
    verts = [v.co.copy() for v in o.data.vertices]
    tree = BVHTree.FromPolygons(verts, [list(p.vertices) for p in o.data.polygons])
    top = max(v.z for v in verts)

    def loop(z):
        band = [v for v in verts if abs(v.z - z) < .03]
        mid = sum(band, Vector()) / len(band)
        pts = []
        for i in range(24):
            out = Vector((math.cos(i / 24 * math.tau), math.sin(i / 24 * math.tau), 0))
            hit = tree.ray_cast(Vector((mid.x, mid.y, z)) + out * 2, -out)
            if hit[0] is None:
                return None
            pts.append((hit[0], out))
        return pts, sum((Vector((p.x - mid.x, p.y - mid.y, 0))).length for p, _ in pts)

    found = [(loop(top - .06 - i * .012), top - .06 - i * .012) for i in range(14)]
    z = min((f for f in found if f[0]), key=lambda f: f[0][1])[1]
    for dz in (0, .016, .03):
        turn = loop(z + dz - .012)
        if not turn:
            continue
        pts = [game(o.matrix_world @ p) + game(o.matrix_world.to_3x3() @ out).normalized() * .0045 for p, out in turn[0]]
        for a, b in zip(pts, pts[1:] + pts[:1]):
            rod(a, b, .0052, tie, n=5)
    a = pts[0]
    rod(a, a + Vector((.025, -.075, .015)), .0042, tie, n=5)


def game(p):
    return Vector((p.x, p.z, -p.y))


parts.clear()
tied = place_sack(.56, .29, .8, .2, .68)
slumped = place_sack(.9, .32, .56, -1.1, .96)
open_sack = place_sack(1.2, .36, .68, 2.1, .76, cut=.62)
lying = place_sack(.98, .5, .66, 1.62, .58, lie=1.48)
for o, k in ((tied, 1), (slumped, 2), (open_sack, 3), (lying, 4)):
    crease(o, k)
neck(tied); neck(slumped)
# the open sack's rolled mouth and what it holds
top = [open_sack.matrix_world @ v.co for v in open_sack.data.vertices]
rim_z = max(p.z for p in top)
band = [p for p in top if p.z > rim_z - .03]
mid = sum(band, Vector()) / len(band)
rx = max(abs(p.x - mid.x) for p in band); ry = max(abs(p.y - mid.y) for p in band)
gz = mid.y if Vector(common.at((1, 0, 1))).y > 0 else -mid.y
roll((mid.x, rim_z - base + Y + .004, gz), rx * 1.02, ry * 1.02, .019, sacking)
bits((mid.x, rim_z - base + Y - .035, gz), min(rx, ry) * .95, 90, dried, .05, .007)
bits((mid.x + .05, Y + .008, gz + rx + .08), .1, 22, dried[:2], .06, .006)


# The cloth: a 0.25 m tile of jute thread (components/props/sack), so the pictures are laid out in metres.
JUTE = .15


def lay_cloth(o, round_the_sack):
    """UVs in metres of cloth: wound round a sack's own axis (whole tiles, so it closes), or boxed on small parts."""
    bpy.context.view_layer.update()
    me = o.data
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    layer = me.uv_layers.new(name='UVMap')
    s = o.matrix_world.to_scale()
    if round_the_sack:
        girth = [math.hypot(v.co.x * s.x, v.co.y * s.y) for v in me.vertices]
        turns = max(1, round(math.tau * (sum(girth) / len(girth)) / JUTE))
    for poly in me.polygons:
        n = poly.normal
        cap = round_the_sack and abs(n.z) > .8
        first = None
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if round_the_sack and not cap:
                a = math.atan2(co.y, co.x)
                if first is None:
                    first = a
                a += math.tau * round((first - a) / math.tau)
                uv = (a / math.tau * turns, co.z * s.z / JUTE)
            elif cap:
                uv = (co.x * s.x / JUTE, co.y * s.y / JUTE)
            else:
                p = o.matrix_world @ co
                w = o.matrix_world.to_3x3() @ n
                axis = max(range(3), key=lambda i: abs(w[i]))
                uv = tuple(p[i] / JUTE for i in range(3) if i != axis)
            layer.data[li].uv = uv


def game(p):
    return Vector((p.x, p.z, -p.y))


def seam(o, angle):
    """A side seam standing proud of the cloth, overcast with twine."""
    verts = [v.co.copy() for v in o.data.vertices]
    tree = BVHTree.FromPolygons(verts, [list(p.vertices) for p in o.data.polygons])
    top = max(v.z for v in verts)
    out = Vector((math.cos(angle), math.sin(angle), 0))
    line = []
    for i in range(27):
        hit = tree.ray_cast(Vector((0, 0, .04 + (top - .1) * i / 26)) + out * 3, -out)
        if hit[0] is not None:
            line.append((game(o.matrix_world @ hit[0]), game(o.matrix_world @ (hit[0] + hit[1] * .006))))
    across = game(o.matrix_world.to_3x3() @ Vector((-out.y, out.x, 0))).normalized()
    for (a, fa), (b, fb) in zip(line, line[1:]):
        rod(a, b, .0042, sacking, n=8)
        m = (fa + fb) / 2
        lean = (b - a) * .3
        rod((a + b) / 2 - across * .007 - lean, m, .0009, tie, n=3)
        rod(m, (a + b) / 2 + across * .007 + lean, .0009, tie, n=3)


def fray(start, away, k):
    """One loose thread end."""
    d = Vector(away).normalized() + Vector((rnd.random() - .5, rnd.random() - .3, rnd.random() - .5)) * 1.3
    mid = Vector(start) + d.normalized() * (.008 + rnd.random() * .012)
    end = mid + (d.normalized() + Vector((0, -.6 * rnd.random(), 0))) * (.004 + rnd.random() * .008)
    rod(start, mid, .0011, sacking if k % 3 else tie, n=3)
    rod(mid, end, .0007, sacking if k % 3 else tie, n=3)


# loose threads round the open mouth and above the tied necks
for k in range(150):
    a = rnd.random() * math.tau
    fray((mid.x + math.cos(a) * rx * 1.06, rim_z - base + Y + .012 + rnd.random() * .026, gz + math.sin(a) * ry * 1.06), (math.cos(a), .7, math.sin(a)), k)
for o in (tied, slumped):
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    high = max(p.z for p in pts)
    crown = [game(p) for p in pts if p.z > high - .045]
    centre = sum(crown, Vector()) / len(crown)
    for k in range(70):
        p = crown[rnd.randrange(len(crown))]
        fray(p, (p - centre) + Vector((0, .04, 0)), k)
for o, a in ((tied, -.35), (slumped, .9), (open_sack, -.9), (lying, 2.6)):
    seam(o, a)
for o in (tied, slumped, open_sack, lying):
    lay_cloth(o, True)
for o in parts:
    if o.data.materials and o.data.materials[0] == sacking:
        lay_cloth(o, False)
for o in [tied, slumped, open_sack, lying] + parts:
    if o.data.materials and o.data.materials[0] == sacking:
        shade(o)
sacks = [tied, slumped, open_sack, lying] + parts
for o in sacks:  # joined into one mesh, so what is not sacking needs white corners rather than none
    if not o.data.color_attributes:
        white = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        for d in white.data:
            d.color = (1, 1, 1, 1)
parts.clear()
bpy.data.objects.remove(draft)

def leaf(at_, finish, long):
    """A dried leaf: pointed, folded along its midrib, curled toward the tip with a wavy margin."""
    d = Vector((rnd.random() - .5, -rnd.random() - .35, rnd.random() - .5)).normalized()
    side = d.orthogonal().normalized()
    side.rotate(Matrix.Rotation(rnd.random() * math.tau, 3, d))
    up = d.cross(side).normalized()
    stalk = Vector(at_) + d * .006
    rod(Vector(at_), stalk, .0009, tie, n=3)
    curl, wave, wide = rnd.uniform(-.5, .9), rnd.random() * 6, long * rnd.uniform(.17, .26)
    verts, uvs_, n = [], [], 7
    for k in range(n + 1):
        t = k / n
        w = wide * math.sin(math.pi * min(.97, t * .92 + .04)) ** .8 * (1 - .35 * t)
        spine = stalk + d * (long * t) + up * (long * .28 * curl * t * t)
        for u in (-1, -.5, 0, .5, 1):
            lift = abs(u) * w * .55 + math.sin(t * 19 + wave + u * 2) * w * .16 * abs(u)
            verts.append(tuple(spine + side * (u * w) + up * lift))
    faces = []
    for k in range(n):
        for q in range(4):
            a = k * 5 + q
            faces.append((a, a + 1, a + 6, a + 5))
            uvs_.append([((q) / 4, k / n), ((q + 1) / 4, k / n), ((q + 1) / 4, (k + 1) / n), (q / 4, (k + 1) / n)])
    add(mesh('leaf', verts, faces, uvs_, finish))


def berry(c, r, finish):
    """A shrivelled fruit with its dry calyx."""
    n, m_ = 12, 8
    seed = rnd.random() * 9
    verts = []
    for j in range(m_ + 1):
        b = -math.pi / 2 + math.pi * j / m_
        for i in range(n):
            a = i / n * math.tau
            v = Vector((math.cos(b) * math.cos(a), math.sin(b) * 1.25, math.cos(b) * math.sin(a)))
            k = 1 + .26 * noise.noise(v * 2.4 + Vector((seed, 0, 0))) - .1 * abs(math.sin(a * 4))
            verts.append(tuple(Vector(c) + v * r * k))
    faces = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m_) for i in range(n)]
    add(mesh('berry', verts, faces, None, finish))
    for i in range(4):
        a = i * math.tau / 4 + seed
        rod(Vector(c) + Vector((0, -r * 1.1, 0)), Vector(c) + Vector((math.cos(a) * r * .6, -r * 1.6, math.sin(a) * r * .6)), .0012, tie, .0004, 3)


# ---- bunches hung to dry from a bamboo pole ----
pole = Y + 2.3
rod((WEST + .4, pole, NORTH + .5), (WEST + 2.02, pole, NORTH + .5), .022, bamboo, n=12)
for i in range(6):
    x = WEST + .52 + i * .28
    rod((x, pole, NORTH + .5), (x + .012, pole, NORTH + .5), .026, wood, n=12)
for x in (WEST + .46, WEST + 1.96):
    ring((x, pole, NORTH + .5), .004, .026, .004, tin, 10)
    rod((x, pole + .02, NORTH + .5), (x, Y + 2.52, NORTH + .5), .004, tin)
for b, (bx, drop, stems, fat) in enumerate(((.54, .09, 46, .075), (.69, .16, 30, .05), (.9, .07, 56, .085), (1.04, .22, 34, .055),
                                           (1.3, .1, 50, .07), (1.48, .05, 38, .09), (1.63, .18, 26, .045), (1.86, .08, 48, .075))):
    x = WEST + bx
    knot = Vector((x, pole - drop, NORTH + .5 + (rnd.random() - .5) * .04))
    rod((x, pole, knot.z), knot, .0032, tie)
    ring((x, pole, NORTH + .5), .004, .025, .0032, tie, 10)
    finish = stalks[b % 3]
    for i in range(stems):
        a, spread = rnd.random() * math.tau, rnd.random() ** .5 * fat
        long = .2 + rnd.random() * .14 + (b % 3) * .03
        bend = knot + Vector((math.cos(a) * spread * .45, -long * .5, math.sin(a) * spread * .45))
        end = knot + Vector((math.cos(a) * spread, -long, math.sin(a) * spread))
        rod(knot + Vector((0, .025 + rnd.random() * .02, 0)), bend, .0032, finish, .0026, 4)
        rod(bend, end, .0026, finish, .0012, 4)
        for j in range(3):
            q = bend.lerp(end, j * .35 + rnd.random() * .2)
            leaf(q, leaves[(b + (j == 2) + (i % 7 == 0)) % 2], .036 + rnd.random() * .028)
        if b % 3 == 1 and i % 5 == 0:
            berry(end + Vector((0, -.011, 0)), .0095, dried[1])
    for j in range(3):
        ring((x, knot.y + .004 - j * .011, knot.z), .016, .016, .0034, tie, 10)
def root_slice(c, r, finish):
    """A dried slice of root: a ragged, curled disc, thicker at its bark rim, threaded through the middle."""
    n, seed = 28, rnd.random() * 9
    turn = Matrix.Rotation(rnd.uniform(-.7, .7), 3, 'X') @ Matrix.Rotation(rnd.uniform(-.7, .7), 3, 'Z')
    rings = ((.0, .0022), (.45, .003), (.82, .0042), (1.0, .0026), (1.0, -.0026), (.82, -.0042), (.45, -.003), (.0, -.0022))
    verts, uvs_ = [], []
    for k, thick in rings:
        for i in range(n):
            a = i / n * math.tau
            edge = 1 + .32 * noise.noise(Vector((math.cos(a) * 1.7 + seed, math.sin(a) * 1.7, 0))) + .07 * math.sin(a * 7 + seed)
            curl = .18 * r * k * k * math.sin(a * 2 + seed)
            v = Vector((math.cos(a) * r * k * edge, thick + curl, math.sin(a) * r * k * edge * .82))
            verts.append(tuple(Vector(c) + turn @ v))
    faces = []
    for j in range(len(rings) - 1):
        for i in range(n):
            q = (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
            faces.append(q)
            uvs_.append([(.3 + .4 * (verts[v][0] - c[0]) / .03, .5 + .4 * (verts[v][2] - c[2]) / .03) for v in q])
    add(mesh('slice', verts, faces, uvs_, finish))


# two strings of sliced root between the bunches
for x, n in ((WEST + 1.17, 12), (WEST + .8, 8)):
    rod((x, pole, NORTH + .5), (x, pole - .05 - n * .028, NORTH + .5), .0015, tie)
    for i in range(n):
        root_slice((x, pole - .06 - i * .028, NORTH + .5), .017 + rnd.random() * .014, dried[0 if i % 3 else 3])
herbs = list(parts); parts.clear()


# ---- woven bamboo trays, a crate and the brass mortar ----
def tray(at, radius, lean, turn, flat=False):
    n = 36
    verts, faces, uvs = [], [], []
    ct, st, cl, sl = math.cos(turn), math.sin(turn), math.cos(lean), math.sin(lean)

    def place(x, y, z):
        if flat:
            return (at[0] + x, at[1] + z + .012, at[2] + y)
        y, z = y * cl - z * sl, y * sl + z * cl
        x, z = x * ct - z * st, x * st + z * ct
        return (at[0] + x, at[1] + radius * cl + y, at[2] + z)
    rings = [(0, -.012), (radius * .6, -.006), (radius * .9, 0), (radius * .93, .022), (radius, .04), (radius * 1.04, .022), (radius, -.01), (0, -.02)]
    for i in range(n):
        a = i / n * math.tau
        for r, z in rings:
            verts.append(place(r * math.cos(a), r * math.sin(a), z))
    m = len(rings)
    for i in range(n):
        for j in range(m - 1):
            f = (i * m + j, i * m + j + 1, ((i + 1) % n) * m + j + 1, ((i + 1) % n) * m + j)
            f = f if flat else tuple(reversed(f))
            faces.append(f)
            cs = []
            for idx in f:
                ii, jj = idx // m, idx % m
                a = ii / n * math.tau
                cs.append((.5 + rings[jj][0] * math.cos(a) * 1.8, .5 + rings[jj][0] * math.sin(a) * 1.8))
            uvs.append(cs)
    add(mesh('y', verts, faces, uvs, weave))
    for r, z, thick in ((radius * 1.0, .04, .012), (radius * 1.04, .018, .008), (radius * .92, .022, .006)):
        pts = [Vector(place(r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), z)) for i in range(n + 1)]
        for a, b in zip(pts, pts[1:]):
            rod(a, b, thick, bamboo, n=6)
    for i in range(0, 48, 2):  # the split-cane binding round the rim
        a, b = i / 48 * math.tau, (i + 1.2) / 48 * math.tau
        rod(place(radius * .97 * math.cos(a), radius * .97 * math.sin(a), .054), place(radius * 1.06 * math.cos(b), radius * 1.06 * math.sin(b), .022), .0045, wood)
    for d in (-.45, 0, .45):  # flat splints across the back and face
        rod(place(-radius * .86, d * radius, .004), place(radius * .86, d * radius, .004), .004, bamboo)


tray((WEST + 1.56, Y, NORTH + .1), .29, -.15, -.05)
tray((WEST + 1.8, Y, NORTH + .19), .2, -.26, .16)
tray((WEST + .5, Y, NORTH + 1.36), .15, 0, 0, flat=True)
bits((WEST + .5, Y + .012, NORTH + 1.36), .1, 45, dried[:3], .045, .006)
crate = (WEST + .52, NORTH + .92)
for y in (.022, .11, .2):
    for dz in (-.13, .13):
        box((crate[0], Y + y, crate[1] + dz), (.34, .044, .016), wood, (rnd.random() - .5) * .02)
    for dx in (-.165, .165):
        box((crate[0] + dx, Y + y, crate[1]), (.016, .044, .25), wood)
for dx in (-.15, .15):
    for dz in (-.115, .115):
        box((crate[0] + dx, Y + .125, crate[1] + dz), (.026, .25, .026), bamboo)
        for y in (.022, .11, .2):
            rod((crate[0] + dx * 1.08, Y + y, crate[1] + dz * 1.2), (crate[0] + dx * 1.16, Y + y, crate[1] + dz * 1.2), .006, tin)
for i in range(4):
    box((crate[0] - .128 + i * .085, Y + .255, crate[1]), (.07, .016, .28), wood, (rnd.random() - .5) * .06)
at = (crate[0], Y + .264, crate[1])
turned([(0, 0), (.085, 0), (.088, .014), (.056, .03), (.062, .048), (.102, .095), (.108, .166), (.122, .18), (.12, .19), (.096, .187), (.08, .095), (.06, .062), (0, .056)], at, brass, 28)
for h in (.11, .15):
    ring((at[0], at[1] + h, at[2]), .11, .11, .005, brass, 24)
rod((at[0] + .01, at[1] + .09, at[2]), (at[0] + .1, at[1] + .29, at[2] + .03), .015, brass, n=12)
turned([(0, -.024), (.028, -.014), (.03, .01), (.014, .028), (0, .032)], (at[0] + .104, at[1] + .3, at[2] + .032), brass, 12)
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
