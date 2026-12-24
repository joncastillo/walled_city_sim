# Builds trade-props-drafts.glb from image-to-3D drafts: thinned, sized in metres, coloured by vertex.
# blender -b --python tools-project/blender/trade-props-drafts.py -- <draft folder> <out.glb>
import bpy, bmesh, sys, math
from mathutils import Matrix, noise

art, out = sys.argv[sys.argv.index('--') + 1:]

def linear(hexed):
    c = [int(hexed[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]

def mix(a, b, t):
    t = max(0, min(1, t))
    return [x + (y - x) * t for x, y in zip(a, b)]

rust, dirt = linear('6a3414'), linear('3a2c1c')

def rusty(base, p, n, t, amount=.5):
    patch = noise.fractal(p * 14, 1, 2, 4)
    colour = mix(base, rust, (patch - amount) * 4)
    colour = mix(colour, dirt, (.12 - t) * 5)
    return [v * (.9 + .2 * noise.noise(p * 90)) for v in colour]

def gas(p, n, t, r):
    base = linear('465a66') if t < .84 else linear('4a4640')
    return rusty(base, p, n, t, .45)

def bowl(p, n, t, r):
    # Plate and blue rim outside, filled skins in the middle.
    if r > .84 or t < .38:
        return linear('34527a') if t > .52 and r > .9 and r < .96 else rusty(linear('cfccc0'), p, n, t, .8)
    colour = mix(linear('cdb482'), linear('e6d8b4'), noise.noise(p * 40) + .5)
    return mix(linear('8a7048'), colour, (t - .35) * 2.4)

def crate(p, n, t, r):
    return mix(rusty(linear('35503a'), p, n, t, .7), linear('8a8462'), (t - .9) * 8)

def enamel(p, n, t, r):
    colour = rusty(linear('cbc7b2'), p, n, t, .42)
    return mix(colour, linear('2b3244'), (t - .93) * 30)

# name, draft, long side in metres, height in metres, triangles, turn, paint
jobs = [
    ('gasbottle', 'b1-6f-gasbottle', None, .66, 2400, 0, gas),
    ('dumplingbowl', 'b1-6f-dumplingtable', .25, None, 6000, 0, bowl),
    ('cratebasket', 'b1-6f-buncrates', .42, None, 9000, 0, crate),
    ('washbasin', 'b1-5f-sink', .36, None, 1600, 90, enamel),
    ('doughtray', 'b1-6f-kneading', .48, None, 1600, 90, enamel),
]

bpy.ops.wm.read_factory_settings(use_empty=True)
material = bpy.data.materials.new('drafts')
material.use_nodes = True
shader = material.node_tree.nodes['Principled BSDF']
shader.inputs['Roughness'].default_value = .55
attribute = material.node_tree.nodes.new('ShaderNodeVertexColor')
attribute.layer_name = 'Color'
material.node_tree.links.new(attribute.outputs['Color'], shader.inputs['Base Color'])

for name, draft, long, high, triangles, turn, paint in jobs:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{art}/{draft}/s1/mesh_lite.glb')
    made = [o for o in bpy.data.objects if o not in before]
    mesh = next(o for o in made if o.type == 'MESH')
    data = mesh.data.copy()
    data.transform(mesh.matrix_world)
    for o in made:
        bpy.data.objects.remove(o)
    data.transform(Matrix.Rotation(math.radians(turn), 4, 'Z'))
    low = [min(v.co[i] for v in data.vertices) for i in range(3)]
    top = [max(v.co[i] for v in data.vertices) for i in range(3)]
    scale = high / (top[2] - low[2]) if high else long / max(top[0] - low[0], top[1] - low[1])
    data.transform(Matrix.Translation((-(low[0] + top[0]) / 2, -(low[1] + top[1]) / 2, -low[2])))
    data.transform(Matrix.Scale(scale, 4))
    # The draft's corners are split: join them, or nothing can collapse.
    welded = bmesh.new()
    welded.from_mesh(data)
    bmesh.ops.remove_doubles(welded, verts=welded.verts, dist=.006)
    data = bpy.data.meshes.new(name)
    welded.to_mesh(data)
    welded.free()
    for face in data.polygons:
        face.use_smooth = True
    thing = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(thing)
    bpy.context.view_layer.objects.active = thing
    modifier = thing.modifiers.new('thin', 'DECIMATE')
    modifier.ratio = min(1, triangles / len(data.polygons))
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    # Thin walls stop a single pass short: go again until it is close.
    for _ in range(4):
        if len(thing.data.polygons) <= triangles * 1.3:
            break
        planar = thing.modifiers.new('flat', 'DECIMATE')
        planar.decimate_type = 'DISSOLVE'
        planar.angle_limit = math.radians(8)
        bpy.ops.object.modifier_apply(modifier=planar.name)
        again = thing.modifiers.new('thin', 'DECIMATE')
        again.ratio = min(1, triangles / max(1, len(thing.data.polygons)))
        bpy.ops.object.modifier_apply(modifier=again.name)
    data = thing.data
    print('THIN', name, len(data.polygons), len(data.vertices))
    data.set_sharp_from_angle(angle=math.radians(40))
    data.materials.clear()
    data.materials.append(material)
    for name_ in [a.name for a in data.color_attributes]:
        data.color_attributes.remove(data.color_attributes[name_])
    colours = data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
    height = max(v.co.z for v in data.vertices)
    radius = max(math.hypot(v.co.x, v.co.y) for v in data.vertices)
    for v, c in zip(data.vertices, colours.data):
        c.color = [*paint(v.co, v.normal, v.co.z / height, math.hypot(v.co.x, v.co.y) / radius), 1]

bpy.ops.export_scene.gltf(filepath=out, export_vertex_color='ACTIVE', export_texcoords=False, export_draco_mesh_compression_enable=False)
