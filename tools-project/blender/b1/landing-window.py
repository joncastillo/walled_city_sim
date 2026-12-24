# The 1/F landing window: a timber frame in the reveal inside the bars, a sill, one casement shut and one swung
# back against the wall. The joinery follows the green windows of P38.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/landing-window.py
import os, sys, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
import common

# mei-building: inner face of the east wall, and the stair window hole on each floor.
X, FROM, TO, SILL, HEAD = -1.6, -3.6, -2.7, 1.0, 2.1
common.reset()
rnd = random.Random(1041)
paint = common.material('window-paint', '#ffffff', .7, .02, 'tools-project/blender/b1/maps/frame.png')
iron = common.material('window-iron', '#453f36', .55, .65)
glass = common.material('window-glass', '#ffffff', .22, .0, 'tools-project/blender/b1/maps/glass_flat.png')
card = common.material('window-card', '#ffffff', .92, 0, 'tools-project/blender/b1/maps/card_flat.png')
sets = {k: ([], [], []) for k in ('wood', 'iron', 'glass', 'card')}


def bar(kind, a, b, thick, y0, y1):
    """A slab from plan point a to plan point b (x, z), 'thick' across, y0 to y1."""
    verts, faces, uvs = sets[kind]
    d = Vector((b[0] - a[0], b[1] - a[1]))
    n = Vector((-d.y, d.x)).normalized() * thick / 2
    d_n = n.normalized()
    ring = [(a[0] - n.x, a[1] - n.y), (b[0] - n.x, b[1] - n.y), (b[0] + n.x, b[1] + n.y), (a[0] + n.x, a[1] + n.y)]
    base = len(verts)
    for y in (y0, y1):
        verts.extend((x, y, z) for x, z in ring)
    u0, v0 = rnd.random(), rnd.random()
    upright = y1 - y0 > d.length
    for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        faces.append(tuple(base + i for i in f))
        out = []
        for i in f:
            x, y, z = verts[base + i]
            s = ((x - a[0]) * d.x + (z - a[1]) * d.y) / d.length  # distance along the bar
            t = (x - a[0]) * d_n.x + (z - a[1]) * d_n.y
            out.append(((x + z + s) / 1.1 + u0, y / 2.1 + v0) if upright else ((y + t * 60) / 1.1 + u0, s / 2.1 + v0))
        uvs.append(out)


def rod(p, q, r, sides=8):
    verts, faces, uvs = sets['iron']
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


# The frame in the reveal, its mullion post, and a sill board with a lip over the wall.
x = X + .028
for z in (FROM + .022, TO - .022):
    bar('wood', (x, z - .022), (x, z + .022), .056, SILL, HEAD)
for y0, y1 in ((SILL, SILL + .045), (HEAD - .045, HEAD)):
    bar('wood', (x, FROM + .044), (x, TO - .044), .056, y0, y1)
bar('wood', (X - .006, FROM - .045), (X - .006, TO + .045), .085, SILL - .032, SILL + .002)
bar('wood', (X - .006, FROM - .02), (X - .006, TO + .02), .03, SILL - .075, SILL - .032)
# A plain architrave round the other three sides.
for z in (FROM - .022, TO + .022):
    bar('wood', (X - .009, z - .022), (X - .009, z + .022), .016, SILL + .002, HEAD + .05)
bar('wood', (X - .009, FROM - .06), (X - .009, TO + .06), .022, HEAD, HEAD + .06)


TRANSOM = HEAD - .36


def reeded(a, b, y0, y1):
    """The lower panes are ribbed glass (P38): upright half-rounds, dull with dirt in the grooves, on the room side."""
    d = Vector((b[0] - a[0], b[1] - a[1]))
    n = Vector((-d.y, d.x)).normalized() * .004
    if n.x > 0:
        n = -n
    count = max(3, round(d.length / .017))
    verts, faces, uvs = sets['glass']
    for k in range(count):
        base, u = len(verts), rnd.random() * .45
        for j in range(5):
            f = (k + .08 + .84 * j / 4) / count
            out = n * (.35 + math.sin(math.pi * j / 4))
            for y in (y0, y1):
                verts.append((a[0] + d.x * f + out.x, y, a[1] + d.y * f + out.y))
        for j in range(4):
            i = base + j * 2
            faces.append((i, i + 2, i + 3, i + 1))
            uvs.append([(u + .012 * j, 0), (u + .012 * (j + 1), 0), (u + .012 * (j + 1), .5), (u + .012 * j, .5)])


tape = []


def patch(a, b, y0, y1):
    """Carton torn by hand and taped over a lost pane: ragged, bellied, not quite square in the sash."""
    d = Vector((b[0] - a[0], b[1] - a[1]))
    n = Vector((-d.y, d.x)).normalized()
    if n.x > 0:
        n = -n
    verts, faces, uvs = sets['card']
    base, nu, nv = len(verts), 14, 12
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            edge = i in (0, nu) or j in (0, nv)
            du = (rnd.uniform(-.05, .035) if i in (0, nu) else 0) + .04 * (v - .5)
            dv = (rnd.uniform(-.06, .03) if j in (0, nv) else 0) - .05 * (u - .5)
            if i == nu and j > nv - 4:
                du -= .06 * (j - nv + 4)  # a corner torn right away
            belly = .006 + .012 * math.sin(math.pi * u) * math.sin(math.pi * v) + (rnd.uniform(-.001, .002) if edge else 0)
            verts.append((a[0] + d.x * (u + du) + n.x * belly, y0 + (y1 - y0) * (v + dv), a[1] + d.y * (u + du) + n.y * belly))
    for j in range(nv):
        for i in range(nu):
            k = base + j * (nu + 1) + i
            faces.append((k, k + 1, k + nu + 2, k + nu + 1))
            uvs.append([((i + du) / nu, (j + dv) / nv) for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1))])
    # Brown tape, lifting, across three corners and down one side.
    for u, v, du, dv in ((.09, .9, .12, .1), (.08, .1, .13, -.11), (.92, .08, -.11, -.1), (.02, .55, .0, .2)):
        side = Vector((-dv, du)).normalized() * .05
        ring = []
        for su, sv in ((u - du - side.x, v - dv - side.y), (u + du - side.x, v + dv - side.y), (u + du + side.x, v + dv + side.y), (u - du + side.x, v - dv + side.y)):
            lift = .022 + rnd.uniform(-.002, .003)
            ring.append((a[0] + d.x * su + n.x * lift, y0 + (y1 - y0) * sv, a[1] + d.y * su + n.y * lift))
        tape.append(ring)


def top_light():
    """A fixed light the full width of the opening over the casements: four panes, one smashed."""
    y0, y1 = TRANSOM, HEAD - .046
    bar('wood', (x - .004, FROM + .044), (x - .004, TO - .044), .046, y0 - .014, y0 + .026)
    w = (TO - FROM - .088) / 4
    for k in range(4):
        z0 = FROM + .044 + w * k
        if k:
            bar('wood', (x - .002, z0 - .011), (x - .002, z0 + .011), .03, y0 + .026, y1)
        if k != 2:
            made = len(sets['glass'][2])
            bar('glass', (x, z0 + .009), (x, z0 + w - .009), .005, y0 + .022, y1 + .004)
            cu, cv = (k % 2) * .5, .5 * (k > 1)
            for face in range(made, len(sets['glass'][2])):
                square = [(cu, cv), (cu + .5, cv), (cu + .5, cv + .5), (cu, cv + .5)]
                sets['glass'][2][face] = square if face - made in (2, 4) else [square[0]] * 4
            continue
        verts, faces, uvs = sets['glass']
        for shard in (((0, 0), (.62, 0), (.34, .2), (.3, .5), (.12, .36), (0, .8)), ((1, 0), (1, .55), (.82, .22)), ((1, 1), (.4, 1), (.66, .8), (.92, .66))):
            base = len(verts)
            for su, sv in shard:
                verts.append((x, y0 + .026 + (y1 - y0 - .026) * sv, z0 + .01 + (w - .02) * su))
            faces.append(tuple(range(base, base + len(shard))))
            uvs.append([(su * .5, sv * .5) for su, sv in shard])


def casement(a, b, panes, outward):
    """A sash from plan point a (hinge) to b; panes top to bottom are 'glass', 'card' or None."""
    along = lambda s: (a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s)
    wide = math.dist(a, b)
    s = .048 / wide
    y0, y1 = SILL + .05, TRANSOM - .014
    bar('wood', along(0), along(s), .032, y0, y1)
    bar('wood', along(1 - s), along(1), .032, y0, y1)
    bar('wood', along(s), along(1 - s), .03, y0, y0 + .07)
    bar('wood', along(s), along(1 - s), .03, y1 - .048, y1)
    step = (y1 - .048 - y0 - .07) / 3
    for i, what in enumerate(panes):
        low = y1 - .048 - (i + 1) * step
        if i < 2:
            bar('wood', along(s), along(1 - s), .022, low - .011, low + .011)
        if what == 'card':
            patch(along(s), along(1 - s), low + .008, low + step - .008)
        elif what:
            made = len(sets[what][2])
            bar(what, along(s), along(1 - s), .005 if what == 'glass' else .009, low + .008, low + step - .008)
            cell = rnd.randrange(4) if what == 'glass' else 0
            cu, cv = (cell % 2) * .5, (cell // 2) * .5
            for face in range(made, len(sets[what][2])):
                square = [(0, 0), (1, 0), (1, 1), (0, 1)]
                if what == 'glass':
                    square = [(cu + a * .5, cv + b * .5) for a, b in square]
                sets[what][2][face] = square if face - made in (2, 4) else [square[0]] * 4
            if i == 2:
                reeded(along(s), along(1 - s), low + .012, low + step - .012)
        else:
            # What is left of the pane: two slivers in the corner of the sash.
            verts, faces, uvs = sets['glass']
            # Jagged shards still puttied in along the foot, one side and a top corner.
            gap, deep = 1 - 2 * s, step - .016
            for shard in (((0, 0), (.46, 0), (.3, .13), (.33, .28), (.17, .2), (.09, .66), (0, .5)),
                          ((.52, 0), (1, 0), (1, .74), (.86, .36), (.9, .3), (.66, .22)),
                          ((0, 1), (0, .8), (.13, .9), (.3, 1))):
                base = len(verts)
                for su, sv in shard:
                    p = along(s + gap * su)
                    verts.append((p[0], low + .008 + deep * sv, p[1]))
                faces.append(tuple(range(base, base + len(shard))))
                uvs.append([(su * .5, sv * .5) for su, sv in shard])
    for y in (y0 + .13, y1 - .13):
        rod((a[0], y - .045, a[1]), (a[0], y + .045, a[1]), .01)


mid = (FROM + TO) / 2
top_light()
casement((x - .006, FROM + .046), (x - .006, mid), ('glass', 'card', 'glass'), False)
# Open: swung right back, lying almost flat on the wall beyond the jamb.
hinge = (X - .022, TO - .032)
open_end = (X - .052, TO - .032 + .41)
casement(hinge, open_end, ('glass', None, 'glass'), True)
# The hook that holds it, a turn-button on the shut one and the pegged stay on the sill.
hook = [(X - .012, 1.62, TO + .43), (X - .07, 1.615, TO + .40), (X - .058, 1.6, open_end[1] - .03)]
for p, q in zip(hook, hook[1:]):
    rod(p, q, .0055, 6)
rod((X - .02, 1.55, mid - .03), (X - .02, 1.55, mid + .035), .007, 6)
rod((X - .02, SILL + .012, mid - .2), (X - .02, SILL + .012, mid + .12), .005, 6)

# A tin drip hood over the head, and a wire mesh panel nailed across the top of the opening behind the sashes.
hood = sets['iron']
base = len(hood[0])
for z in (FROM - .08, TO + .08):
    hood[0].extend([(X - .002, HEAD + .14, z), (X - .1, HEAD + .085, z), (X - .1, HEAD + .065, z), (X - .002, HEAD + .122, z)])
hood[1].extend([(base, base + 4, base + 5, base + 1), (base + 1, base + 5, base + 6, base + 2), (base + 2, base + 6, base + 7, base + 3), (base, base + 1, base + 2, base + 3), (base + 4, base + 7, base + 6, base + 5)])
for k in range(33):
    z = FROM + .044 + (TO - FROM - .088) * k / 32
    rod((X + .06, HEAD - .34, z), (X + .06, HEAD - .045, z), .0016, 4)
for k in range(9):
    y = HEAD - .34 + .295 * k / 8
    rod((X + .06, y, FROM + .044), (X + .06, y, TO - .044), .0016, 4)
rod((X + .058, HEAD - .34, FROM + .044), (X + .058, HEAD - .34, TO - .044), .006, 6)
# Flat iron brackets hold the hood, and a full-width transom rail carries the mesh.
for z in (FROM - .05, mid, TO + .05):
    rod((X - .002, HEAD + .065, z), (X - .09, HEAD + .074, z), .006, 6)
    rod((X - .002, HEAD + .045, z), (X - .07, HEAD + .07, z), .005, 6)
bar('wood', (X + .046, FROM + .044), (X + .046, TO - .044), .024, HEAD - .372, HEAD - .338)
# Rust weeping from the hinge screws on to the sill.
wood = None
for kind, finish, name in (('wood', paint, 'landing-window'), ('iron', iron, 'landing-window-iron'), ('glass', glass, 'landing-window-glass'), ('card', card, 'landing-window-card')):
    verts, faces, uvs = sets[kind]
    o = common.mesh(name, verts, faces, uvs if kind in ('wood', 'glass', 'card') else None, finish, smooth=False)
    if wood is None:
        wood = o
    else:
        o.parent = wood
import bmesh
bm = bmesh.new()
bm.from_mesh(wood.data)
bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .15], cuts=7, use_grid_fill=True)
bm.to_mesh(wood.data)
bm.free()
layer = wood.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i, vert in enumerate(wood.data.vertices):
    x, y, z = vert.co.x, vert.co.z, -vert.co.y
    grime = max(0, noise.noise(Vector((x * 9, y * 4, z * 8))))
    k = .66 - .42 * grime - .3 * max(0, 1 - (y - SILL + .08) / .3) - .18 * math.exp(-((y - 1.5) / .12) ** 2)
    k = max(.2, min(1, k))
    rust = max(0, noise.noise(Vector((x * 3, y * 2.3, z * 17))) - .2)
    layer.data[i].color = (k, k * (.95 - .5 * rust), k * (.84 - .7 * rust), 1)
# The carton has drunk the rain: a brown tide at the foot, mildew, and grease where it was pushed home.
patched = next(c for c in wood.children if c.name.startswith('landing-window-card'))
shade = patched.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
low = min(v.co.z for v in patched.data.vertices)
for i, vert in enumerate(patched.data.vertices):
    px, y, z = vert.co.x, vert.co.z, -vert.co.y
    tide = low + .09 + .035 * noise.noise(Vector((z * 18, y * 3, 2)))
    k = .72 - .5 * max(0, noise.noise(Vector((z * 11, y * 9, 5)))) - (.22 if y < tide else 0) - .2 * math.exp(-((y - tide) / .012) ** 2)
    k = max(.25, k + .12 * noise.noise(Vector((z * 70, y * 70, 9))))
    shade.data[i].color = (k, k * .9, k * .76, 1)
tv = [p for ring in tape for p in ring]
brown = common.material('window-tape', '#6e5634', .45, 0)
strip = common.mesh('landing-window-tape', tv, [tuple(range(i, i + 4)) for i in range(0, len(tv), 4)], None, brown, smooth=False)
strip.parent = wood
common.export('landing-window')
