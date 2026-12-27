# Thin the dense hair part, give it a picture layout and put it on the head:
#   blender -b painted.blend -P hair_build.py -- hair-dense.ply out.blend faces
# The hair becomes an object named Hair, a child of the human, with one picture layout made by Blender.
import bpy, bmesh, heapq, sys
from mathutils.bvhtree import BVHTree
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

# A head shape made from a photo draws hair as one thick lump. Here it is laid closer to the scalp, more so
# at the back than over the forehead, and its rim is smoothed and brought down onto the skin.
human = bpy.data.objects['Human']
skin = bmesh.new()
skin.from_mesh(human.data)
skin.transform(human.matrix_world)
scalp = BVHTree.FromBMesh(skin)
mesh = bmesh.new()
mesh.from_mesh(hair.data)
mesh.transform(hair.matrix_world)
mesh.verts.ensure_lookup_table()
middle_y = sum(v.co.y for v in mesh.verts) / len(mesh.verts)
rim = [v for v in mesh.verts if v.is_boundary]
for _ in range(12):
    moved = {}
    for v in rim:
        beside = [e.other_vert(v).co for e in v.link_edges if e.is_boundary]
        if beside:
            moved[v] = v.co * .5 + sum(beside, v.co * 0) / len(beside) * .5
    for v, place in moved.items():
        v.co = place
# How far each point is from the rim, walking along the hair.
far = {v.index: 1e9 for v in mesh.verts}
queue = [(0, v.index) for v in rim]
for _, index in queue:
    far[index] = 0
heapq.heapify(queue)
while queue:
    walked, index = heapq.heappop(queue)
    if walked > far[index] or walked > .03:
        continue
    for e in mesh.verts[index].link_edges:
        other = e.other_vert(mesh.verts[index])
        if walked + e.calc_length() < far[other.index]:
            far[other.index] = walked + e.calc_length()
            heapq.heappush(queue, (far[other.index], other.index))
for v in mesh.verts:
    on_scalp = scalp.find_nearest(v.co)[0]
    front = min(1, max(0, .5 + (middle_y - v.co.y) / .16))
    near_rim = min(1, far[v.index] / .012)
    keep = (.6 + .25 * front) * (.15 + .85 * near_rim)
    v.co = on_scalp + (v.co - on_scalp) * keep + (v.co - on_scalp).normalized() * .0008
mesh.transform(hair.matrix_world.inverted())
mesh.to_mesh(hair.data)
# The rim distance is kept on the hair, so the paint can thin it out to nothing at the hairline.
edge = hair.data.attributes.new('edge', 'FLOAT', 'POINT')
edge.data.foreach_set('value', [min(1, far[i] / .012) for i in range(len(hair.data.vertices))])
print('HAIR rim points', len(rim))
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
hair.parent = human
hair.matrix_parent_inverse = human.matrix_world.inverted()
print('HAIR faces', len(hair.data.polygons), 'verts', len(hair.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=out)
