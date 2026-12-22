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
paint = common.material('pipe-paint', '#b4ae98', .6, .35)  # textured in play from public/surfaces (photo.ts)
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


for i, (x, r) in enumerate(((-1.72, .022), (-1.83, .013), (-2.55, .017))):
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
    tube('pipe', pts, r, wobble=.09)
    # Screwed sockets where the lengths join, with their hex ends and a ring of scale.
    for z in ([-3.62, -2.75], [-3.4], [-3.8, -2.62])[i]:
        low = min(pts, key=lambda p: abs(p[2] - z))
        tube('pipe', [(low[0], low[1], z - .034), (low[0], low[1], z + .034)], r + .006)
        for side in (-.042, .042):
            tube('pipe', [(low[0], low[1], z + side - .006), (low[0], low[1], z + side + .006)], r + .0045, 16)
    # A saddle strap under the pipe on two screwed hangers, with a plate on the ceiling.
    for z in hung:
        saddle = [(x + math.cos(a) * (r + .004), y - math.sin(a) * (r + .004), z) for a in [math.pi * k / 12 for k in range(13)]]
        tube('iron', saddle, .0028, 12)
        for side in (-1, 1):
            tube('iron', [(x + side * (r + .003), y, z), (x + side * (r + .003), y + r + .01, z)], .0028, 10)
        tube('iron', [(x - r - .007, y + r + .01, z), (x + r + .007, y + r + .01, z)], .0038, 10)
        tube('iron', [(x, y + r + .01, z), (x + rnd.uniform(-.006, .006), 0, z)], .0032, 10)
        tube('iron', [(x, -.004, z), (x, .0, z)], .017, 20)

# A gate valve on the big run, its wheel turned down into the well.
vx, vy, vz = -1.72, -.094, -3.28
tube('pipe', [(vx, vy, vz - .036), (vx, vy, vz - .022), (vx, vy, vz + .022), (vx, vy, vz + .036)], .029)
tube('pipe', [(vx, vy, vz), (vx, vy - .055, vz)], .011, 14)
tube('iron', [(vx, vy - .055, vz), (vx, vy - .07, vz)], .004, 10)
vy += .022
wheel = [(vx + .03 * math.cos(2 * math.pi * k / 28), vy - .09, vz + .03 * math.sin(2 * math.pi * k / 28)) for k in range(29)]
tube('iron', wheel, .004, 10)
for k in range(4):
    a = math.pi / 2 * k + .4
    tube('iron', [(vx, vy - .09, vz), (vx + .03 * math.cos(a), vy - .09, vz + .03 * math.sin(a))], .0026, 8)
# A leak bound up in rag and wire, its end hanging.
for k in range(9):  # turns of rag, each a little off centre
    z = -3.35 + .016 * k
    tube('rag', [(-2.55 + rnd.uniform(-.002, .002), -.152 + rnd.uniform(-.003, .002), z + d) for d in (0, .007, .015, .022)], .0215 + rnd.uniform(0, .004), 28, .34)
for z in (-3.325, -3.245):
    tube('iron', [(-2.55, -.152, z), (-2.55, -.152, z + .0025)], .027, 24)
# The loose end hangs in a soft curl, tied off with two turns of cord.
for off in (0, .006, .012):
    tube('rag', [(-2.55 + off * .3, -.172, -3.27 + off), (-2.536 + off, -.2, -3.262 + off), (-2.546, -.232 - off, -3.245 + off), (-2.566 - off, -.25 - off * 2, -3.262), (-2.57 - off, -.272 - off * 3, -3.285 - off)], .0042, 8, .7)
for z in (-3.305, -3.3):
    tube('iron', [(-2.55, -.152, z), (-2.55, -.152, z + .0022)], .0262, 28)

def bend(a, corner, b, r, back=.06):
    """A run from a to b with a rounded elbow at corner and a screwed socket each side of it."""
    a, corner, b = Vector(a), Vector(corner), Vector(b)
    u, v = (a - corner).normalized(), (b - corner).normalized()
    p, q = corner + u * back, corner + v * back
    arc = [p.lerp(corner, t).lerp(corner.lerp(q, t), t) for t in [k / 10 for k in range(11)]]
    tube('pipe', [a] + arc + [b], r, 16, .04)
    for end, along in ((p, u), (q, v)):
        tube('pipe', [end - along * .016, end + along * .016], r + .004, 16)


# A branch tees off the big run, turns at the wall and drops down it; a second, thin one crosses with an offset.
tube('pipe', [(-1.72, -.08, -3.71), (-1.72, -.08, -3.63)], .029, 20)
bend((-1.72, -.08, -3.67), (-1.628, -.1, -3.67), (-1.628, -.92, -3.67), .013, .05)
for y in (-.3, -.68):
    tube('iron', [(-1.6, y, -3.67), (-1.628, y, -3.67)], .004, 8)
    tube('iron', [(-1.628, y - .007, -3.67), (-1.628, y + .007, -3.67)], .0165, 20)
bend((-2.55, -.15, -2.62), (-2.3, -.15, -2.62), (-2.22, -.06, -2.62), .009, .045)
bend((-2.3, -.15, -2.62), (-2.22, -.06, -2.62), (-1.6, -.06, -2.62), .009, .035)

# A second crossing run below the others, set off the wall on a short elbow.
bend((-2.95, -.2, -2.3), (-1.66, -.19, -2.3), (-1.6, -.1, -2.3), .0085, .05)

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
    k = .8 - .5 * max(0, noise.noise(Vector((x * 14, y * 14, z * 6))))
    # Dirt and dark rust gather at the joints and hangers, along the undersides and in the dust on top.
    joint = max(math.exp(-((z - j) / .05) ** 2) for j in (-3.9, -3.8, -3.67, -3.62, -3.4, -3.28, -3.05, -2.75, -2.62, -2.35))
    k -= .34 * joint + .16 * max(0, noise.noise(Vector((x * 60, y * 60, z * 9))))
    rust = .25 * joint + .5 * max(0, noise.noise(Vector((x * 9, y * 9, z * 3.5 + 7))) - .2)
    k = max(.18, k)
    layer.data[i].color = (k, k * (.97 - .35 * rust), k * (.95 - .55 * rust), 1)
common.export('landing-pipes')
