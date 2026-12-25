# Write the head as plain numbers for Unreal, in centimetres, facing +Y, eyes 161 cm up. blender -b -P prep_mesh.py -- head.blend folder
import bpy, bmesh, sys, json, os
blend, out = sys.argv[sys.argv.index('--') + 1:][:2]
v = json.load(open(os.path.join(out, 'views.json')))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load_head import load
head = load(blend)
cm = 6.4 / v['eye_distance']                        # a grown man's eyes are about 6.4 cm apart
cut = v['chin'] - 5.0 / cm                           # keep the head and 5 cm of neck
bm = bmesh.new(); bm.from_mesh(head.data); bm.transform(head.matrix_world)
bmesh.ops.delete(bm, geom=[x for x in bm.verts if x.co.z < cut], context='VERTS')
bmesh.ops.triangulate(bm, faces=bm.faces)
bm.verts.index_update()
# Blender: front -Y, right-handed. Unreal MetaHuman: front +Y, left-handed. Turning Y over does both.
verts = [[(x.co.x - v['eye_across']) * cm, -x.co.y * cm, (x.co.z - v['eye_height']) * cm + 161.0] for x in bm.verts]
tris = [[l.vert.index for l in f.loops] for f in bm.faces]
camera = [0.0, v['distance'] * cm, (v['middle'] - v['eye_height']) * cm + 161.0]
# the vertices were shifted sideways by eye_across: shift the camera the same way
camera[0] = -v['eye_across'] * cm
json.dump({'vertices': verts, 'triangles': tris, 'camera': camera, 'fov': v['fov'], 'cm_per_unit': cm}, open(os.path.join(out, 'head.json'), 'w'))
print('HEAD', len(verts), 'verts', len(tris), 'tris', 'cm per unit %.2f' % cm, 'head height cm %.1f' % ((v['forehead'] - v['chin']) * cm), 'camera', camera)
