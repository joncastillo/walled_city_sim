# Grey renders of a mesh from the front, side and three-quarter: blender -b -P view.py -- model.glb out-prefix
import bpy, math, sys
import numpy as np
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=args[0])
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
pts = np.array([o.matrix_world @ v.co for o in objs for v in o.data.vertices])
print('VERTS', len(pts), 'MIN', pts.min(0).round(3).tolist(), 'MAX', pts.max(0).round(3).tolist())
c, size = (pts.min(0) + pts.max(0)) / 2, float((pts.max(0) - pts.min(0)).max()) * 1.08
mat = bpy.data.materials.new('clay')
mat.diffuse_color = (.62, .6, .58, 1)
for o in objs:
    o.data.materials.clear()
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
s = bpy.context.scene
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
s.collection.objects.link(cam)
cam.data.type, cam.data.ortho_scale = 'ORTHO', size
s.camera, s.render.resolution_x, s.render.resolution_y = cam, 768, 768
s.render.engine = 'BLENDER_WORKBENCH'
s.display.shading.light, s.display.shading.studio_light = 'STUDIO', 'rim.sl'
s.display.shading.show_cavity = True
for name, turn in (('front', 0), ('quarter', -40), ('side', -90)):
    a = math.radians(turn)
    cam.location = Vector(c) + Vector((math.sin(a) * 3, -math.cos(a) * 3, 0))
    cam.rotation_euler = (math.pi / 2, 0, a)
    s.render.filepath = f'{args[1]}-{name}.png'
    bpy.ops.render.render(write_still=True)
