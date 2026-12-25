# Paint a warped portrait onto a MetaHuman head's own skin picture.
#   blender -b -P paint_head.py -- Head.fbx Maps-folder warp-folder
# Reads warp-folder/warped.png and face-mask.png (from warp.py, in the frame of render_fbx.py's front view).
# Writes Maps-folder/Head_Basecolor_painted.png: the portrait on the face, the stock skin tinted to match elsewhere.
import bpy, sys, os, numpy as np
fbx, maps, warp = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
pts = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices]
low, top = min(p.z for p in pts), max(p.z for p in pts)
span, middle = (top - low) * 1.05, (top + low) / 2            # the same frame as render_fbx.py's front view
head = max(meshes, key=lambda o: len(o.data.vertices)); mesh = head.data
skin_layer = mesh.uv_layers[0].name
front = mesh.uv_layers.new(name='front')
facing = mesh.color_attributes.new('facing', 'FLOAT_COLOR', 'POINT')
world = head.matrix_world; turn = world.to_3x3()
for v in mesh.vertices:
    n = (turn @ v.normal).normalized()
    f = min(1.0, max(0.0, (-n.y - .30) / .35))                 # 1 where the skin looks at the camera, 0 from about 70 degrees off
    facing.data[v.index].color = (f, f, f, 1)
for loop in mesh.loops:
    p = world @ mesh.vertices[loop.vertex_index].co
    front.data[loop.index].uv = (p.x / span + .5, (p.z - middle) / span + .5)
def baked(name, picture):
    """Bake the picture, seen from the front, into the head's own layout. Returns it as numbers."""
    target = bpy.data.images.new(name, 2048, 2048, alpha=False)
    source = bpy.data.images.load(os.path.join(warp, picture)); source.colorspace_settings.name = 'Non-Color'
    for slot in head.material_slots:
        is_skin = 'head' in slot.material.name.lower()
        m = bpy.data.materials.new(name + ('-skin' if is_skin else '-other')); m.use_nodes = True
        nodes, links = m.node_tree.nodes, m.node_tree.links
        nodes.clear()
        out = nodes.new('ShaderNodeOutputMaterial'); glow = nodes.new('ShaderNodeEmission'); links.new(glow.outputs[0], out.inputs[0])
        if is_skin:
            where = nodes.new('ShaderNodeUVMap'); where.uv_map = 'front'
            tex = nodes.new('ShaderNodeTexImage'); tex.image = source; tex.extension = 'EXTEND'; links.new(where.outputs[0], tex.inputs[0])
            if picture == 'face-mask.png':
                look = nodes.new('ShaderNodeAttribute'); look.attribute_name = 'facing'
                both = nodes.new('ShaderNodeMixRGB'); both.blend_type = 'MULTIPLY'; both.inputs[0].default_value = 1
                links.new(tex.outputs[0], both.inputs[1]); links.new(look.outputs[0], both.inputs[2]); links.new(both.outputs[0], glow.inputs[0])
            else: links.new(tex.outputs[0], glow.inputs[0])
        else: glow.inputs[0].default_value = (0, 0, 0, 1)
        to = nodes.new('ShaderNodeTexImage'); to.image = target if is_skin else bpy.data.images.new(name + '-spare', 8, 8)
        own = nodes.new('ShaderNodeUVMap'); own.uv_map = skin_layer; links.new(own.outputs[0], to.inputs[0])
        nodes.active = to; slot.material = m
    target.colorspace_settings.name = 'Non-Color'
    for o in bpy.data.objects: o.select_set(False)
    bpy.context.view_layer.objects.active = head; head.select_set(True)
    mesh.uv_layers.active = mesh.uv_layers[skin_layer]
    bpy.ops.object.bake(type='EMIT', margin=8)
    return np.array(target.pixels[:], np.float32).reshape(2048, 2048, 4)[..., :3]
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.cycles.device = 'CPU'
originals = [slot.material for slot in head.material_slots]
face = baked('face', 'warped.png')
for slot, m in zip(head.material_slots, originals): slot.material = m
mask = baked('mask', 'face-mask.png')[..., :1]
stock = bpy.data.images.load(os.path.join(maps, 'Head_Basecolor.png')); stock.scale(2048, 2048)
skin = np.array(stock.pixels[:], np.float32).reshape(2048, 2048, 4)[..., :3]
sure = (mask[..., 0] > .25) & (mask[..., 0] < .75)                 # the band where portrait and stock skin meet
tint = np.median(face[sure], 0) / np.maximum(np.median(skin[sure], 0), 1e-4)     # so the stock skin takes the portrait's colour at the join
print('TINT', tint, 'face pixels', int(sure.sum()))
result = np.clip(skin * tint, 0, 1) * (1 - mask) + face * mask
done = bpy.data.images.new('painted', 2048, 2048, alpha=False)
done.pixels = np.concatenate([result, np.ones((2048, 2048, 1), np.float32)], 2).ravel()
done.filepath_raw = os.path.join(maps, 'Head_Basecolor_painted.png'); done.file_format = 'PNG'; done.save()
