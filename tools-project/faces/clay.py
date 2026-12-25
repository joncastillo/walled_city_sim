# Plain front render of a photo head's shape, with no paint, for line_up.py.
#   blender -b -P clay.py -- head.blend new.json clay.png      (new.json comes from look.py)
# Also writes clay.png.json, the box of the mesh.
import bpy, json, sys
from mathutils import Vector
blend, view, out = sys.argv[-3:]
bpy.ops.wm.open_mainfile(filepath=blend)
scene=bpy.context.scene
o=next(o for o in scene.objects if o.type=='MESH')
m=bpy.data.materials.new('clay'); m.use_nodes=True
m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.55,.35,.25,1)
m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.6
o.data.materials.clear(); o.data.materials.append(m)
for x in list(scene.objects):
    if x.type in ('CAMERA','LIGHT'): bpy.data.objects.remove(x)
V=json.load(open(view))['new']
pts=[o.matrix_world@v.co for v in o.data.vertices]
json.dump({'lo':[min(p[i] for p in pts) for i in range(3)],'hi':[max(p[i] for p in pts) for i in range(3)]},open(out+'.json','w'))
cam=bpy.data.cameras.new('c'); cam.type, cam.ortho_scale='ORTHO', V['size']
c=bpy.data.objects.new('c',cam); scene.collection.objects.link(c); scene.camera=c
c.location=Vector(V['mid'])+Vector((0,-4,0)); c.rotation_euler=Vector((0,1,0)).to_track_quat('-Z','Y').to_euler()
sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); scene.collection.objects.link(sun)
sun.data.energy=2.5; sun.rotation_euler=Vector((.25,1,-.5)).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'; scene.cycles.device='CPU'; scene.cycles.samples=16
scene.render.resolution_x=scene.render.resolution_y=1000
scene.render.film_transparent=False
scene.render.filepath=out
bpy.ops.render.render(write_still=True)
