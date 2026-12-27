# The clinic's herb cabinet after the photographed apothecary cabinet: four rows of four square drawers over two wide
# ones, raised panels, brass ring plates and bail pulls, a thick top and bracketed legs. Built at the prop's own
# origin: back to -Z, standing on y 0.
#   blender -b -t 4 --factory-startup --python tools-project/blender/b1/herb-cabinet.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import common
from mathutils import Vector

common.reset()
# --unwrapped builds the comparison version: procedural lacquer (herb-cabinet-guide.py --plain writes its two maps)
# with the characters and inlay as geometry. It scored 55 against 62.5 for the painted one, so the painted one ships.
PLAIN = '--unwrapped' in sys.argv
MAPS = 'tools-project/blender/b1/maps/herb-cabinet-' + ('plain-' if PLAIN else '')
front = common.material('herbFront', roughness=.3, image=MAPS + 'front.png')
wood = common.material('herbWood', roughness=.34, image=MAPS + 'wood.png')
inlay = common.material('herbInlay', '#7a3d24', roughness=.45)
gold = common.material('herbGilt', '#b8944e', roughness=.4, metalness=.45)
brass = common.material('herbBrass', '#c29c55', roughness=.36, metalness=.65)
tarnish = common.material('herbTarnish', '#6f5a33', roughness=.55, metalness=.55)
shadow = common.material('herbGap', '#0b0807', roughness=.9)
parts = []


def finish(o, mat, bevel=0, segments=2):
    """Bevels, then lays the maps: the front of a drawer takes the painted picture, all else the plain lacquer."""
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width, m.segments = bevel, segments
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)
    data = o.data
    data.materials.clear()
    data.materials.append(mat if mat != front else front)
    data.materials.append(wood)
    uv = data.uv_layers.new(name='UVMap') if not data.uv_layers else data.uv_layers[0]
    for poly in data.polygons:
        n = poly.normal
        faces_front = n.y < -.45
        poly.material_index = 0 if (mat != front or faces_front) else 1
        for li in poly.loop_indices:
            p = o.matrix_world @ data.vertices[data.loops[li].vertex_index].co
            x, y, z = p.x, p.z, -p.y
            if mat == front and faces_front:
                uv.data[li].uv = ((x + .42) / .84, (y - .164) / 1.03)
            elif abs(n.z) > .7:
                uv.data[li].uv = (x / .6, z / .6)
            elif abs(n.x) > .7:
                uv.data[li].uv = (z / .6 + .31, y / 1.2)
            else:
                uv.data[li].uv = (x / .6 + .63, y / 1.2)
    parts.append(o)
    return o


def box(at, size, mat=wood, bevel=.004):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    sx, sy, sz = size
    for v in bm.verts:
        v.co.x *= sx; v.co.y *= sz; v.co.z *= sy
        v.co += common.at(at)
    data = bpy.data.meshes.new('box')
    bm.to_mesh(data); bm.free()
    o = bpy.data.objects.new('box', data)
    bpy.context.scene.collection.objects.link(o)
    return finish(o, mat, bevel)


def outline(name, points, depth, z, mat=wood, bevel=.003):
    """A flat shape in x and y, drawn out from z toward the front."""
    n = len(points)
    verts = [(x, y, z) for x, y in points] + [(x, y, z + depth) for x, y in points]
    faces = [tuple(range(n))[::-1], tuple(range(n, n * 2))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    o = common.mesh(name, verts, faces, smooth=False)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    return finish(o, mat, bevel, 1)


def tube(points, radius, mat=brass, closed=False):
    curve = bpy.data.curves.new('tube', 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', radius, 2, True
    s = curve.splines.new('POLY')
    s.points.add(len(points) - 1)
    for i, p in enumerate(points):
        s.points[i].co = (*common.at(p), 1)
    s.use_cyclic_u = closed
    o = bpy.data.objects.new('tube', curve)
    bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    o.data.materials.clear(); o.data.materials.append(mat)
    parts.append(o)


def disc(x, y, z, radius, deep, sides=16):
    outline('disc', [(x + radius * math.cos(a * math.tau / sides), y + radius * math.sin(a * math.tau / sides)) for a in range(sides)],
            deep, z, brass, .0012)


# The carcase: two sides, back, bottom, and the dark inside seen through the drawer gaps.
for x in (-.405, .405):
    box((x, .687, -.02), (.032, 1.004, .37))
box((0, .687, -.198), (.778, 1.004, .014))
box((0, .2, -.02), (.778, .03, .37))
box((0, .687, -.035), (.778, .97, .31), shadow, 0)
for y in (.3755, .5735, .7715, .9695):
    box((0, y, .14), (.778, .012, .042), wood, .0015)
box((0, .203, .14), (.778, .034, .042), wood, .0015)
for x in (-.198, 0, .198):
    box((x, .776, .14), (.012, .8, .04), wood, .0015)
box((0, .295, .14), (.012, .16, .04), wood, .0015)
# The top: a plain frame flush with the sides, about as deep as a side is wide.
box((0, 1.191, -.02), (.842, .048, .372), wood, .004)


def dome(x, y, z, radius, deep, mat=brass):
    """A domed brass backplate."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=radius)
    for v in bm.verts:
        a, b, c = v.co
        v.co = common.at((x + a, y + b, z + max(c, 0) * deep / radius))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    data = bpy.data.meshes.new('dome')
    bm.to_mesh(data); bm.free()
    data.materials.append(mat)
    for poly in data.polygons:
        poly.use_smooth = True
    o = bpy.data.objects.new('dome', data)
    bpy.context.scene.collection.objects.link(o)
    parts.append(o)


HERBS = '當歸 黃芪 甘草 白朮 川芎 茯苓 熟地 白芍 黨參 杜仲 桂枝 陳皮 半夏 柴胡 牛膝 紅花 丹參 防風 薄荷 枸杞'.split()


def characters(x, y, w, h, first, second):
    font = bpy.data.fonts.load('C:/Windows/Fonts/simsun.ttc', check_existing=True)
    for words, side in ((first, 1), (second, -1)):
        for ch, up in zip(words, (1, -1)):
            curve = bpy.data.curves.new('char', 'FONT')
            curve.body, curve.font, curve.size, curve.resolution_u = ch, font, .028, 3
            curve.align_x, curve.align_y = 'CENTER', 'CENTER'
            o = bpy.data.objects.new('char', curve)
            bpy.context.scene.collection.objects.link(o)
            o.rotation_euler = (math.pi / 2, 0, 0)
            o.location = common.at((x + side * (w / 2 - .036), y + up * (h / 2 - .036), .17145))
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.convert(target='MESH')
            o = bpy.context.view_layer.objects.active
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            o.data.materials.clear(); o.data.materials.append(gold)
            parts.append(o)
    # The thin inlaid line round the panel.
    for dx, dy, sx, sy in ((0, 1, w - .034, .0022), (0, -1, w - .034, .0022), (1, 0, .0022, h - .034), (-1, 0, .0022, h - .034)):
        box((x + dx * (w / 2 - .0175), y + dy * (h / 2 - .0175), .1712), (sx, sy, .0008), inlay, 0)


def drawer(x, y, w, h):
    box((x, y, .152), (w, h, .03), front, .0045)
    # A raised panel, its face proud of the drawer front.
    box((x, y, .1682), (w - .03, h - .03, .006), front, .0028)


for i in range(4):
    for j in range(4):
        x, y = -.297 + i * .198, .4745 + j * .198
        drawer(x, y, .184, .184)
        if PLAIN:
            characters(x, y, .184, .184, HERBS[(i * 5 + j) % 20], HERBS[(i * 3 + j * 7 + 9) % 20])
        # A small domed rosette with a free ring hanging proud under it.
        dome(x, y + .012, .171, .0125, .008, tarnish)
        dome(x, y + .012, .177, .0055, .008)
        tube([(x + .0148 * math.cos(a * math.tau / 24), y - .004 + .0148 * math.sin(a * math.tau / 24),
               .1845 - .006 * math.sin(a * math.tau / 24)) for a in range(24)], .0024, closed=True)
for x in (-.198, .198):
    drawer(x, .289, .378, .142)
    if PLAIN:
        characters(x, .289, .378, .142, HERBS[14 + (x > 0)], HERBS[16 + (x > 0)])
    for s in (-1, 1):
        dome(x + s * .043, .308, .171, .0135, .008, tarnish)
        dome(x + s * .043, .308, .177, .006, .01)
    # A thin drooping bail between the two posts.
    tube([(x + .043 * math.cos(math.pi + a * math.pi / 20), .307 + .038 * math.sin(math.pi + a * math.pi / 20),
           .184 + .008 * math.sin(a * math.pi / 20)) for a in range(21)], .0032)

# Long legs that run up into the corners, and between them an apron stepped down to each leg.
for x in (-.397, .397):
    for z in (-.172, .141):
        box((x, .1, z), (.048, .2, .048), wood, .005)
outline('apron', [(-.373, .187), (.373, .187), (.373, .098), (.35, .098), (.35, .128), (.32, .128), (.32, .152),
                  (-.32, .152), (-.32, .128), (-.35, .128), (-.35, .098), (-.373, .098)], .022, .138)
for x in (-.397, .397):
    box((x, .17, -.015), (.02, .034, .28), wood, .003)

damp = common.material('herbDamp', '#241e17', roughness=.92)
import random
random.seed(19)
for x in (-.397, .397):
    box((x, .016, .141), (.0492, .032, .0492), damp, .005)
    for n in range(9):
        box((x + random.uniform(-.019, .019), random.uniform(.028, .075), .1655), (random.uniform(.004, .012), random.uniform(.004, .014), .0012), damp, .0004)

bpy.ops.object.select_all(action='DESELECT')
for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.name = o.data.name = 'herb-cabinet'
common.export('herb-cabinet', soft=0.004, textured=True)
