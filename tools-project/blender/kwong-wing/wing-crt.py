"""Build Kwong Wing 1C's CRT. Run with Blender 5.3 in background mode.

blender -b --factory-startup --python tools-project/blender/kwong-wing/wing-crt.py -- OUTPUT.glb

City of Darkness 115-P0 shows the side and controls. 114-P0-2 gives
the aperture proportions. The rear cover, vents and depth are inferred.
No programme image, legible markings or brands are reproduced.
"""
import math
from pathlib import Path
import sys

import bmesh
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
verts, faces, finishes = [], [], []


def material(name, paint, rough, metal=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = [(int(paint[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    return mat


wood = material("Walnut case", "5d342b", .54)
dark = material("Charcoal moulding", "231d1e", .44)
alloy = material("Warm brushed alloy", "ac8064", .42, .44)
cloth = material("Speaker grille", "70605a", .77)
silver = material("Controls", "c8b89e", .37, .52)
glass = material("Blank tube glass", "273031", .2, .16)
materials = [wood, dark, alloy, cloth, silver, glass]


def ring(x, height, depth, w, h, r, steps=4):
    """Rounded rectangle in mm, wound towards the camera (Blender -Y)."""
    points = []
    for k, (sx, sy) in enumerate(((1, -1), (1, 1), (-1, 1), (-1, -1))):
        for i in range(steps + 1):
            angle = math.pi / 2 * (k - 1 + i / steps)
            u = x + sx * (w / 2 - r) + r * math.cos(angle)
            v = height + sy * (h / 2 - r) + r * math.sin(angle)
            points.append((u, -depth, v))
    return points


def tube_ring(scale, depth):
    """The gently bowed sides of the glass and its rubber gasket."""
    points = []
    for i in range(48):
        a = math.tau * i / 48
        u, v = math.cos(a), math.sin(a)
        u = math.copysign(abs(u) ** .28, u)
        v = math.copysign(abs(v) ** .28, v)
        points.append((-63 + 160 * scale * u, -depth, 176 + 121 * scale * v))
    return points


def face(ids, mat):
    faces.append(ids)
    finishes.append(materials.index(mat))


def shell(loops, mat):
    """Closed body with a continuous edge between every pair of profiles."""
    rings = []
    for loop in loops:
        rings.append(list(range(len(verts), len(verts) + len(loop))))
        verts.extend((x / 1000, y / 1000, z / 1000) for x, y, z in loop)
    face(rings[0][::-1], mat)
    for back, front in zip(rings, rings[1:]):
        assert len(back) == len(front)
        for i, a in enumerate(back):
            j = (i + 1) % len(back)
            face((a, back[j], front[j], front[i]), mat)
    face(rings[-1], mat)


def block(x, h, back, front, w, height, radius, mat, steps=2):
    shell([ring(x, h, depth, w, height, radius, steps) for depth in (back, front)], mat)


# The shallow plinth rests on the existing four spacers. One enclosed
# shell tapers to the narrower service cover behind the television.
block(0, 4, -104, 122, 411, 8, 2, dark)
shell([ring(0, 177, d, w, h, r) for d, w, h, r in [
    (-194, 252, 187, 21), (-192, 265, 199, 24), (-150, 390, 267, 32),
    (-143, 442, 288, 23), (-138, 469, 307, 19), (-132, 477, 320, 14),
]], dark)
shell([ring(0, 177, d, w, h, r) for d, w, h, r in [
    (-133, 493, 334, 11), (-129, 505, 346, 15), (135, 505, 346, 15),
    (142, 501, 342, 14), (146, 496, 337, 13),
]], wood)
block(0, 177, 145, 154, 496, 337, 12, dark, 4)
shell([ring(0, 177, d, w, h, r) for d, w, h, r in [
    (153, 476, 311, 9), (159, 476, 311, 9), (163, 468, 303, 7),
]], alloy)

# The coloured reveal and raised gasket surround a blank convex tube.
shell([tube_ring(1.134, 162), tube_ring(1.123, 170), tube_ring(1.097, 175)], wood)
shell([tube_ring(1.098, 174), tube_ring(1.08, 179), tube_ring(1.027, 180)], dark)
shell([tube_ring(1, 179.5)] + [
    tube_ring(r, 195 - 14 * r * r) for r in (1, .89, .77, .63, .48, .32, .16)
], glass)

# Recessed speaker cloth, a row of pushbuttons, tone controls and power.
block(177, 177, 162, 166, 100, 286, 4, dark)
block(177, 163, 165, 167, 94, 186, 2, cloth)
for i in range(27):
    block(177, 76 + 6.7 * i, 166.7, 168.6, 90, 1.8, .55, alloy, 1)
for i in range(8):
    x = 138.5 + i * 11
    front = 170 if i == 2 else 174
    block(x, 300, 165.5, front, 8.5, 23, 1.4, cloth)
    block(x, 304, front - .25, front + .5, 6, 8, 1, silver)
for x in (149, 194):
    block(x, 270, 165, 171, 32, 5, 1, silver)
block(155, 51, 165, 172, 34, 12, 2, dark)
block(206, 51, 165, 174, 19, 10, 1, silver)

# Slots on the back stay inside the cabinet's measured footprint.
for side in (-1, 1):
    for i in range(12):
        block(side * 72, 127 + i * 9, -195, -193.5, 65, 3, 1, cloth, 1)

mesh = bpy.data.meshes.new("1C television")
mesh.from_pydata(verts, [], faces)
for mat in materials:
    mesh.materials.append(mat)
for poly, index in zip(mesh.polygons, finishes):
    poly.material_index = index
    poly.use_smooth = True
bm = bmesh.new()
bm.from_mesh(mesh)
assert all(edge.is_manifold for edge in bm.edges)
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
bm.to_mesh(mesh)
bm.free()
mesh.set_sharp_from_angle(angle=math.radians(56))
obj = bpy.data.objects.new("wing-crt", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(56), island_margin=.002, correct_aspect=True)
bpy.ops.object.mode_set(mode="OBJECT")
assert mesh.uv_layers.active
mesh.calc_loop_triangles()
print("WHD", tuple(round(obj.dimensions[i], 4) for i in (0, 2, 1)))
print("Faces", len(mesh.loop_triangles), "UV", mesh.uv_layers.active.name)

path = Path(sys.argv[-1]).resolve()
assert path.suffix == ".glb"
path.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_yup=True,
                          use_selection=True, export_materials="EXPORT", export_animations=False)
