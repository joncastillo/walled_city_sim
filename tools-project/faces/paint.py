# Put the skin picture on a fitted head and draw it from several sides:
#   blender -b head.blend -P paint.py -- template-folder skin.png out-prefix [angle ...] [--shade]
# --shade adds a soft lamp so the ears and bones show, for pictures an image model will repaint.
# skin-body.png beside the picture, when bake.py wrote one, replaces the body's skin picture.
# skin.json beside the picture (from bake.py) says which faces it covers. Angles are degrees around the head
# (0 front, 90 the head's left side). Writes out-prefix.blend and out-prefix-<angle>.png.
import bpy, json, math, os, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
folder, skin, prefix = args[:3]
angles = [float(a) for a in args[3:] if not a.startswith('--')]
window = json.load(open(os.path.splitext(skin)[0] + '.json'))
look = json.load(open(os.path.join(folder, 'view.json')))
base = bpy.data.objects['Human']
for child in list(base.children):
    # Brows and lashes come from the photo in the skin picture; the stock hair cards look like a doll's.
    if 'eyebrow' in child.name or 'eyelash' in child.name:
        bpy.data.objects.remove(child)

# The head's own material: the skin picture, stretched from its window of the body layout.
mat = bpy.data.materials.new('head-skin')
mat.use_nodes = True
nodes, links = mat.node_tree.nodes, mat.node_tree.links
shader = nodes['Principled BSDF']
picture = nodes.new('ShaderNodeTexImage')
picture.image = bpy.data.images.load(skin)
picture.extension = 'EXTEND'
place = nodes.new('ShaderNodeMapping')
du, dv = window['u1'] - window['u0'], window['v1'] - window['v0']
place.inputs['Scale'].default_value = (1 / du, 1 / dv, 1)
place.inputs['Location'].default_value = (-window['u0'] / du, -window['v0'] / dv, 0)
coords = nodes.new('ShaderNodeTexCoord')
links.new(coords.outputs['UV'], place.inputs['Vector'])
links.new(place.outputs['Vector'], picture.inputs['Vector'])
links.new(picture.outputs['Color'], shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value = .55
shader.inputs['Subsurface Weight'].default_value = .12
shader.inputs['Subsurface Radius'].default_value = (.9, .35, .2)
shader.inputs['Subsurface Scale'].default_value = .004
# Fine relief from bake.py, as bumps on the skin.
relief = os.path.splitext(skin)[0] + '-relief.png'
if os.path.exists(relief) and '--relief' in sys.argv:
    high = nodes.new('ShaderNodeTexImage')
    high.image = bpy.data.images.load(relief)
    high.image.colorspace_settings.name = 'Non-Color'
    high.extension = 'EXTEND'
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = .006
    bump.inputs['Strength'].default_value = 1
    links.new(place.outputs['Vector'], high.inputs['Vector'])
    links.new(high.outputs['Color'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], shader.inputs['Normal'])
# Wet, shiny eyes.
for child in base.children:
    if 'high-poly' in child.name:
        for slot in child.material_slots:
            gloss = slot.material.node_tree.nodes.get('Principled BSDF')
            if gloss:
                gloss.inputs['Roughness'].default_value = .06
                gloss.inputs['Coat Weight'].default_value = 1
                gloss.inputs['Coat Roughness'].default_value = .02
base.data.materials.append(mat)
slot = len(base.data.materials) - 1
for index in window['faces']:
    base.data.polygons[index].material_index = slot
for p in base.data.polygons:
    p.use_smooth = True
# The stock iris is a bright red-brown. Darken the coloured part and leave the white of the eye.
import numpy as np
for image in bpy.data.images:
    if 'brown_eye' in image.name:
        px = np.array(image.pixels[:], np.float32).reshape(-1, 4)
        coloured = (px[:, :3].max(1) - px[:, :3].min(1)) > .12
        px[coloured, :3] *= (.6, .48, .4)
        image.pixels[:] = px.ravel()
        image.pack()
# The stock teeth are grey once they are in the shade of the mouth.
for image in bpy.data.images:
    if 'teeth' in image.name.lower():
        px = np.array(image.pixels[:], np.float32).reshape(-1, 4)
        pale = px[:, :3].min(1) > .35
        px[pale, :3] = np.clip(px[pale, :3] * 1.5, 0, 1)
        image.pixels[:] = px.ravel()
        image.pack()
toned = os.path.splitext(skin)[0] + '-body.png'
if os.path.exists(toned):
    for node in base.data.materials[0].node_tree.nodes:
        if node.type == 'TEX_IMAGE' and node.image and 'diffuse' in node.image.name:
            node.image = bpy.data.images.load(toned)
bpy.ops.wm.save_as_mainfile(filepath=prefix + '.blend')

# Even light from all round, so the drawings carry skin colour and little shading.
s = bpy.context.scene
world = s.world or bpy.data.worlds.new('world')
s.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1
s.render.film_transparent = False
s.view_settings.view_transform = 'Standard'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
s.collection.objects.link(cam)
cam.data.type, cam.data.ortho_scale = 'ORTHO', look['size']
s.camera, s.render.resolution_x, s.render.resolution_y = cam, look['pixels'], look['pixels']
s.render.engine = 'BLENDER_EEVEE'
centre = Vector((look['x'], 0, look['z']))
if '--shade' in args:
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = .65
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    s.collection.objects.link(sun)
    sun.data.energy, sun.data.angle = 1.6, math.radians(40)
    sun.parent = cam
    sun.rotation_euler = (math.radians(-30), math.radians(25), 0)
for angle in angles:
    a = math.radians(angle)
    cam.location = centre + Vector((math.sin(a) * 3, -math.cos(a) * 3, 0))
    cam.rotation_euler = (math.pi / 2, 0, a)
    s.render.filepath = f'{prefix}-{angle:g}.png'
    bpy.ops.render.render(write_still=True)
