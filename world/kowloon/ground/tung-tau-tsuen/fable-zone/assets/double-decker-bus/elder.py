# The elder among the bus passengers was baked with his head thrown back, looking at the ceiling. His head is
# turned forward about the neck so that he looks ahead and a little down, as a man dozing on a bus does.
# Run: blender -b -P elder.py -- <in.glb> <out.glb> <degrees>
import bpy, sys, math
from mathutils import Matrix, Vector
src, dst, deg = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o = bpy.data.objects['elder-skin']
zs = sorted(v.co.z for v in o.data.vertices)
print('ELDER z range', zs[0], zs[-1], 'frame', o.matrix_world.to_euler()[:], o.location[:])
top = max((o.matrix_world @ v.co).z for v in o.data.vertices)
neck = top - .235
head = [v for v in o.data.vertices if (o.matrix_world @ v.co).z > neck - .02]
cx = sum((o.matrix_world @ v.co).x for v in head) / len(head)
pivot = Vector((cx + .02, 0, neck))
inv = o.matrix_world.inverted()
for v in head:
    w = o.matrix_world @ v.co
    k = min(1, max(0, (w.z - (neck - .02)) / .05))
    r = Matrix.Rotation(math.radians(float(deg)) * k, 4, 'Y')
    v.co = inv @ (pivot + r @ (w - pivot))
for ob in bpy.data.objects: ob.select_set(ob.type == 'MESH')
bpy.ops.export_scene.gltf(filepath=dst, use_selection=True, export_materials='NONE', export_yup=True)
