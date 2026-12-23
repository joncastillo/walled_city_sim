# Peeling paint on the undersides of the lower stair: a paint skin that stands proud of the concrete, torn into real
# holes with ragged edges and curls lifting off them, and the concrete lip of each slab's open edge.
# Run: blender -b --factory-startup --python tools-project/blender/b1/stair-peel.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(__file__))
import common
from mathutils import Vector, noise

common.reset()
paint = common.material('peel-paint', '#cbc8bc', .85)
undercoat = common.material('peel-under', '#a89c78', .9)
edge = common.material('peel-edge', '#a59d8c', .9)

TREAD, TURN, WEST, ENTRY, EAST, NORTH, SOUTH, MID = .2625, -4.85, -5.95, -2.75, -1.6, -4.15, -2.15, -3.15
FIRST, SECOND, THIRD = 0, 2.88, 5.6


def fbm(p, octaves=4):
    value, scale, gain = 0.0, 1.0, .5
    for _ in range(octaves):
        value += noise.noise(p * scale) * gain
        scale *= 2.3
        gain *= .55
    return value


def skin(name, corner, along, across, normal, seed, bare=.11, cell=.024, lies=.0058, finish=None):
    """A rectangle of paint from corner, spanning the vectors along and across, lying 5 mm off the surface."""
    corner, along, across, normal = Vector(corner), Vector(along), Vector(across), Vector(normal).normalized()
    nu, nv = max(2, round(along.length / cell)), max(2, round(across.length / cell))
    offset = Vector((seed * 7.31, seed * 3.17, seed * 1.93))

    def value(u, v):
        p = corner + along * u + across * v
        # Paint lets go most where damp creeps in from the walls.
        rim = min(u * along.length, (1 - u) * along.length, v * across.length, (1 - v) * across.length)
        return fbm(p * 2.6 + offset) + .28 * fbm(p * 14 + offset, 3) + .12 * fbm(p * 41 + offset, 2) + max(0, .09 - rim) * 1.6 - bare

    field = [[value(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)]
    ids, points, rims, faces = {}, [], [], []

    def vertex(key, u, v, rim):
        if key not in ids:
            ids[key] = len(points)
            points.append((u, v))
            rims.append(rim)
        return ids[key]

    for j in range(nv):
        for i in range(nu):
            corners = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            face = []
            for k in range(4):
                a, b = corners[k], corners[(k + 1) % 4]
                fa, fb = field[a[1]][a[0]], field[b[1]][b[0]]
                if fa < 0:
                    face.append(vertex(a, a[0] / nu, a[1] / nv, False))
                if (fa < 0) != (fb < 0):
                    t = fa / (fa - fb)
                    face.append(vertex(tuple(sorted((a, b))), (a[0] + (b[0] - a[0]) * t) / nu, (a[1] + (b[1] - a[1]) * t) / nv, True))
            if len(face) > 2:
                faces.append(face)
    # How near each vertex is to a torn edge, two rings deep.
    near = [1.0 if r else 0.0 for r in rims]
    for level in (.45, .18):
        spread = list(near)
        for f in faces:
            top = max(near[v] for v in f)
            if top > level:
                for v in f:
                    spread[v] = max(spread[v], level)
        near = spread
    verts = []
    for n, (u, v) in enumerate(points):
        p = corner + along * u + across * v
        lift = max(0.0, fbm(p * 9 + offset * 2, 2) - .02)
        out = lies + near[n] ** 2 * min(.036, lift * (.2 if finish is None else .06)) + .0009 * fbm(p * 30, 2)
        verts.append(tuple(p + normal * out))
    # Faces look out from the surface.
    for f in faces:
        a, b, c = Vector(verts[f[0]]), Vector(verts[f[1]]), Vector(verts[f[2]])
        if (b - a).cross(c - a).dot(normal) < 0:
            f.reverse()
    uvs = [[(points[v][0] * along.length, points[v][1] * across.length) for v in f] for f in faces]
    o = common.mesh(name, verts, faces, uvs, finish or paint)
    mod = o.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness, mod.offset = .0022, 0
    # The older coat beneath: the same tears, but holding on over more of the ground.
    if finish is None:
        skin(name + '-under', tuple(corner), tuple(along), tuple(across), tuple(normal), seed + 5, bare + .14, cell * 1.8, .0022, undercoat)


def flaps(name, corner, along, across, down, seed, count):
    """Tongues of paint still holding by one end, each its own size, hanging and curling back under their weight."""
    corner, along, across, down = Vector(corner), Vector(along), Vector(across), Vector(down).normalized()
    rand = random.Random(seed)
    verts, faces = [], []
    for _ in range(count):
        # Most are small; a few big sheets hang a hand's length down.
        long, wide = .03 + .15 * rand.random() ** 2.2, .018 + .07 * rand.random() ** 1.6
        root = corner + along * rand.uniform(.08, .92) + across * rand.uniform(.08, .92) + down * .006
        t = rand.uniform(0, math.tau)
        out = (along.normalized() * math.cos(t) + across.normalized() * math.sin(t))
        side = out.cross(down)
        sag, curl, twist = rand.uniform(.35, 1.45), rand.uniform(-1.3, 1.1), rand.uniform(-.7, .7)
        base, rows, at, angle = len(verts), 9, root.copy(), sag * .25
        for i in range(rows):
            f = i / (rows - 1)
            half = wide / 2 * (1 - f ** 2.5 * .8) * rand.uniform(.65, 1.2)
            lean = side * math.cos(twist * f) + down * math.sin(twist * f)
            for j in (-1, -.33, .33, 1):
                verts.append(tuple(at + lean * half * j + down * half * .35 * j * j * f))
            angle = max(-.1, sag * f + curl * f * f * 1.6)
            at = at + (out * math.cos(angle) + down * math.sin(angle)) * long / (rows - 1)
        for i in range(rows - 1):
            for j in range(3):
                k = base + i * 4 + j
                faces.append([k, k + 1, k + 5, k + 4])
    uvs = [[(verts[v][0], verts[v][2]) for v in f] for f in faces]
    o = common.mesh(name, verts, faces, uvs, paint)
    mod = o.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness, mod.offset = .0016, 0


def lip(name, a, b, down, seed, deep=.045, proud=.06):
    """The slab's open edge from a to b: a concrete band standing a little below the soffit, its arris broken."""
    a, b, down = Vector(a), Vector(b), Vector(down).normalized()
    along = b - a
    side = along.cross(down).normalized()
    n = max(2, round(along.length / .025))
    rand = random.Random(seed)
    verts, faces = [], []
    for i in range(n + 1):
        p = a + along * (i / n)
        bite = max(0, fbm(p * 7 + Vector((seed, 0, 0)), 3) - .02)
        low = proud - min(proud - .004, bite * .2) + rand.uniform(-.003, .003)
        w = .03 + rand.uniform(-.004, .004)
        for s, h in ((-w, -.02), (-w, low * .75), (-w * .6, low), (w * .6, low - bite * .02), (w, low * .7), (w, -.02)):
            verts.append(tuple(p + side * s + down * h))
    for i in range(n):
        for k in range(6):
            u, v = i * 6 + k, i * 6 + (k + 1) % 6
            faces.append([u, u + 6, v + 6, v])
    faces += [list(range(6))[::-1], [n * 6 + k for k in range(6)]]
    uvs = [[(verts[v][0] + verts[v][2], verts[v][1]) for v in f] for f in faces]
    common.mesh(name, verts, faces, uvs, edge, smooth=False)
    # Stones of the mix standing out of the broken arris.
    stones, lumps = [], []
    for k in range(int(along.length * 46)):
        p = a + along * rand.random() + down * (rand.uniform(.012, proud * .8)) + side * rand.choice((-1, 1)) * rand.uniform(.027, .032)
        r = rand.uniform(.004, .011)
        base = len(stones)
        for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)):
            stones.append(tuple(p + Vector(d) * r * rand.uniform(.6, 1.3)))
        for f in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)):
            lumps.append([base + i for i in f])
    common.mesh(name + '-stones', stones, lumps, [[(stones[v][0], stones[v][1]) for v in f] for f in lumps], edge, smooth=False)


def flight(tag, low, half, rise, seed, back):
    # Under the second flight, which climbs east from the half landing.
    end = TURN + 8 * TREAD
    y0, y1 = half - .21, half + 8 * rise - .21
    z0, z1 = MID + .052, SOUTH - .006
    run = (end - TURN, y1 - y0, 0)
    out = (y1 - y0, -(end - TURN), 0)
    skin('soffit-' + tag, (TURN, y0, z0), run, (0, 0, z1 - z0), out, seed)
    lip('edge-' + tag, (TURN, y0, z0 + .016), (end, y1, z0 + .016), out, seed + 1)
    if back:
        ya, yb = low + (ENTRY - TURN) / TREAD * rise - .21, low - .21
        z0, z1 = NORTH + .006, MID - .057
        run = (ENTRY - TURN, yb - ya, 0)
        out = (yb - ya, -(ENTRY - TURN), 0)
        skin('back-' + tag, (TURN, ya, z0), run, (0, 0, z1 - z0), out, seed + 2)
        lip('back-edge-' + tag, (TURN, ya, z1 - .016), (ENTRY, yb, z1 - .016), out, seed + 3)


flight('g', FIRST, 1.44, .18, 3, False)
flight('1', SECOND, 4.24, .17, 11, True)
for tag, floor, half, seed in (('g', SECOND, 1.44, 21), ('1', THIRD, 4.24, 31)):
    # The ceiling under the landing above, and the lip of that slab over the well.
    y = floor - .2
    skin('ceiling-' + tag, (ENTRY, y, NORTH), (EAST - ENTRY, 0, 0), (0, 0, SOUTH - NORTH), (0, -1, 0), seed, bare=.07)
    # Where both coats have gone, the slab's own concrete shows, not a flat hole.
    skin('bare-' + tag, (ENTRY, y, NORTH), (EAST - ENTRY, 0, 0), (0, 0, SOUTH - NORTH), (0, -1, 0), seed, bare=9, cell=.3, lies=.0012, finish=edge)
    flaps('flaps-' + tag, (ENTRY, y, NORTH), (EAST - ENTRY, 0, 0), (0, 0, SOUTH - NORTH), (0, -1, 0), seed + 9, 46)
    lip('ceiling-edge-' + tag, (ENTRY + .018, y, NORTH), (ENTRY + .018, y, SOUTH), (0, -1, 0), seed + 1, proud=.045)
    skin('half-' + tag, (WEST, half - .18, NORTH), (TURN - WEST, 0, 0), (0, 0, SOUTH - NORTH), (0, -1, 0), seed + 2, bare=.05)

# One root node by the part's name, which is how the game asks for it.
import bpy
# The 1/F storey's skins go under a second root, so the game can repeat them on 2/F and 3/F.
parts = list(bpy.context.scene.collection.objects)
roots = {name: bpy.data.objects.new(name, None) for name in ('stair-peel', 'stair-peel-1')}
for root in roots.values():
    bpy.context.scene.collection.objects.link(root)
for o in parts:
    o.parent = roots['stair-peel-1' if '1' in o.name.split('.')[0].split('-') else 'stair-peel']
common.export('stair-peel')
