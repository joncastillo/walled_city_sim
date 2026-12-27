# Cleans the raw shape draft of the long altar table: fits it to the modelled table's size (.9 x .36 x .7 m), reduces
# faces and lays box UVs. The material carries a name only; components/household/home-props swaps in the game one.
#   blender -b --factory-startup -P tools-project/blender/b1/longtable.py -- <mesh_lite.glb> <out.glb>
import bpy, sys, math
from mathutils import Vector

src, out = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in bpy.context.scene.objects: o.select_set(o.type == 'MESH')
bpy.context.view_layer.objects.active = obs[0]
if len(obs) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = o.data
lo = Vector([min(v.co[i] for v in me.vertices) for i in range(3)]); hi = Vector([max(v.co[i] for v in me.vertices) for i in range(3)])
me.remesh_voxel_size = max(hi - lo) / 240
me.use_remesh_fix_poles = False
bpy.ops.object.voxel_remesh()
mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = min(1, 2400 / (len(o.data.polygons) * 2)); mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier=mod.name)
me = o.data
lo = Vector([min(v.co[i] for v in me.vertices) for i in range(3)]); hi = Vector([max(v.co[i] for v in me.vertices) for i in range(3)])
for v in me.vertices:
    for i, size in enumerate((.9, .36, .7)):
        v.co[i] = (v.co[i] - (lo[i] if i == 2 else (lo[i] + hi[i]) / 2)) / (hi[i] - lo[i]) * size
me.materials.clear()
m = bpy.data.materials.new('darkwood'); me.materials.append(m)
for p in me.polygons: p.material_index = 0; p.use_smooth = True
uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new()
me.update()
for p in me.polygons:
    a = max(range(3), key=lambda i: abs(p.normal[i]))
    for li in p.loop_indices:
        co = me.vertices[me.loops[li].vertex_index].co
        uv.data[li].uv = (co.y, co.z) if a == 0 else (co.x, co.z) if a == 1 else (co.x, co.y)
me.set_sharp_from_angle(angle=math.radians(38))
o.name = me.name = 'longtable-body'
for x in list(bpy.context.scene.objects):
    if x != o: bpy.data.objects.remove(x)
print('FACES', len(me.polygons))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB')
