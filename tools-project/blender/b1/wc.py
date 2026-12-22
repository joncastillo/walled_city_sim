# The two first floor toilets of Mei's building, after U15: blender -b -t 4 --factory-startup --python wc.py -- pan cistern
# Each name makes components/architecture/b1-parts/wc-<name>.glb with the nodes <name>0 (the acupuncturist's home) and
# <name>1 (the clinic). Coordinates are the game's (x, y up, z); +z is the back wall. The maps in maps/wc-*.png were
# painted with tools-project/textures/h3.py.
import bpy, os, sys, math, random
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

F, CEIL = 2.88, 5.40
WET = F + .05                      # the raised wet floor
ROOMS = [(-6.20, -5.10), (-4.90, -3.80)]
Z0, Z1 = 1.85, 3.05
VENTS = [(-5.95, -5.60), (-4.40, -4.05)]
PAN_Z, PAN_L = 2.62, .56
made = {}


def mat(name, color='#808080', rough=.8, metal=0.0, image=None):
    if name not in made:
        made[name] = common.material('wc-' + name, color, rough, metal,
                                     image and 'tools-project/blender/b1/maps/wc-%s.png' % image)
    return made[name]


def node(name):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    return o


def mesh(parent, name, verts, faces, uvs, finish, smooth=False, bevel=0):
    o = common.mesh(name, [tuple(v) for v in verts], faces, uvs, finish, smooth)
    o.parent = parent
    if bevel:
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0001)
        bm.to_mesh(o.data)
        bm.free()
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width, m.segments, m.limit_method = bevel, 3, 'ANGLE'
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def quad(parent, name, pts, uv, finish):
    return mesh(parent, name, pts, [(0, 1, 2, 3)], [uv], finish)


def box(parent, name, a, b, finish, bevel=0, scale=.6, taper=0):
    """a and b are opposite corners. taper narrows the bottom in x."""
    (x0, y0, z0), (x1, y1, z1) = a, b
    v = [(x0 + taper, y0, z0), (x1 - taper, y0, z0), (x1 - taper, y0, z1), (x0 + taper, y0, z1),
         (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    uvs = []
    for f in faces:
        p = [v[i] for i in f]
        flat = [max(q[k] for q in p) - min(q[k] for q in p) for k in range(3)]
        k = flat.index(min(flat))
        i, j = [(2, 1), (0, 2), (0, 1)][k]
        uvs.append([(q[i] / scale, q[j] / scale) for q in p])
    return mesh(parent, name, v, faces, uvs, finish, False, bevel)


def tube(parent, name, pts, r, finish, sides=10, caps=True):
    pts = [Vector(p) for p in pts]
    verts, faces, uvs, side, d = [], [], [], Vector((1, 0, 0)), 0
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = side - t * side.dot(t)
        if side.length < .1:
            side = Vector((0, 0, 1)) - t * t.z
        side.normalize()
        up = t.cross(side)
        for k in range(sides):
            a = math.tau * k / sides
            verts.append(p + side * math.cos(a) * r + up * math.sin(a) * r)
    for i in range(len(pts) - 1):
        step = (pts[i + 1] - pts[i]).length
        for k in range(sides):
            j = (k + 1) % sides
            faces.append((i * sides + k, i * sides + j, (i + 1) * sides + j, (i + 1) * sides + k))
            uvs.append([(k / sides, d / .5), ((k + 1) / sides, d / .5), ((k + 1) / sides, (d + step) / .5), (k / sides, (d + step) / .5)])
        d += step
    if caps:
        for ring in (range(sides - 1, -1, -1), range((len(pts) - 1) * sides, len(pts) * sides)):
            faces.append(tuple(ring))
            uvs.append([(.5, .5)] * sides)
    return mesh(parent, name, verts, faces, uvs, finish, True)


def bend(pts, r=.05, n=6):
    """Round the corners of a pipe run."""
    out = [Vector(pts[0])]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        a, b, c = Vector(a), Vector(b), Vector(c)
        p, q = b + (a - b).normalized() * min(r, (a - b).length / 2), b + (c - b).normalized() * min(r, (c - b).length / 2)
        for i in range(n + 1):
            t = i / n
            out.append(p.lerp(b, t).lerp(b.lerp(q, t), t))
    out.append(Vector(pts[-1]))
    return out


def lathe(parent, name, centre, profile, finish, sides=32, squash=1.0, uvscale=(2, 1)):
    """profile is (radius, height) from the outside bottom up and over the lip to the inside bottom."""
    cx, cy, cz = centre
    verts, faces, uvs = [], [], []
    for r, h in profile:
        for k in range(sides):
            a = math.tau * k / sides
            verts.append((cx + math.cos(a) * r, cy + h, cz + math.sin(a) * r * squash))
    n = len(profile) - 1
    for i in range(n):
        for k in range(sides):
            j = (k + 1) % sides
            faces.append((i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j, i * sides + j))
            u0, u1, v0, v1 = k / sides * uvscale[0], (k + 1) / sides * uvscale[0], i / n * uvscale[1], (i + 1) / n * uvscale[1]
            uvs.append([(u0, v0), (u0, v1), (u1, v1), (u1, v0)])
    return mesh(parent, name, verts, faces, uvs, finish, True)


def outline(s=1.0, dz=0.0, n=56):
    """The pan seen from above, wide at the back and waisted, anticlockwise."""
    out = []
    for k in range(n):
        t = math.tau * k / n
        c, q = math.cos(t), math.sin(t)
        z = math.copysign(abs(q) ** .8, q)
        # Wide and round at the wall, narrower in front, with a shallow waist that sits a little to one side.
        w = .108 + .068 * (z + 1) / 2
        w *= 1 - (.13 if c > 0 else .09) * math.exp(-((z + .08 - .06 * (c < 0)) / .26) ** 2)
        out.append((math.copysign(abs(c) ** .72, c) * w * s * (1 + .012 * math.sin(3 * t + 1)), z * PAN_L / 2 * s + dz))
    return out


def shade(o, f):
    """Darken by vertex colour, so a hollow reads as one under the game's flat fill light."""
    col = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for k, v in enumerate(o.data.vertices):
        c = f(k)
        col.data[k].color = (c, c, c, 1)


def ringed(parent, name, verts, n, count, finish, uv):
    faces, uvs = [], []
    for r in range(count - 1):
        for k in range(n):
            j = (k + 1) % n
            faces.append((r * n + k, (r + 1) * n + k, (r + 1) * n + j, r * n + j))
            uvs.append([uv(r, k), uv(r + 1, k), uv(r + 1, k + 1), uv(r, k + 1)])
    return mesh(parent, name, verts, faces, uvs, finish, True)


def pan(i, root):
    cx = sum(ROOMS[i]) / 2
    n = 56
    # A broad glazed rim a little proud of the floor, then one hollow falling to the trap near the back.
    rings = [(1.015, -.002, 0), (1.0, .012, 0), (.955, .019, 0), (.85, .019, 0), (.80, .012, 0), (.755, -.006, .002),
             (.66, -.026, .012), (.52, -.038, .034), (.36, -.045, .066), (.2, -.048, .098)]
    dark = [1, 1, 1, 1, .95, .82, .66, .52, .38, .24]
    verts = [(cx + x, WET + h, PAN_Z + z) for s, h, dz in rings for x, z in outline(s, dz, n)]
    last = len(rings) - 1
    bowl = ringed(root, 'bowl', verts, n, len(rings), mat('pan', rough=.1, image='pan'), lambda r, k: (2 * k / n, r / last))
    shade(bowl, lambda k: dark[k // n])
    mesh(root, 'outfall', verts[last * n:], [tuple(range(n - 1, -1, -1))], [[(.5, .5)] * n], mat('pit', '#0c0a07', .4))
    # A thin ragged line of mortar where the floor meets the ware.
    random.seed(11 + i)
    jag = [1.06 + random.random() * .03 for _ in range(n)]
    lip = [(cx + x * m, WET + h, PAN_Z + z * (1 + (m - 1) * .5)) for grow, h in ((1.0, .0008), (.955, .006), (.93, .011))
           for (x, z), m in zip(outline(1.0, 0, n), [j * grow if grow == 1.0 else grow * 1.065 for j in jag])]
    ringed(root, 'mortar', lip, n, 3, mat('mortar', '#5a5347', .9), lambda r, k: (k / n, r / 2))
    water = [(cx + x, WET - .041, PAN_Z + z) for x, z in outline(.34, .082, n)]
    mesh(root, 'water', water, [tuple(range(n - 1, -1, -1))], [[(0, 0)] * n], mat('water', '#4a3f24', .02, .5))
    for k in range(7):
        x, z = cx + (random.random() - .5) * .09, PAN_Z + .06 + random.random() * .1
        box(root, 'debris', (x, WET - .041, z), (x + .006 + random.random() * .012, WET - .039, z + .004), mat('debris', '#8d8468', .8))


def cistern(i, root):
    cx = sum(ROOMS[i]) / 2
    ware, iron = mat('cistern', rough=.12, image='cistern'), mat('iron', rough=.55, metal=.4, image='iron')
    pale = mat('flush', rough=.5, metal=.3, image='flush')
    y0, y1, front, back = F + 1.28, F + 1.585, Z1 - .2, Z1 - .012
    body = box(root, 'tank', (cx - .25, y0, front), (cx + .25, y1, back), ware, .032, taper=.022)
    uv = body.data.uv_layers[0].data
    for poly in body.data.polygons:
        for li in poly.loop_indices:
            v = body.data.vertices[body.data.loops[li].vertex_index].co
            uv[li].uv = ((cx + .25 - v.x) / .5, (v.z - y0) / (y1 - y0))
    box(root, 'lid', (cx - .262, y1 - .004, front - .014), (cx + .262, y1 + .036, back), mat('enamel', rough=.12, image='enamel'), .014)
    lip = Z1 - .085
    tube(root, 'flush', bend([(cx, y0 + .01, lip), (cx, F + .62, lip), (cx, F + .5, lip + .012), (cx, F + .18, lip + .012),
                              (cx, WET + .02, PAN_Z + PAN_L / 2 - .005)], .07), .022, pale)
    for y in (y0 - .012, F + .62):
        lathe(root, 'collar', (cx, y - .025, lip), [(.022, 0), (.033, .004), (.033, .045), (.022, .05)], pale, 16)
    lathe(root, 'band', (cx, F + .9, lip), [(.022, 0), (.028, .003), (.028, .02), (.022, .023)], mat('rust', '#5a3a26', .7, .3), 16)
    tube(root, 'stud', [(cx, F + .912, lip), (cx, F + .912, Z1 - .004)], .007, iron, 8)
    # The supply comes down on the right (-x), with a stop tap.
    x = cx - .315
    tube(root, 'supply', bend([(cx - .235, y1 - .08, Z1 - .08), (x, y1 - .08, Z1 - .08), (x, y1 - .02, Z1 - .032),
                               (x, CEIL, Z1 - .032)], .035), .017, mat('blackiron', '#27231f', .55, .5))
    for y in (F + 1.9, F + 2.35):
        box(root, 'saddle', (x - .032, y, Z1 - .05), (x + .032, y + .022, Z1 - .004), iron, .004)
    lathe(root, 'tap', (x, F + 1.99, Z1 - .032), [(.017, 0), (.03, .006), (.03, .055), (.017, .062)], mat('rust', '#5a3a26', .7, .3), 14)
    cord = mat('cord', '#4c473d', .8)
    knob = mat('knob', '#cfc9b4', .6)
    tube(root, 'lever', [(cx - .245, y1 - .035, front + .05), (cx - .295, y1 - .03, front + .045)], .008, knob)
    tube(root, 'cord', bend([(cx - .295, y1 - .03, front + .045), (cx - .322, y1 - .07, front + .05), (cx - .33, F + 1.28, front + .07),
                             (cx - .32, F + 1.12, front + .075), (cx - .324, F + 1.01, front + .08)], .07), .0022, cord, 6)
    lathe(root, 'pull', (cx - .324, F + .945, front + .08), [(.001, 0), (.012, .008), (.013, .024), (.006, .052), (.003, .066)], knob, 12)


def holes(i):
    """Two plain openings side by side over the cistern, as in U15."""
    cx = sum(ROOMS[i]) / 2
    return [(cx - .19, cx - .014), (cx + .014, cx + .19)], F + 1.74, F + 1.885


def vent(i, root):
    openings, y0, y1 = holes(i)
    dark, mesh_, grime = mat('ventdark', '#100e0c', .95), mat('mesh', '#37332c', .7, .3), mat('mortar', '#5a5347', .9)
    random.seed(21 + i)
    for x0, x1 in openings:
        quad(root, 'dark', [(x1, y0, Z1 - .0058), (x0, y0, Z1 - .0058), (x0, y1, Z1 - .0058), (x1, y1, Z1 - .0058)], [(0, 0)] * 4, dark)
        for k in range(1, 12):
            x = x0 + (x1 - x0) * k / 12
            tube(root, 'wire', [(x, y0, Z1 - .0068), (x, y1, Z1 - .0068)], .0009, mesh_, 4, False)
        for k in range(1, 10):
            y = y0 + (y1 - y0) * k / 10
            tube(root, 'wire', [(x0, y, Z1 - .0069), (x1, y, Z1 - .0069)], .0009, mesh_, 4, False)
        # Chipped plaster round the edge.
        ring = [(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)]
        for (px, py), (qx, qy) in zip(ring, ring[1:]):
            pts = [(px + (qx - px) * k / 8 + (random.random() - .5) * .004, py + (qy - py) * k / 8 + (random.random() - .5) * .004, Z1 - .0065) for k in range(9)]
            tube(root, 'edge', pts, .0042, grime, 5, False)


def walls(i, root):
    x0, x1 = ROOMS[i]
    cx, e, high = (x0 + x1) / 2, .005, CEIL - F
    finish = mat('wall%d' % i, rough=.88, image='wall%d' % i)
    wide = high / 2
    openings, vy0, vy1 = holes(i)
    a, b = openings[0][0], openings[1][1]

    def face(p, q, start, hole=None):
        px, pz, qx, qz = *p, *q
        length = math.hypot(qx - px, qz - pz)

        def piece(s0, s1, h0, h1):
            if s1 - s0 < .001 or h1 - h0 < .001:
                return
            at = lambda s, h: (px + (qx - px) * s / length, F + h, pz + (qz - pz) * s / length)
            uv = lambda s, h: ((start + s) / wide, h / high)
            quad(root, 'wall', [at(s0, h0), at(s1, h0), at(s1, h1), at(s0, h1)], [uv(s0, h0), uv(s1, h0), uv(s1, h1), uv(s0, h1)], finish)
        if not hole:
            return piece(0, length, 0, high)
        s0, s1, h0, h1 = hole
        piece(0, s0, 0, high)
        piece(s1, length, 0, high)
        piece(s0, s1, 0, h0)
        piece(s0, s1, h1, high)

    # Seen from inside: the back wall, the right (-x), the door wall and the left.
    face((x1 - e, Z1 - e), (x0 + e, Z1 - e), 0, (x1 - e - b, x1 - e - a, vy0 - F, vy1 - F))
    face((x0 + e, Z1 - e), (x0 + e, Z0 + e), 1.3)
    face((x0 + e, Z0 + e), (x1 - e, Z0 + e), .45, (cx - .36 - x0 - e, cx + .36 - x0 - e, 0, 2.05))
    face((x1 - e, Z0 + e), (x1 - e, Z1 - e), .9)
    # The strip of wall between the two openings.
    quad(root, 'mullion', [(openings[1][0], vy0, Z1 - e), (openings[0][1], vy0, Z1 - e), (openings[0][1], vy1, Z1 - e), (openings[1][0], vy1, Z1 - e)],
         [(.5, .7), (.52, .7), (.52, .76), (.5, .76)], finish)


def floor(i, root):
    x0, x1 = ROOMS[i]
    cx = (x0 + x1) / 2
    finish = mat('floor', rough=.22, image='floor')
    edge = [(x0, Z0), (x1, Z0), (x1, Z1), (x0, Z1)]
    hole = [(cx + x, PAN_Z + z) for x, z in outline(1.015)]
    flat = edge + hole
    tris = tessellate_polygon([[Vector((x, z, 0)) for x, z in edge], [Vector((x, z, 0)) for x, z in hole]])
    uv = lambda x, z: ((x1 - x if i else x - x0) / 1.2, (z - Z0) / 1.2)
    mesh(root, 'floor', [(x, WET, z) for x, z in flat], [tuple(t) for t in tris], [[uv(*flat[k]) for k in t] for t in tris], finish)
    door = [(cx - .36, Z0 - .05), (cx + .36, Z0 - .05)]
    quad(root, 'sill', [(door[0][0], WET, Z0 - .05), (door[1][0], WET, Z0 - .05), (door[1][0], WET, Z0), (door[0][0], WET, Z0)],
         [(0, 0), (.6, 0), (.6, .04), (0, .04)], finish)
    quad(root, 'step', [(door[0][0], F, Z0 - .05), (door[1][0], F, Z0 - .05), (door[1][0], WET, Z0 - .05), (door[0][0], WET, Z0 - .05)],
         [(0, 0), (.6, 0), (.6, .04), (0, .04)], finish)
    # A rounded cement fillet where the floor meets the walls.
    for p, q in (((x0, Z1), (x1, Z1)), ((x0, Z0 + .06), (x0, Z1)), ((x1, Z0 + .06), (x1, Z1))):
        random.seed(int(p[0] * 100 + q[1] * 10))
        pts = [(p[0] + (q[0] - p[0]) * k / 24 + (random.random() - .5) * .012, WET - .014 + random.random() * .014,
                p[1] + (q[1] - p[1]) * k / 24 + (random.random() - .5) * .012) for k in range(25)]
        tube(root, 'fillet', pts, .034, mat('fillet', '#3d3930', .7), 8)


def ceiling(i, root):
    x0, x1 = ROOMS[i]
    y = CEIL - .005
    uv = lambda x, z: ((x - x0) / 1.4 + i * .4, (z - Z0) / 1.4)
    pts = [(x0, y, Z0), (x1, y, Z0), (x1, y, Z1), (x0, y, Z1)]
    quad(root, 'ceiling', pts, [uv(p[0], p[2]) for p in pts], mat('ceil', rough=.95, image='ceil'))


def door(i, root):
    cx = sum(ROOMS[i]) / 2
    paint, iron = mat('door', rough=.5, image='door'), mat('iron', rough=.55, metal=.4, image='iron')
    a, b, top = cx - .36, cx + .36, F + 2.05
    for p, q in ((a - .065, a + .022), (b - .022, b + .065)):
        box(root, 'jamb', (p, F, Z0 - .075), (q, top, Z0 + .03), paint, .006, 1.2)
    box(root, 'head', (a - .065, top - .022, Z0 - .0755), (b + .065, top + .065, Z0 + .0305), paint, .006, 1.2)
    for p, q in ((a + .022, a + .034), (b - .034, b - .022)):
        box(root, 'stop', (p, WET, Z0 - .02), (q, top - .022, Z0), paint, .002, 1.2)
    # The leaf stands open inside, hung on the right (-x) jamb.
    x, z0, wide = a + .045, Z0 + .03, .63
    random.seed(3 + i)
    for k in range(4):
        z = z0 + wide * k / 4
        box(root, 'board', (x - .016, WET + .012 + random.random() * .012, z + .002), (x + .016, F + 2.0, z + wide / 4 - .002), paint, .004, .8)
    for y in (F + .28, F + 1.08, F + 1.78):
        box(root, 'ledge', (x + .015, y, z0 + .02), (x + .034, y + .085, z0 + wide - .02), paint, .005, .8)
    for y in (F + .32, F + 1.82):
        box(root, 'hinge', (x + .033, y, z0), (x + .039, y + .03, z0 + .2), iron, .002)
    box(root, 'bolt', (x + .034, F + 1.12, z0 + wide - .16), (x + .05, F + 1.14, z0 + wide - .02), iron, .003)
    tube(root, 'handle', bend([(x + .034, F + 1.0, z0 + wide - .07), (x + .062, F + 1.0, z0 + wide - .07),
                               (x + .062, F + .9, z0 + wide - .07), (x + .034, F + .9, z0 + wide - .07)], .012), .006, iron, 8)


def basin(i, root):
    x1, z = ROOMS[i][1], Z0 + .31
    ware, iron = mat('enamel', rough=.12, image='enamel'), mat('iron', rough=.55, metal=.4, image='iron')
    cx, y = x1 - .175, F + .68
    lathe(root, 'bowl', (cx, y, z), [(.001, .0), (.06, .004), (.12, .028), (.152, .075), (.166, .155), (.172, .166), (.166, .175),
                                      (.152, .172), (.138, .14), (.11, .075), (.06, .045), (.02, .038)], ware, 40, .95)
    lathe(root, 'rim', (cx, y + .16, z), [(.166, 0), (.176, .006), (.172, .017), (.163, .014)], mat('blue', '#24345c', .2), 40, .95)
    lathe(root, 'plug', (cx, y + .037, z), [(.022, 0), (.018, .004), (.001, .003)], mat('pit', '#14100b', .4), 16)
    for s in (-.11, .11):
        box(root, 'plate', (x1 - .012, y - .17, z + s - .018), (x1 - .004, y + .1, z + s + .018), iron, .002)
        box(root, 'arm', (x1 - .25, y + .032, z + s - .011), (x1 - .006, y + .052, z + s + .011), iron, .003)
        tube(root, 'stay', [(x1 - .008, y - .15, z + s), (x1 - .2, y + .036, z + s)], .009, iron, 8)
        for h in (-.14, .08):
            tube(root, 'screw', [(x1 - .016, y + h, z + s), (x1 - .012, y + h, z + s)], .008, mat('rust', '#5a3a26', .7, .3), 8)
    brass = mat('brass', '#8d7040', .35, .8)
    tube(root, 'tap', bend([(x1, F + 1.02, z), (x1 - .11, F + 1.02, z), (x1 - .12, F + .955, z)], .025), .013, brass)
    tube(root, 'key', [(x1 - .07, F + 1.025, z), (x1 - .07, F + 1.06, z)], .006, brass, 8)
    tube(root, 'cross', [(x1 - .07, F + 1.06, z - .028), (x1 - .07, F + 1.06, z + .028)], .006, brass, 8)
    for h, r in ((1.02, .03), (1.5, .026), (.42, .036)):
        tube(root, 'flange', [(x1 - .012, F + h, z), (x1 - .004, F + h, z)], r, brass if h == 1.02 else iron, 16)
    for p, q in (((x1 - .082, F + 1.02, z), (x1 - .058, F + 1.02, z)), ((x1 - .035, F + 1.02, z), (x1 - .022, F + 1.02, z))):
        tube(root, 'nut', [p, q], .019, brass, 6)
    for h in (1.25, 1.42):
        box(root, 'saddle', (x1 - .036, F + h, z - .022), (x1 - .004, F + h + .016, z + .022), iron, .004)
    tube(root, 'feed', bend([(x1 - .02, F + 1.02, z), (x1 - .02, F + 1.5, z), (x1, F + 1.5, z)], .02), .012, iron)
    tube(root, 'waste', bend([(cx, y + .005, z), (cx, F + .52, z), (cx + .05, F + .47, z), (cx + .07, F + .56, z),
                              (x1 - .05, F + .54, z), (x1, F + .42, z)], .035), .022, iron)


def shower(i, root):
    x1, z = ROOMS[i][1], Z1 - .42
    iron, brass = mat('iron', rough=.55, metal=.4, image='iron'), mat('brass', '#7d6438', .4, .8)
    pit = mat('pit', '#0c0a07', .4)
    x = x1 - .035
    # Up from an elbow in the wall, through an inline stop valve, to a bell rose.
    tube(root, 'riser', bend([(x1, F + .9, z), (x, F + .9, z), (x, F + 2.04, z), (x - .13, F + 2.05, z), (x - .19, F + 1.995, z)], .045), .0135, iron)
    tube(root, 'flange', [(x1 - .012, F + .9, z), (x1 - .004, F + .9, z)], .034, iron, 16)
    tube(root, 'union', [(x, F + .925, z), (x, F + .95, z)], .02, iron, 6)
    for y in (F + .98, F + 1.075):
        tube(root, 'nut', [(x, y, z), (x, y + .018, z)], .023, brass, 6)
    lathe(root, 'body', (x, F + .996, z), [(.016, 0), (.028, .02), (.03, .04), (.028, .06), (.016, .08)], brass, 14)
    tube(root, 'stem', [(x, F + 1.036, z), (x - .06, F + 1.036, z)], .008, brass, 8)
    hand = x - .062
    tube(root, 'wheel', [(hand, F + 1.036 + math.sin(a) * .033, z + math.cos(a) * .033) for a in [math.tau * k / 20 for k in range(21)]], .0055, brass, 8, False)
    for a in (0, math.pi / 2):
        tube(root, 'spoke', [(hand, F + 1.036 - math.sin(a) * .033, z - math.cos(a) * .033), (hand, F + 1.036 + math.sin(a) * .033, z + math.cos(a) * .033)], .0035, brass, 6)
    for y in (F + 1.35, F + 1.82):
        tube(root, 'strap', [(x1 - .003, y, z - .028), (x - .004, y, z - .017), (x - .019, y, z), (x - .004, y, z + .017), (x1 - .003, y, z + .028)], .005, iron, 8)
        for s in (-.03, .03):
            tube(root, 'screw', [(x1 - .011, y, z + s), (x1 - .004, y, z + s)], .007, iron, 8)
    top = (x - .2, F + 1.93, z)
    lathe(root, 'rose', top, [(.001, .0), (.058, .0), (.066, .006), (.062, .014), (.04, .026), (.018, .048), (.02, .056), (.013, .072)], iron, 24)
    for r, m in ((.0, 1), (.02, 8), (.042, 14)):
        for k in range(m):
            a = math.tau * k / m
            lathe(root, 'jet', (top[0] + math.cos(a) * r, top[1] - .0012, top[2] + math.sin(a) * r), [(.0042, 0), (.0005, 0)], pit, 8)


def bucket(i, root):
    x0 = ROOMS[i][0]
    cx, cz = x0 + .205, Z1 - .39
    red, water = mat('plastic', rough=.35, image='plastic'), mat('pailwater', '#5d645c', .02, .6)
    lathe(root, 'pail', (cx, WET, cz), [(.001, .004), (.122, .0), (.128, .02), (.158, .29), (.169, .296), (.168, .308), (.154, .308),
                                         (.148, .28), (.118, .022), (.001, .018)], red, 36, 1, (2, 1))
    lathe(root, 'water', (cx, WET + .225, cz), [(.1425, 0), (.001, 0)], water, 36)
    lathe(root, 'scum', (cx, WET + .2262, cz), [(.1428, 0), (.135, 0)], mat('mortar', '#8d8570', .7), 36)
    wire = mat('iron', rough=.55, metal=.4, image='iron')
    # Two lugs under the rim and a wire bail fallen against the front of the pail.
    for side in (-1, 1):
        box(root, 'lug', (cx + side * .157 - .012, WET + .255, cz - .018), (cx + side * .157 + .012, WET + .29, cz + .018), red, .006)
    arc = [(cx + math.cos(a) * .172, WET + .272 - math.sin(a) * .14, cz - math.sin(a) * .172) for a in [math.pi * k / 20 for k in range(21)]]
    tube(root, 'bail', arc, .0035, wire, 6)
    blue = mat('scoop', '#3d5874', .42)
    lathe(root, 'scoop', (cx + .035, WET + .2, cz - .015), [(.001, 0), (.05, .004), (.064, .055), (.071, .06), (.07, .066), (.058, .06), (.046, .012), (.001, .01)], blue, 24)
    tube(root, 'scoophandle', [(cx + .07, WET + .262, cz + .04), (cx + .1, WET + .31, cz + .12), (cx + .11, WET + .325, cz + .16)], .01, blue, 8)


def drain(i, root):
    x1 = ROOMS[i][1]
    cx, cz = x1 - .17, Z1 - .5
    iron, pit = mat('iron', rough=.6, metal=.4, image='iron'), mat('pit', '#0c0a07', .4)
    random.seed(31 + i)
    n = 30
    # A ragged mortar collar and damp ring, then a thin flange nearly flush with the floor.
    jag = [.1 + random.random() * .03 for _ in range(n)]
    ring = [(cx + math.cos(math.tau * k / n) * r, WET + h, cz + math.sin(math.tau * k / n) * r)
            for r_, h in ((None, .0006), (.084, .0035), (.072, .002)) for k in range(n) for r in [jag[k] if r_ is None else r_]]
    ringed(root, 'collar', ring, n, 3, mat('mortar', '#4a453a', .45), lambda r, k: (k / n, r / 2))
    lathe(root, 'flange', (cx, WET, cz), [(.073, .001), (.071, .0034), (.06, .0034), (.058, .001)], iron, 30)
    lathe(root, 'hole', (cx, WET + .001, cz), [(.059, 0), (.001, 0)], pit, 30)
    turn = .5 + i * 1.1
    for k in range(-2, 3):
        off = k * .021
        half = math.sqrt(.059 ** 2 - off ** 2)
        c, q = math.cos(turn), math.sin(turn)
        tube(root, 'bar', [(cx + off * c - t * q, WET + .002, cz + off * q + t * c) for t in (-half, half)], .0042, iron, 6)
    for k in range(9):
        a, r = random.random() * math.tau, random.random() * .045
        x, z = cx + math.cos(a) * r, cz + math.sin(a) * r
        tube(root, 'hair', [(x, WET + .006, z), (x + random.random() * .03 - .015, WET + .0065, z + random.random() * .03 - .015)], .0008, pit, 4)


PARTS = {'pan': pan, 'cistern': cistern, 'vent': vent, 'walls': walls, 'floor': floor, 'ceiling': ceiling, 'door': door,
         'basin': basin, 'shower': shower, 'bucket': bucket, 'drain': drain}

for name in sys.argv[sys.argv.index('--') + 1:]:
    common.reset()
    made.clear()
    for i in range(2):
        PARTS[name](i, node('%s%d' % (name, i)))
    common.export('wc-' + name)
