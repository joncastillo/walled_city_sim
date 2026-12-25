# Put a fitted shape on the template and keep its expressions:
#   blender -b template.blend -P apply.py -- fitted.npy out-prefix
# Writes out-prefix.blend and grey views out-prefix-front.png, -quarter.png and -side.png.
import bpy, math, sys
import numpy as np
from mathutils import Vector
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
fitted_path, prefix = sys.argv[sys.argv.index('--') + 1:][:2]
base = bpy.data.objects['Human']
mesh = base.data
fitted = np.load(fitted_path)

def coords(block):
    a = np.empty(len(mesh.vertices) * 3)
    block.data.foreach_get('co', a)
    return a.reshape(-1, 3)

# Keep each expression as its offset from the neutral face, then rebuild the keys on the new shape.
blocks = mesh.shape_keys.key_blocks
basis = coords(blocks['Basis'])
offsets = {b.name: coords(b) - basis for b in blocks[1:] if not b.name.startswith('$md')}
bpy.context.view_layer.objects.active = base
base.shape_key_clear()
mesh.vertices.foreach_set('co', fitted.ravel())
base.shape_key_add(name='Basis')
for name, offset in offsets.items():
    key = base.shape_key_add(name=name)
    key.data.foreach_set('co', (fitted + offset).ravel())
    key.value = 0
mesh.update()
for child in base.children:
    try:
        HumanService.refit(child)
    except Exception as error:
        print('REFIT FAILED', child.name, repr(error)[:200])
bpy.ops.wm.save_as_mainfile(filepath=prefix + '.blend')

# Grey views of the head.
s = bpy.context.scene
names = {g.index: g.name for g in base.vertex_groups}
joint = [v.index for v in mesh.vertices if any(names[g.group] == 'joint-head' for g in v.groups)]
c = fitted[joint].mean(0) + [0, 0, .02]
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
s.collection.objects.link(cam)
cam.data.type, cam.data.ortho_scale = 'ORTHO', .36
s.camera, s.render.resolution_x, s.render.resolution_y = cam, 768, 768
s.render.engine = 'BLENDER_WORKBENCH'
s.display.shading.light, s.display.shading.studio_light = 'STUDIO', 'rim.sl'
s.display.shading.color_type, s.display.shading.single_color = 'SINGLE', (.62, .6, .58)
s.display.shading.show_cavity = True
for name, turn in (('front', 0), ('quarter', -40), ('side', -90)):
    a = math.radians(turn)
    cam.location = Vector(c) + Vector((math.sin(a) * 3, -math.cos(a) * 3, 0))
    cam.rotation_euler = (math.pi / 2, 0, a)
    s.render.filepath = f'{prefix}-{name}.png'
    bpy.ops.render.render(write_still=True)
