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
            uvs.append([((pts[k][u] / size[u] * (-1 if u == 2 else 1)) + .5, pts[k][v] / size[v] + .5) for k in f])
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
    box((E(.011), y, z), (.02, .13, .105), board, .006, .3)
    if kind == 'switch':
        for dz in (-.024, .024):
            rod((E(.02), y, z + dz), (E(.04), y, z + dz), .021, bakelite, 18)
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
for dy in (-.075, .055):
    rod((E(.096), fy + .01 + dy, fz + .226), (E(.096), fy + .055 + dy, fz + .226), .007, pipe, 8)
rod((E(.094), fy, fz - .01), (E(.11), fy, fz - .01), .008, brass, 10)
for i in range(3):
    z = fz - .08 - i * .06
    box((E(.032), fy + .02, z), (.026, .085, .046), porcelain, .008)
    box((E(.05), fy + .02, z), (.014, .042, .028), porcelain, .006)
    path([(E(.034), fy - .022, z), (E(.028), fy - .1 - i * .018, z + .03), (E(.026), fy - .12 - i * .012, z + .2), (E(.024), fy - .02, z + .55)], .0042, flex, 6)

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
