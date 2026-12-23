"""Path trace the light on one place. Run inside Blender by tools-project/bake-area.mjs.

The light on each surface is baked without its colour (direct and bounced), so the game keeps its own pictures.
Arguments after --: room.json light.png uv.bin size samples.
"""
import base64
import json
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

source, image_path, uv_path = (Path(p) for p in sys.argv[-5:-2])
size, samples = int(sys.argv[-2]), int(sys.argv[-1])
place = json.loads(source.read_text())
room = place['parts']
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
        print('Baking on', kind)
        break
cycles = scene.cycles
cycles.samples = samples
# Keep the whole map in memory: tiles are written to the temporary folder, which can be short of room.
cycles.use_auto_tile = False
cycles.use_adaptive_sampling = True
cycles.adaptive_threshold = .004
cycles.max_bounces = cycles.diffuse_bounces = 10
cycles.sample_clamp_indirect = 10
scene.world = bpy.data.worlds.new('Outside')
scene.world.use_nodes = True
# A little night sky and lane glow: what comes in at windows and doors, or down the gap above a lane.
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (*place['sky'], 1)
# The game's lamps, as strong here as they are live: three.js gives power / distance^2, Blender power / (4 pi distance^2).
for lamp in place['lamps']:
    light = bpy.data.lights.new('Lamp', 'POINT')
    light.energy = 4 * np.pi * lamp['power']
    light.color = lamp['colour']
    light.shadow_soft_size = .05
    obj = bpy.data.objects.new('Lamp', light)
    x, y, z = lamp['at']
    obj.location = (x, -z, y)
    scene.collection.objects.link(obj)

image = bpy.data.images.new('Light', size, size, float_buffer=True, is_data=True)
materials = {}


def material(item):
    colour = tuple(round(min(.85, max(0, c)), 3) for c in item['colour'])
    glow = tuple(round(v, 3) for v in item.get('glow') or ())
    key = (colour, item['metal'], round(item['rough'], 1), glow, item['receives'])
    if key in materials:
        return materials[key]
    made = materials[key] = bpy.data.materials.new('Finish')
    made.use_nodes = True
    tree = made.node_tree
    inputs = tree.nodes['Principled BSDF'].inputs
    inputs['Base Color'].default_value = (*colour, 1)
    inputs['Roughness'].default_value = max(.25, min(1, item['rough']))
    inputs['Metallic'].default_value = .85 if item['metal'] else 0
    if glow:
        inputs['Emission Color'].default_value = (*glow[:3], 1)
        inputs['Emission Strength'].default_value = glow[3]
    if item['receives']:
        node = tree.nodes.new('ShaderNodeTexImage')
        node.image = image
        tree.nodes.active = node
    return made


receivers, corners = [], []
for item in room:
    points = np.frombuffer(base64.b64decode(item['points']), dtype=np.float32).reshape(-1, 3)
    # The game has Y up.
    points = np.stack([points[:, 0], -points[:, 2], points[:, 1]], 1)
    mesh = bpy.data.meshes.new('Part')
    mesh.from_pydata(points.tolist(), [], np.arange(len(points)).reshape(-1, 3).tolist())
    mesh.materials.append(material(item))
    obj = bpy.data.objects.new('Part', mesh)
    scene.collection.objects.link(obj)
    if item['receives']:
        layer = mesh.attributes.new('corner', 'INT', 'CORNER')
        first = sum(corners)
        layer.data.foreach_set('value', np.arange(first, first + len(points), dtype=np.int32))
        corners.append(len(points))
        receivers.append(obj)

for obj in receivers:
    obj.select_set(True)
bpy.context.view_layer.objects.active = receivers[0]
bpy.ops.object.join()
joined = receivers[0]
# Weld what meets, so that a smooth part is one island in the map and not a heap of triangles.
work = bmesh.new()
work.from_mesh(joined.data)
bmesh.ops.remove_doubles(work, verts=work.verts, dist=.0004)
# The game draws some thin sheets from either side. A face whose front is shut in while its back is open would bake
# black, so turn it to face the open side.
work.faces.ensure_lookup_table()
work.normal_update()
tree = BVHTree.FromBMesh(work)


def openness(face, side, at):
    normal = face.normal * side
    across = normal.orthogonal().normalized()
    other = normal.cross(across)
    centre = at + normal * .0006
    reach = [normal, normal + across, normal - across, normal + other, normal - other]
    return sum(tree.ray_cast(centre, ray.normalized(), .02)[0] is None for ray in reach)


def shut_in(face):
    # A large face can be covered in one place, by a door hung on a wall, and open everywhere else: look at its
    # middle and near each corner.
    middle = face.calc_center_median()
    spots = [middle] + [middle.lerp(v.co, .8) for v in face.verts]
    return all(openness(face, 1, at) == 0 for at in spots) and openness(face, -1, middle) >= 3


turned = [face for face in work.faces if shut_in(face)]
for face in turned:
    face.normal_flip()
print('turned', len(turned), 'faces')
work.to_mesh(joined.data)
work.free()
joined.data.uv_layers.new(name='Light')
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, area_weight=0, correct_aspect=True)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(margin_method='ADD', margin=2.5 / 2048, shape_method='AABB', rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')
data = joined.data
uv = np.empty(len(data.loops) * 2, dtype=np.float32)
data.uv_layers['Light'].data.foreach_get('uv', uv)
order = np.empty(len(data.loops), dtype=np.int32)
data.attributes['corner'].data.foreach_get('value', order)
# A triangle dropped as degenerate keeps the corner of the map at nought.
full = np.zeros((sum(corners), 2), dtype=np.float32)
full[order] = uv.reshape(-1, 2)
(np.clip(full, 0, 1) * 65535 + .5).astype(np.uint16).tofile(uv_path)
a = uv.reshape(-1, 3, 2)
e, f = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]
print('receivers', len(corners), 'triangles', len(a), 'map used', round(float(np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() / 2), 3))

start = time.time()
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=max(2, size // 512), margin_type='EXTEND')
print('bake seconds', round(time.time() - start, 1))

# The baker does not denoise, so the finished map goes through OpenImageDenoise in the compositor.
start = time.time()
tree = bpy.data.node_groups.new('Denoise', 'CompositorNodeTree')
scene.compositing_node_group = tree
tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
node = tree.nodes.new('CompositorNodeImage')
node.image = image
clean = tree.nodes.new('CompositorNodeDenoise')
out = tree.nodes.new('NodeGroupOutput')
tree.links.new(node.outputs['Image'], clean.inputs['Image'])
tree.links.new(clean.outputs['Image'], out.inputs[0])
scene.render.resolution_x = scene.render.resolution_y = size
scene.render.resolution_percentage = 100
scene.render.image_settings.media_type = 'IMAGE'
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_depth = '32'
scene.view_settings.view_transform = 'Raw'
scene.render.filepath = str(image_path)
camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
scene.collection.objects.link(camera)
scene.camera = camera
bpy.ops.render.render(write_still=True)
print('denoise seconds', round(time.time() - start, 1))
result = bpy.data.images.load(str(image_path))
pixels = np.empty(size * size * 4, dtype=np.float32)
result.pixels.foreach_get(pixels)
np.save(image_path.with_suffix('.npy'), pixels.reshape(size, size, 4)[::-1, :, :3])
