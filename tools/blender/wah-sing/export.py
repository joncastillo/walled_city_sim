# blender -b <file.blend> -P export_shop.py -- <out.glb> <delete,prefixes>
import bpy, sys, os
argv = sys.argv[sys.argv.index('--') + 1:]
out = argv[0]; drop = [d for d in argv[1].split(',') if d]
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA') or any(o.name.startswith(p) for p in drop):
        bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update()
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in [o for o in meshes if o.modifiers]:
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)

def info(m):
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    img = next((n.image for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image), None)
    col = tuple(b.inputs['Base Color'].default_value)
    glass = b.inputs['Transmission Weight'].default_value > .5
    emit = b.inputs['Emission Strength'].default_value > 1
    return col, img, glass, emit

def flat(name, col, rough=.7, emit=False, alpha=1):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = 1.0
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        if hasattr(m, 'blend_method'): m.blend_method = 'BLEND'
    return m
glassm = flat('shop_glass', (.3, .38, .37, 1), .05, False, .13)
emitm = flat('shop_glow', (1, .95, .8, 1), .4, True)
vm = bpy.data.materials.new('shop_vcol'); vm.use_nodes = True; nt = vm.node_tree; b = nt.nodes['Principled BSDF']
cn = nt.nodes.new('ShaderNodeVertexColor'); cn.layer_name = 'Col'; nt.links.new(cn.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55

# One object, and so one draw call, per texture and tint, plus one each for flat colour, glass and glow.
groups = {}
for o in meshes:
    col, img, glass, emit = info(o.active_material)
    src = o.active_material
    if glass: key, mat = 'glass', glassm
    elif emit: key, mat = 'glow', emitm
    elif img:
        tint = tuple(src.get('tint', (1, 1, 1)))
        key = 'tex_%s_%02x%02x%02x' % ((os.path.splitext(img.name)[0],) + tuple(int(c * 255) for c in tint))
        mat = bpy.data.materials.get(key)
        if not mat:
            mat = bpy.data.materials.new(key); mat.use_nodes = True; t2 = mat.node_tree; p = t2.nodes['Principled BSDF']
            for slot in ('Roughness', 'Metallic'): p.inputs[slot].default_value = src.node_tree.nodes['Principled BSDF'].inputs[slot].default_value
            t = t2.nodes.new('ShaderNodeTexImage'); t.image = img
            mix = t2.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
            mix.inputs[7].default_value = (*tint, 1)
            t2.links.new(t.outputs['Color'], mix.inputs[6]); t2.links.new(mix.outputs[2], p.inputs['Base Color'])
    else:
        key, mat = 'flat', vm
    o.data = o.data.copy()
    if key == 'flat':
        a = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); a.data.foreach_set('color', list(col[:3] + (1,)) * len(a.data))
    o.data.materials.clear(); o.data.materials.append(mat)
    if not key.startswith('tex_'):
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    elif o.data.uv_layers: o.data.uv_layers[0].name = 'UVMap'
    groups.setdefault(key, []).append(o)
for key, objs in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = key
# The painted graphics keep 1024; scanned walls and floors are only seen from a few metres, so 512 is enough.
for img in bpy.data.images:
    if not img.size[0]: continue
    cap = 2048 if 'atlas' in img.filepath or 'walls' in img.filepath else 1024 if 'shop' in os.path.normpath(img.filepath).split(os.sep) else 512
    if img.size[0] > cap: img.scale(cap, max(1, round(img.size[1] * cap / img.size[0])))
print('draws', len(groups), 'tris', sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=False, export_lights=False, export_cameras=False, export_apply=True, export_image_format='JPEG', export_jpeg_quality=82)
print('exported', out, os.path.getsize(out))
