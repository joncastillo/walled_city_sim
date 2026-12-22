# Kwong Wing 1A high cistern. Use -- <path.glb> for the fitted model.
# Pass -- <path.glb> shell for the bare glazed surfaces before wrapping.
# Blender --background --factory-startup --python tools-project/blender/wing-cistern.py
#
# U15 toilet crop (184, 157, 225, 158). The tank is 202 px across
# at its shoulder and 179 px at the foot. Its back and depth are inferred.
# The first Hunyuan draft got the front outline but gave a tilted 89 mm slab.
# These sections redraw the shell and its separate cover at game scale.
# X across, Y into the wall, Z up. Base centre pivot. Dimensions in metres.
import sys
from math import cos, exp, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector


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


def material(name, rgb, rough, metallic=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*[v / 255 for v in rgb], 1)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metallic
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
    return assemble(mesh, material)


def assemble(mesh, material):
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert all(f.calc_area() > 1e-9 for f in bm.faces)
    assert bm.calc_volume(signed=True) > 0
    print(
        "Topology",
        mesh.name,
        len(bm.faces),
        len(bm.verts),
        round(bm.calc_volume(signed=True) * 1e3, 3),
        "L",
    )
    bm.free()
    return obj


def glaze(obj, colour, roughness, film):
    # Keep the room lighting out of the pigment. The U15 face is 129,126,146
    # on the scan. Its bright reflection is cool as well, at 200,208,236.
    # Use the reflection as the white point and check the exported GLB.
    material_name = obj.name + " glaze"
    finish = material(material_name, colour, roughness)
    tree = finish.node_tree
    source = tree.nodes.new("ShaderNodeVertexColor")
    source.layer_name = "Glaze"
    tree.links.new(
        source.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"]
    )
    obj.data.materials[0] = finish
    layer = obj.data.color_attributes.new("Glaze", "FLOAT_COLOR", "POINT")
    for v in obj.data.vertices:
        x, y, z = v.co
        # Oxide gathers at the lower lip and in the grooves of the union.
        # Vary the deposits around the rim without tracing a painted shadow.
        mottling = 0.82 + 0.12 * sin(133 * x + 37 * y) + 0.06 * sin(543 * x - 467 * y)
        wear = film(z) * mottling
        layer.data[v.index].color = (
            *(c / 255 * (1 - wear * f) for c, f in zip(colour, (0.72, 0.87, 1.0))),
            1,
        )


def plumbing(root, ceramic):
    # Blender +X runs to the viewer's right. The back wall is at Y = .104.
    # U15 shows a bent lever, a thin cord and three bands on the downpipe.
    # Diameters, rear clamps, badge and end grip are inferred.
    iron = material("Aged iron", (22, 19, 15), 0.63, 0.32)
    bronze = material("Brass oxidised", (47, 30, 17), 0.5, 0.38)
    oxide = material("Oxidised red", (67, 19, 13), 0.58)
    badge = material("Faded red stamp", (70, 40, 51), 0.44)
    cord = material("Cord", (61, 52, 40), 0.89)

    def pipe(name, path, finish=iron, sides=12):
        # Sweep a circular section along the measured centre line. A radius
        # at each bend lets the union or flange share the same vertices.
        points = [Vector(p[:3]) for p in path]
        dirs = [(b - a).normalized() for a, b in zip(points, points[1:])]
        axis = dirs[0].orthogonal().normalized()
        rings = []
        for i, (centre, r) in enumerate(zip(points, path)):
            slope = (dirs[max(0, i - 1)] + dirs[min(i, len(dirs) - 1)]).normalized()
            orth = slope.cross(axis).normalized()
            axis = orth.cross(slope)
            rings.append(
                [
                    centre
                    + (cos(j * 2 * pi / sides) * axis + sin(j * 2 * pi / sides) * orth)
                    * r[3]
                    for j in range(sides)
                ]
            )
        faces = []
        for i in range(len(rings) - 1):
            for j in range(sides):
                a = i * sides + j
                b = i * sides + (j + 1) % sides
                faces.append((a, b, b + sides, a + sides))
        faces.extend(
            [
                tuple(reversed(range(sides))),
                tuple(range((len(rings) - 1) * sides, len(rings) * sides)),
            ]
        )
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(sum(rings, []), [], faces)
        for poly in mesh.polygons:
            poly.use_smooth = len(poly.vertices) == 4
        part = assemble(mesh, finish)
        part.parent = root
        return part

    def rod(name, a, b, r, finish=iron, sides=10):
        pipe(name, [(*a, r), (*b, r)], finish, sides)

    def loop(name, at, radius, section, finish):
        bpy.ops.mesh.primitive_torus_add(
            major_segments=20,
            minor_segments=6,
            major_radius=radius,
            minor_radius=section,
            location=at,
            rotation=(pi / 2, 0, 0),
        )
        wheel = bpy.context.object
        wheel.name = name
        wheel.data.materials.append(finish)
        wheel.parent = root
        for poly in wheel.data.polygons:
            poly.use_smooth = True

    # The lower elbow enters the side of the raised pan at 50 mm above the tile.
    union = pipe(
        "Flush outlet",
        [
            (0, 0.024, h, r)
            for h, r in [
                (-0.044, 0.021),
                (-0.037, 0.024),
                (-0.024, 0.025),
                (-0.021, 0.028),
                (-0.018, 0.029),
                (-0.007, 0.029),
                (-0.004, 0.032),
                (0, 0.032),
            ]
        ],
        ceramic,
        16,
    )
    glaze(
        union,
        (90, 79, 84),
        0.33,
        lambda z: 0.39 * exp(-(((z + 0.023) / 0.003) ** 2))
        + 0.24 * exp(-(((z + 0.041) / 0.006) ** 2)),
    )
    pipe(
        "Flush downpipe",
        [
            (0, 0.024, -0.044, 0.016),
            (0, 0.024, -1.716, 0.016),
            (0, 0.0214, -1.729, 0.016),
            (0, 0.014, -1.740, 0.016),
            (0, 0.003, -1.7474, 0.016),
            (0, -0.010, -1.75, 0.016),
            (0, -0.096, -1.75, 0.016),
        ],
    )
    for i, z in enumerate([-0.054, -0.83, -1.65]):
        rod(
            "Pipe collar " + str(i),
            (0, 0.024, z - 0.01),
            (0, 0.024, z + 0.01),
            0.022,
            bronze,
            12,
        )
        if i < 2:
            wall = 0.104 if i == 0 else 0.092
            rod("Pipe clamp " + str(i), (0, 0.044, z), (0, wall, z), 0.007)

    # Leave daylight between the right vent and the supply riser.
    pipe(
        "Cistern supply",
        [
            (0.198, 0.036, 0.193, 0.010),
            (0.226, 0.036, 0.193, 0.010),
            (0.235, 0.036, 0.195, 0.010),
            (0.242, 0.036, 0.202, 0.010),
            (0.244, 0.036, 0.211, 0.010),
            (0.244, 0.036, 0.72, 0.010),
        ],
    )
    rod("Inlet seal", (0.198, 0.036, 0.193), (0.211, 0.036, 0.193), 0.016, bronze, 14)
    for z in (0.333, 0.63):
        rod("Supply anchor", (0.244, 0.045, z), (0.244, 0.104, z), 0.007)
        rod("Supply band", (0.244, 0.036, z - 0.006), (0.244, 0.036, z + 0.006), 0.013)
    rod("Valve barrel", (0.244, 0.036, 0.409), (0.244, 0.036, 0.48), 0.019, bronze, 8)
    rod("Valve spindle", (0.244, 0.036, 0.445), (0.244, -0.019, 0.445), 0.008, bronze)
    loop("Supply shutoff", (0.244, -0.017, 0.445), 0.023, 0.004, oxide)
    for a in (0, 2 * pi / 3, 4 * pi / 3):
        rod(
            "Wheel spoke",
            (0.244, -0.017, 0.445),
            (0.244 + 0.023 * cos(a), -0.017, 0.445 + 0.023 * sin(a)),
            0.0028,
            oxide,
            6,
        )

    # The side pivot sits clear of the inlet elbow. U15 has no readable type.
    rod("Flush boss", (0.197, -0.043, 0.225), (0.212, -0.043, 0.225), 0.013, bronze)
    pipe(
        "Lever",
        [
            (0.211, -0.043, 0.225, 0.005),
            (0.247, -0.043, 0.235, 0.005),
            (0.257, -0.043, 0.235, 0.005),
            (0.265, -0.043, 0.231, 0.005),
            (0.271, -0.043, 0.223, 0.005),
        ],
        ceramic,
    )
    loop("Pull eye", (0.272, -0.043, 0.217), 0.007, 0.002, bronze)
    rod("Pull cord", (0.272, -0.043, 0.212), (0.272, -0.043, -0.648), 0.0021, cord, 6)
    pipe(
        "Porcelain toggle",
        [
            (0.272, -0.043, h, r)
            for h, r in [
                (-0.718, 0.008),
                (-0.714, 0.011),
                (-0.709, 0.012),
                (-0.66, 0.009),
                (-0.648, 0.006),
            ]
        ],
        ceramic,
    )
    bpy.ops.mesh.primitive_cube_add(location=(-0.126, -0.09758, 0.211))
    tab = bpy.context.object
    tab.name = "Badge"
    tab.dimensions = (0.041, 0.0018, 0.008)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    tab.rotation_euler.x = 0.079
    tab.data.materials.append(badge)
    tab.parent = root


def build(path, bare):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ceramic = material("Porcelain pull", (112, 102, 111), 0.19)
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
    glaze(
        body,
        (93, 85, 91),
        0.145,
        lambda z: 0.19 * exp(-(((z - 0.254) / 0.005) ** 2))
        + 0.13 * exp(-((z / 0.007) ** 2)),
    )
    glaze(
        cover,
        (70, 63, 71),
        0.205,
        lambda z: 0.59 * exp(-(((z - 0.259) / 0.0045) ** 2))
        + 0.07 * exp(-(((z - 0.289) / 0.003) ** 2)),
    )
    root = bpy.data.objects.new("Cistern", None)
    bpy.context.scene.collection.objects.link(root)
    body.parent = cover.parent = root
    if not bare:
        plumbing(root, ceramic)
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
    build(dest.resolve(), sys.argv[-1] == "shell")
