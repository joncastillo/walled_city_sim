# Save the template's numbers for wrap.py: blender -b template.blend -P template_data.py -- out-folder
import bpy, json, math, os, sys
import numpy as np
out = sys.argv[sys.argv.index('--') + 1]
base = bpy.data.objects['Human']
mesh = base.data
# The shape with the body sliders applied. The mask that hides helper parts is ignored here.
def coords(block):
    a = np.empty(len(mesh.vertices) * 3)
    block.data.foreach_get('co', a)
    return a.reshape(-1, 3)
blocks = mesh.shape_keys.key_blocks
basis = coords(blocks['Basis'])
rest = basis + sum(b.value * (coords(b) - basis) for b in blocks[1:] if b.value)
mesh.calc_loop_triangles()
tris = np.array([t.vertices[:] for t in mesh.loop_triangles])
edges = np.array([e.vertices[:] for e in mesh.edges])
names = {g.index: g.name for g in base.vertex_groups}
groups = {}
for v in base.data.vertices:
    for g in v.groups:
        groups.setdefault(names[g.group], []).append(v.index)
keep = {k: v for k, v in groups.items() if not k.startswith('joint-') or k in (
    'joint-head', 'joint-head-2', 'joint-neck', 'joint-jaw', 'joint-mouth', 'joint-l-eye', 'joint-r-eye', 'joint-l-upperlid', 'joint-r-upperlid', 'joint-l-lowerlid', 'joint-r-lowerlid')}
uv = np.empty(len(mesh.loops) * 2)
mesh.uv_layers.active.data.foreach_get('uv', uv)
tri_uv = uv.reshape(-1, 2)[np.array([t.loops[:] for t in mesh.loop_triangles])]
tri_face = np.array([t.polygon_index for t in mesh.loop_triangles])
np.savez_compressed(os.path.join(out, 'template.npz'), rest=rest, tris=tris, edges=edges, tri_uv=tri_uv, tri_face=tri_face)
json.dump(keep, open(os.path.join(out, 'groups.json'), 'w'))
# A front picture of the head with a known mapping from pixels to metres.
head = rest[groups['joint-head']].mean(0)
view = dict(x=float(head[0]), z=float(head[2]) + .02, size=.36, pixels=1024)
json.dump(view, open(os.path.join(out, 'view.json'), 'w'))
s = bpy.context.scene
cam = s.camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
s.collection.objects.link(cam)
s.collection.objects.link(sun)
cam.data.type = 'ORTHO'
sun.rotation_euler, sun.data.energy = (math.radians(75), 0, 0), 3
cam.data.ortho_scale = view['size']
cam.location, cam.rotation_euler = (view['x'], -2, view['z']), (math.pi / 2, 0, 0)
s.render.resolution_x = s.render.resolution_y = view['pixels']
s.render.filepath = os.path.join(out, 'template-front.png')
bpy.ops.render.render(write_still=True)
print('SAVED', rest.shape, tris.shape, sorted(keep))
