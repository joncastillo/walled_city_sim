# Clean a shaped head, lay the portrait on it and render it: blender -b -P head.py -- shape.glb portrait.png out-prefix [views-prefix]
# Give picture paths in full. Without views it also draws the side and back guides for sides.py.
import bpy, bmesh, json, math, os, sys
import numpy as np
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=args[0])
o = next(x for x in bpy.context.scene.objects if x.type == 'MESH')
bpy.context.view_layer.objects.active = o
o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
m = o.data
bm = bmesh.new()
bm.from_mesh(m)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004)
bm.to_mesh(m)
bm.free()
rm = o.modifiers.new('r', 'REMESH')
rm.mode, rm.voxel_size = 'VOXEL', .011
bpy.ops.object.modifier_apply(modifier=rm.name)
sm = o.modifiers.new('s', 'SMOOTH')
sm.factor, sm.iterations = .6, 6
bpy.ops.object.modifier_apply(modifier=sm.name)
mod = o.modifiers.new('d', 'DECIMATE')
mod.ratio = min(1, 90000 / max(1, len(m.polygons)))
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()
co = np.array([v.co[:] for v in m.vertices])
print('verts', len(co), 'size', (co.max(0) - co.min(0)).round(3).tolist(), 'centre', ((co.max(0) + co.min(0)) / 2).round(3).tolist())
# The portrait's subject (not white) spans the same width and height as the head seen from the front.
from mathutils.kdtree import KDTree
img = bpy.data.images.load(sys.argv[sys.argv.index('--') + 2])
w, h = img.size
px = np.array(img.pixels[:], np.float32).reshape(h, w, 4)[:, :, :3]
ys, xs = np.nonzero(px.min(axis=2) < .96)
lo, hi = co.min(0), co.max(0)
u = (xs.min() + (co[:, 0] - lo[0]) / (hi[0] - lo[0]) * (xs.max() - xs.min())) / w
v = (ys.min() + (co[:, 2] - lo[2]) / (hi[2] - lo[2]) * (ys.max() - ys.min())) / h
colour = px[np.clip((v * h).astype(int), 0, h - 1), np.clip((u * w).astype(int), 0, w - 1)]
normal = np.array([x.normal[:] for x in m.vertices])
lo, hi = co.min(0), co.max(0)
# High on the head, a pale grey pixel is the soft edge between hair and the white backdrop, not hair or skin.
edge = lambda c: (co[:, 2] > lo[2] + .66 * (hi[2] - lo[2])) & (c.max(axis=1) - c.min(axis=1) < .12) & (c.mean(axis=1) > .3)
weight = np.clip((-normal[:, 1] - .2) / .45, 0, 1) * (colour.min(axis=1) < .93) * ~edge(colour)
# Sides and back take the colour of the nearest well seen places.
tree = KDTree(int((weight > .9).sum()))
for i in np.nonzero(weight > .9)[0]:
    tree.insert(co[i], int(i))
tree.balance()
fill = colour.copy()
for i in np.nonzero(weight < .999)[0]:
    fill[i] = np.mean([colour[k] for _, k, _ in tree.find_n(co[i], 40)], axis=0)
layer = m.uv_layers.active or m.uv_layers.new()
for loop in m.loops:
    layer.data[loop.index].uv = (float(u[loop.vertex_index]), float(v[loop.vertex_index]))
paint = m.color_attributes.new('fill', 'FLOAT_COLOR', 'POINT')
share = m.attributes.new('share', 'FLOAT', 'POINT')
linear = np.where(fill <= .04045, fill / 12.92, ((fill + .055) / 1.055) ** 2.4)
for i in range(len(co)):
    paint.data[i].color = (*linear[i].tolist(), 1)
    share.data[i].value = float(weight[i])
mat = bpy.data.materials.new('skin')
mat.use_nodes = True
n, link = mat.node_tree.nodes, mat.node_tree.links.new
bsdf = n['Principled BSDF']
bsdf.inputs['Roughness'].default_value = .82
bsdf.inputs['Specular IOR Level'].default_value = .18
tex, a, s, mix = n.new('ShaderNodeTexImage'), n.new('ShaderNodeAttribute'), n.new('ShaderNodeAttribute'), n.new('ShaderNodeMix')
tex.image, tex.extension, a.attribute_name, s.attribute_name, mix.data_type = img, 'EXTEND', 'fill', 'share', 'RGBA'
link(s.outputs['Fac'], mix.inputs[0])
link(a.outputs['Color'], mix.inputs[6])
link(tex.outputs['Color'], mix.inputs[7])
base = mix.outputs[2]
# Painted side and back views, each laid on the faces that look its way.
views = sys.argv[sys.argv.index('--') + 4:]
target3 = (lo + hi) / 2
scale = (hi[2] - lo[2]) * 1.25
for turn, name in zip((1.5708, -1.5708, 3.14159), ('left', 'right', 'back')):
    if not views:
        break
    d = np.array([math.sin(turn), -math.cos(turn), 0])
    right = np.array([math.cos(turn), math.sin(turn), 0])
    vu = .5 + ((co - target3) @ right) / scale
    vv = .5 + (co[:, 2] - target3[2]) / scale
    pic = bpy.data.images.load(views[0] + '-' + name + '.png')
    pw, ph = pic.size
    pp = np.array(pic.pixels[:], np.float32).reshape(ph, pw, 4)[:, :, :3]
    # The painter can set an ear a little off the shaped one. <views>-ears.json, if present, slides it back:
    # {"left": [shaped x, shaped y, painted x, painted y], ...} in pixels of the view, from the top left.
    marks = views[0] + '-ears.json'
    ear = json.load(open(marks)).get(name) if os.path.exists(marks) else None
    if ear:
        y, x = np.mgrid[0:ph, 0:pw]
        w = np.exp(-((x - ear[0]) ** 2 + (y - ear[1]) ** 2) / (2 * (pw * .12) ** 2))
        sx = np.clip(np.rint(x + (ear[2] - ear[0]) * w), 0, pw - 1).astype(int)
        sy = np.clip(np.rint(y + (ear[3] - ear[1]) * w), 0, ph - 1).astype(int)
        pp = pp[::-1][sy, sx][::-1]
    seen = pp[np.clip((vv * ph).astype(int), 0, ph - 1), np.clip((vu * pw).astype(int), 0, pw - 1)]
    part = np.clip((normal @ d - .1) / .6, 0, 1) * (seen.min(axis=1) < .93) * np.clip(1 - weight * 1.3, 0, 1)
    # Where the portrait shows dark hair high on the head, a view that painted skin or backdrop there is wrong.
    part[(co[:, 2] > lo[2] + .6 * (hi[2] - lo[2])) & (colour.mean(axis=1) < .2) & (seen.mean(axis=1) > .3) | edge(seen)] = 0
    uvs = m.uv_layers.new(name=name)
    for loop in m.loops:
        uvs.data[loop.index].uv = (float(vu[loop.vertex_index]), float(vv[loop.vertex_index]))
    att = m.attributes.new('w_' + name, 'FLOAT', 'POINT')
    for i in range(len(co)):
        att.data[i].value = float(part[i])
    um, t2, s2, x2 = n.new('ShaderNodeUVMap'), n.new('ShaderNodeTexImage'), n.new('ShaderNodeAttribute'), n.new('ShaderNodeMix')
    um.uv_map, t2.image, t2.extension, s2.attribute_name, x2.data_type = name, pic, 'EXTEND', 'w_' + name, 'RGBA'
    link(um.outputs['UV'], t2.inputs['Vector'])
    link(s2.outputs['Fac'], x2.inputs[0])
    link(base, x2.inputs[6])
    link(t2.outputs['Color'], x2.inputs[7])
    base = x2.outputs[2]
link(base, bsdf.inputs['Base Color'])
uvm = n.new('ShaderNodeUVMap')
uvm.uv_map = m.uv_layers[0].name
link(uvm.outputs['UV'], tex.inputs['Vector'])
m.materials.clear()
m.materials.append(mat)
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new('w')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.3, .3, .31, 1)
scene.render.engine, scene.cycles.samples = 'CYCLES', 32
scene.render.resolution_x = scene.render.resolution_y = 700
lo, hi = co.min(0), co.max(0)
target = Vector(((lo + hi) / 2).tolist())
size = float(hi[2] - lo[2])
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
cam.data.type, cam.data.ortho_scale = 'ORTHO', size * 1.25
bpy.ops.object.light_add(type='SUN')
sun = bpy.context.object
sun.data.energy = 1.6
def shoot(turn, tag):
    # The draft faces -Y.
    d = Vector((math.sin(turn), -math.cos(turn), 0))
    cam.location = target + d * 4
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sun.rotation_euler = (-(d + Vector((.4, 0, .6)))).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = args[2] + '-' + tag + '.png'
    bpy.ops.render.render(write_still=True)
for turn, tag in [(0, 'front'), (.7, 'side'), (1.5708, 'profile')]:
    shoot(turn, tag)
if len(sys.argv) - sys.argv.index('--') == 4:
    emit = n.new('ShaderNodeEmission')
    link(base, emit.inputs['Color'])
    link(emit.outputs[0], n['Material Output'].inputs['Surface'])
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 1024
    scene.render.image_settings.color_mode = 'RGBA'
    for turn, tag in [(1.5708, 'left'), (-1.5708, 'right'), (3.14159, 'back')]:
        shoot(turn, 'guide-' + tag)
# The cleaned, painted head, kept for fit.py.
bpy.ops.wm.save_as_mainfile(filepath=args[2] + '.blend')
