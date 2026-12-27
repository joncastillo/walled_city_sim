# Front and side views of a game head, or of a photo head, with a known pixel to metre mapping.
#   blender -b -P look.py -- model.glb outfolder prefix      (a game head, e.g. prefix barber)
#   blender -b -P look.py -- head.blend outfolder            (a photo head from head.py)
import bpy, json, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
model, out = args[0], args[1]

def setup():
    scene = bpy.context.scene
    # Flat texture colour, drawn by Cycles on the processor so that no graphics card is needed.
    scene.render.engine = 'CYCLES'
    scene.cycles.device, scene.cycles.samples = 'CPU', 8
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        tree = mat.node_tree
        picture = tree.nodes.active if tree.nodes.active and tree.nodes.active.type == 'TEX_IMAGE' else None
        bsdf = next((n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        end = next((n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        source = picture.outputs['Color'] if picture else bsdf.inputs['Base Color'].links[0].from_socket if bsdf and bsdf.inputs['Base Color'].links else None
        if source and end:
            glow = tree.nodes.new('ShaderNodeEmission')
            tree.links.new(source, glow.inputs['Color'])
            tree.links.new(glow.outputs[0], end.inputs['Surface'])
    scene.render.resolution_x = scene.render.resolution_y = 1000
    scene.view_settings.view_transform = 'Standard'
    scene.render.film_transparent = True

def shoot(objs, facing, name, axis=1):
    scene = bpy.context.scene
    pts = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    mid, size = (lo + hi) / 2, max(hi.z - lo.z, hi.x - lo.x, hi.y - lo.y) * 1.06
    cam = bpy.data.cameras.new(name); cam.type, cam.ortho_scale = 'ORTHO', size
    c = bpy.data.objects.new(name, cam); scene.collection.objects.link(c); scene.camera = c
    d = Vector((0, facing, 0)) if axis == 1 else Vector((facing, 0, 0))
    c.location = mid + d * 4; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = out + '/' + name + '.png'
    bpy.ops.render.render(write_still=True)
    return dict(mid=list(mid), size=size)

if model.endswith('.blend'):
    bpy.ops.wm.open_mainfile(filepath=model)
    new = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
    tree = new.data.materials[0].node_tree
    tree.nodes.active = next(n for n in tree.nodes if n.type == 'TEX_IMAGE' and n.image and 'cut' in n.image.name)
    setup()
    info = dict(new=shoot([new], -1, 'new'), new_side=shoot([new], -1, 'new_side', 0))
else:
    prefix = args[2]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=model)
    for o in bpy.context.scene.objects:
        if o.type == 'ARMATURE':
            o.data.pose_position = 'REST'
    shown = [prefix + k for k in ('Head', 'Eyes', 'Mouth')]
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.hide_render = o.name not in shown
    bpy.context.view_layer.update()
    setup()
    head = bpy.data.objects[prefix + 'Head']
    info = dict(base=shoot([head], 1, 'base'), base_side=shoot([head], 1, 'base_side', 0))
name = 'new.json' if model.endswith('.blend') else 'base.json'
json.dump(info, open(out + '/' + name, 'w'))
