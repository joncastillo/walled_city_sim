# The water pipes strapped under each stair-well ceiling: three runs of odd sizes with screwed sockets, saddle clamps
# on threaded hangers, a gate valve and a lagged repair. Built about ceiling height 0, from the north wall to the south.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/landing-pipes.py
import os, sys, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
import common

NORTH, SOUTH = -4.15, -2.15
common.reset()
rnd = random.Random(2716)
paint = common.material('pipe-paint', '#ffffff', .6, .35, 'tools-project/blender/b1/maps/pipe.png')
iron = common.material('pipe-iron', '#3b342b', .55, .7)
rag = common.material('pipe-lagging', '#6f675a', .95, 0)
sets = {k: ([], [], []) for k in ('pipe', 'iron', 'rag')}


def tube(kind, pts, r, sides=20, wobble=0):
    verts, faces, uvs = sets[kind]
    pts = [Vector(p) for p in pts]
    rings, run = [], 0
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        s = t.orthogonal().normalized() if abs(t.y) > .9 else t.cross(Vector((0, 1, 0))).normalized()
        u = t.cross(s)
        if i:
            run += (p - pts[i - 1]).length
        base = len(verts)
        for k in range(sides):
            a = 2 * math.pi * k / sides
            rr = r * (1 + wobble * noise.noise(Vector((a * 3, run * 25, r * 90))))
            verts.append(tuple(p + (s * math.cos(a) + u * math.sin(a)) * rr))
        rings.append((base, run))
    off = rnd.random()
    for (a, ra), (b, rb) in zip(rings, rings[1:]):
        for k in range(sides):
            j = (k + 1) % sides
            faces.append((a + k, a + j, b + j, b + k))
            uvs.append([(k / sides, ra / .45 + off), ((k + 1) / sides, ra / .45 + off), ((k + 1) / sides, rb / .45 + off), (k / sides, rb / .45 + off)])
    for base, flip in ((rings[0][0], True), (rings[-1][0], False)):
        ring = [base + k for k in range(sides)]
        faces.append(tuple(reversed(ring) if flip else ring))
        uvs.append([(0, 0)] * sides)


for i, (x, r) in enumerate(((-1.72, .028), (-1.86, .018), (-2.55, .022))):
    y = -.08 - i * .035
    hung = (NORTH + .25, -3.05, -2.35)
    stops = [NORTH] + list(hung) + [SOUTH]
    pts = []
    for a, b in zip(stops, stops[1:]):
        for k in range(14):
            f = k / 14
            sag = math.sin(math.pi * f) * (.004 + .016 * (b - a) ** 2) * (1.6 if i == 1 else 1)
            pts.append((x + .006 * math.sin(math.pi * f) * (i - 1), y - sag, a + (b - a) * f))
    pts.append((x, y, SOUTH))
    tube('pipe', pts, r, wobble=.04)
    # Screwed sockets where the lengths join, with their hex ends and a ring of scale.
    for z in ([-3.62, -2.75], [-3.4], [-3.8, -2.62])[i]:
        low = min(pts, key=lambda p: abs(p[2] - z))
        tube('pipe', [(low[0], low[1], z - .034), (low[0], low[1], z + .034)], r + .006)
        for side in (-.042, .042):
            tube('iron', [(low[0], low[1], z + side - .009), (low[0], low[1], z + side + .009)], r + .008, 6)
    # A saddle strap under the pipe on two screwed hangers, with a plate on the ceiling.
    for z in hung:
        saddle = [(x + math.cos(a) * (r + .004), y - math.sin(a) * (r + .004), z) for a in [math.pi * k / 12 for k in range(13)]]
        tube('iron', saddle, .0045, 8)
        for side in (-1, 1):
            tube('iron', [(x + side * (r + .004), y, z), (x + side * (r + .004), y + r + .012, z)], .0045, 8)
        tube('iron', [(x - r - .012, y + r + .012, z), (x + r + .012, y + r + .012, z)], .006, 8)
        tube('iron', [(x, y + r + .012, z), (x + rnd.uniform(-.006, .006), 0, z)], .005, 8)
        tube('iron', [(x, -.006, z), (x, .0, z)], .028, 10)
        tube('iron', [(x, y + r + .018, z), (x, y + r + .032, z)], .01, 6)
        tube('iron', [(x, y - r - .014, z), (x, y - r - .003, z)], .007, 6)

# A gate valve on the big run, its wheel turned down into the well.
vx, vy, vz = -1.72, -.094, -3.28
tube('pipe', [(vx, vy, vz - .045), (vx, vy, vz + .045)], .042)
tube('iron', [(vx, vy, vz), (vx, vy - .09, vz)], .013, 10)
tube('iron', [(vx, vy - .04, vz), (vx, vy - .058, vz)], .024, 6)
wheel = [(vx + .046 * math.cos(2 * math.pi * k / 24), vy - .09, vz + .046 * math.sin(2 * math.pi * k / 24)) for k in range(25)]
tube('iron', wheel, .0065, 8)
for k in range(4):
    a = math.pi / 2 * k + .4
    tube('iron', [(vx, vy - .09, vz), (vx + .046 * math.cos(a), vy - .09, vz + .046 * math.sin(a))], .004, 6)
# A leak bound up in rag and wire, its end hanging.
tube('rag', [(-2.55, -.156, -3.36 + .011 * k) for k in range(17)], .033, 24, .28)
for z in (-3.335, -3.25, -3.2):
    tube('iron', [(-2.55, -.156, z), (-2.55, -.156, z + .005)], .037, 24)
tube('rag', [(-2.55, -.185, -3.27), (-2.546, -.215, -3.264), (-2.55, -.24, -3.262), (-2.553, -.285, -3.27)], .006, 8, .5)

first = None
for kind, finish, name in (('pipe', paint, 'landing-pipes'), ('iron', iron, 'landing-pipes-iron'), ('rag', rag, 'landing-pipes-rag')):
    verts, faces, uvs = sets[kind]
    o = common.mesh(name, verts, faces, uvs if kind == 'pipe' else None, finish, smooth=kind != 'iron')
    if first is None:
        first = o
    else:
        o.parent = first
layer = first.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i, (x, y, z) in enumerate(sets['pipe'][0]):
    k = .92 - .45 * max(0, noise.noise(Vector((x * 14, y * 14, z * 6))))
    rust = max(0, noise.noise(Vector((x * 9, y * 9, z * 3.5 + 7))) - .05)
    layer.data[i].color = (k, k * (.95 - .55 * rust), k * (.9 - .8 * rust), 1)
common.export('landing-pipes')
