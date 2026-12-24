"""Model pig carcasses and paint their pictures. Run: blender -b -P pork.py [-- preview.png]
Metres. Material names are finish slots, one picture atlas each: Split and Hung."""
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, noise

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from pork_anatomy import HUNG, SPLIT, split_relief
from pork_paint import hung_textures, split_textures

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def finish(slot, color):
    made = bpy.data.materials.new(slot)
    made.use_nodes = True
    made.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*color, 1)
    return made


split, hung = finish('Split', (.6, .25, .2)), finish('Hung', (.8, .6, .5))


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


def thinned(body, budget):
    thin = body.modifiers.new('Thin', 'DECIMATE')
    thin.ratio = min(1, budget / (len(body.data.polygons) * 2))
    bpy.ops.object.modifier_apply(modifier='Thin')
    body.data.polygons.foreach_set('use_smooth', [True] * len(body.data.polygons))


def project(body, place):
    """One UV per loop from the vertex position and its face. glTF flips v, so store it flipped."""
    mesh = body.data
    layer = mesh.uv_layers[0] if mesh.uv_layers else mesh.uv_layers.new()
    for face in mesh.polygons:
        for loop in face.loop_indices:
            u, v = place(mesh.vertices[mesh.loops[loop].vertex_index].co, face)
            layer.data[loop].uv = (u, 1 - v)


def splayed(name, seed, row):
    """A split pig opened out and laid skin down, as washed on the floor before roasting."""
    r = random.Random(seed)
    j = lambda a=.02: r.uniform(-a, a)
    parts = [blob((0, 0, .042), (.37, .235, .045)), blob((.27, 0, .046), (.19, .235, .05)), blob((-.3, 0, .044), (.2, .2, .044)),
             blob((.45, j(.01), .042), (.12, .12, .046)), blob((.58, j(.01), .037), (.11, .082, .04)), blob((.69, j(.01), .03), (.07, .052, .027))]
    for s in (-1, 1):
        # Ragged flaps of belly spread unevenly to each side.
        for x in (-.16, .0, .15):
            parts.append(blob((x + j(.03), s * (.17 + j(.025)), .022), (.1 + j(), .07 + j(), .017), j(.7)))
        # Ear, forelegs and hind legs, each ending in a cloven trotter.
        parts.append(blob((.5 + j(.01), s * .135, .018), (.075, .036, .01), s * (.75 + j(.2))))
        front = [(.28, s * .18, .042), (.37 + j(), s * .31, .03), (.47 + j(), s * .355 + j(), .025)]
        rear = [(-.34, s * .13, .042), (-.47 + j(), s * .26, .032), (-.6 + j(), s * .285 + j(), .024)]
        for leg, radii in ((front, [.056, .03, .018]), (rear, [.07, .034, .018])):
            parts += limb(leg, radii)
            end, before = Vector(leg[-1]), Vector(leg[-2])
            along = (end - before).normalized()
            across = Vector((-along.y, along.x, 0))
            for k in (-1, 1):
                tip = end + along * .032 + across * k * .012
                parts += limb([end + across * k * .008, tip], [.014, .007])
    parts += limb([(-.48, 0, .03), (-.6, j(.05), .018), (-.67, j(.07), .012), (-.69, j(.09), .01)], [.02, .011, .008, .006])
    body = join(parts, name, .0075)
    body.data.materials.clear()
    body.data.materials.append(split)
    mesh = body.data
    at = np.array([v.co for v in mesh.vertices])
    up = np.array([v.normal.z for v in mesh.vertices])
    relief, fields = split_relief(at[:, 0], at[:, 1], seed, fine=False)
    lift = relief * fields['core'] * np.clip((up - .1) * 2, 0, 1)
    for v, dz in zip(mesh.vertices, lift):
        x, y, z = v.co
        v.co.z += float(dz)
        # Broad slumps and torn edges, so no two parts of the outline run smooth.
        v.co += noise.noise_vector(v.co * 14 + Vector((seed, 0, 0))) * .009
        v.co += noise.noise_vector(v.co * 45 + Vector((0, seed, 0))) * .0035
        v.co.z = max(v.co.z, .003)
    mesh.update()
    thinned(body, 15000)
    x0, x1, y0, y1 = SPLIT
    # Two rows in the atlas: the first pig above the second.
    project(body, lambda co, face: ((co.x - x0) / (x1 - x0), ((co.y - y0) / (y1 - y0) + 1 - row) / 2))
    return body


def hanging(name, seed):
    """A whole dressed pig hung by its hind legs, belly towards +y. Origin at the hooks, body below."""
    r = random.Random(seed)
    parts = [blob((0, 0, -.43), (.135, .088, .17)), blob((0, 0, -.62), (.14, .092, .19)), blob((0, 0, -.83), (.132, .09, .17)),
             blob((0, .012, -1.0), (.085, .072, .11)), blob((0, .035, -1.12), (.07, .062, .075)), blob((0, .055, -1.2), (.042, .04, .06))]
    parts += limb([(0, .06, -1.21), (0, .075, -1.265)], [.032, .026])
    parts.append(blob((0, .076, -1.285), (.03, .026, .012)))
    for s in (-1, 1):
        parts.append(blob((s * .066, -.01, -.33), (.075, .075, .13)))
        parts += limb([(s * .07, 0, -.3), (s * .088, -.005, -.17), (s * .068, 0, -.085), (s * .062, 0, -.012)], [.058, .028, .02, .017])
        for k in (-1, 1):
            parts += limb([(s * .062, k * .008, -.01), (s * .064, k * .016, .03)], [.014, .007])
        # Forelegs hang forward of the shoulders.
        knee = (s * .118, .075 + r.uniform(-.01, .01), -.99)
        end = (s * .095, .09, -1.1)
        parts += limb([(s * .095, .02, -.84), knee, end], [.047, .026, .017])
        for k in (-1, 1):
            parts += limb([end, (end[0] + k * .011, end[1], end[2] - .035)], [.013, .007])
        # Flat ears flopping down past the jaw.
        parts += limb([(s * .062, .01, -1.09), (s * .1, .02, -1.15)], [.028, .02])
        parts.append(blob((s * .108, .022, -1.17), (.032, .009, .055), 0))
    body = join(parts, name, .0065)
    # Take out the beading where one ball of the model meets the next.
    ease = body.modifiers.new('Ease', 'SMOOTH')
    ease.factor, ease.iterations = .6, 9
    bpy.ops.object.modifier_apply(modifier='Ease')
    body.data.materials.clear()
    body.data.materials.append(hung)
    for v in body.data.vertices:
        x, y, z = v.co
        # The belly is slit open down the front, the lips standing proud of a deep cavity.
        if y > .02 and -.93 < z < -.31:
            reach = math.sin((z + .93) / .62 * math.pi) ** .6
            half = .008 + .05 * reach
            v.co.y -= .105 * reach * max(0, 1 - (x / half) ** 4)
            v.co.y += .014 * math.exp(-((abs(x) - half - .008) / .009) ** 2)
        # A furrow down the back over the spine.
        if y < -.04:
            v.co.y += .012 * math.exp(-(x / .016) ** 2)
        v.co += noise.noise_vector(v.co * 15 + Vector((seed, 0, 0))) * .006
    body.data.update()
    thinned(body, 8000)
    x0, x1, z0, z1 = HUNG
    # Front half of the atlas and back half, split where the surface turns.
    def place(co, face):
        u = min(max((co.x - x0) / (x1 - x0), .004), .996)
        return ((u + (0 if face.normal.y > -.05 else 1)) / 2, (co.z - z0) / (z1 - z0))
    project(body, place)
    return body


made = [splayed('splayed-0', 3, 0), splayed('splayed-1', 11, 1), hanging('hanging', 7)]
split_textures(made[:2], [3, 11])
hung_textures(7)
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
