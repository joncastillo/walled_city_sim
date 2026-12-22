# Mei's street door: a four-leaf folding timber door in its own frame, standing open, concertinaed against the north
# wall (the first step is only half a metre in, so no single leaf could swing). No photograph of this door survives;
# the dull green joinery follows the window frames of P38.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/streetdoor.py
import os, sys, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
import common

# The opening in the street wall, from mei-building/build.ts.
INNER, NORTH, SOUTH = -1.6, -4.15, -2.2
JAMB, WIDE, HEAD = .068, .452, 2.1
common.reset()
rnd = random.Random(1989)
paint = common.material('door-paint', '#ffffff', .72, .02, 'tools-project/blender/b1/maps/door.png')
iron = common.material('door-iron', '#3c3a34', .55, .7)
verts, faces, uvs, iv, ifaces = [], [], [], [], []


def box(a, b, thick, y0, y1, grain_up=True, into=None):
    """A bar from plan point a to plan point b (x, z), 'thick' across, from y0 to y1."""
    d = Vector((b[0] - a[0], b[1] - a[1]))
    n = Vector((-d.y, d.x)).normalized() * thick / 2
    ring = [(a[0] - n.x, a[1] - n.y), (b[0] - n.x, b[1] - n.y), (b[0] + n.x, b[1] + n.y), (a[0] + n.x, a[1] + n.y)]
    vs, fs = (verts, faces) if into is None else (iv, ifaces)
    base = len(vs)
    for y in (y0, y1):
        vs.extend((x, y, z) for x, z in ring)
    off_u, off_v = rnd.random(), rnd.random()
    for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        fs.append(tuple(base + i for i in f))
        if into is None:
            out = []
            for i in f:
                x, y, z = vs[base + i]
                u, v = (x + z) / 1.1 + off_u, y / 2.1 + off_v
                out.append((u, v) if grain_up else (v * 2, u / 2))
            uvs.append(out)


def rod(p, q, r, sides=8):
    p, q = Vector(p), Vector(q)
    t = (q - p).normalized()
    s = t.orthogonal().normalized()
    u = t.cross(s)
    base = len(iv)
    for c in (p, q):
        for k in range(sides):
            a = 2 * math.pi * k / sides
            iv.append(tuple(c + (s * math.cos(a) + u * math.sin(a)) * r))
    for k in range(sides):
        j = (k + 1) % sides
        ifaces.append((base + k, base + j, base + sides + j, base + sides + k))
    ifaces.append(tuple(base + k for k in reversed(range(sides))))
    ifaces.append(tuple(base + sides + k for k in range(sides)))


# Frame in the reveal: two jambs, the head over the leaves, a top rail and a barred fanlight, and a worn sill.
x = INNER + .048
for z in (NORTH + JAMB / 2 + .002, SOUTH - JAMB / 2 - .002):
    box((x, z - JAMB / 2), (x, z + JAMB / 2), .096, .004, 2.296)
box((x, NORTH + JAMB), (x, SOUTH - JAMB), .096, HEAD, HEAD + .062, False)
box((x, NORTH + JAMB), (x, SOUTH - JAMB), .096, 2.248, 2.296, False)
for k in range(1, 14):
    z = NORTH + JAMB + (SOUTH - NORTH - 2 * JAMB) * k / 14
    rod((x, HEAD + .06, z), (x, 2.265, z), .007)
box((x, NORTH + JAMB), (x, SOUTH - JAMB), .09, .004, .014, into=True)  # an iron-shod sill, worn dark

FRAME = len(verts)
# Four leaves folded back along the north wall, hinged in turn at the jamb end and the far end.
STACK, LEAF = [], []
for k in range(4):
    z = NORTH + .03 + k * .064
    splay = .012 if k % 2 else -.012
    near, far = (INNER - .008, z - splay), (INNER - .008 - WIDE + .016 * (3 - k), z + splay)
    LEAF.append(len(verts))
    STACK.append((near, far))
    along = lambda s, near=near, far=far: (near[0] + (far[0] - near[0]) * s, near[1] + (far[1] - near[1]) * s)
    stile = .062 / math.dist(near, far)
    box(along(0), along(stile), .036, .024, HEAD - .006)
    box(along(1 - stile), along(1), .036, .024, HEAD - .006)
    for y0, y1 in ((.024, .2), (.9, 1.02), (1.3, 1.37), (HEAD - .1, HEAD - .006)):
        box(along(stile), along(1 - stile), .034, y0, y1, False)
    # Boards below, a recessed panel in the middle and iron bars above for air.
    for i in range(3):
        a, b = stile + (1 - 2 * stile) * i / 3, stile + (1 - 2 * stile) * (i + 1) / 3
        box(along(a + .004), along(b - .004), .018, .2, .9)
    box(along(stile), along(1 - stile), .014, 1.02, 1.3)
    for i in range(1, 4):
        s = stile + (1 - 2 * stile) * i / 4
        p = along(s)
        rod((p[0], 1.37, p[1]), (p[0], HEAD - .1, p[1]), .0065)

# The track the leaves hang and slide from, under the head, and a keeper for the hasp on the far jamb.
box((INNER - .035, NORTH + JAMB), (INNER - .035, SOUTH - JAMB), .03, HEAD - .004, HEAD + .012, into=True)
for k, (near, far) in enumerate(STACK):
    rod((INNER - .035, HEAD - .02, near[1]), (INNER - .035, HEAD + .004, near[1]), .012)
box((INNER + .0, SOUTH - JAMB - .012), (INNER + .0, SOUTH - .01), .012, 1.0, 1.09, into=True)
rod((INNER + .004, 1.045, SOUTH - JAMB + .02), (INNER + .028, 1.045, SOUTH - JAMB + .02), .007)

# Butt hinges: at the jamb for the first leaf, then leaf to leaf, alternating ends.
joints = [STACK[0][0]] + [(STACK[k][(k + 1) % 2], STACK[k + 1][(k + 1) % 2]) for k in range(3)]
for y in (.28, 1.12, 1.88):
    near = joints[0]
    rod((near[0] + .012, y - .05, near[1]), (near[0] + .012, y + .05, near[1]), .012)
    box((INNER - .004, NORTH + .004), (INNER - .004, near[1] + .02), .01, y - .045, y + .045, into=True)
    for k, (a, b) in enumerate(joints[1:]):
        end = -1 if k % 2 == 0 else 1
        px, pz = a[0] + end * .012, (a[1] + b[1]) / 2
        # Two knuckles with a gap, a proud pin, and a strap screwed on to each leaf's face.
        for low in (-.056, .006):
            rod((px, y + low, pz), (px, y + low + .05, pz), .015)
        rod((px, y - .07, pz), (px, y + .07, pz), .006)
        for p, side in ((a, -1), (b, 1)):
            face_z = p[1] + side * .02
            box((px, pz), (p[0] + end * .004, face_z), .008, y - .035, y + .035, into=True)
            box((p[0] + end * .004, face_z), (p[0] - end * .09, face_z), .006, y - .022, y + .022, into=True)
            for s in (.02, .065):
                rod((p[0] - end * s, y, face_z), (p[0] - end * s, y, face_z + side * .008), .006, 6)

# The outer leaf is held: a hook stay across to the north jamb's staple, and a drop bolt into the sill.
near, far = STACK[3]
face = near[1] + .021
hook = [(INNER + .002, 1.47, NORTH + JAMB - .008), (INNER - .02, 1.47, face + .02), (INNER - .13, 1.452, face + .012), (INNER - .13, 1.425, face + .002)]
for a, b in zip(hook, hook[1:]):
    rod(a, b, .0095, 8)
# The staple's plate, screwed to the jamb.
box((INNER - .004, NORTH + JAMB - .03), (INNER - .004, NORTH + JAMB + .014), .008, 1.43, 1.51, into=True)
for p in (hook[0], hook[-1]):
    for k in range(10):
        a, b = 2 * math.pi * k / 10, 2 * math.pi * (k + 1) / 10
        rod((p[0] + .013 * math.cos(a), p[1] + .013 * math.sin(a), p[2]), (p[0] + .013 * math.cos(b), p[1] + .013 * math.sin(b), p[2]), .0035, 5)
bx = far[0] + .045
rod((bx, .006, face + .006), (bx, .44, face + .006), .008)
rod((bx, .44, face + .006), (bx, .44, face + .035), .007)
for y in (.1, .34):
    box((bx - .022, face), (bx + .022, face), .02, y, y + .022, into=True)
# A hasp and a lever handle on the same leaf.
rod((bx + .02, 1.04, face + .03), (bx + .11, 1.04, face + .03), .009)
rod((bx + .02, 1.04, face), (bx + .02, 1.04, face + .03), .008)
box((bx - .02, face), (bx + .05, face), .008, .97, 1.11, into=True)

wood = common.mesh('streetdoor', verts, faces, uvs, paint, smooth=False)
layer = wood.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i, (x, y, z) in enumerate(verts):
    k = 1 - .45 * max(0, 1 - y / .45) - .22 * max(0, noise.noise(Vector((x * 6, y * 4, z * 9)))) * 2
    # Hands have rubbed it dark about the handle.
    k -= .2 * math.exp(-((y - 1.1) / .22) ** 2)
    # Boots and trolleys at the foot; the frame's old paint is darker than the leaves'.
    k -= .3 * max(0, 1 - y / .22)
    if i < FRAME:
        k *= .62
    else:
        # Alternate leaves differ, so the four of the fold read apart.
        k *= (1.0, .68, .94, .74)[sum(i >= start for start in LEAF) - 1]
    k = max(.3, min(1, k))
    layer.data[i].color = (k, k * .98, k * .94, 1)
metal = common.mesh('streetdoor-iron', iv, ifaces, None, iron, smooth=False)
metal.parent = wood
common.export('streetdoor')
