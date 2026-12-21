"""Drape plastic bags and a sack over hidden rubbish. Run: blender -b -P rubbish.py [-- preview.png]
Metres, origin at base center. Material names are finish slots."""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'tools-project' / 'blender'))
from crumple import crumple, relief

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
folds = relief('Plastic', crumple(512, [(22, 1), (80, .7), (240, .4)], 6), 95)


def finish(slot, color):
    made = bpy.data.materials.new(slot)
    made.use_nodes = True
    tree = made.node_tree
    shader = tree.nodes['Principled BSDF'].inputs
    shader['Base Color'].default_value, shader['Roughness'].default_value = (*color, 1), .3
    image, turn = tree.nodes.new('ShaderNodeTexImage'), tree.nodes.new('ShaderNodeNormalMap')
    image.image = folds
    tree.links.new(image.outputs['Color'], turn.inputs['Color'])
    tree.links.new(turn.outputs['Normal'], shader['Normal'])
    return made


slots = {'Bag': finish('Bag', (.75, .73, .7)), 'Sack': finish('Sack', (.8, .72, .62))}


def drape(name, size, seed, slot, tall=1.0, budget=1500):
    """Let a tied bag fall around a few hard lumps."""
    rng = random.Random(seed)
    made = []
    bpy.ops.mesh.primitive_plane_add(size=6)
    made.append(bpy.context.object)
    for _ in range(6):
        a, far = rng.random() * 6.3, rng.random() * size * .45
        kind = rng.choice((bpy.ops.mesh.primitive_cube_add, bpy.ops.mesh.primitive_uv_sphere_add))
        kind(location=(math.cos(a) * far, math.sin(a) * far, size * (.2 + rng.random() * .75 * tall)), rotation=(rng.random() * 3, rng.random() * 3, 0))
        bpy.context.object.scale = [size * rng.uniform(.14, .25) for _ in range(3)]
        made.append(bpy.context.object)
    for o in made:
        o.modifiers.new('Solid', 'COLLISION')
        o.collision.thickness_outer = .004
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=44, radius=size, location=(0, 0, size * 1.06 * tall))
    bag = bpy.context.object
    bag.name = name
    for v in bag.data.vertices:
        v.co.z *= tall
        # Gather the neck and let the loose end stick up.
        high = v.co.z / (size * tall)
        if high > .8:
            pinch = 1 - .86 * math.sin(min(1, (high - .8) / .14) * math.pi / 2)
            v.co.x, v.co.y, v.co.z = v.co.x * pinch, v.co.y * pinch, v.co.z + size * max(0, high - .9) * 1.6
        v.co += noise.noise_vector(v.co * 9 / size * .2 + Vector((seed, 0, 0))) * size * .07
    cloth = bag.modifiers.new('Cloth', 'CLOTH')
    cloth.settings.quality, cloth.settings.mass = 6, .12
    cloth.settings.tension_stiffness = cloth.settings.compression_stiffness = 18
    cloth.settings.bending_stiffness, cloth.settings.shrink_min = .04, -.06
    cloth.collision_settings.distance_min = .004
    cloth.point_cache.frame_end = 46
    for frame in range(1, 47):
        scene.frame_set(frame)
    bpy.context.view_layer.objects.active = bag
    bpy.ops.object.modifier_apply(modifier='Cloth')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in made:
        bpy.data.objects.remove(o)
    scene.frame_set(1)
    thin = bag.modifiers.new('Thin', 'DECIMATE')
    thin.ratio = budget / sum(len(p.vertices) - 2 for p in bag.data.polygons)
    bpy.ops.object.modifier_apply(modifier='Thin')
    for uv in bag.data.uv_layers[0].data:
        uv.uv *= 2
    bag.data.polygons.foreach_set('use_smooth', [True] * len(bag.data.polygons))
    bag.data.materials.append(slots[slot])
    low = min(v.co.z for v in bag.data.vertices)
    for v in bag.data.vertices:
        v.co.z -= low
    print('RUBBISH', name, len(bag.data.polygons), [round(v, 3) for v in bag.dimensions])
    return bag


bags = [drape('bag-0', .17, 3, 'Bag'), drape('bag-1', .13, 8, 'Bag', .8, 1100), drape('bag-2', .2, 14, 'Bag', .75), drape('sack', .25, 5, 'Sack', 1.45)]
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True,
                          export_image_format='WEBP', export_image_quality=80, export_animations=False)
if '--' in sys.argv:
    for i, o in enumerate(bags):
        o.location.x = (i - 1.5) * .5
    bpy.ops.mesh.primitive_plane_add(size=6)
    bpy.ops.object.light_add(type='AREA', location=(-.8, -1, 1.5), rotation=(.75, 0, -.5))
    bpy.context.object.data.energy, bpy.context.object.data.size = 26, .6
    bpy.ops.object.camera_add(location=(0, -2, 1), rotation=(1.18, 0, 0))
    scene.camera = bpy.context.object
    scene.render.engine, scene.cycles.samples = 'CYCLES', 48
    scene.render.resolution_x, scene.render.resolution_y = 1400, 560
    scene.render.filepath = str(Path(sys.argv[-1]).resolve())
    bpy.ops.render.render(write_still=True)
