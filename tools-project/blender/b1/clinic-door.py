# The clinic's door leaf after the door in the U10 surgery photo: a flush painted slab with a health poster, a name
# board, an iron pull, a latch and three hinges. The hinge is at the origin, the leaf runs along +z and shows +x.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/clinic-door.py     (B1_FLAT=1: flat maps only)
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import common

common.reset()
M = 'tools-project/blender/b1/maps/clinic-door-'
# The paint made in code beat the picture model's when compared blind; DOOR_FACE=face takes the latter.
face = common.material('doorFace', roughness=.5, image=M + os.environ.get('DOOR_FACE', 'face_code') + '.png')
poster = common.material('doorPoster', roughness=.7, image=M + 'poster.png')
plaque = common.material('doorPlaque', roughness=.45, image=M + 'plaque.png')
iron = common.material('doorIron', '#262320', roughness=.45, metalness=.7)
rust = common.material('doorRust', '#6a3d20', roughness=.85)
wood = common.material('doorEdge', '#7d715c', roughness=.6)
W, H, T = .81, 2.03, .04
random.seed(5)


def box(at, size, mat, bevel=.002):
    x, y, z = at
    a, b, c = size[0] / 2, size[1] / 2, size[2] / 2
    pts = [(x + i * a, y + j * b, z + k * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    # Both broad faces take the whole painted picture.
    # The thin edges take a narrow strip of it, lengthwise, so nothing smears.
    uvs = []
    for f in faces:
        span = [max(pts[i][a] for i in f) - min(pts[i][a] for i in f) for a in range(3)]
        thin = span.index(min(span))
        if thin == 0:
            uvs.append([((W - pts[i][2]) / W, (pts[i][1] - .012) / H) for i in f])
        elif thin == 2:
            uvs.append([(.3 + (pts[i][0] + T / 2) / W, (pts[i][1] - .012) / H) for i in f])
        else:
            uvs.append([((W - pts[i][2]) / W, .3 + (pts[i][0] + T / 2) / H) for i in f])
    o = common.mesh('box', pts, faces, uvs, mat, smooth=False)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width, m.segments = bevel, 2
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)


def sheet(name, z, y, width, height, mat, curl=0, lift=0):
    """A flat thing on the face, left edge (as seen) at the larger z; its lower corner may curl off."""
    n = 8
    verts = []
    for j in range(n + 1):
        for i in range(n + 1):
            s, t = i / n, j / n
            turn = curl * max(0, s + (1 - t) - 1.55) ** 2
            verts.append((T / 2 + .0016 + lift + turn, y + t * height, z - s * width))
    faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    uvs = [[((k % (n + 1)) / n, (k // (n + 1)) / n) for k in f] for f in faces]
    common.mesh(name, verts, faces, uvs, mat)


box((0, .012 + H / 2, W / 2), (T, H, W), face, .003)
sheet('poster', .755, 1.3, .46, .48, poster, .09)
# The name board is a raised plate with a dark rim and two screws, clear of the poster and the edge.
box((T / 2 + .003, 1.54, .165), (.006, .39, .15), common.material('doorRim', '#2a0f0c', roughness=.35), .002)
sheet('plaque', .228, 1.36, .126, .36, plaque, lift=.0048)
for y in (1.355, 1.725):
    box((T / 2 + .0075, y, .165), (.002, .01, .01), iron, .0008)
    box((T / 2 + .0018, y - .032 if y < 1.5 else 1.33, .165), (.0004, .03 if y < 1.5 else .05, .007), rust, 0)
for y in (1.31, 1.775):
    for z in (.23, .69):
        box((T / 2 + .0028, y, z), (.001, .011, .011), rust, 0)
def rod(a, b, radius, mat, sides=10):
    """A round bar from a to b."""
    from mathutils import Vector
    p, q = Vector(a), Vector(b)
    axis = (q - p).normalized()
    side = axis.orthogonal().normalized()
    other = axis.cross(side)
    verts = [tuple(end + (side * math.cos(k * math.tau / sides) + other * math.sin(k * math.tau / sides)) * radius) for end in (p, q) for k in range(sides)]
    faces = [(k, (k + 1) % sides, (k + 1) % sides + sides, k + sides) for k in range(sides)] + [tuple(range(sides))[::-1], tuple(range(sides, sides * 2))]
    o = common.mesh('rod', verts, faces, finish=mat)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()


# One small iron pull on a narrow backplate with its screws and a keyhole.
box((T / 2 + .0025, 1.0, W - .072), (.005, .24, .058), common.material('doorPlate', '#5a5048', roughness=.3, metalness=.85), .002)
x = T / 2 + .03
rod((T / 2, 1.055, W - .07), (x, 1.045, W - .07), .007, iron)
rod((x, 1.045, W - .07), (x + .006, 1.0, W - .07), .0085, iron)
rod((x + .006, 1.0, W - .07), (x, .955, W - .07), .0085, iron)
rod((x, .955, W - .07), (T / 2, .945, W - .07), .007, iron)
for y in (1.105, .895):
    rod((T / 2 + .002, y, W - .07), (T / 2 + .0065, y, W - .07), .006, rust)
rod((T / 2 + .002, .93, W - .07), (T / 2 + .0046, .93, W - .07), .0045, rust)
# Barrel hinges, rusted.
for y in (.22, 1.02, 1.8):
    box((T / 2 + .001, y, .02), (.002, .09, .038), rust, .0006)
    for k in range(3):
        rod((T / 2 + .006, y - .045 + k * .031, .0), (T / 2 + .006, y - .045 + k * .031 + .028, .0), .007, iron if k != 1 else rust)

# Knocks along the foot and the free edge, to bare wood.
for i in range(46):
    if i < 30:
        box((T / 2 + .0004, .02 + random.random() ** 2 * .2, random.uniform(.02, W - .02)), (.0006, random.uniform(.004, .016), random.uniform(.008, .05)), wood, 0)
    else:
        box((T / 2 + .0004, random.uniform(.1, 1.9), W - .006), (.0006, random.uniform(.008, .05), random.uniform(.004, .01)), wood, 0)

bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.context.scene.collection.objects[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.name = o.data.name = 'clinic-door'
common.export('clinic-door', textured=True)
