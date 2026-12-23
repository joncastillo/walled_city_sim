"""Model a rat, a cockroach and a housefly. Run: blender -b -P vermin.py -- [preview.png]"""
import math
import random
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
# A hunched back over heavy haunches, a waist at the neck, then a long tapering snout.
body = blob([((0, -.52, .52), (.34, .4, .38)), ((.2, -.5, .34), (.16, .27, .26)), ((-.2, -.5, .34), (.16, .27, .26)),
             ((0, -.12, .5), (.33, .42, .34)), ((0, .24, .45), (.24, .3, .25)), ((.11, .28, .34), (.09, .14, .14)),
             ((-.11, .28, .34), (.09, .14, .14)), ((0, .55, .48), (.2, .22, .2)), ((0, .78, .48), (.18, .2, .17)),
             ((0, .97, .43), (.1, .17, .09)), ((0, 1.08, .42), (.06, .1, .06))], .06)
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


def pelt(source, count, seed):
    """Guard hairs lying back over the coat, so its outline is ragged and not a smooth balloon."""
    rng, verts, faces, tints = random.Random(seed), [], [], []
    mesh = source.data
    for v in rng.sample(list(mesh.vertices), min(count, len(mesh.vertices))):
        root, out = v.co.copy(), v.normal.copy()
        if root.y > .082:
            continue
        lie = (Vector((0, -1, 0)) + out * (.35 + rng.random() * .4)).normalized()
        side = lie.cross(out).normalized() * (.00032 + rng.random() * .00028)
        long = .0035 + rng.random() * .004 + .004 * max(0, out.z) * (rng.random() < .2)
        tip = root + lie * long
        base = len(verts)
        verts += [root - side - out * .0005, root + side - out * .0005, tip]
        faces.append((base, base + 1, base + 2))
        tone = coat(root, out)
        tints += [tone, tone, tuple(c * (1.05 + rng.random() * .5) for c in tone)]
    data = bpy.data.meshes.new('pelt')
    data.from_pydata(verts, [], faces)
    made = bpy.data.objects.new('pelt', data)
    bpy.context.collection.objects.link(made)
    layer = data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for c, tone in zip(layer.data, tints):
        c.color = (*tone, 1)
    data.color_attributes.active_color = layer
    data.materials.append(fur)
    return made


pink = lambda p, n: (.23, .115, .09)
black = lambda p, n: (.004, .004, .004)
# Thin round ears: a furred back with a bare cupped front.
bits = [finish(ball((s * .0152, .0615, .0665), (.0098, .0016, .0112), (-.35, 0, s * -.55), 18), 'ear', lambda p, n: (.075, .047, .036))
        for s in (-1, 1)]
bits += [finish(ball((s * .0148, .0632, .0665), (.0076, .0012, .009), (-.35, 0, s * -.55), 18), 'inner', pink) for s in (-1, 1)]
bits += [finish(ball((s * .0142, .0845, .0545), (.0033,) * 3, segments=16), 'eye', black) for s in (-1, 1)]
# A wet catch of light on each bead.
bits += [finish(ball((s * .0171, .0856, .0562), (.0007,) * 3, segments=8), 'glint', lambda p, n: (.55, .6, .65)) for s in (-1, 1)]
bits.append(finish(ball((0, .1135, .0425), (.003, .003, .0026)), 'nose', pink))
for s in (-1, 1):
    for k in range(5):
        bits.append(finish(strand([(s * .005, .106 - k * .001, .042), (s * .019, .105 - k * .004, .036 + k * .0045), (s * .034, .094 - k * .007, .028 + k * .0075)],
                                  (.00022, .00017, .00006), 3), 'whisker', lambda p, n: (.2, .19, .17)))
finish_body = join([body, pelt(body, 3200, 5)] + bits)
finish_body.name = 'rat-body'
tail = strand([(0, -i * .0175, -.018 * min(1, i / 4) + .0008 * i) for i in range(11)], [.0058 * (1 - i / 11) ** 1.2 + .0008 for i in range(11)], 8)
finish(tail, 'rat-tail', lambda p, n: tuple(c * (.72 + .28 * (math.sin(p.y * 1500) > -.3)) for c in (.2, .11, .09)))
for name, thick, foot in (('rat-fore', .0068, .011), ('rat-hind', .0118, .019)):
    leg = join([finish(strand([(0, 0, 0), (0, -.005, -.013), (0, .001, -.027)], (thick, thick * .75, .0032), 8), 'leg', coat),
                finish(ball((0, foot * .5, -.0285), (.0036, foot * .62, .0022)), 'foot', pink)] +
               [finish(strand([(k * .0016, foot * .8, -.029), (k * .0034, foot * 1.12 + .002 - abs(k) * .0016, -.0302)],
                              (.00095, .00035), 3), 'toe', pink) for k in (-1.5, -.5, .5, 1.5)])
    leg.name = name

# Cockroach, 35 mm of body: a long flat oval under folded wings, a broad shield with a pale rim, thin jointed
# spiny legs tucked close, and feelers longer than the body.
def shell(p, n):
    lit = .7 + .55 * max(0, n.z)
    seam = .45 if abs(p.x) < .00045 and p.y < .006 else 1
    vein = 1 + .35 * math.sin(abs(p.x) * 5200 - p.y * 900) * (p.y < .006)
    return tuple(c * lit * seam * vein for c in (.052, .016, .006))


def shield(p, n):
    out = math.hypot(p.x / .0058, (p.y - .0112) / .0046)
    return (.17, .085, .025) if out > .72 else tuple(c * (.7 + .5 * max(0, n.z)) for c in (.035, .011, .005))


limb = lambda p, n: (.045, .016, .007)
bits = [finish(ball((0, -.0045, .0042), (.0056, .0138, .0022), segments=28), 'wings', shell),
        finish(ball((0, -.009, .0036), (.0048, .0108, .0019), segments=20), 'belly', limb),
        finish(ball((0, .0112, .0045), (.0058, .0046, .002), segments=24), 'shield', shield),
        finish(ball((0, .0164, .0034), (.0025, .0022, .0018)), 'head', black)]
for s in (-1, 1):
    bits.append(finish(ball((s * .0022, .0167, .0041), (.0008, .0009, .0007), segments=8), 'eye', black))
    bits.append(finish(strand([(s * .001, .018, .004), (s * .005, .027, .0072), (s * .011, .034, .0076), (s * .019, .037, .0055),
                               (s * .027, .036, .0028)], (.00022, .00018, .00015, .0001, .00006), 3), 'feeler', limb))
    bits.append(finish(strand([(s * .0022, -.0162, .0035), (s * .0045, -.022, .0022)], (.0005, .00012), 3), 'cercus', limb))
    for y, knee, foot in ((.0085, (.0098, .0115), (.0112, .0185)), (.001, (.0115, -.001), (.0158, -.0062)),
                          (-.005, (.0105, -.0125), (.0138, -.0235))):
        joints = [(s * .0035, y, .0036), (s * knee[0], knee[1], .0052), (s * (knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2, .0014),
                  (s * foot[0], foot[1], .0003)]
        bits.append(finish(strand(joints, (.00075, .0005, .00028, .00012), 4), 'leg', limb))
        for t in (.3, .55, .8):
            at = Vector(joints[1]).lerp(Vector(joints[2]), t)
            bits.append(finish(strand([tuple(at), (at.x + s * .0012, at.y - .0007, at.z + .0002)], (.00014, .00004), 3), 'spine', limb))
roach = join(bits)
roach.name = 'roach'

# Housefly, slightly oversized so that it reads on screen. The wing membranes are a mesh of their own, so
# the game can draw them clear; their veins stay with the body.
def thorax_tint(p, n):
    stripe = n.z > .35 and math.sin(p.x * 5200) > .2
    return (.003, .003, .003) if stripe else (.02, .019, .017)


def abdomen_tint(p, n):
    patch = noise.noise(p * 1500)
    band = math.sin(p.y * 3600) > .72
    return (.003, .003, .002) if band else (.018 + .03 * max(0, patch), .015 + .02 * max(0, patch), .008)


dark = lambda p, n: (.008, .007, .006)
bits = [finish(ball((0, 0, 0), (.0018, .0024, .0017), segments=14), 'thorax', thorax_tint),
        finish(ball((0, -.0041, -.0003), (.0021, .0029, .0017), (.12, 0, 0), 14), 'abdomen', abdomen_tint),
        finish(ball((0, .003, -.0001), (.0012, .0009, .001), segments=10), 'head', dark)]
membranes = []
for s in (-1, 1):
    bits.append(finish(ball((s * .0011, .0033, .0002), (.00095, .001, .0011), segments=12), 'eye', lambda p, n: (.07, .008, .004)))
    bits.append(finish(strand([(s * .0004, .0041, .0005), (s * .0009, .005, .0009), (s * .0016, .0053, .0006)], (.00018, .00014, .00005), 4), 'feeler', dark))
    for y, knee, foot in ((.0014, .0028, .0052), (.0001, .0001, -.0006), (-.0012, -.0036, -.0068)):
        bits.append(finish(strand([(s * .001, y, -.001), (s * .0036, knee, -.0004), (s * .0047, (knee + foot) / 2, -.0028), (s * .0058, foot, -.003)],
                                  (.00032, .00026, .00018, .0001), 4), 'leg', dark))
    # Swept back over the abdomen: a rounded blade from the shoulder, a little raised.
    rim = [(0, 0), (.12, .00095), (.35, .0018), (.62, .0022), (.86, .0017), (1, .0004), (.9, -.0009), (.62, -.0012), (.3, -.0008)]
    root, along, across = Vector((s * .0012, .0004, .0017)), Vector((s * .0046, -.0072, .0012)), Vector((s * .84, .54, 0))
    points = [root + along * t + across * w for t, w in rim]
    mesh = bpy.data.meshes.new('blade')
    mesh.from_pydata(points, [], [list(range(len(points)))])
    blade = bpy.data.objects.new('blade', mesh)
    bpy.context.collection.objects.link(blade)
    membranes.append(finish(blade, 'blade', lambda p, n: (.32, .33, .36)))
    for line in (points + [points[0]], [root, points[3]], [root, points[5]], [root, points[6]]):
        bits.append(finish(strand([tuple(v) for v in line], [.00007] * len(line), 3), 'vein', dark))
# Bristles on the back and belly, and the two knobbed balancers behind the wings.
rng = random.Random(9)
for centre, size, count in (((0, 0, 0), (.0018, .0024, .0017), 70), ((0, -.0041, -.0003), (.0021, .0029, .0017), 80)):
    for _ in range(count):
        u, v = rng.uniform(-1.4, 1.4), rng.uniform(-1, 1)
        n = Vector((math.sin(u) * math.cos(v), math.sin(v), math.cos(u) * math.cos(v)))
        root = Vector(centre) + Vector((n.x * size[0], n.y * size[1], n.z * size[2]))
        tip = root + (n * .6 + Vector((0, -.8, 0))).normalized() * rng.uniform(.0006, .0012)
        bits.append(finish(strand([tuple(root), tuple(tip)], (.00006, .00002), 2), 'bristle', dark))
for s in (-1, 1):
    bits.append(finish(strand([(s * .0015, -.0014, .0006), (s * .0027, -.0023, .001)], (.00008, .00008), 3), 'stalk', dark))
    bits.append(finish(ball((s * .0028, -.0024, .001), (.0003,) * 3, segments=6), 'halter', lambda p, n: (.3, .24, .1)))
bits.append(finish(strand([(0, .0036, -.0007), (0, .0044, -.0022)], (.00035, .00025), 4), 'proboscis', dark))
fly = join(bits)
fly.name = 'fly'
wings = join(membranes)
wings.name = 'fly-wing'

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
    wings.location = fly.location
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
