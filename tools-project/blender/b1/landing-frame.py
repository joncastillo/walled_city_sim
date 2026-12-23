# The stair doorway on to the 1/F passage: a timber lining, architraves on plinth blocks, a threshold board and the
# ironwork left from a door long since taken off. No photograph of this doorway; green joinery after P38.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/landing-frame.py
import os, sys, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
import common

# The opening in mei-building/build.ts: stairDoor, 2.05 high, through a .12 wall whose landing face is at FACE.
FROM, TO, HEAD, FACE, BACK = -2.65, -1.75, 2.05, -2.15, -2.03
common.reset()
rnd = random.Random(38)
paint = common.material('frame-paint', '#ffffff', .7, .02, 'tools-project/blender/b1/maps/frame_flat.png')  # H3 paint only tied with the flat map (50 to 47.5), so it stays unwrapped
iron = common.material('frame-iron', '#4a443a', .6, .6)
wood_set, iron_set = ([], [], []), ([], [])


def box(x0, x1, y0, y1, z0, z1, metal=False):
    verts, faces = (iron_set if metal else wood_set)[:2]
    base = len(verts)
    verts.extend((x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1))
    u0, v0 = rnd.random(), rnd.random()
    upright = y1 - y0 > x1 - x0
    if upright:
        v0 = 0  # frame-maps.py paints wear by height
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        faces.append(tuple(base + i for i in f))
        if not metal:
            pts = [verts[base + i] for i in f]
            wood_set[2].append([((x + z) / 1.1 + u0, y / 2.1 + v0) if upright else (y / .5 + u0, (x + z) / 2.1 + v0) for x, y, z in pts])


# Lining through the wall, with a planted stop, then a two-step architrave on the landing face.
for x0, x1, side in ((FROM, FROM + .028, 1), (TO - .028, TO, -1)):
    box(x0, x1, .004, HEAD - .028, FACE - .004, BACK + .004)
    stop = x1 if side > 0 else x0 - .014
    box(stop - .004 if side < 0 else stop, stop + .018 if side > 0 else stop + .014, .004, HEAD - .028, FACE + .046, FACE + .08)
    a, b = (x1 - .09, x1 - .016) if side > 0 else (x0 + .016, x0 + .09)
    box(a, b, .19, HEAD + .046, FACE - .02, FACE - .002)
    edge = a if side > 0 else b - .016
    box(edge, edge + .016, .19, HEAD + .062, FACE - .03, FACE - .02)
    box(a - .004, b + .004, .004, .19, FACE - .034, FACE - .002)
box(FROM, TO, HEAD - .028, HEAD, FACE - .004, BACK + .004)
box(FROM - .062, TO + .074, HEAD - .012, HEAD + .062, FACE - .021, FACE - .002)
box(FROM - .078, TO + .09, HEAD + .062, HEAD + .082, FACE - .04, FACE - .002)
# A threshold board worn low in the middle.
# A granolithic sill, trodden hollow in the middle and chipped along the landing edge.
NX, NZ = 40, 8
sv, sf = [], []
for j in range(NZ + 1):
    z = FACE - .022 + (BACK + .004 - FACE + .022) * j / NZ
    for i in range(NX + 1):
        t = i / NX
        x = FROM + .026 + (TO - FROM - .052) * t
        y = .027 - .019 * math.sin(math.pi * t) ** 2 * (1 - .3 * abs(j / NZ - .5)) + .0025 * noise.noise(Vector((x * 30, z * 40, 2)))
        if j == 0:
            y -= .011 * max(0, noise.noise(Vector((x * 14, 5, 1)))) * 2.4
            z0 = z + .014 * max(0, noise.noise(Vector((x * 22, 1, 7))))
        else:
            z0 = z
        sv.append((x, max(.004, y), z0))
for j in range(NZ):
    for i in range(NX):
        a = j * (NX + 1) + i
        sf.append((a, a + NX + 1, a + NX + 2, a + 1))
base = len(sv)
sv.extend((x, .001, z) for x, y, z in sv[:NX + 1])
sf.extend((i, i + 1, base + i + 1, base + i) for i in range(NX))
stone = common.material('frame-sill', '#57534a', .85, 0, None)
sill = common.mesh('landing-sill', sv, sf, None, stone, smooth=False)
shade = sill.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i, (x, y, z) in enumerate(sv):
    worn = math.sin(math.pi * (x - FROM) / (TO - FROM)) ** 2
    k = .16 + .12 * worn + .09 * noise.noise(Vector((x * 18, z * 25, 3))) + .05 * noise.noise(Vector((x * 90, z * 90, 8)))
    shade.data[i].color = (k * 1.04, k, k * .9, 1)
def rod(p, q, r, sides=8):
    verts, faces = iron_set
    p, q = Vector(p), Vector(q)
    t = (q - p).normalized()
    s = t.orthogonal().normalized()
    u = t.cross(s)
    base = len(verts)
    for c in (p, q):
        for k in range(sides):
            a = 2 * math.pi * k / sides
            verts.append(tuple(c + (s * math.cos(a) + u * math.sin(a)) * r))
    for k in range(sides):
        j = (k + 1) % sides
        faces.append((base + k, base + j, base + sides + j, base + sides + k))
    faces.append(tuple(base + k for k in reversed(range(sides))))
    faces.append(tuple(base + sides + k for k in range(sides)))


# Knuckles and pin stubs stand proud where the leaf was lifted off; screw heads; a lipped keeper on the other side.
for y in (.3, 1.05, 1.76):
    x = FROM + .036
    for low in (-.048, .012):
        rod((x, y + low, FACE - .008), (x, y + low + .036, FACE - .008), .011)
    rod((x, y - .03, FACE - .008), (x, y + .075, FACE - .008), .0045, 6)
    for dy in (-.032, .002, .032):
        rod((FROM + .03, y + dy, FACE + .027), (FROM + .038, y + dy, FACE + .027), .0055, 6)
box(TO - .046, TO - .03, 1.0, 1.08, FACE - .012, FACE + .004, metal=True)
box(TO - .046, TO - .04, 1.015, 1.065, FACE - .028, FACE - .012, metal=True)
for y in (.99, 1.09):
    rod((TO - .03, y, FACE + .028), (TO - .038, y, FACE + .028), .0055, 6)
# The scar of a bolt torn off the other jamb, and plaster broken back where the architraves meet the wall.
box(TO - .075, TO - .03, 1.3, 1.306, FACE - .0225, FACE - .019, metal=True)
box(TO - .07, TO - .036, 1.34, 1.42, FACE - .0222, FACE - .019, metal=True)
plaster = ([], [])
for x, side in ((FROM - .066, -1), (TO + .078, 1)):
    y = .1
    while y < 2.0:
        # Breaks of every size with sound wall between them; none shaped like its neighbour.
        high, wide = .012 + .16 * rnd.random() ** 2.4, .004 + .03 * rnd.random() ** 1.8
        pv, pf = plaster
        base, n = len(pv), 9
        for k in range(n + 1):
            f = k / n
            swell = math.sin(math.pi * f) ** .6
            pv.append((x + side * wide * swell * rnd.uniform(.25, 1.3), y + high * f + rnd.uniform(-.004, .004), FACE - .0022))
        pv.append((x, y + high, FACE - .0022))
        pv.append((x, y, FACE - .0022))
        ring = list(range(base, base + n + 3))
        pf.append(tuple(ring if side < 0 else ring[::-1]))
        y += high + .02 + .24 * rnd.random() ** 2
# A bent nail and a staple somebody left in the head.
rod((FROM + .2, HEAD + .02, FACE - .022), (FROM + .2, HEAD + .012, FACE - .048), .004, 6)
rod((TO - .26, HEAD + .03, FACE - .022), (TO - .25, HEAD + .0, FACE - .034), .0035, 6)

# Empty hinge leaves on the west jamb and a strike plate on the east, with their screws.
for y in (.3, 1.05, 1.76):
    box(FROM + .028, FROM + .032, y - .05, y + .05, FACE + .006, FACE + .046, metal=True)
    box(FROM + .024, FROM + .038, y - .05, y + .05, FACE - .006, FACE + .008, metal=True)
    for dy in (-.03, 0, .03):
        box(FROM + .032, FROM + .035, y + dy - .005, y + dy + .005, FACE + .022, FACE + .032, metal=True)
box(TO - .032, TO - .028, .98, 1.1, FACE + .012, FACE + .044, metal=True)
for x in (FROM + .02, TO - .02):
    for y in (.5, 1.3, 1.95):
        box(x - .006, x + .006, y - .006, y + .006, FACE - .0235, FACE - .019, metal=True)

verts, faces, uvs = wood_set
# Cut the long members so the grime can vary along them, and let the whole frame settle a few millimetres.
frame = common.mesh('landing-frame', verts, faces, uvs, paint, smooth=False)
import bmesh
bm = bmesh.new()
bm.from_mesh(frame.data)
for _ in range(1):
    long = [e for e in bm.edges if e.calc_length() > .3]
    bmesh.ops.subdivide_edges(bm, edges=long, cuts=9, use_grid_fill=True)
bm.to_mesh(frame.data)
bm.free()
for v in frame.data.vertices:
    x, y_b, z = v.co
    v.co.x += .0045 * noise.noise(Vector((x * 2, z * 1.7, 4))) + .006 * max(0, noise.noise(Vector((x * 23, z * 17, 9))) - .25)
    v.co.y += .006 * max(0, noise.noise(Vector((x * 19, z * 21, 11))) - .25)
layer = frame.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i, vert in enumerate(frame.data.vertices):
    x, y, z = vert.co.x, vert.co.z, -vert.co.y
    k = .74 - .4 * max(0, 1 - y / .45) - .42 * max(0, noise.noise(Vector((x * 9, y * 3, z * 9))))
    k -= .34 * math.exp(-((y - 1.12) / .2) ** 2)
    k = max(.24, min(1, k))
    layer.data[i].color = (k, k * .96, k * .86, 1)
metal = common.mesh('landing-frame-iron', iron_set[0], iron_set[1], None, iron, smooth=False)
metal.parent = frame
sill.parent = frame
broken = common.mesh('landing-plaster', plaster[0], plaster[1], None, common.material('frame-brick', '#332e26', .95, 0, None), smooth=False)
broken.parent = frame
common.export('landing-frame')
