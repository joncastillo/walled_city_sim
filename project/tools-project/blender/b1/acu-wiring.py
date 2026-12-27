# The acupuncturist's home's ceiling beams and its surface wiring: painted conduit with saddles and boxes, the run
# out to the fluorescent tube, bakelite switches on wooden blocks, an iron fuse box over the landing door and a sagging twisted flex on
# porcelain cleats. No photo shows this home; the clutter of wiring follows public/references/study-14.jpg.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/acu-wiring.py
# Maps come from acu-wiring-maps.py. ACU_MAPS points at another set of the same names.
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, bpy
from common import mesh
from mathutils import Vector

common.reset()
rnd = random.Random(5)
MAPS = os.environ.get('ACU_MAPS', 'tools-project/blender/b1/maps/')
# World numbers from world/kowloon/buildings/mei-building: floor and ceiling of 1/F, the home's inside faces, the
# washroom's outer west face, and the room's tube (lights.ts).
FLOOR, CEIL, WEST, NORTH, SOUTH, WC = 2.88, 5.4, -8.35, -2.03, 3.05, -6.25
EAST = -5.05
LAMP = (-6.7, .2)
HIGH = CEIL - .16


def tex(name, image, rough, metal=0.0):
    return common.material(name, '#808080', rough, metal, MAPS + image + '.png')


beam, pipe, board, face = tex('acu-beam', 'acu-beam', .95), tex('acu-conduit', 'acu-conduit', .5, .45), tex('acu-board', 'acu-board', .7), tex('acu-fuse', 'acu-fuse', .55, .3)
bakelite = common.material('acu-bakelite', '#2a1a12', .3)
porcelain = common.material('acu-porcelain', '#d6cfbd', .22)
brass = common.material('acu-screw', '#8a7340', .4, .8)
flex = common.material('acu-flex-cloth', '#4a3b2a', .9)
parts = []


def box(centre, size, finish, bevel=.004, scale=.5, fit=False):
    sx, sy, sz = (s / 2 for s in size)
    pts = [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)]
    uvs = []
    for f in faces:
        ax = [i for i in range(3) if len({pts[k][i] for k in f}) > 1]
        u, v = sorted(ax, key=lambda i: -size[i])
        if fit:  # one picture over the face that looks into the room
            if set(ax) == {1, 2}:
                u, v = 2, 1
            uvs.append([(pts[k][u] / size[u] + .5, pts[k][v] / size[v] + .5) for k in f])
        else:
            off = rnd.random()
            uvs.append([(pts[k][u] / scale + off, pts[k][v] / scale + off) for k in f])
    o = mesh('b', [tuple(centre[i] + p[i] for i in range(3)) for p in pts], faces, uvs, finish, smooth=False)
    if bevel and min(size) > bevel * 3:
        mod = o.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
    parts.append(o)


def rod(a, b, r, finish, n=10):
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    s = d.orthogonal().normalized(); t = d.cross(s)
    verts = [tuple(p + (s * math.cos(i / n * math.tau) + t * math.sin(i / n * math.tau)) * r) for p in (a, b) for i in range(n)]
    faces = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    long = (b - a).length / .4
    uvs = [[(i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, long), (i / n, long)] for i in range(n)] + [[(.5, .5)] * n] * 2
    parts.append(mesh('r', verts, faces, uvs, finish))


def path(points, r, finish, n=8):
    for a, b in zip(points, points[1:]):
        rod(a, b, r, finish, n)


def curve(a, b, c, d, r, finish, n=18):
    """A lead hanging in a bend from a to d, drawn out towards b and c."""
    a, b, c, d = map(Vector, (a, b, c, d))
    path([tuple(a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3) for t in (i / n for i in range(n + 1))], r, finish, 6)


def conduit(a, b, wall):
    """A painted tube from a to b with couplers and saddle clips. wall is the unit step from the tube to its wall."""
    a, b = Vector(a), Vector(b)
    d = b - a; long = d.length; d.normalize()
    rod(a, b, .012, pipe)
    for p in (a, b):
        rod(p - d * .02, p + d * .02, .017, pipe, 12)
    side = d.cross(Vector(wall)).normalized()
    n = int(long / .55) + 1
    for i in range(1, n):
        p = a + d * (i * long / n)
        rod(p - d * .011, p + d * .011, .0145, pipe, 10)
        foot = p + Vector(wall) * .014
        for sign in (-1, 1):
            q = foot + side * sign * .027
            box(tuple((foot + q) / 2), tuple(abs(side[k]) * .03 + abs(d[k]) * .022 + abs(wall[k]) * .003 for k in range(3)), pipe, 0)
            rod(q, q - Vector(wall) * .006, .005, brass, 8)


def roundbox(at, wall):
    """A round junction box with its screwed lid, standing off the surface."""
    at, n = Vector(at), -Vector(wall)
    rod(at - n * .022, at + n * .012, .038, pipe, 18)
    rod(at + n * .012, at + n * .017, .033, pipe, 18)
    side = n.orthogonal().normalized()
    for sign in (-1, 1):
        rod(at + side * sign * .022 + n * .017, at + side * sign * .022 + n * .021, .004, brass, 8)


# ---- the two beams under the slab, with broken plaster at their edges ----
for z in (NORTH + 1.55, NORTH + 3.3):
    box(((WEST + WC) / 2, CEIL - .057, z), (WC - WEST, .11, .16), beam, .014, .9)
    for i in range(14):
        x = WEST + .08 + rnd.random() * (WC - WEST - .16)
        s = .012 + rnd.random() * .02
        box((x, CEIL - .112, z + rnd.choice((-.07, .07))), (s * 3, .007, s), beam, .002, .2)

# ---- conduit: along the west and south walls ----
X, ZS = WEST + .026, SOUTH - .026
conduit((X, HIGH, NORTH + .1), (X, HIGH, ZS - .03), (-1, 0, 0))
conduit((WEST + .06, HIGH, ZS), (WC - .1, HIGH, ZS), (0, 0, 1))
for z in (NORTH + .1, LAMP[1], ZS - .03):
    roundbox((X, HIGH, z), (-1, 0, 0))
roundbox((WC - .1, HIGH, ZS), (0, 0, 1))
# up from the wall run and across the slab to the tube
conduit((X, HIGH, LAMP[1]), (X, CEIL - .022, LAMP[1]), (-1, 0, 0))
conduit((X, CEIL - .022, LAMP[1]), (LAMP[0], CEIL - .022, LAMP[1]), (0, 1, 0))
rod((LAMP[0], CEIL - .035, LAMP[1]), (LAMP[0], CEIL, LAMP[1]), .045, pipe, 20)
for dz in (-.012, .012):
    path([(LAMP[0], CEIL - .035, LAMP[1] + dz), (LAMP[0] - .18, CEIL - .075, LAMP[1] + dz * 2), (LAMP[0] - .38, CEIL - .055, LAMP[1] + dz)], .0035, flex, 6)

# ---- over the landing door: a run from the tube's box, the fuse box, and the switches beside the door ----
XE, fz, fy = EAST - .026, -1.3, CEIL - .2


def E(d):
    """d metres out from the east wall."""
    return EAST - d


conduit((LAMP[0] + .06, CEIL - .022, LAMP[1]), (E(.03), CEIL - .022, LAMP[1]), (0, 1, 0))
conduit((XE, CEIL - .03, LAMP[1]), (XE, CEIL - .03, fz + .18), (1, 0, 0))
for at in ((XE, CEIL - .035, LAMP[1]), (XE, CEIL - .035, -.69)):
    roundbox(at, (1, 0, 0))
# the switch drop beside the casing
conduit((XE, CEIL - .06, -.69), (XE, FLOOR + 1.35, -.69), (1, 0, 0))
for y, z, kind in ((FLOOR + 1.3, -.69, 'switch'), (FLOOR + 1.14, -.69, 'socket')):
    box((E(.011), y, z), (.022, .13, .105), board, .008, 1.6)
    box((E(.026), y, z), (.012, .098, .082), porcelain, .0055, .5)
    if kind == 'switch':
        for dz in (-.024, .024):
            rod((E(.031), y, z + dz), (E(.04), y, z + dz), .019, bakelite, 24)
            rod((E(.04), y, z + dz), (E(.047), y, z + dz), .012, bakelite, 24)
            rod((E(.04), y, z + dz), (E(.066), y + (.016 if dz < 0 else -.016), z + dz), .0055, brass, 8)
    else:
        rod((E(.02), y, z), (E(.045), y, z), .033, bakelite, 20)
        box((E(.058), y, z), (.028, .042, .036), porcelain, .008)
        path([(E(.07), y - .015, z), (E(.075), y - .14, z + .02), (E(.05), y - .3, z + .05), (E(.02), y - .55, z + .04), (E(.016), y - .9, z + .08)], .0045, flex, 6)
    for dy in (-.052, .052):
        rod((E(.021), y + dy, z), (E(.024), y + dy, z), .0045, brass, 8)
# the fuse box on its board, with three porcelain fuses beside it
box((E(.01), fy, fz), (.018, .3, .5), board, .006, .4)
box((E(.056), fy + .01, fz + .09), (.074, .24, .26), face, .012, fit=True)
# the hinged lid stands proud inside a rim, with two screws and a lead seal on the hasp
for dy, dz, sy, sz in ((.118, 0, .012, .25), (-.118, 0, .012, .25), (0, .125, .236, .012), (0, -.125, .236, .012)):
    box((E(.098), fy + .01 + dy, fz + .09 + dz), (.012, sy, sz), pipe, .004)
for dy in (-.1, .12):
    rod((E(.093), fy + dy, fz + .02), (E(.099), fy + dy, fz + .02), .006, brass, 10)
curve((E(.11), fy, fz - .01), (E(.12), fy - .03, fz), (E(.11), fy - .06, fz - .02), (E(.1), fy - .07, fz - .005), .0016, flex)
for dy in (-.075, .055):
    rod((E(.096), fy + .01 + dy, fz + .226), (E(.096), fy + .055 + dy, fz + .226), .007, pipe, 8)
rod((E(.094), fy, fz - .01), (E(.11), fy, fz - .01), .008, brass, 10)
for i in range(3):
    z = fz - .08 - i * .06
    box((E(.032), fy + .02, z), (.026, .085, .046), porcelain, .008)
    box((E(.05), fy + .02, z), (.014, .042, .028), porcelain, .006)
    # each lead loops down from its fuse and back up through the gland into the round box by the switch drop
    curve((E(.034), fy - .022, z), (E(.018), fy - (.2, .34, .27)[i], z + (0, .05, .16)[i]), (E(.02), fy - (.2, .36, .16)[i], -.85 + i * .05), (E(.03), CEIL - .055, -.69 + (i - 1) * .012), (.0046, .0035, .003)[i], (flex, bakelite, flex)[i])
    if i == 1:  # an old taped joint
        rod((E(.022), fy - .265, z + .2), (E(.022), fy - .258, z + .25), .007, bakelite, 10)
    box((E(.02), fy - .07, z + .004), (.012, .008, .022), pipe, 0)
    rod((E(.034), fy - .022, z), (E(.034), fy - .05, z), .009, bakelite, 10)

# ---- an old twisted flex on porcelain cleats below the south conduit, and a spare coil on a nail ----
cleats = [WEST + .12 + i * .34 for i in range(6)]
for x in cleats:
    box((x, HIGH - .09, SOUTH - .012), (.02, .034, .022), porcelain, .004)
for a, b in zip(cleats, cleats[1:]):
    sag = .025 + rnd.random() * .05
    pts = [Vector((a + (b - a) * t / 14, HIGH - .09 - sag * math.sin(math.pi * t / 14), SOUTH - .028)) for t in range(15)]
    for phase in (0, math.pi):
        path([tuple(p + Vector((0, math.sin(i * 1.9 + phase) * .0045, math.cos(i * 1.9 + phase) * .0045))) for i, p in enumerate(pts)], .003, flex, 5)
nail = Vector((WEST + .012, HIGH - .2, NORTH + 2.1))
rod((WEST, nail.y, nail.z), (WEST + .034, nail.y + .008, nail.z), .004, brass, 8)
for k in range(4):
    r = .085 + rnd.random() * .02
    path([(WEST + .014 + k * .005, nail.y - r + r * math.cos(i / 20 * math.tau), nail.z + r * .85 * math.sin(i / 20 * math.tau) + k * .006) for i in range(21)], .0038, flex, 6)

# ---- a pull switch on the north beam, its cord hanging within reach, fed by twin flex stapled along the beam ----
bz = NORTH + 1.55
px, py = -6.02, CEIL - .112
rod((px, py, bz), (px, py - .02, bz), .042, board, 20)
rod((px, py - .02, bz), (px, py - .044, bz), .03, bakelite, 20)
rod((px, py - .044, bz), (px, py - .056, bz), .016, bakelite, 16)
path([(px + .012 + .004 * math.sin(i), py - .05 - i * .08, bz + .003 * math.cos(i * 2)) for i in range(7)], .0022, flex, 5)
end = (px + .012 + .004 * math.sin(6), py - .53, bz + .003 * math.cos(12))
rod(end, (end[0], end[1] - .018, end[2]), .0045, porcelain, 10)
rod((end[0], end[1] - .018, end[2]), (end[0], end[1] - .042, end[2]), .0085, bakelite, 12)
for phase in (-.004, .004):
    path([(WEST + .03 + (px - WEST - .06) * t / 40, CEIL - .09 - .008 * abs(math.sin(t * math.pi / 8)) + phase, bz + .083) for t in range(41)], .0032, flex, 5)
for t in range(0, 41, 8):
    box((WEST + .03 + (px - WEST - .06) * t / 40, CEIL - .09, bz + .082), (.012, .022, .008), brass, 0)
# taped joints, black with age, where runs have been patched
for a, b in (((LAMP[0] - .2, CEIL - .075, LAMP[1] - .024), (LAMP[0] - .15, CEIL - .068, LAMP[1] - .02)), ((-7.42, CEIL - .094, bz + .083), (-7.36, CEIL - .094, bz + .083))):
    rod(a, b, .0085, bakelite, 10)

# ---- what the wiring has left on the walls ----
grime = common.material('acu-slips-wiregrime', '#808080', 1, 0, MAPS + 'acu-wiregrime.png')
node = next(n for n in grime.node_tree.nodes if n.type == 'TEX_IMAGE')
grime.node_tree.links.new(node.outputs['Alpha'], grime.node_tree.nodes['Principled BSDF'].inputs['Alpha'])
SOOT, RUST, HAND, WEB = range(4)


def stain(cell, centre, right, wide, high, inward):
    c, a, n = Vector(centre), Vector(right), Vector(inward)
    c += n * (.0015 + rnd.random() * .0008)
    pts = [tuple(c + a * (u * wide) + Vector((0, v * high, 0))) for u, v in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))]
    u0, u1 = cell / 4 + .002, (cell + 1) / 4 - .002
    o = mesh('s', pts, [(0, 1, 2, 3)], [[(u0, 0), (u1, 0), (u1, 1), (u0, 1)]], grime, smooth=False)
    parts.append(o)


east, west, south = ((EAST, 0, 0), (0, 0, 1), (-1, 0, 0)), ((WEST, 0, 0), (0, 0, -1), (1, 0, 0)), ((0, 0, SOUTH), (-1, 0, 0), (0, 0, -1))
stain(SOOT, (EAST, CEIL - .2, fz + .02), east[1], .85, .4, east[2])
for y, wide, high in ((FLOOR + 1.3, .36, .34), (FLOOR + 1.12, .26, .26)):
    stain(HAND, (EAST, y, -.69), east[1], wide, high, east[2])
for z in (NORTH + .65, NORTH + 1.75, NORTH + 2.85, NORTH + 4.0):
    stain(RUST, (WEST, HIGH - .2, z), west[1], .22, .36, west[2])
for x in (-7.85, -7.2, -6.6):
    stain(RUST, (x, HIGH - .25, SOUTH), south[1], .24, .34, south[2])
stain(SOOT, (WEST, HIGH + .06, LAMP[1]), west[1], .4, .28, west[2])
# webs in the two top corners of the west wall
stain(WEB, (WEST + .17, CEIL - .16, SOUTH), (1, 0, 0), .34, .32, south[2])
stain(WEB, (WEST, CEIL - .17, SOUTH - .18), west[1], .36, .34, west[2])

bpy.ops.object.select_all(action='DESELECT')
for o in parts:
    bpy.context.view_layer.objects.active = o
    for mod in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
parts[0].name = parts[0].data.name = 'acu-wiring'
common.export('acu-wiring')
