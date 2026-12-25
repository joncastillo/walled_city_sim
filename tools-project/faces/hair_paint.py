# Paint the hair part from pictures of it.
#   blender -b haired.blend -P hair_paint.py -- guide template-folder out-prefix turn [turn ...]
#       draws the head with its hair from each side, for an image model to repaint with real strands
#   blender -b haired.blend -P hair_paint.py -- bake template-folder out.png size turn:picture [...]
#       lays the repainted pictures back onto the hair and saves its picture; the file is saved with it on
# turn is degrees around the head (0 front, 90 the head's left side, 180 back) or the word top.
import bpy
import numpy as np, json, math, os, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
mode, folder = args[0], args[1]
look = json.load(open(os.path.join(folder, 'view.json')))
centre = Vector((look['x'], 0, look['z']))
size = look['size']
s = bpy.context.scene
hair = bpy.data.objects['Hair']


def frame(turn):
    """Right, up and toward-the-camera directions of one view."""
    if turn == 'top':
        return Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    a = math.radians(float(turn))
    return Vector((math.cos(a), math.sin(a), 0)), Vector((0, 0, 1)), Vector((math.sin(a), -math.cos(a), 0))


if mode == 'guide':
    prefix = args[2]
    world = s.world or bpy.data.worlds.new('world')
    s.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = .65
    s.view_settings.view_transform = 'Standard'
    cam = bpy.data.objects.new('guide-cam', bpy.data.cameras.new('guide-cam'))
    s.collection.objects.link(cam)
    cam.data.type, cam.data.ortho_scale = 'ORTHO', size
    s.camera, s.render.resolution_x, s.render.resolution_y = cam, look['pixels'], look['pixels']
    s.render.engine = 'BLENDER_EEVEE'
    sun = bpy.data.objects.new('guide-sun', bpy.data.lights.new('guide-sun', 'SUN'))
    s.collection.objects.link(sun)
    sun.data.energy, sun.data.angle = 1.6, math.radians(40)
    sun.parent = cam
    sun.rotation_euler = (math.radians(-30), math.radians(25), 0)
    for turn in args[3:]:
        right, up, toward = frame(turn)
        cam.location = centre + toward * 3
        cam.rotation_euler = (-toward).to_track_quat('-Z', 'Y').to_euler() if turn == 'top' else (math.pi / 2, 0, math.radians(float(turn)))
        s.render.filepath = f'{prefix}-{turn}.png'
        bpy.ops.render.render(write_still=True)
else:
    out, pixels = args[2], int(args[3])
    # --tone r,g,b is the hair's own colour. A picture never sits on the hair exactly, so only the parts of it
    # near that colour are used; skin and backdrop that land on the hair are left out.
    tone = (.03, .03, .03)
    if '--tone' in args:
        tone = tuple(float(v) for v in args.pop(args.index('--tone') + 1).split(','))
        args.remove('--tone')
    views = [a.split(':', 1) for a in args[4:]]
    mat = hair.data.materials[0]
    tree = mat.node_tree
    nodes, links = tree.nodes, tree.links
    place = nodes.new('ShaderNodeNewGeometry')
    off = nodes.new('ShaderNodeVectorMath')
    off.operation = 'SUBTRACT'
    links.new(place.outputs['Position'], off.inputs[0])
    off.inputs[1].default_value = centre
    total = share = None
    for turn, path in views:
        right, up, toward = frame(turn)
        axes = []
        for direction in (right, up):
            dot = nodes.new('ShaderNodeVectorMath')
            dot.operation = 'DOT_PRODUCT'
            links.new(off.outputs['Vector'], dot.inputs[0])
            dot.inputs[1].default_value = direction
            fit = nodes.new('ShaderNodeMath')
            fit.operation = 'MULTIPLY_ADD'
            links.new(dot.outputs['Value'], fit.inputs[0])
            fit.inputs[1].default_value, fit.inputs[2].default_value = 1 / size, .5
            axes.append(fit)
        spot = nodes.new('ShaderNodeCombineXYZ')
        links.new(axes[0].outputs[0], spot.inputs['X'])
        links.new(axes[1].outputs[0], spot.inputs['Y'])
        picture = nodes.new('ShaderNodeTexImage')
        picture.image = bpy.data.images.load(path)
        picture.extension = 'EXTEND'
        links.new(spot.outputs['Vector'], picture.inputs['Vector'])
        # A view paints the hair that faces it; the more squarely, the more it counts.
        facing = nodes.new('ShaderNodeVectorMath')
        facing.operation = 'DOT_PRODUCT'
        links.new(place.outputs['Normal'], facing.inputs[0])
        facing.inputs[1].default_value = toward
        weight = nodes.new('ShaderNodeMath')
        weight.operation = 'POWER'
        weight.use_clamp = True
        links.new(facing.outputs['Value'], weight.inputs[0])
        weight.inputs[1].default_value = 3
        apart = nodes.new('ShaderNodeVectorMath')
        apart.operation = 'DISTANCE'
        links.new(picture.outputs['Color'], apart.inputs[0])
        apart.inputs[1].default_value = tone
        is_hair = nodes.new('ShaderNodeMapRange')
        is_hair.inputs['From Min'].default_value, is_hair.inputs['From Max'].default_value = .18, .34
        is_hair.inputs['To Min'].default_value, is_hair.inputs['To Max'].default_value = 1, 0
        links.new(apart.outputs['Value'], is_hair.inputs['Value'])
        floor = nodes.new('ShaderNodeMath')
        floor.operation = 'MULTIPLY'
        links.new(weight.outputs[0], floor.inputs[0])
        links.new(is_hair.outputs['Result'], floor.inputs[1])
        part = nodes.new('ShaderNodeVectorMath')
        part.operation = 'SCALE'
        links.new(picture.outputs['Color'], part.inputs[0])
        links.new(floor.outputs[0], part.inputs['Scale'])
        if total is None:
            total, share = part.outputs['Vector'], floor.outputs[0]
        else:
            add = nodes.new('ShaderNodeVectorMath')
            links.new(total, add.inputs[0])
            links.new(part.outputs['Vector'], add.inputs[1])
            more = nodes.new('ShaderNodeMath')
            links.new(share, more.inputs[0])
            links.new(floor.outputs[0], more.inputs[1])
            total, share = add.outputs['Vector'], more.outputs[0]
    # Hair no picture covers takes the plain hair colour.
    add = nodes.new('ShaderNodeVectorMath')
    links.new(total, add.inputs[0])
    add.inputs[1].default_value = tuple(c * .03 for c in tone)
    more = nodes.new('ShaderNodeMath')
    links.new(share, more.inputs[0])
    more.inputs[1].default_value = .03
    total, share = add.outputs['Vector'], more.outputs[0]
    one_over = nodes.new('ShaderNodeMath')
    one_over.operation = 'DIVIDE'
    one_over.inputs[0].default_value = 1
    links.new(share, one_over.inputs[1])
    mean = nodes.new('ShaderNodeVectorMath')
    mean.operation = 'SCALE'
    links.new(total, mean.inputs[0])
    links.new(one_over.outputs[0], mean.inputs['Scale'])
    glow = nodes.new('ShaderNodeEmission')
    links.new(mean.outputs['Vector'], glow.inputs['Color'])
    surface = nodes['Material Output'].inputs['Surface']
    links.new(glow.outputs['Emission'], surface)
    target = nodes.new('ShaderNodeTexImage')
    target.image = bpy.data.images.new('hair-colour', pixels, pixels)
    nodes.active = target
    s.render.engine = 'CYCLES'
    s.cycles.samples = 4
    s.cycles.bake_type = 'EMIT'
    s.render.bake.margin = 8
    for o in bpy.data.objects:
        o.select_set(False)
    hair.select_set(True)
    bpy.context.view_layer.objects.active = hair
    bpy.ops.object.bake(type='EMIT')
    # Only the strands are kept from the painted views: how light or dark each spot is. The colour is the
    # one hair tone, so stray skin, backdrop and joins between views cannot show.
    px = np.array(target.image.pixels[:], np.float32).reshape(-1, 4)
    light = px[:, :3].mean(1)
    low, mid, high = np.percentile(light, [3, 50, 85])
    strand = np.clip(light, low, high) / max(mid, 1e-4)
    px[:, :3] = np.clip(np.median(px[:, :3], 0)[None] * strand[:, None], 0, 1)
    target.image.pixels[:] = px.ravel()
    target.image.filepath_raw = out
    target.image.file_format = 'PNG'
    target.image.save()
    shader = nodes['Principled BSDF']
    links.new(target.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .5
    # The painted strands also stand up a little, so light catches them one by one instead of sliding
    # over the hair as over a helmet.
    relief = nodes.new('ShaderNodeBump')
    relief.inputs['Strength'].default_value, relief.inputs['Distance'].default_value = .8, .002
    links.new(target.outputs['Color'], relief.inputs['Height'])
    links.new(relief.outputs['Normal'], shader.inputs['Normal'])
    # Toward its rim the hair breaks up into fine strands and fades out, so the hairline is soft.
    rim = nodes.new('ShaderNodeAttribute')
    rim.attribute_name = 'edge'
    fine = nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 1400
    fine.inputs['Detail'].default_value = 1
    cover = nodes.new('ShaderNodeMath')
    cover.operation = 'ADD'
    links.new(rim.outputs['Fac'], cover.inputs[0])
    links.new(fine.outputs['Fac'], cover.inputs[1])
    cut = nodes.new('ShaderNodeMapRange')
    cut.inputs['From Min'].default_value, cut.inputs['From Max'].default_value = .62, .78
    links.new(cover.outputs[0], cut.inputs['Value'])
    links.new(cut.outputs['Result'], shader.inputs['Alpha'])
    links.new(shader.outputs['BSDF'], surface)
    bpy.ops.wm.save_mainfile()
    print('HAIR painted', out)
