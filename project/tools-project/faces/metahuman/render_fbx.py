# Render an exported MetaHuman head FBX with its skin picture: blender -b -P render_fbx.py -- Head.fbx Maps-folder out-prefix [skin-picture]
import bpy, sys, os, math
args = sys.argv[sys.argv.index('--') + 1:]
fbx, maps, out = args[:3]
skin_picture = args[3] if len(args) > 3 else 'Head_Basecolor.png'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    print('PART', o.name, len(o.data.vertices), 'verts', [m.name for m in o.data.materials], 'shapes', len(o.data.shape_keys.key_blocks) if o.data.shape_keys else 0)
def picture(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(maps, name))
    b = m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55
    return m
skin, eyes, teeth = picture(skin_picture), picture('Eyes_Color.png'), picture('Teeth_Color.png')
for o in meshes:
    for slot in o.material_slots:
        n = slot.material.name.lower() if slot.material else ''
        slot.material = eyes if 'eye' in n and 'lash' not in n and 'shell' not in n and 'edge' not in n else teeth if 'teeth' in n else skin
        if any(k in n for k in ('hide', 'lash', 'shell', 'edge', 'cartilage', 'occlusion')):
            hide = bpy.data.materials.get('hide') or bpy.data.materials.new('hide'); hide.use_nodes = True
            hide.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0; slot.material = hide
pts = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices]
size = max(p.z for p in pts) - min(p.z for p in pts); middle = (max(p.z for p in pts) + min(p.z for p in pts)) / 2
print('BOX', 'x %.2f..%.2f y %.2f..%.2f z %.2f..%.2f' % (min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts), max(p.y for p in pts), min(p.z for p in pts), max(p.z for p in pts)))
s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.render.resolution_x = s.render.resolution_y = 1024; s.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .5, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.collection.objects.link(sun); sun.data.energy = 2.0
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = size * 1.05; cam.data.clip_end = size * 100
for view, turn in (('front', 0), ('quarter', 35), ('side', 90)):
    a = math.radians(turn); d = size * 5
    cam.location = (math.sin(a) * d, -math.cos(a) * d, middle); cam.rotation_euler = (math.radians(90), 0, a); sun.rotation_euler = (math.radians(70), 0, a + .3)
    s.render.filepath = '%s-%s.png' % (out, view); bpy.ops.render.render(write_still=True)
