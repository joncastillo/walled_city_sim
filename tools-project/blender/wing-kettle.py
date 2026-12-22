"""Rebuild the 1B stove kettle in Blender, with no external meshes required.

blender -b --factory-startup -t 4 --python tools-project/blender/wing-kettle.py -- OUTPUT
Use --clay or --paint after OUTPUT to render the three inspection views.
Pass --guide --clay to recreate the shape used as the projection guide.
Pass --reuse-maps GLB to keep the existing kettle finish after a profile edit.
For a new finish, pass --h3 FILE with the private 1920 x 640 clay edit
from P-H3-Image, seed 306261, scene asset eb9ac25b07a5ae4a97b6d32a.
Study 7, crop (720, 0, 300, 300), shows a squat metal body, two steel
bails, a curved grip and a button lid. Spout, reverse and dimensions are
inferred from the right burner. Model in mm, export in metres with +Z front.
"""

import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1:]
out = Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = []


def metal(name, color, roughness, metallic):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    rgb = [pow(int(color[i:i + 2], 16) / 255, 2.2) for i in (0, 2, 4)]
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    m.diffuse_color = (*rgb, 1)
    return m


aluminium = metal("Scuffed aluminium", "88857b", .55, .62)
rim = metal("Rolled edges", "aba69a", .39, .72)
bail = metal("Tarnished steel", "777369", .43, .68)
grip = metal("Black Bakelite", "2e2822", .32, .02)


def active(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def shell(name, rings, material):
    verts, faces, prev = [], [], []
    for points in rings:
        cur = list(range(len(verts), len(verts) + len(points)))
        verts.extend(points)
        if prev:
            for i in range(max(len(prev), len(cur))):
                a, b = i % len(prev), (i + 1) % len(prev)
                c, d = i % len(cur), (i + 1) % len(cur)
                faces.append(list(dict.fromkeys([prev[a], prev[b], cur[d], cur[c]])))
        prev = cur
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(material)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    parts.append(obj)
    return obj


def ring(centre, x, y, radius, count):
    if radius == 0:
        return [centre]
    result = []
    for i in range(count):
        a = math.tau * i / count
        result.append(centre + radius * (math.cos(a) * x + math.sin(a) * y))
    return result


def spun(name, profile, material, count=40, offset=(0, 0, 0), axis=(0, 0, 1)):
    up = Vector(axis).normalized()
    across = Vector((1, 0, 0))
    tangent = up.cross(across)
    return shell(name, [ring(Vector(offset) + z * up, across, tangent, r, count)
                        for r, z in profile], material)


def sweep(name, sections, material, count=16):
    # Ring planes follow the centre line. A sweep here lies in one XZ plane.
    centres = [Vector(x[:3]) for x in sections]
    y = Vector((0, 1, 0))
    rings = []
    for i, (_, _, _, radius) in enumerate(sections):
        tangent = (centres[min(i + 1, len(centres) - 1)] - centres[max(0, i - 1)]).normalized()
        x = y.cross(tangent).normalized()
        rings.append(ring(centres[i], x, tangent.cross(x), radius, count))
    return shell(name, [[centres[0]], *rings, [centres[-1]]], material)


def combine(body, tool, operation):
    active(body)
    modifier = body.modifiers.new(operation, "BOOLEAN")
    modifier.operation = operation
    modifier.object = tool
    modifier.solver = "EXACT"
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    parts.remove(tool)
    bpy.data.objects.remove(tool, do_unlink=True)


# Union the neck before hollowing. The bore continues into the cavity,
# with real wall thickness and a thickened rolled lip around the mouth.
body = spun("Spun vessel", [
    (0, 1.5), (54, 1.5), (60, 0), (69, 0), (77, 3), (84, 7), (91, 14),
    (96, 23), (100, 36), (102, 53), (101, 71), (98, 87), (92, 102),
    (85, 112), (76, 120), (65, 126), (52, 129), (51, 132),
    (53, 133), (53, 135), (52, 136), (0, 136)
], aluminium, 48)
spout = [(69, 46, 25), (89, 56, 24), (103, 67, 22), (113, 80, 19),
         (122, 92, 16), (131, 103, 14), (141, 111, 13), (150, 115, 13),
         (155, 116.5, 14), (158.5, 117.5, 15.5), (160.5, 118, 15)]
combine(body, sweep("Pouring neck", [(x, 0, z, r) for x, z, r in spout], aluminium, 24), "UNION")
inside = spun("Inner cavity", [
    (0, 4), (67, 4), (76, 6), (83, 10), (89, 16), (94, 25),
    (97, 36), (99.5, 53), (98.5, 71), (95.5, 87), (89, 101),
    (83, 110), (74, 118), (64, 123), (49, 126.5), (48, 130), (48, 144), (0, 144)
], aluminium, 44)
inside.data.transform(Matrix.Rotation(.037, 4, "Z"))
combine(body, inside, "DIFFERENCE")
bore = [(x, 0, z, min(r - 2.2, 11.3) if x > 137 else r - 2.2) for x, z, r in spout]
combine(body, sweep("Open bore", [*bore, (167, 0, 119.625, 11.5)], aluminium, 24), "DIFFERENCE")

# The underside of the pressed lid sits in the mouth, resting on its roll.
spun("Pressed lid", [
    (0, 139), (42, 135), (45, 130), (47, 130), (47, 136), (54, 136),
    (55, 137), (54, 139), (49, 139), (40, 142), (24, 144), (9, 145), (0, 145)
], rim)
spun("Knob washer", [(0, 144.8), (10, 144.8), (11, 145.6), (10, 147), (0, 147)], bail, 20)
# A shallow press fit keeps the two hidden closing discs off the same plane.
spun("Lid button", [(0, 146.8), (7, 146.92), (6, 150), (9, 153), (11, 156),
                    (10, 159), (7, 161), (0, 161.5)], grip, 20)

# Two separate U-shaped wires flank the shoulders. The pivot heads
# retain their feet. Both wires run into the ends of the arched grip.
for side in (-1, 1):
    x = side * 67
    spun("Pressed anchor", [(0, 121), (8, 121), (8, 124), (6, 128),
                           (4, 133), (0, 134)], bail, 16, offset=(x, 0, 0))
    spun("Pivot", [(0, -12), (3, -12), (4, -11), (4, -9.2), (2.3, -9),
                   (2.3, 9), (4, 9.2), (4, 11), (3, 12), (0, 12)],
         rim, 14, offset=(x, 0, 131), axis=(0, 1, 0))
for y in (-7.5, 7.5):
    sweep("Bail wire", [(x, y, z, 1.65) for x, z in [
        (-67, 131), (-69, 139), (-69, 156), (-66, 179), (-62, 192),
        (-57, 198), (-50, 200), (50, 200), (57, 198), (62, 192),
        (66, 179), (69, 156), (69, 139), (67, 131)
    ]], bail, 8)
sweep("Arched grip", [
    (-56, 0, 199, 8), (-54, 0, 200, 11), (-49, 0, 202, 12),
    (-42, 0, 206, 11.5), (-31, 0, 210, 10), (-19, 0, 213, 9.5),
    (0, 0, 214, 9), (19, 0, 213, 9.5), (31, 0, 210, 10),
    (42, 0, 206, 11.5), (49, 0, 202, 12), (54, 0, 200, 11), (56, 0, 199, 8)
], grip, 16)


def fit_study(obj):
    """Carry the painted UVs with the mesh. Leave the underside and hinges fixed."""
    def fade(t):
        t = max(0, min(1, t))
        return t * t * (3 - 2 * t)

    for vertex in obj.data.vertices:
        x, y, z = vertex.co * 1000
        part = obj.vertex_groups[vertex.groups[0].group].name
        if part == "Spun vessel" and x > 103:
            # Keep the bore in the pouring plane. Scale the last rings
            # uniformly about the mouth so the rolled lip stays circular.
            tip = fade((x - 111) / 40)
            end_x, end_z, _ = spout[-1]
            x += tip * (148 + .66 * (x - end_x) - x)
            y *= 1 - .34 * tip
            z += tip * (115.5 + .66 * (z - end_z) - z)
        elif part in ("Spun vessel", "Pressed lid", "Knob washer", "Lid button"):
            # Drop the rolled seat and its lid together into the shoulder.
            r = math.hypot(x, y)
            seat = fade((65 - r) / 10)
            scale = 1 - .11 * seat * fade((r - 14) / 22) * fade((z - 116) / 13)
            x, y = x * scale, y * scale
            if part == "Lid button":
                z += 4.5 * fade((z - 149) / 12)
            z -= seat * min(max(z - 120, 0) * .56, 11.3)
        elif part in ("Bail wire", "Arched grip"):
            # Swing the paired wires back, retaining the short pivot ends.
            h = z - 131
            lean = math.radians(13) * fade(h / 18)
            y, z = (y * math.cos(lean) + h * math.sin(lean),
                    131 + h * math.cos(lean) - y * math.sin(lean) - .105 * x * fade(h / 68))
        if part == "Spun vessel":
            # Bring the neck up the flank and widen the belly above its foot.
            lift = 11.5 * fade((x - 72) / 28) * fade((z - 25) / 28) * fade((115 - z) / 38)
            x, z = x - .245 * lift, z + lift
            belly = 1 + .065 * fade((z - 9) / 23) * fade((124 - z) / 34) * fade((130 - x) / 22)
            x, y = x * belly, y * belly
        vertex.co = Vector((x, y, z)) * .001
    obj.vertex_groups.clear()
    obj.data.update()
    bpy.context.view_layer.update()


# A single base-centred mesh and one packed UV set for the complete prop.
active(body)
for part in parts:
    group = part.vertex_groups.new(name=part.name.split(".")[0])
    group.add(range(len(part.data.vertices)), 1, "REPLACE")
    part.select_set(True)
bpy.ops.object.join()
body.name = "Kwong Wing 1B kettle"
bm = bmesh.new()
bm.from_mesh(body.data)
# Boolean seams can produce coincident points after conversion to GLB.
# Weld below 15 microns in the millimetre work space before triangulation.
bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.015)
bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=.015)
bmesh.ops.triangulate(bm, faces=list(bm.faces), quad_method="BEAUTY", ngon_method="BEAUTY")
bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=.005)
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
open_edges = len([edge for edge in bm.edges if not edge.is_manifold])
for edge in bm.edges:
    edge.smooth = edge.is_manifold and edge.calc_face_angle() < .68
for face in bm.faces:
    face.smooth = True
bm.to_mesh(body.data)
bm.free()
body.data.transform(Matrix.Scale(.001, 4))
body.data.update()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
# Split the concave neck before its return overlaps the shoulder.
bpy.ops.uv.smart_project(angle_limit=.93, island_margin=.003)
bpy.ops.object.mode_set(mode="OBJECT")
bpy.context.view_layer.update()
if "--reuse-maps" in args:
    # The UVs are laid out on the unchanged guide before fitting the profile.
    source = Path(args[args.index("--reuse-maps") + 1]).resolve()
    bpy.ops.import_scene.gltf(filepath=str(source))
    old, = bpy.context.selected_objects
    body.data.materials.clear()
    body.data.materials.append(old.data.materials[0])
    bpy.data.objects.remove(old, do_unlink=True)
    active(body)
elif "--h3" in args:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from wing_kettle_finish import finish
    finish(body.data, Path(args[args.index("--h3") + 1]).resolve(), out)
if "--guide" not in args:
    fit_study(body)

report = dict(width_depth_height=list(body.dimensions), nonmanifold=open_edges,
              triangles=sum(len(p.vertices) - 2 for p in body.data.polygons))
(out / "measure.json").write_text(json.dumps(report, indent=2))
print("KETTLE", report)
bpy.ops.export_scene.gltf(filepath=str(out / "wing-kettle.glb"), export_format="GLB",
                          use_selection=True, export_yup=True, export_texcoords=True,
                          export_tangents="--h3" in args or "--reuse-maps" in args)

if "--clay" in args or "--paint" in args:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.color = (.2, .2, .2)
    target = Vector((0, 0, .111))

    def aim(obj, point):
        obj.location = point
        obj.rotation_euler = (target - point).to_track_quat("-Z", "Y").to_euler()

    for position, power, size in [((-.38, -.36, .49), 6, .38), ((.4, -.2, .28), 3, .3),
                                  ((.09, .25, .53), 5, .28)]:
        bpy.ops.object.light_add(type="AREA")
        lamp = bpy.context.object
        aim(lamp, Vector(position))
        lamp.data.energy = power
        lamp.data.shape = "DISK"
        lamp.data.size = size
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = .318
    camera.data.clip_start = .005
    clay = metal("Neutral clay", "b0b0b0", .63, 0)
    for finish in ("clay", "paint"):
        if "--" + finish not in args:
            continue
        bpy.context.view_layer.material_override = clay if finish == "clay" else None
        for angle in (0, 55, 90):
            a = math.radians(angle)
            target.x = .024 * math.cos(a)
            aim(camera, target + Vector((math.sin(a), -math.cos(a), .22)))
            scene.render.filepath = str(out / f"{finish}-{angle}.png")
            bpy.ops.render.render(write_still=True)
