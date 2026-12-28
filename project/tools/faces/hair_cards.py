# Lay thin strips of strands over the hair cap, so the hair has loose strands, a broken outline and wisps
# at its rim instead of one smooth moulded surface:
#   blender -b haired.blend -P hair_cards.py -- strips [seed]
# The cap (object Hair) stays underneath as the dark mass. The strips become the object HairCards, a child
# of the human. Each strip follows the cap back and down from where it starts and lifts a little at its tip.
import bpy, bmesh, random, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
args = sys.argv[sys.argv.index('--') + 1:]
strips, seed = int(args[0]), int(args[1]) if len(args) > 1 else 1
random.seed(seed)
hair, human = bpy.data.objects['Hair'], bpy.data.objects['Human']
old = bpy.data.objects.get('HairCards')
if old:
    bpy.data.objects.remove(old)
cap = bmesh.new()
cap.from_mesh(hair.data)
cap.transform(hair.matrix_world)
bmesh.ops.triangulate(cap, faces=cap.faces)
surface = BVHTree.FromBMesh(cap)
faces = list(cap.faces)
areas = [f.calc_area() for f in faces]
# The face looks along -y. Hair is combed back and down; over the forehead it is swept up and back instead
# of falling on the face, and on top it leans to one side, as with a side parting.
def comb(normal):
    if normal.y < -.3:
        return Vector((.3, .8, .5))
    return Vector((.45 * max(0, normal.z), .6, -.8))
pieces, step = 7, .009
points, quads, across_along = [], [], []
for strip in range(strips):
    face = random.choices(faces, areas)[0]
    a, b, c = (v.co for v in face.verts)
    r1, r2 = sorted((random.random(), random.random()))
    at, normal = a * r1 + b * (r2 - r1) + c * (1 - r2), face.normal.copy()
    lean = Vector((random.uniform(-.12, .12), 0, random.uniform(-.08, .08)))
    width, lift_tip, off_cap = random.uniform(.004, .008), random.uniform(.0005, .0025), 0
    row = []
    for piece in range(pieces + 1):
        along = comb(normal) + lean
        along = (along - normal * along.dot(normal)).normalized()
        if along.length < .5:
            break
        side = along.cross(normal).normalized()
        share = piece / pieces
        middle = at + normal * (.0008 + lift_tip * share * share)
        half = width * (1 - .4 * share) / 2
        row.append((middle - side * half, middle + side * half, share))
        ahead = at + along * step
        on_cap, cap_normal, _, gap = surface.find_nearest(ahead)
        if gap > .003:
            # Past the rim of the cap a strip may run on one more piece, as a wisp.
            off_cap += 1
            if off_cap > 1:
                break
            at = ahead
        else:
            at, normal = on_cap, cap_normal
    if len(row) < 3:
        continue
    first = len(points)
    for left, right, share in row:
        points += [left, right]
        across_along += [(strip, share), (strip + 1, share)]
    for k in range(len(row) - 1):
        quads.append((first + 2 * k, first + 2 * k + 1, first + 2 * k + 3, first + 2 * k + 2))
mesh = bpy.data.meshes.new('HairCards')
mesh.from_pydata([tuple(p) for p in points], [], quads)
layout = mesh.uv_layers.new(name='strand')
for loop in mesh.loops:
    layout.data[loop.index].uv = across_along[loop.vertex_index]
cards = bpy.data.objects.new('HairCards', mesh)
bpy.context.scene.collection.objects.link(cards)
cards.parent = human
cards.matrix_parent_inverse = human.matrix_world.inverted()
for polygon in mesh.polygons:
    polygon.use_smooth = True

# Each strip is drawn as many fine strands: stripes along its length, thinner toward the tip and the sides.
tone = (.02, .017, .015)
for image in bpy.data.images:
    if image.name.startswith('hair-colour') and image.size[0]:
        import numpy as np
        px = np.array(image.pixels[:], np.float32).reshape(-1, 4)
        tone = tuple(float(v) ** 2.2 for v in np.median(px[px[:, :3].sum(1) > 0, :3], 0))
mat = bpy.data.materials.new('hair-strands')
mat.use_nodes = True
nodes, links = mat.node_tree.nodes, mat.node_tree.links
shader = nodes['Principled BSDF']
def maths(operation, a, b=None):
    node = nodes.new('ShaderNodeMath')
    node.operation = operation
    for slot, value in ((0, a), (1, b)):
        if value is None:
            continue
        if isinstance(value, (int, float)):
            node.inputs[slot].default_value = value
        else:
            links.new(value, node.inputs[slot])
    return node.outputs[0]
where = nodes.new('ShaderNodeUVMap')
where.uv_map = 'strand'
split = nodes.new('ShaderNodeSeparateXYZ')
links.new(where.outputs['UV'], split.inputs[0])
across, along = split.outputs['X'], split.outputs['Y']
stretched = nodes.new('ShaderNodeCombineXYZ')
links.new(maths('MULTIPLY', across, 70), stretched.inputs['X'])
links.new(maths('MULTIPLY', along, .6), stretched.inputs['Y'])
strands = nodes.new('ShaderNodeTexNoise')
strands.inputs['Scale'].default_value, strands.inputs['Detail'].default_value = 1, 2
links.new(stretched.outputs[0], strands.inputs['Vector'])
in_strip = maths('FRACT', across)
from_side = maths('SUBTRACT', 1, maths('POWER', maths('ABSOLUTE', maths('SUBTRACT', maths('MULTIPLY', in_strip, 2), 1)), 3))
from_tip = maths('SUBTRACT', 1, maths('POWER', along, 2.5))
from_root = maths('MINIMUM', maths('MULTIPLY', along, 6), 1)
cover = maths('MULTIPLY', maths('MULTIPLY', from_side, from_tip), from_root)
shown = nodes.new('ShaderNodeMapRange')
shown.inputs['From Min'].default_value, shown.inputs['From Max'].default_value = .5, .56
links.new(maths('MULTIPLY', cover, strands.outputs['Fac']), shown.inputs['Value'])
links.new(shown.outputs['Result'], shader.inputs['Alpha'])
shade = nodes.new('ShaderNodeMixRGB')
# Even black hair shows single lighter strands; without them it renders as one flat black mass.
peak = max(max(tone), 1e-4)
shade.inputs['Color1'].default_value = tuple(max(c, .012 * c / peak) for c in tone) + (1,)
shade.inputs['Color2'].default_value = tuple(max(c * 6, .2 * c / peak) for c in tone) + (1,)
links.new(strands.outputs['Fac'], shade.inputs['Fac'])
links.new(shade.outputs['Color'], shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value = .36
mesh.materials.append(mat)
# The cap below no longer needs to shine; the strands carry the sheen.
for slot in hair.material_slots:
    cap_shader = slot.material.node_tree.nodes.get('Principled BSDF')
    if cap_shader:
        cap_shader.inputs['Roughness'].default_value = .75
print('HAIR strips', len(quads) // pieces, 'faces', len(quads))
bpy.ops.wm.save_mainfile()
