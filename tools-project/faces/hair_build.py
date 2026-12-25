# Thin the dense hair part, give it a picture layout and put it on the head:
#   blender -b painted.blend -P hair_build.py -- hair-dense.ply out.blend faces
# The hair becomes an object named Hair, a child of the human, with one picture layout made by Blender.
import bpy, sys
args = sys.argv[sys.argv.index('--') + 1:]
dense, out, faces = args[0], args[1], int(args[2])
bpy.ops.wm.ply_import(filepath=dense)
hair = bpy.context.selected_objects[0]
hair.name = 'Hair'
bpy.context.view_layer.objects.active = hair
# Pinholes left by the cut are closed before thinning.
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.fill_holes(sides=60)
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')
thin = hair.modifiers.new('thin', 'DECIMATE')
thin.ratio = min(1, faces / max(1, len(hair.data.polygons)))
bpy.ops.object.modifier_apply(modifier='thin')
soft = hair.modifiers.new('soft', 'SMOOTH')
soft.factor, soft.iterations = .5, 3
bpy.ops.object.modifier_apply(modifier='soft')
bpy.ops.object.shade_smooth()
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.01)
bpy.ops.object.mode_set(mode='OBJECT')
mat = bpy.data.materials.new('hair')
mat.use_nodes = True
shader = mat.node_tree.nodes['Principled BSDF']
shader.inputs['Base Color'].default_value = (.012, .010, .009, 1)
shader.inputs['Roughness'].default_value = .42
hair.data.materials.append(mat)
human = bpy.data.objects['Human']
hair.parent = human
hair.matrix_parent_inverse = human.matrix_world.inverted()
print('HAIR faces', len(hair.data.polygons), 'verts', len(hair.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=out)
