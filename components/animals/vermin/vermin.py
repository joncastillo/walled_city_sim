"""Model a rat, a cockroach and a housefly. Run: blender -b -P vermin.py -- [preview.png]"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

bpy.ops.wm.read_factory_settings(use_empty=True)
fur = bpy.data.materials.new('Vermin')
fur.use_nodes = True
paint = fur.node_tree.nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'Color'
fur.node_tree.links.new(paint.outputs[0], fur.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
fur.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .75


def finish(obj, name, tint):
    """Color each corner from its place."""
    obj.name = name
    mesh = obj.data
    layer = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for v, c in zip(mesh.vertices, layer.data):
        c.color = (*tint(v.co, v.normal), 1)
    mesh.color_attributes.active_color = layer
    mesh.materials.clear()
    mesh.materials.append(fur)
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


def blob(parts, resolution):
    """Join soft ellipsoids: place, size and stretch. Forward is +Y."""
    data = bpy.data.metaballs.new('blob')
    data.resolution = resolution
    data.threshold = .3
    obj = bpy.data.objects.new('blob', data)
    bpy.context.collection.objects.link(obj)
    for at, size in parts:
        e = data.elements.new(type='ELLIPSOID')
        e.co, e.radius, e.stiffness = at, 1.35, 2
        e.size_x, e.size_y, e.size_z = size
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    made = bpy.context.object
    made.select_set(False)
    return made


def join(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    made = bpy.context.object
    made.select_set(False)
    return made


def ball(at, size, turn=(0, 0, 0), segments=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=max(5, segments // 2 + 1), location=at, rotation=turn)
    bpy.context.object.scale = size
    return bpy.context.object


def strand(points, radii, sides=6):
    curve = bpy.data.curves.new('strand', 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = '3D', 1, max(0, sides // 4), 2
    line = curve.splines.new('POLY')
    line.points.add(len(points) - 1)
    for p, at, r in zip(line.points, points, radii):
        p.co, p.radius = (*at, 1), r
    obj = bpy.data.objects.new('strand', curve)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    return bpy.context.object


# Rat, 0.2 m from nose to rump. Built ten times larger so soft shapes resolve well.
body = blob([((0, -.55, .5), (.42, .5, .42)), ((0, -.1, .47), (.38, .5, .36)), ((0, .35, .46), (.29, .38, .29)),
             ((0, .72, .47), (.2, .28, .2)), ((0, .98, .42), (.11, .2, .11))], .075)
body.scale = (.1,) * 3
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.transform_apply(scale=True)


def coat(p, n):
    """Brown above, grey below, with clumped wet fur."""
    grain = noise.noise(p * 160) * .5 + noise.noise(Vector((p.x * 420, p.y * 110, p.z * 420))) * .6
    back = min(1, max(0, (p.z - .03) / .035))
    tone = .7 + grain * .55
    return tuple(max(.004, (a * back + b * (1 - back)) * tone) for a, b in zip((.052, .036, .023), (.12, .1, .082)))


finish(body, 'rat-body', coat)
pink = lambda p, n: (.23, .115, .09)
black = lambda p, n: (.004, .004, .004)
bits = [finish(ball((s * .0155, .064, .0655), (.0105, .0028, .012), (-.35, 0, s * -.5)), 'ear', pink) for s in (-1, 1)]
bits += [finish(ball((s * .0125, .083, .054), (.0027,) * 3), 'eye', black) for s in (-1, 1)]
bits.append(finish(ball((0, .1135, .0425), (.003, .003, .0026)), 'nose', pink))
for s in (-1, 1):
    for k in range(3):
        bits.append(finish(strand([(s * .005, .106, .042), (s * .018, .104 - k * .004, .043 + k * .004), (s * .032, .095 - k * .007, .041 + k * .007)],
                                  (.0003, .00025, .0001), 3), 'whisker', lambda p, n: (.2, .19, .17)))
finish_body = join([body] + bits)
finish_body.name = 'rat-body'
tail = strand([(0, -i * .0175, -.018 * min(1, i / 4) + .0008 * i) for i in range(11)], [.0046 * (1 - i / 11) + .0007 for i in range(11)], 8)
finish(tail, 'rat-tail', lambda p, n: (.19 + .03 * math.sin(p.y * 1900), .105, .088))
for name, thick, foot in (('rat-fore', .0062, .011), ('rat-hind', .0095, .019)):
    leg = join([finish(strand([(0, 0, 0), (0, -.005, -.013), (0, .001, -.027)], (thick, thick * .75, .0032), 8), 'leg', coat),
                finish(ball((0, foot * .5, -.0285), (.0036, foot * .62, .0022)), 'foot', pink)])
    leg.name = name

# Cockroach, 35 mm of body.
shell = lambda p, n: tuple(c * (.75 + .5 * max(0, n.z)) for c in ((.075, .022, .008) if p.y < .0095 else (.12, .05, .018)))
bits = [finish(ball((0, -.002, .0045), (.0064, .0155, .0028), segments=14), 'wings', shell),
        finish(ball((0, .0115, .0046), (.0058, .0048, .0026)), 'shield', shell), finish(ball((0, .0165, .0036), (.0028, .0024, .002)), 'head', black)]
for s in (-1, 1):
    bits.append(finish(strand([(s * .001, .018, .004), (s * .008, .029, .007), (s * .018, .038, .003)], (.0003, .0002, .0001), 3), 'feeler', shell))
    for y, forward in ((.008, .009), (.001, -.004), (-.005, -.014)):
        bits.append(finish(strand([(s * .004, y, .004), (s * .0105, y + forward * .4, .0058), (s * .0165, y + forward, .0003)], (.0009, .0007, .0003), 3), 'leg', shell))
roach = join(bits)
roach.name = 'roach'

# Housefly, slightly oversized so that it reads on screen.
bits = [finish(ball((0, 0, 0), (.0019, .0026, .0019), segments=8), 'thorax', lambda p, n: (.02, .022, .024)),
        finish(ball((0, -.0038, -.0003), (.002, .003, .0018), segments=8), 'abdomen', lambda p, n: (.03, .028, .022)),
        finish(ball((0, .003, 0), (.0017, .0012, .0014), segments=8), 'eyes', lambda p, n: (.1, .015, .01))]
for s in (-1, 1):
    bits.append(finish(ball((s * .0032, -.0035, .0014), (.0019, .0048, .0002), (0, s * .2, s * -.5), 8), 'wing', lambda p, n: (.2, .21, .22)))
fly = join(bits)
fly.name = 'fly'

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_animations=False)
print('VERMIN', {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if args:
    scene = bpy.context.scene
    tail.location = (0, -.082, .05)
    for source, x, y in (('rat-fore', .016, .035), ('rat-fore', -.016, .035), ('rat-hind', .022, -.05), ('rat-hind', -.022, -.05)):
        copy = bpy.data.objects[source].copy()
        copy.location = (x, y, .031)
        bpy.context.collection.objects.link(copy)
    bpy.data.objects['rat-fore'].hide_render = bpy.data.objects['rat-hind'].hide_render = True
    roach.location, fly.location = (.1, .06, 0), (.1, 0, .01)
    bpy.ops.mesh.primitive_plane_add(size=3)
    for at, power in (((.5, .5, .7), 9), ((-.6, .2, .4), 3)):
        bpy.ops.object.light_add(type='AREA', location=at)
        bpy.context.object.data.energy, bpy.context.object.data.size = power, .4
        bpy.context.object.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.camera_add(location=(.42, .22, .17))
    camera = bpy.context.object
    camera.rotation_euler = (Vector((.02, -.02, .03)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.lens, camera.data.clip_start, scene.camera = 60, .01, camera
    scene.render.engine, scene.cycles.samples = 'CYCLES', 40
    scene.render.resolution_x, scene.render.resolution_y = 1000, 620
    scene.render.filepath = str(Path(args[0]).resolve())
    bpy.ops.render.render(write_still=True)
