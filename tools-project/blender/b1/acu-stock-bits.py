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


def decal(t, centre, across, up, way, wide, high, finish, cell=(0, 0, 1, 1), lift=.0016, n=8, ragged=0.0):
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
            ok.append(found is not None and (found[0] - p).length < .07)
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

for o in list(built.values()):
    bpy.data.objects.remove(o)
common.export('acu-stock-bits')
