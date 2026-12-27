# List the expression shapes in an exported head FBX: blender -b -P list_shapes.py -- Head.fbx
import bpy, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=sys.argv[sys.argv.index('--') + 1])
for o in bpy.data.objects:
    if o.type == 'MESH':
        keys = [k.name for k in o.data.shape_keys.key_blocks] if o.data.shape_keys else []
        print('SHAPES', o.name, len(o.data.vertices), 'verts', len(keys), 'shapes')
        print('NAMES', ' '.join(keys))
    if o.type == 'ARMATURE': print('BONES', o.name, len(o.data.bones))
