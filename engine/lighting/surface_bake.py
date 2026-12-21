"""Bake direct and bounced light from exported room meshes. Run inside Blender."""
import json
import sys
from pathlib import Path

import bpy
import numpy as np

source, target = (Path(p) for p in sys.argv[-2:])
room = json.loads(source.read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL'):
    try:
        prefs.compute_device_type = kind
    except TypeError:
        continue
    prefs.get_devices()
    if any(d.type == kind for d in prefs.devices):
        for device in prefs.devices:
            device.use = device.type == kind
        scene.cycles.device = 'GPU'
        break
scene.cycles.samples = room.get('samples', 2048)
scene.cycles.diffuse_bounces = scene.cycles.max_bounces = 8
scene.cycles.sample_clamp_indirect = 8
scene.world = bpy.data.worlds.new('Outside')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (*room['sky'], 1)

# Optional rectangular emitters, expressed in the same Y-up coordinates as the meshes.
for panel in room.get('areaLights', []):
    from mathutils import Vector
    def point(x, y, z):
        return Vector((x, -z, y))

    lamp = bpy.data.lights.new('Panel', 'AREA')
    lamp.shape = 'RECTANGLE'
    lamp.size, lamp.size_y = panel['size']
    lamp.energy, lamp.color = panel['power'], panel['color']
    source_light = bpy.data.objects.new('Panel', lamp)
    scene.collection.objects.link(source_light)
    source_light.location = point(*panel['position'])
    direction = point(*panel['target']) - source_light.location
    source_light.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

image = bpy.data.images.new('Light', room['size'], room['size'], float_buffer=True, is_data=True)
materials, baked = {}, []
for item in room['objects']:
    raw = item['vertices']
    points = [(raw[i], -raw[i + 2], raw[i + 1]) for i in range(0, len(raw), 3)]
    index = item['indices'] or list(range(len(points)))
    faces = [index[i:i + 3] for i in range(0, len(index), 3)]
    mesh = bpy.data.meshes.new('Surface')
    mesh.from_pydata(points, [], faces)
    obj = bpy.data.objects.new('Surface', mesh)
    scene.collection.objects.link(obj)
    key = (tuple(item['color']), item['lamp'], item['metal'], bool(item['uv']))
    if key not in materials:
        material = materials[key] = bpy.data.materials.new('Finish')
        material.use_nodes = True
        tree = material.node_tree
        inputs = tree.nodes['Principled BSDF'].inputs
        inputs['Base Color'].default_value = (*[min(.9, c) for c in item['color']], 1)
        inputs['Roughness'].default_value = .2 if item['metal'] else .7
        inputs['Metallic'].default_value = .9 if item['metal'] else 0
        if item['lamp']:
            inputs['Emission Color'].default_value = (*room['lampColor'], 1)
            inputs['Emission Strength'].default_value = item['lamp']
        if item['uv']:
            node = tree.nodes.new('ShaderNodeTexImage')
            node.image = image
            tree.nodes.active = node
    mesh.materials.append(materials[key])
    if item['uv']:
        layer = mesh.uv_layers.new(name='Light')
        for loop in mesh.loops:
            layer.data[loop.index].uv = item['uv'][loop.vertex_index * 2:loop.vertex_index * 2 + 2]
        baked.append(obj)

for obj in baked:
    obj.select_set(True)
bpy.context.view_layer.objects.active = baked[0]
bpy.ops.object.join()
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=3, margin_type='EXTEND')
pixels = np.empty(room['size'] ** 2 * 4, dtype=np.float32)
image.pixels.foreach_get(pixels)
light = pixels.reshape(room['size'], room['size'], 4)[::-1, :, :3]
np.save(target, light)
