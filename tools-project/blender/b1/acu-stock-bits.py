# Small things laid onto the stock of the acupuncturist's corner: what the built parts (acu-stock.glb) are too bare
# of up close. It reads that file, finds each surface by casting onto it, and writes its own acu-stock-bits.glb, so
# the parts themselves (and the sack draft they need) are not built again.
#   python tools-project/blender/b1/acu-stock-bits-maps.py
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/acu-stock-bits.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, bpy
from common import mesh, at
from mathutils import Vector
from mathutils.bvhtree import BVHTree

MAPS = 'tools-project/blender/b1/maps/'
# World numbers, as in acu-stock.py.
Y, WEST, EAST, NORTH, SOUTH = 2.88, -8.35, -6.07, -4.15, -2.15
common.reset()
rnd = random.Random(53)
bpy.ops.import_scene.gltf(filepath=os.path.join(common.ROOT, 'components', 'architecture', 'b1-parts', 'acu-stock.glb'))
built = {o.name.split('.')[0]: o for o in bpy.context.scene.collection.objects if o.type == 'MESH'}


def tree(o):
    return BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons])


def hit(t, origin, way):
    """The first surface from a game point along a game direction, as a game point and normal, or None."""
    d = at(way).normalized()
    point, normal, _, _ = t.ray_cast(at(origin), d)
    if point is None:
        return None
    if normal.dot(d) > 0:
        normal = -normal
    return Vector((point.x, point.z, -point.y)), Vector((normal.x, normal.z, -normal.y))


def decal(t, centre, across, up, way, wide, high, finish, cell=(0, 0, 1, 1), lift=.0016, n=8, ragged=0.0, reach=.07):
    """A printed slip pressed onto whatever lies along 'way' from in front of 'centre'; it follows the surface."""
    c, a, b, d = Vector(centre), Vector(across).normalized(), Vector(up).normalized(), Vector(way).normalized()
    verts, ok = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n, j / n
            edge = i in (0, n) or j in (0, n)
            p = c + a * (u - .5) * wide + b * (v - .5) * high
            if edge and ragged:
                p += a * (rnd.random() - .5) * ragged + b * (rnd.random() - .5) * ragged
            found = hit(t, p - d * .15, d)
            ok.append(found is not None and (found[0] - p).length < reach)
            verts.append(tuple(found[0] + found[1] * lift) if ok[-1] else (0, 0, 0))
    faces, uvs = [], []
    for j in range(n):
        for i in range(n):
            f = (j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)
            if not all(ok[k] for k in f):
                continue
            faces.append(f)
            u0, v0, u1, v1 = cell
            uvs.append([(u0 + (u1 - u0) * (k % (n + 1)) / n, v0 + (v1 - v0) * (k // (n + 1)) / n) for k in f])
    if not faces:
        return None
    return mesh('slip', verts, faces, uvs, finish)


def cord(points, r, finish, n=5):
    pts = [Vector(p) for p in points]
    verts, faces = [], []
    side = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = t.orthogonal().normalized() if side is None else (side - t * side.dot(t)).normalized()
        other = t.cross(side)
        for k in range(n):
            a = math.tau * k / n
            verts.append(tuple(p + side * math.cos(a) * r + other * math.sin(a) * r))
    for i in range(len(pts) - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    return mesh('cord', verts, faces, None, finish)


def join(name, before):
    made = [o for o in bpy.context.scene.collection.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in made:
        o.select_set(True)
        if not o.data.uv_layers:
            o.data.uv_layers.new(name='UVMap')
    bpy.context.view_layer.objects.active = made[0]
    bpy.ops.object.join()
    made[0].name = made[0].data.name = name


# ---------------------------------------------------------------- cartons
prints = common.material('acu-slips', '#808080', .9, 0, MAPS + 'acu-slips.png')
# The slips are cut out by their own alpha; the damp tide lets the card show through.
tex_node = next(n for n in prints.node_tree.nodes if n.type == 'TEX_IMAGE')
prints.node_tree.links.new(tex_node.outputs['Alpha'], prints.node_tree.nodes['Principled BSDF'].inputs['Alpha'])
twine = common.material('acu-bits-twine', '#6a5128', .95)
gap = common.material('acu-bits-gap', '#2a1c10', 1)
# Cells of the slips picture, (u0, v0, u1, v1) with v up: two waybills, two stencils, a wet ring and a torn patch.
WAYBILL, WAYBILL2 = (0, .5, .333, 1), (.333, .5, .667, 1)
STENCIL, ARROWS = (.667, .5, 1, 1), (0, 0, .333, .5)
TIDE, TORN = (.333, 0, .667, .5), (.667, 0, 1, .5)
CARTONS = ((.46, .34, .46, .3, .3, 0, .06), (.34, .28, .4, .27, .33, .34, -.22), (.26, .16, .3, .33, .27, .62, .35),
           (.4, .42, .38, .27, .78, 0, -.1), (.36, .22, .34, .3, .74, .42, .18), (.34, .3, .42, .25, 1.22, 0, .3),
           (.3, .2, .26, .6, 1.06, 0, -.6))
before = set(bpy.context.scene.collection.objects)
box = tree(built['acu-corner-cartons'])
for i, (w, h, d, x, z, y, yaw) in enumerate(CARTONS):
    c, s = math.cos(yaw), math.sin(yaw)
    mid = Vector((EAST - x, Y + y + h / 2, NORTH + z))
    across, deep, up = Vector((c, 0, s)), Vector((-s, 0, c)), Vector((0, 1, 0))
    # The two faces seen from the room: toward the south and toward the west.
    for face, (out, run, half, long) in enumerate(((deep, across, d / 2, w), (-across, deep, w / 2, d))):
        spot = mid + out * half
        kind = (i * 2 + face) % 5
        if kind in (0, 3):
            decal(box, spot + run * long * .1 * (1 if face else -1) + up * h * .06, run if face == 0 else run, up, -out,
                  min(.15, long * .55), min(.11, h * .6), prints, WAYBILL if (i + face) % 2 else WAYBILL2, ragged=.004)
        elif kind in (1, 4):
            decal(box, spot + up * h * .02, run, up, -out, min(.2, long * .7), min(.15, h * .75), prints, STENCIL if (i + face) % 3 else ARROWS)
        else:
            decal(box, spot + run * long * .2 - up * h * .15, run, up, -out, min(.14, long * .45), min(.12, h * .5), prints, TORN, ragged=.012)
        if y == 0:  # damp drawn up from the floor
            decal(box, mid + out * half - up * (h / 2 - .05), run, up, -out, long * .92, .09, prints, TIDE, lift=.0024)
    # The flaps' meeting edge shows past the tape at both ends of the top.
    for e in (-1, 1):
        pts = []
        for k in range(9):
            p = mid + across * e * (w * .5 - .004 - k * .008) + deep * (math.sin(k * 1.9 + i) * .002)
            found = hit(box, p + up * h, -up)
            if found:
                pts.append(found[0] + up * .001)
        if len(pts) > 2:
            cord(pts, .0009, gap)
    if i in (1, 2, 4):  # where the strings cross the top: a knot, two loops and two ends
        for dx in (-w * .22, w * .2):
            found = hit(box, mid + across * dx + deep * d * .18 + up * h, -up)
            if not found:
                continue
            k = found[0] + up * .012
            for turn in range(3):
                cord([k + across * .008 * math.cos(q) + up * .005 * math.sin(q + turn) + deep * .008 * math.sin(q) for q in [j / 10 * math.tau for j in range(11)]], .0028, twine)
            for e in (-1, 1):
                cord([k, k + across * e * .02 + deep * .016 + up * .006, k + across * e * .036 + deep * .012 - up * .006, k + across * e * .018 - deep * .004 - up * .008, k], .0022, twine)
                cord([k, k + across * e * .012 + deep * .03 - up * .004, k + across * e * .03 + deep * .055 - up * .009], .0022, twine)
join('acu-bits-cartons', before)

def cut_out(name, image):
    m = common.material(name, '#808080', .95, 0, MAPS + image)
    node = next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE')
    m.node_tree.links.new(node.outputs['Alpha'], m.node_tree.nodes['Principled BSDF'].inputs['Alpha'])
    return m


grain_root = common.material('acu-bits-root', '#c4a46a', .9)
# ---------------------------------------------------------------- the drying pole
before = set(bpy.context.scene.collection.objects)
tags = common.material('acu-bits-tags', '#808080', .9, 0, MAPS + 'acu-tags.png')
dry = common.material('acu-bits-leaf', '#808080', .95, 0, MAPS + 'acu-leaf-dry.jpg')
web = common.material('acu-bits-web', '#b9b6ac', .9)
pole = Y + 2.3
for i, (bx, drop, fat) in enumerate(((.54, .09, .075), (.69, .16, .05), (.9, .07, .085), (1.04, .22, .055), (1.3, .1, .07),
                                     (1.48, .05, .09), (1.63, .18, .045), (1.86, .08, .075))):
    knot = Vector((WEST + bx, pole - drop, NORTH + .5))
    # A red edged tag on a thread, swung a little out in front of its bunch.
    turn = rnd.uniform(-.5, .5)
    side = Vector((math.cos(turn), rnd.uniform(-.15, .15), math.sin(turn))).normalized()
    top = knot + Vector((rnd.uniform(-.03, .03), -.07 - rnd.random() * .05, fat + .018))
    cord([knot, knot.lerp(top, .5) + Vector((0, 0, .03)), top], .0008, twine, 3)
    down = Vector((0, -.085, rnd.uniform(-.008, .008)))
    quad = [top - side * .017 + down, top + side * .017 + down, top + side * .017, top - side * .017]
    mesh('tag', [tuple(p) for p in quad], [(0, 1, 2, 3)], [[(i / 8, 0), ((i + 1) / 8, 0), ((i + 1) / 8, 1), (i / 8, 1)]], tags, smooth=False)
# Old cobwebs between the pole, its hangers and the wall.
for hub, spokes in ((Vector((WEST + .46, pole + .13, NORTH + .5)), [Vector((WEST + .46, Y + 2.515, NORTH + .5)), Vector((WEST + .7, pole + .02, NORTH + .5)),
                     Vector((WEST + .26, pole + .03, NORTH + .42)), Vector((WEST + .34, Y + 2.515, NORTH + .3))]),
                    (Vector((WEST + 1.96, pole + .12, NORTH + .5)), [Vector((WEST + 1.96, Y + 2.515, NORTH + .5)), Vector((WEST + 1.72, pole + .02, NORTH + .5)),
                     Vector((WEST + 2.16, pole + .08, NORTH + .4)), Vector((WEST + 2.05, Y + 2.515, NORTH + .34))])):
    for p in spokes:
        cord([hub, hub.lerp(p, .5) + Vector((0, -.012, 0)), p], .00035, web, 3)
    for ring_at in (.3, .48, .7, .9):
        for a, b in zip(spokes, spokes[1:] + spokes[:1]):
            p, q = hub.lerp(a, ring_at), hub.lerp(b, ring_at)
            cord([p, p.lerp(q, .5) + Vector((0, -.012 * ring_at, 0)), q], .0003, web, 3)
# Leaves and crumbs that have dropped from the bunches.
for i in range(150):
    c = Vector((WEST + .5 + rnd.random() * 1.45, Y + .006 + rnd.random() * .004, NORTH + .5 + rnd.gauss(0, .13)))
    a = rnd.random() * math.tau
    d, side, long = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a))), .012 + rnd.random() * .026
    pts = [c - d * long, c + side * long * .42 + Vector((0, rnd.random() * .006, 0)), c + d * long, c - side * long * .42]
    mesh('fallen', [tuple(p) for p in pts], [(0, 3, 2, 1)], [[(.5, 0), (1, .5), (.5, 1), (0, .5)]], dry, smooth=False)
join('acu-bits-herbs', before)

# ---------------------------------------------------------------- the sacks
before = set(bpy.context.scene.collection.objects)
mark = cut_out('acu-slips-mark', 'acu-sackmark.png')
sacks = tree(built['acu-corner-sacks'])
grains = [common.material('acu-bits-grain%d' % i, c, .95) for i, c in enumerate(('#c9b07a', '#8a3c24', '#d8cba4'))]
for x, y, wide in ((.56, .36, .26), (.9, .22, .24), (1.21, .2, .2)):
    decal(sacks, Vector((WEST + x, Y + y, NORTH + .62)), (1, 0, 0), (0, 1, 0), (0, 0, -1), wide, wide, mark, lift=.003, n=14, reach=.45)
# What has spilled from the open sack.
for i in range(420):
    far = abs(rnd.gauss(0, .12))
    a = rnd.uniform(-.3, 1.9)
    c = Vector((WEST + 1.28 + math.cos(a) * (.14 + far), Y + .006 + max(0, .02 - far * .12) * rnd.random(), NORTH + .44 + math.sin(a) * (.14 + far)))
    q = rnd.random() * math.tau
    d = Vector((math.cos(q), rnd.uniform(-.1, .1), math.sin(q))) * (.006 + rnd.random() * .01)
    cord([c - d, c + d], .0022 + rnd.random() * .0024, grains[rnd.randrange(3)], 4)
join('acu-bits-sacks', before)

# ---------------------------------------------------------------- the herb steelyard on the north wall
before = set(bpy.context.scene.collection.objects)
horn = common.material('acu-bits-beam', '#4a2c16', .5)
pan = common.material('acu-bits-pan', '#8a6a32', .42, .75)
iron = common.material('acu-bits-iron', '#2b2724', .55, .6)
z = NORTH + .045
nail = Vector((-7.76, Y + 1.86, NORTH + .012))
cord([nail + Vector((0, 0, -.012)), nail + Vector((0, 0, .03))], .0042, iron, 8)
# The beam hangs from its second cord, a little off level, with brass marks along the long arm.
pivot = Vector((-7.76, Y + 1.71, z))
tilt = Vector((1, -.11, 0)).normalized()
heel, tip = pivot - tilt * .09, pivot + tilt * .3
cord([nail + Vector((0, 0, .02)), pivot + Vector((0, .004, 0))], .0013, twine, 4)
cord([heel, pivot, tip], .0065, horn, 10)
for k in range(17):
    m = pivot + tilt * (.035 + k * .0155)
    cord([m - tilt * .0011, m + tilt * .0011], .0072 if k % 5 == 0 else .0068, pan, 10)
for end in (heel, tip):
    cord([end - tilt * .007, end + tilt * .007], .0085, pan, 10)
# The pan on three cords below the heel, a few slices of root left in it.
dish = heel + Vector((0, -.36, 0))
rim, sides = .075, 28
verts = [tuple(dish + Vector((math.cos(i / sides * math.tau) * r, h, math.sin(i / sides * math.tau) * r * .55)))
         for r, h in ((.012, -.014), (.052, -.009), (rim, .006), (rim + .004, .008)) for i in range(sides)]
mesh('pan', verts, [(j * sides + i, (j + 1) * sides + i, (j + 1) * sides + (i + 1) % sides, j * sides + (i + 1) % sides) for j in range(3) for i in range(sides)], None, pan)
for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6):
    cord([heel + Vector((0, -.006, 0)), dish + Vector((math.cos(a) * rim, .007, math.sin(a) * rim * .55))], .001, twine, 3)
for i in range(9):
    c = dish + Vector((rnd.gauss(0, .022), -.006 + rnd.random() * .006, rnd.gauss(0, .012)))
    d = Vector((rnd.uniform(-1, 1), rnd.uniform(-.2, .2), rnd.uniform(-1, 1))).normalized() * .012
    cord([c - d, c + d], .004, grain_root, 5)
# The iron counterweight on its loop, set where the last weighing left it.
loop = pivot + tilt * .19
drop = loop + Vector((0, -.17, .004))
cord([loop, drop], .0011, twine, 3)
cord([drop, drop + Vector((0, -.012, 0))], .011, iron, 10)
cord([drop + Vector((0, -.012, 0)), drop + Vector((0, -.052, 0))], .024, iron, 14)
cord([drop + Vector((0, -.052, 0)), drop + Vector((0, -.06, 0))], .018, iron, 14)
join('acu-bits-scale', before)

for o in list(built.values()):
    bpy.data.objects.remove(o)
common.export('acu-stock-bits')
