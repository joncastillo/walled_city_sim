"""Builds both motorbikes in Blender and writes their four model files beside index.ts:

    blender -b -P components/vehicles/motorbike/build/model.py

Meshes are named after their finish, which finishes.ts supplies. The paint picture is laid on by projection (see
`projected`), so finishes.ts must keep the same strips."""
import math
import os
import sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit  # noqa: E402
import cg  # noqa: E402
import cub  # noqa: E402

OUT = os.path.dirname(HERE)
PAINTED = {'paint', 'shield'}
# Faces that carry one whole picture, read from the given side.
FLAT = {'plate', 'dial'}
# Plain finishes that carry a repeating grime picture.
TILED = {'alloy', 'engine', 'fin', 'chrome', 'exhaust', 'steel', 'seat', 'tyre', 'rim', 'helmet', 'black', 'frame'}


def projected(p, n):
    """Three strips of the paint picture: the left flank (read nose to the left), the right flank, and the top."""
    if abs(n.y) > max(abs(n.x), abs(n.z)) * 1.2 and n.y > 0:
        return ((p.x + 1) / 2, 1 - (1600 + (p.z + .35) / .7 * 448) / 2048)
    left = n.z < 0
    u = (1 - p.x) / 2 if left else (p.x + 1) / 2
    return (u, 1 - ((0 if left else 800) + (1.2 - p.y) / 1.2 * 800) / 2048)


def coords(name, tris):
    """Texture coordinates for the faces of one mesh, from the points before steering and lean."""
    pts = [p for t in tris for p in t[:3]]
    lo = [min(p[i] for p in pts) for i in range(3)]
    hi = [max(p[i] for p in pts) for i in range(3)]
    for a, b, c, _ in tris:
        n = (b - a).cross(c - a).normalized()
        for p in (a, b, c):
            if name in PAINTED:
                yield projected(p, n)
            elif name == 'plate':
                yield ((p.z - lo[2]) / (hi[2] - lo[2]), (p.y - lo[1]) / (hi[1] - lo[1]))
            elif name == 'dial':
                yield ((p.z - lo[2]) / (hi[2] - lo[2]), (p.y - lo[1]) / (hi[1] - lo[1]))
            else:
                yield ((p.x + p.z * .7) / .5, (p.y + p.z * .3) / .5)


def emit():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, tris in kit.parts.items():
        verts, index, faces, kept = [], {}, [], []
        uvs = list(coords(name, tris))
        for i, (a, b, c, turn) in enumerate(tris):
            face = []
            for p in (a, b, c):
                q = kit.settle(p, turn)
                key = (round(q.x, 4), round(q.y, 4), round(q.z, 4))
                if key not in index:
                    index[key] = len(verts)
                    verts.append((q.x, -q.z, q.y))
                face.append(index[key])
            if len(set(face)) == 3:
                faces.append(face)
                kept.append(i)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        mesh.update()
        for poly in mesh.polygons:
            poly.use_smooth = True
        mesh.set_sharp_from_angle(angle=math.radians(44))
        if name in PAINTED or name in FLAT or name in TILED:
            layer = mesh.uv_layers.new()
            for poly, i in zip(mesh.polygons, kept):
                for loop, k in zip(poly.loop_indices, range(3)):
                    layer.data[loop].uv = uvs[i * 3 + k]
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)


for name, module in (('cg125', cg), ('cub', cub)):
    for low, suffix in ((False, ''), (True, '-phone')):
        kit.reset(low)
        module.build()
        emit()
        path = os.path.join(OUT, name + suffix + '.glb')
        print(name + suffix, 'triangles', sum(len(t) for t in kit.parts.values()),
              {k: len(v) for k, v in sorted(kit.parts.items())})
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True,
                                  export_materials='NONE', export_animations=False)
