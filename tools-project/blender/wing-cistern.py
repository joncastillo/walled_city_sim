# Kwong Wing 1A cistern shape study. Outputs to .local/wing-props by default.
# Blender --background --factory-startup --python tools-project/blender/wing-cistern.py
#
# U15 toilet crop (184, 157, 225, 158). The tank is 202 px across
# at its shoulder and 179 px at the foot. Its back and depth are inferred.
# The first Hunyuan draft got the front outline but gave a tilted 89 mm slab.
# These sections redraw the shell and its separate cover at game scale.
# X across, Y into the wall, Z up. Base centre pivot. Dimensions in metres.
from math import sin, cos, pi
from pathlib import Path
from mathutils import Vector
import sys

import bmesh
import bpy


def ring(z, width, depth, radius, back=0.104, segments=5):
    x = width / 2 - radius
    y = back - radius
    face = back - depth + radius
    loops = [Vector((0, back, z))]
    for cx, cy, start in [(-x, y, 1), (-x, face, 2), (x, face, 3), (x, y, 4)]:
        for j in range(segments + 1):
            theta = (start + j / segments) * pi * 0.5
            loops.append(
                Vector((cx + radius * cos(theta), cy + radius * sin(theta), z))
            )
    return loops


def material(name, rgb, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*[v / 255 for v in rgb], 1)
    shader.inputs["Roughness"].default_value = rough
    return m


def loft(name, profiles, material, side_uv, cap_bounds):
    rings = [ring(*profile) for profile in profiles]
    count = len(rings[0])
    verts = sum(rings, [])
    assert all(len(row) == count for row in rings)
    ref = max(rings, key=lambda row: max(v.x for v in row))
    along = [0.0]
    for i, v in enumerate(ref):
        along.append(along[-1] + (v - ref[(i + 1) % count]).length)
    u = [0.015 + 0.97 * x / along[-1] for x in along]
    height = [0.0]
    for prev, row in zip(rings, rings[1:]):
        height.append(
            height[-1] + sum((a - b).length for a, b in zip(prev, row)) / count
        )
    v = [side_uv[0] + (side_uv[1] - side_uv[0]) * z / height[-1] for z in height]
    faces = []
    coords = []
    for j in range(len(rings) - 1):
        for i in range(count):
            a = count * j + i
            b = count * j + (i + 1) % count
            faces.append((a, b, b + count, a + count))
            coords.append(
                [(u[i], v[j]), (u[i + 1], v[j]), (u[i + 1], v[j + 1]), (u[i], v[j + 1])]
            )
    for j, (left, top) in zip((0, len(rings) - 1), cap_bounds):
        face = list(range(j * count, (j + 1) * count))
        if not j:
            face.reverse()
        faces.append(face)
        coords.append(
            [
                (left + 0.99 * verts[i].x, top + (0.99 if j else -0.99) * verts[i].y)
                for i in face
            ]
        )
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    assert not mesh.validate()
    mesh.update()
    uv = mesh.uv_layers.new(name="UVMap")
    for f, data in zip(mesh.polygons, coords):
        f.use_smooth = len(f.vertices) == 4
        for i, coord in zip(f.loop_indices, data):
            assert all(0.001 < x < 0.999 for x in coord), coord
            uv.data[i].uv = coord
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert all(f.calc_area() > 1e-9 for f in bm.faces)
    assert bm.calc_volume(signed=True) > 0
    print(
        "Topology",
        name,
        len(bm.faces),
        len(bm.verts),
        round(bm.calc_volume(signed=True) * 1e3, 3),
        "L",
    )
    bm.free()
    return obj


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ceramic = material("Ceramic", (187, 182, 167), 0.27)
    # Each ring gives height, width, depth, corner radius and back Y.
    # The broad vertical back fits the wall. The lower front slopes inward.
    body = loft(
        "Reservoir",
        [
            (0, 0.332, 0.147, 0.015, 0.090),
            (0.0016, 0.346, 0.161, 0.019, 0.097),
            (0.006, 0.356, 0.171, 0.022, 0.102),
            (0.012, 0.362, 0.175, 0.024, 0.104),
            (0.019, 0.364, 0.176, 0.024, 0.104),
            (0.083, 0.377, 0.185, 0.025, 0.104),
            (0.188, 0.398, 0.199, 0.027, 0.104),
            (0.226, 0.405, 0.202, 0.027, 0.104),
            (0.233, 0.406, 0.204, 0.027, 0.104),
            (0.241, 0.406, 0.204, 0.027, 0.104),
            (0.247, 0.403, 0.201, 0.025, 0.103),
            (0.252, 0.397, 0.196, 0.023, 0.101),
            (0.255, 0.389, 0.188, 0.022, 0.097),
            (0.258, 0.389, 0.188, 0.022, 0.097),
        ],
        ceramic,
        (0.018, 0.27),
        ((0.225, 0.49), (0.73, 0.49)),
    )
    cover = loft(
        "Cover",
        [
            (0.258, 0.396, 0.194, 0.023, 0.098),
            (0.259, 0.406, 0.202, 0.024, 0.102),
            (0.261, 0.412, 0.206, 0.025, 0.104),
            (0.265, 0.416, 0.208, 0.025, 0.104),
            (0.271, 0.416, 0.208, 0.025, 0.104),
            (0.278, 0.413, 0.205, 0.024, 0.1025),
            (0.284, 0.405, 0.197, 0.023, 0.0985),
            (0.288, 0.394, 0.186, 0.021, 0.093),
            (0.290, 0.377, 0.169, 0.017, 0.0845),
        ],
        ceramic,
        (0.295, 0.355),
        ((0.225, 0.74), (0.73, 0.74)),
    )
    root = bpy.data.objects.new("Cistern", None)
    bpy.context.scene.collection.objects.link(root)
    body.parent = cover.parent = root
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", export_apply=True, export_yup=True
    )


if __name__ == "__main__":
    filename = Path(__file__).resolve()
    dest = (
        Path(sys.argv[sys.argv.index("--") + 1])
        if "--" in sys.argv
        else filename.parents[2] / ".local" / "wing-props" / "wing-cistern.glb"
    )
    build(dest.resolve())
