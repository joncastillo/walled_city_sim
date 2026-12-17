"""Model pig carcasses. Run: blender -b -P pork.py [-- preview.png]
Metres. Material names are finish slots: Flesh, Skin, Bone."""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def finish(slot, color):
    made = bpy.data.materials.new(slot)
    made.use_nodes = True
    made.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*color, 1)
    return made


flesh, skin, bone = finish('Flesh', (.45, .08, .07)), finish('Skin', (.8, .55, .45)), finish('Bone', (.8, .7, .55))


def blob(center, size, turn=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=center, rotation=(0, 0, turn))
    o = bpy.context.object
    o.scale = size
    return o


def limb(points, radii):
    """A tapering leg as a chain of overlapping balls."""
    made = []
    for (a, ra), (b, rb) in zip(zip(points, radii), zip(points[1:], radii[1:])):
        a, b = Vector(a), Vector(b)
        for i in range(9):
            t = i / 8
            made.append(blob(a.lerp(b, t), [ra + (rb - ra) * t] * 3))
    return made


def join(parts, name, voxel=.011):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.object
    body.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    remesh = body.modifiers.new('Weld', 'REMESH')
    remesh.mode, remesh.voxel_size = 'VOXEL', voxel
    bpy.ops.object.modifier_apply(modifier='Weld')
    return body


def finishing(body, budget):
    thin = body.modifiers.new('Thin', 'DECIMATE')
    thin.ratio = min(1, budget / (len(body.data.polygons) * 2))
    bpy.ops.object.modifier_apply(modifier='Thin')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=.45)
    bpy.ops.object.mode_set(mode='OBJECT')
    body.data.polygons.foreach_set('use_smooth', [True] * len(body.data.polygons))


def splayed(name, seed):
    """A split pig opened out and laid skin down, as washed on the floor before roasting."""
    r = random.Random(seed)
    j = lambda a=.02: r.uniform(-a, a)
    parts = [blob((0, 0, .05), (.34, .25, .06)), blob((.26, 0, .055), (.19, .22, .065)), blob((-.3, 0, .05), (.2, .2, .055)),
             blob((.46, j(), .05), (.13, .12, .06)), blob((.6, j(), .045), (.11, .085, .048)), blob((.7, j(), .038), (.07, .055, .032))]
    for s in (-1, 1):
        parts.append(blob((.53, s * .12, .025), (.07, .045, .012), s * .6))
        parts += limb([(.27, s * .17, .045), (.36 + j(), s * .31, .035), (.46 + j(), s * .37 + j(), .03)], [.065, .037, .022])
        parts += limb([(-.33, s * .13, .045), (-.45 + j(), s * .27, .035), (-.59 + j(), s * .29 + j(), .028)], [.08, .04, .021])
    parts += limb([(-.48, 0, .035), (-.6, j(.05), .022), (-.68, j(.08), .016)], [.022, .012, .008])
    body = join(parts, name)
    body.data.materials.clear()
    body.data.materials.append(skin)
    body.data.materials.append(flesh)
    mesh = body.data
    normals = [v.normal.copy() for v in mesh.vertices]
    for v, n in zip(mesh.vertices, normals):
        x, y, z = v.co
        if n.z > .2 and abs(y) < .24 and -.42 < x < .5:
            belly = max(0, 1 - (abs(y) / .22) ** 2)
            ribs = .011 * max(0, math.sin(x * 92 + abs(y) * 26)) if .045 < abs(y) < .19 and -.08 < x < .33 else 0
            spine = -.022 * math.exp(-(y / .022) ** 2) + .008 * math.exp(-((abs(y) - .035) / .012) ** 2)
            hollow = -.03 * math.exp(-((x + .17) / .13) ** 2 - ((abs(y) - .08) / .06) ** 2)
            v.co.z += ribs * belly * 1.7 + spine * 1.6 + hollow * 1.4
            # Torn muscle: folds, ridges and cavities left by the cleaver.
            torn = noise.fractal(Vector((x * 11 + seed, y * 17, 0)), .7, 2.1, 4)
            pit = max(0, noise.noise(Vector((x * 7.5, y * 9 + seed, 1))) - .15)
            v.co.z += torn * .032 * belly - pit * .075 * belly
        v.co += noise.noise_vector(v.co * 17 + Vector((seed, 0, 0))) * .013
        v.co.z = max(v.co.z, .004)
    mesh.update()
    for p in mesh.polygons:
        x, y, z = p.center
        p.material_index = 1 if p.normal.z > .42 and z > .045 and abs(y) < .24 and -.45 < x < .62 else 0
    finishing(body, 8500)
    ribs = []
    for s in (-1, 1):
        for i in range(9):
            x = -.04 + i * .042
            curve = bpy.data.curves.new('rib', 'CURVE')
            curve.dimensions, curve.bevel_depth, curve.bevel_resolution = '3D', .0075, 1
            line = curve.splines.new('POLY')
            line.points.add(5)
            for k in range(6):
                t = k / 5
                y = s * (.026 + .145 * t)
                hit, at, _, _ = body.ray_cast(Vector((x + .03 * t * t, y, 1)), Vector((0, 0, -1)))
                z = (at.z if hit else .07) - .001
                line.points[k].co = (x + .03 * t * t, y, z, 1)
            made = bpy.data.objects.new('rib', curve)
            scene.collection.objects.link(made)
            curve.materials.append(bone)
            ribs.append(made)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ribs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ribs[0]
    bpy.ops.object.convert(target='MESH')
    for o in ribs:
        o.select_set(True)
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    return body


def hanging(name, seed):
    """A whole dressed pig hung by its hind legs. Origin at the hooks, body below."""
    r = random.Random(seed)
    parts = [blob((0, 0, -.45), (.14, .09, .2)), blob((0, 0, -.66), (.155, .1, .2)), blob((0, 0, -.87), (.12, .085, .16)),
             blob((0, .01, -1.02), (.085, .075, .1)), blob((0, .03, -1.14), (.062, .06, .085)), blob((0, .045, -1.23), (.035, .035, .04))]
    for s in (-1, 1):
        parts += limb([(s * .07, 0, -.34), (s * .085, 0, -.16), (s * .06, 0, -.01)], [.07, .034, .017])
        parts += limb([(s * .11, .02, -.8), (s * .13, .07, -.98), (s * .09, .1, -1.1)], [.055, .03, .017])
        parts.append(blob((s * .075, .02, -1.09), (.045, .012, .065), s * .5))
    body = join(parts, name)
    body.data.materials.clear()
    body.data.materials.append(skin)
    body.data.materials.append(flesh)
    for v in body.data.vertices:
        x, y, z = v.co
        # The belly is slit open down the front.
        if y > .03 and -.86 < z < -.36:
            v.co.y -= .1 * math.exp(-(x / .045) ** 2) * math.sin((z + .86) / .5 * math.pi)
        v.co += noise.noise_vector(v.co * 15 + Vector((seed, 0, 0))) * .006
    body.data.update()
    for p in body.data.polygons:
        x, y, z = p.center
        p.material_index = 1 if abs(x) < .05 and .0 < y < .085 and -.84 < z < -.38 and p.normal.y > .1 else 0
    finishing(body, 3600)
    return body


made = [splayed('splayed-0', 3), splayed('splayed-1', 11), hanging('hanging', 7)]
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True,
                          export_animations=False)
for o in made:
    print('PORK', o.name, len(o.data.polygons), [round(v, 2) for v in o.dimensions])
if '--' in sys.argv:
    made[0].location, made[1].location, made[2].location = (-.75, 0, 0), (.75, 0, 0), (0, .75, 1.35)
    bpy.ops.mesh.primitive_plane_add(size=8)
    bpy.ops.object.light_add(type='AREA', location=(-1, -1.5, 2.5), rotation=(.6, 0, -.5))
    bpy.context.object.data.energy, bpy.context.object.data.size = 70, 1.2
    bpy.ops.object.camera_add(location=(0, -2.3, 2.2), rotation=(.86, 0, 0))
    scene.camera = bpy.context.object
    scene.world = bpy.data.worlds.new('w')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.15, .15, .15, 1)
    scene.render.engine, scene.cycles.samples = 'CYCLES', 32
    scene.render.resolution_x, scene.render.resolution_y = 1200, 800
    scene.render.filepath = str(Path(sys.argv[-1]).resolve())
    bpy.ops.render.render(write_still=True)
