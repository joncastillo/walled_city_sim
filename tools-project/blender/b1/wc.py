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


def pan(i, root):
    cx = sum(ROOMS[i]) / 2
    glaze = mat('pan', rough=.1, image='pan')
    rings = [(1.015, -.002, 0), (1.0, .007, 0), (.965, .011, 0), (.915, .01, 0), (.87, .002, 0), (.80, -.014, .004),
             (.68, -.031, .016), (.46, -.042, .055), (.18, -.047, .105)]
    n = 56
    verts = [(cx + x, WET + h, PAN_Z + z) for s, h, dz in rings for x, z in outline(s, dz, n)]
    faces, uvs = [], []
    for r in range(len(rings) - 1):
        for k in range(n):
            j = (k + 1) % n
            faces.append((r * n + k, (r + 1) * n + k, (r + 1) * n + j, r * n + j))
            v0, v1 = r / (len(rings) - 1), (r + 1) / (len(rings) - 1)
            uvs.append([(2 * k / n, v0), (2 * k / n, v1), (2 * (k + 1) / n, v1), (2 * (k + 1) / n, v0)])
    mesh(root, 'bowl', verts, faces, uvs, glaze, True)
    hole = (len(rings) - 1) * n
    mesh(root, 'outfall', verts[hole:], [tuple(range(n - 1, -1, -1))], [[(.5, .5)] * n], mat('pit', '#14100b', .4))
    # Floor cement and black grime lap over the outside edge of the ware.
    lip = [(cx + x, WET + h, PAN_Z + z) for s, h in ((1.085, .0005), (1.03, .0095), (.978, .0125)) for x, z in outline(s, 0, n)]
    faces, uvs = [], []
    for r in range(2):
        for k in range(n):
            j = (k + 1) % n
            faces.append((r * n + k, (r + 1) * n + k, (r + 1) * n + j, r * n + j))
            uvs.append([(lip[a][0] / 1.2, lip[a][2] / 1.2) for a in faces[-1]])
    mesh(root, 'grime', lip, faces, uvs, mat('floor', rough=.22, image='floor'), True)
    water = [(cx + x, WET - .034, PAN_Z + z) for x, z in outline(.56, .042, n)]
    mesh(root, 'water', water, [tuple(range(n - 1, -1, -1))], [[(0, 0)] * n], mat('water', '#332c1c', .02, .35))


def cistern(i, root):
    cx = sum(ROOMS[i]) / 2
    ware, iron = mat('cistern', rough=.12, image='cistern'), mat('iron', rough=.55, metal=.4, image='iron')
    pale = mat('flush', '#8d8b7d', .45, .3)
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
    box(root, 'clip', (cx - .035, F + .9, lip - .028), (cx + .035, F + .93, Z1 - .004), iron, .004)
    # The supply comes down on the right (-x), with a stop tap.
    x = cx - .315
    tube(root, 'supply', bend([(cx - .235, y1 - .08, Z1 - .08), (x, y1 - .08, Z1 - .08), (x, y1 - .02, Z1 - .032),
                               (x, CEIL, Z1 - .032)], .035), .017, iron)
    for y in (F + 1.9, F + 2.35):
        box(root, 'saddle', (x - .032, y, Z1 - .05), (x + .032, y + .022, Z1 - .004), iron, .004)
    lathe(root, 'tap', (x, F + 1.99, Z1 - .032), [(.017, 0), (.03, .006), (.03, .055), (.017, .062)], mat('rust', '#6b3d22', .7, .3), 14)
    cord = mat('cord', '#d8d4c4', .7)
    tube(root, 'lever', [(cx - .245, y1 - .035, front + .05), (cx - .295, y1 - .03, front + .045)], .008, cord)
    tube(root, 'cord', bend([(cx - .295, y1 - .03, front + .045), (cx - .335, y1 - .07, front + .05), (cx - .352, F + 1.3, front + .07),
                             (cx - .335, F + 1.05, front + .075), (cx - .34, F + .86, front + .08)], .09), .004, cord, 6)
    lathe(root, 'pull', (cx - .34, F + .79, front + .08), [(.001, 0), (.016, .008), (.017, .03), (.008, .065), (.005, .075)], cord, 12)


def vent(i, root):
    a, b = VENTS[i]
    wood, dark = mat('ventframe', '#6f6a58', .8), mat('ventdark', '#17140f', .95)
    y0, y1, mid = F + 1.7, F + 2.05, (a + b) / 2
    for x0, x1 in ((a, mid - .014), (mid + .014, b)):
        quad(root, 'dark', [(x1, y0, Z1 - .006), (x0, y0, Z1 - .006), (x0, y1, Z1 - .006), (x1, y1, Z1 - .006)], [(0, 0)] * 4, dark)
        for k in range(1, 4):
            x = x0 + (x1 - x0) * k / 4
            tube(root, 'bar', [(x, y0, Z1 - .012), (x, y1, Z1 - .012)], .0045, mat('iron', rough=.55, metal=.4, image='iron'), 6)
        for y in (y0 + .09, y0 + .24):
            box(root, 'slat', (x0, y, Z1 - .016), (x1, y + .012, Z1 - .006), dark)
    for p, q in (((a - .02, y0 - .02), (b + .02, y0)), ((a - .02, y1), (b + .02, y1 + .02)), ((a - .02, y0), (a, y1)),
                 ((b, y0), (b + .02, y1)), ((mid - .014, y0), (mid + .014, y1))):
        box(root, 'frame', (p[0], p[1], Z1 - .028), (q[0], q[1], Z1 - .004), wood, .004)


def walls(i, root):
    x0, x1 = ROOMS[i]
    cx, e, high = (x0 + x1) / 2, .005, CEIL - F
    finish = mat('wall%d' % i, rough=.88, image='wall%d' % i)
    wide = high / 2
    a, b = VENTS[i]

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
    face((x1 - e, Z1 - e), (x0 + e, Z1 - e), 0, (x1 - e - b, x1 - e - a, 1.7, 2.05))
    face((x0 + e, Z1 - e), (x0 + e, Z0 + e), 1.3)
    face((x0 + e, Z0 + e), (x1 - e, Z0 + e), .45, (cx - .36 - x0 - e, cx + .36 - x0 - e, 0, 2.05))
    face((x1 - e, Z0 + e), (x1 - e, Z1 - e), .9)
    # The reveals of the vent.
    for x in (a, b):
        quad(root, 'reveal', [(x, F + 1.7, Z1 - e), (x, F + 1.7, Z1 + .05), (x, F + 2.05, Z1 + .05), (x, F + 2.05, Z1 - e)],
             [(0, .68), (.05, .68), (.05, .82), (0, .82)], finish)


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
        tube(root, 'fillet', [(p[0], WET - .006, p[1]), (q[0], WET - .006, q[1])], .024, finish, 8)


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
    for p, q in ((a - .045, a + .022), (b - .022, b + .045)):
        box(root, 'jamb', (p, F, Z0 - .075), (q, top, Z0 + .014), paint, .006, 1.2)
    box(root, 'head', (a - .045, top - .022, Z0 - .0755), (b + .045, top + .05, Z0 + .0145), paint, .006, 1.2)
    # The leaf stands open inside, hung on the right (-x) jamb.
    x, z0, wide = a + .045, Z0 + .012, .64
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
    for s in (-.1, .1):
        tube(root, 'bracket', [(x1, y + .05, z + s), (x1 - .2, y + .05, z + s * .75)], .009, iron, 8)
        tube(root, 'stay', [(x1, y - .15, z + s), (x1 - .15, y + .045, z + s * .8)], .007, iron, 8)
    brass = mat('brass', '#8d7040', .35, .8)
    tube(root, 'tap', bend([(x1, F + 1.02, z), (x1 - .11, F + 1.02, z), (x1 - .12, F + .955, z)], .025), .013, brass)
    tube(root, 'key', [(x1 - .07, F + 1.025, z), (x1 - .07, F + 1.06, z)], .006, brass, 8)
    tube(root, 'cross', [(x1 - .07, F + 1.06, z - .028), (x1 - .07, F + 1.06, z + .028)], .006, brass, 8)
    tube(root, 'feed', bend([(x1 - .02, F + 1.02, z), (x1 - .02, F + 1.5, z), (x1, F + 1.5, z)], .02), .012, iron)
    tube(root, 'waste', bend([(cx, y + .005, z), (cx, F + .52, z), (cx + .05, F + .47, z), (cx + .07, F + .56, z),
                              (x1 - .05, F + .54, z), (x1, F + .42, z)], .035), .018, iron)


def shower(i, root):
    x1, z = ROOMS[i][1], Z1 - .42
    iron = mat('iron', rough=.55, metal=.4, image='iron')
    x = x1 - .03
    tube(root, 'riser', bend([(x1, F + .95, z), (x, F + .95, z), (x, F + 2.04, z), (x - .13, F + 2.05, z),
                              (x - .2, F + 1.99, z)], .045), .0135, iron)
    for y in (F + 1.35, F + 1.82):
        box(root, 'clip', (x - .02, y, z - .03), (x1 - .003, y + .018, z + .03), iron, .003)
    lathe(root, 'rose', (x - .205, F + 1.945, z), [(.001, -.002), (.056, 0), (.062, .012), (.02, .04), (.012, .055)], iron, 20)
    lathe(root, 'valve', (x, F + 1.03, z), [(.014, 0), (.024, .006), (.024, .05), (.014, .056)], mat('brass', '#8d7040', .35, .8), 14)
    for a, b in (((x - .02, F + 1.055, z - .045), (x - .02, F + 1.055, z + .045)), ((x - .02, F + 1.01, z), (x - .02, F + 1.1, z))):
        tube(root, 'wheel', [a, b], .0065, mat('red', '#7e2b1f', .5), 8)


def bucket(i, root):
    x0 = ROOMS[i][0]
    cx, cz = x0 + .205, Z1 - .39
    red, water = mat('plastic', rough=.35, image='plastic'), mat('water', '#1d1a12', .03)
    lathe(root, 'pail', (cx, WET, cz), [(.001, .004), (.122, .0), (.128, .02), (.158, .29), (.169, .296), (.168, .308), (.154, .308),
                                         (.148, .28), (.118, .022), (.001, .018)], red, 36, 1, (2, 1))
    lathe(root, 'water', (cx, WET + .225, cz), [(.1425, 0), (.001, 0)], water, 36)
    wire = mat('iron', rough=.55, metal=.4, image='iron')
    arc = [(cx + math.cos(a) * .165, WET + .285 - math.sin(a) * .035, cz - math.sin(a) * .175) for a in [math.pi * k / 16 for k in range(17)]]
    tube(root, 'bail', arc, .004, wire, 6)
    blue = mat('scoop', '#2f567f', .35)
    lathe(root, 'scoop', (cx + .04, WET + .23, cz - .02), [(.001, 0), (.05, .004), (.064, .055), (.068, .06), (.058, .058), (.046, .012), (.001, .01)], blue, 20)
    tube(root, 'scoophandle', [(cx - .015, WET + .28, cz + .005), (cx - .13, WET + .37, cz + .07), (cx - .165, WET + .385, cz + .085)], .011, blue, 8)


def drain(i, root):
    x1 = ROOMS[i][1]
    cx, cz = x1 - .17, Z1 - .5
    iron, pit = mat('iron', rough=.55, metal=.4, image='iron'), mat('pit', '#14100b', .4)
    lathe(root, 'collar', (cx, WET, cz), [(.085, -.002), (.078, .006), (.064, .007), (.06, .001)], iron, 28)
    lathe(root, 'hole', (cx, WET + .0015, cz), [(.062, 0), (.001, 0)], pit, 28)
    for k in range(-2, 3):
        half = math.sqrt(.062 ** 2 - (k * .022) ** 2)
        box(root, 'bar', (cx + k * .022 - .0045, WET + .001, cz - half), (cx + k * .022 + .0045, WET + .006, cz + half), iron, .0015)


PARTS = {'pan': pan, 'cistern': cistern, 'vent': vent, 'walls': walls, 'floor': floor, 'ceiling': ceiling, 'door': door,
         'basin': basin, 'shower': shower, 'bucket': bucket, 'drain': drain}

for name in sys.argv[sys.argv.index('--') + 1:]:
    common.reset()
    made.clear()
    for i in range(2):
        PARTS[name](i, node('%s%d' % (name, i)))
    common.export('wc-' + name)
