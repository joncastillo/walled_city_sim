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
STEP = .04                         # the cement step the squat pan is bedded in
made = {}
# Parts that scored as well or better without an H3-Image painting: they take the procedural maps of wc_flat_maps.py.
UNWRAPPED = {'pan', 'cistern', 'vent', 'walls', 'ceiling', 'door', 'basin', 'shower', 'bucket', 'drain'}
flat = False


def mat(name, color='#808080', rough=.8, metal=0.0, image=None):
    if name not in made:
        made[name] = common.material('wc-' + name, color, rough, metal,
                                     image and 'tools-project/blender/b1/maps/wc%s-%s.png' % ('f' if flat else '', image))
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
        w = .118 + .052 * (z + 1) / 2
        w *= 1 - .17 * math.exp(-((z - .02) / .24) ** 2)
        out.append((math.copysign(abs(c) ** .72, c) * w * s, z * PAN_L / 2 * s + dz))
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
    glaze = mat('pan', rough=.1, image='pan')
    rings = [(1.02, -.006, 0), (1.0, .012, 0), (.955, .024, 0), (.875, .025, 0), (.81, .014, 0), (.74, -.01, .006),
             (.58, -.033, .035), (.30, -.042, .085), (.11, -.045, .11)]
    n = 56
    verts = [(cx + x, WET + STEP + h, PAN_Z + z) for s, h, dz in rings for x, z in outline(s, dz, n)]
    last = len(rings) - 1
    ringed(root, 'bowl', verts, n, len(rings), glaze, lambda r, k: (2 * k / n, r / last))
    # No standing pool: the glaze runs down to the outlet, a short dark throat with the trap out of sight below.
    throat = verts[last * n:] + [(cx + x, WET - .085, PAN_Z + z) for x, z in outline(.085, .115, n)]
    ringed(root, 'throat', throat, n, 2, mat('pit', '#14100b', .4), lambda r, k: (2 * k / n, r))
    mesh(root, 'outfall', throat[n:], [tuple(range(n - 1, -1, -1))], [[(.5, .5)] * n], mat('pit', '#14100b', .4))
    # A ribbed cement footrest each side of the pan, its edges knocked round by years of use.
    stone = mat('footrest', '#7d776a', .8)
    # The pan is bedded in a step raised off the floor, so the floor's water stays out of it: a cement top with the
    # pan's opening, a rounded arris and three faces, the fourth being the back wall.
    screed = common.material('wc-plinth', '#8a857a', .65)
    half, front, top = .275, PAN_Z - .32, WET + STEP
    edge = [(cx - half, front), (cx + half, front), (cx + half, Z1 - .004), (cx - half, Z1 - .004)]
    hole = [(cx + x, PAN_Z + z) for x, z in outline(1.01)]
    both = edge + hole
    tris = tessellate_polygon([[Vector((x, z, 0)) for x, z in edge], [Vector((x, z, 0)) for x, z in hole]])
    uv = lambda x, z: ((x - cx) / 1.2 + .5, (z - Z0) / 1.2)
    mesh(root, 'steptop', [(x, top, z) for x, z in both], [tuple(t) for t in tris], [[uv(*both[k]) for k in t] for t in tris], screed)
    for k, ((ax, az), (bx, bz)) in enumerate(zip(edge[3:] + edge[:2], edge[:3])):
        quad(root, 'stepside', [(ax, WET - .002, az), (bx, WET - .002, bz), (bx, top, bz), (ax, top, az)],
             [(0, 0), (.5, 0), (.5, .04), (0, .04)], screed)
        tube(root, 'steparris', [(ax, top - .007, az), (bx, top - .007, bz)], .0085, screed, 8)
    for side in (-1, 1):
        x = cx + side * .221
        box(root, 'footrest', (x - .048, top - .004, PAN_Z - .15), (x + .048, top + .028, PAN_Z + .13), stone, .01)
        for k in range(6):
            zz = PAN_Z - .118 + k * .04
            tube(root, 'rib', [(x - .034, top + .029, zz), (x + .034, top + .029, zz)], .0055, stone, 8)


def cistern(i, root):
    cx = sum(ROOMS[i]) / 2
    ware, iron = mat('cistern', rough=.12, image='cistern'), mat('iron', rough=.55, metal=.4, image='iron')
    pale = mat('flushpaint', '#8d887c', .55, .15)
    y0, y1, front, back = F + 1.28, F + 1.585, Z1 - .2, Z1 - .012
    body = box(root, 'tank', (cx - .25, y0, front), (cx + .25, y1, back), ware, .032, taper=.022)
    uv = body.data.uv_layers[0].data
    for poly in body.data.polygons:
        for li in poly.loop_indices:
            v = body.data.vertices[body.data.loops[li].vertex_index].co
            uv[li].uv = ((cx + .25 - v.x) / .5, (v.z - y0) / (y1 - y0))
    # Two cast iron brackets carry the tank: a leg screwed to the wall, an arm under the bottom and a curved strut.
    for side in (-1, 1):
        x = cx + side * .175
        box(root, 'bracketleg', (x - .014, y0 - .17, Z1 - .016), (x + .014, y0 + .02, Z1 - .004), iron, .003)
        box(root, 'bracketarm', (x - .012, y0 - .016, front + .03), (x + .012, y0 - .001, Z1 - .012), iron, .003)
        box(root, 'bracketlip', (x - .012, y0 - .016, front + .014), (x + .012, y0 + .02, front + .03), iron, .003)
        tube(root, 'bracketstrut', bend([(x, y0 - .155, Z1 - .012), (x, y0 - .06, Z1 - .04), (x, y0 - .016, front + .05)], .07), .007, iron, 8)
        for h in (y0 - .14, y0 - .045):
            tube(root, 'bracketscrew', [(x, h, Z1 - .024), (x, h, Z1 - .016)], .007, mat('rust', '#5a3a26', .7, .3), 8)
    lid = box(root, 'lid', (cx - .252, y1 - .002, front - .005), (cx + .252, y1 + .02, back), ware, .009)
    for k, loop in enumerate(lid.data.uv_layers[0].data):
        loop.uv = (.3 + loop.uv[0] * .2, .15 + loop.uv[1] * .1)
    lip = Z1 - .085
    tube(root, 'flush', bend([(cx, y0 + .01, lip), (cx, F + .62, lip), (cx, F + .5, lip + .012), (cx, F + .18, lip + .012),
                              (cx, WET + STEP + .02, PAN_Z + PAN_L / 2 - .005)], .07), .022, pale)
    lathe(root, 'coupling', (cx, y0 - .05, lip), [(.022, 0), (.03, .004), (.03, .046), (.022, .05)], mat('knob', '#cfc9b4', .6), 16)
    lathe(root, 'joint', (cx, F + .6, lip), [(.022, 0), (.027, .003), (.027, .035), (.022, .038)], pale, 16)
    tube(root, 'stud', [(cx, F + .618, lip), (cx, F + .618, Z1 - .004)], .006, iron, 8)
    # The supply drops straight in behind the upper right corner (-x), with a brown stop valve partway.
    x, grey = cx - .275, mat('greyiron', '#3b3833', .55, .45)
    tube(root, 'supply', bend([(cx - .22, y1 - .05, Z1 - .03), (x, y1 - .05, Z1 - .03), (x, CEIL, Z1 - .03)], .035), .012, grey)
    for y in (F + 2.05, F + 2.4):
        box(root, 'saddle', (x - .024, y, Z1 - .045), (x + .024, y + .018, Z1 - .004), grey, .004)
    lathe(root, 'tap', (x, F + 1.9, Z1 - .03), [(.012, 0), (.025, .006), (.025, .05), (.012, .056)], mat('rust', '#5a3a26', .7, .3), 14)
    tube(root, 'taphandle', [(x, F + 1.925, Z1 - .03), (x - .045, F + 1.925, Z1 - .045)], .006, mat('rust', '#5a3a26', .7, .3), 8)
    cord = mat('cord', '#4c473d', .8)
    knob = mat('knob', '#cfc9b4', .6)
    tube(root, 'lever', [(cx - .245, y1 - .035, front + .05), (cx - .295, y1 - .03, front + .045)], .008, knob)
    tube(root, 'cord', bend([(cx - .295, y1 - .03, front + .045), (cx - .322, y1 - .07, front + .05), (cx - .33, F + 1.28, front + .07),
                             (cx - .32, F + 1.12, front + .075), (cx - .324, F + 1.01, front + .08)], .07), .0022, cord, 6)
    lathe(root, 'pull', (cx - .324, F + .945, front + .08), [(.001, 0), (.012, .008), (.013, .024), (.006, .052), (.003, .066)], knob, 12)


def holes(i):
    """Two plain openings side by side over the cistern, as in U15."""
    cx = sum(ROOMS[i]) / 2
    return [(cx - .204, cx - .014), (cx + .014, cx + .204)], F + 1.66, F + 1.835


def vent(i, root):
    openings, y0, y1 = holes(i)
    dark, grime = mat('ventdark', '#14110e', .95), mat('ventdust', '#26221d', .95)
    z = Z1 - .006
    random.seed(21 + i)
    for side, (x0, x1) in enumerate(openings):
        # The depth is painted on: four reveals in shade running back to a smaller dark panel.
        d = .026
        outer = [(x1, y0), (x0, y0), (x0, y1), (x1, y1)]
        inner = [(x1 - d, y0 + d), (x0 + d, y0 + d), (x0 + d, y1 - d * 1.5), (x1 - d, y1 - d * 1.5)]
        for k, tone in enumerate(('#8c826c', '#665e4f', '#3c372f', '#554e42')):
            j = (k + 1) % 4
            quad(root, 'reveal', [(*outer[k], z), (*outer[j], z), (*inner[j], z), (*inner[k], z)], [(0, 0)] * 4, mat('reveal%d' % k, tone, .95))
        quad(root, 'dark', [(*p, z) for p in inner], [(0, 0)] * 4, dark)
        for k in range(1, 7):
            x = x0 + d + (x1 - x0 - 2 * d) * k / 7
            tube(root, 'wire', [(x, y0 + d, z - .001), (x, y1 - d * 1.5, z - .001)], .001, grime, 4, False)
        # Slanted cement louvres, chipped unevenly, and two rusted bars set in front of them.
        slat, rust = mat('louvre', '#77705f', .9), mat('rust', '#5a3a26', .7, .3)
        for k in range(4):
            y = y0 + .012 + (y1 - y0 - .03) * k / 4
            sag = (random.random() - .5) * .005
            # The two were never kept alike: one has lost a louvre and has another broken loose at one end.
            if not side and k == 2:
                continue
            if not side and k == 1:
                sag = -.021
            mesh(root, 'louvre', [(x0 + .008, y, z - .022), (x1 - .008, y + sag, z - .022), (x1 - .008, y + .024 + sag, z - .003), (x0 + .008, y + .024, z - .003),
                                  (x0 + .008, y + .008, z - .022), (x1 - .008, y + .008 + sag, z - .022)],
                 [(0, 1, 2, 3), (4, 5, 1, 0)], [[(0, 0), (.2, 0), (.2, .03), (0, .03)]] * 2, slat)
        for x in (x0 + (x1 - x0) * .32, x0 + (x1 - x0) * .7):
            tube(root, 'bar', [(x, y0 + .002, z - .026), (x + .003, y1 - .004, z - .026)], .0042, rust, 6)
        if side:
            # Someone has stopped the draught with a wad of newspaper, and nailed a tin patch over one corner.
            paper = mat('newswad', '#a39a80', .95)
            for k in range(26):
                u, v = random.random(), random.random()
                c = Vector((x0 + .03 + u * (x1 - x0) * .62, y0 + .02 + v * .06 * (1.2 - u), z - .02 - random.random() * .012))
                s = .016 + random.random() * .018
                pts = [c + Vector((math.cos(a) * s * random.uniform(.5, 1.3), math.sin(a) * s * random.uniform(.4, 1), random.uniform(-.008, .008))) for a in [math.tau * m / 5 for m in range(5)]]
                mesh(root, 'wad', pts, [(0, 1, 2, 3, 4)], [[(p.x, p.y) for p in pts]], paper)
            tin = mat('tinpatch', '#6e6a5e', .45, .6)
            box(root, 'patch', (x1 - .085, y1 - .082, z - .033), (x1 - .006, y1 - .012, z - .029), tin, .001)
            for px, py in ((x1 - .078, y1 - .075), (x1 - .014, y1 - .075), (x1 - .078, y1 - .019), (x1 - .014, y1 - .019)):
                tube(root, 'nailhead', [(px, py, z - .037), (px, py, z - .032)], .004, rust, 8)
        else:
            # A cobweb's grey strands across the gap the louvre left.
            for k in range(9):
                tube(root, 'web', [(x0 + .02, y0 + .075 + random.random() * .03, z - .024), (x0 + .05 + random.random() * .12, y0 + .1 + random.random() * .05, z - .02)], .0005, mat('web', '#9a968c', .9), 3, False)
        # Dust lying on the sill and broken plaster along the edge.
        for k in range(14):
            px = x0 + random.random() * (x1 - x0 - .016)
            py = (y0 - .004 if k % 2 else y1 - .004) + random.random() * .006
            box(root, 'chip', (px, py, z - .002), (px + .006 + random.random() * .012, py + .004, z), mat('mortar', '#5a5347', .9))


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
    uv = (lambda x, z: ((z - Z0) / 1.2, (x1 - x) / 1.1)) if i else (lambda x, z: ((x - x0) / 1.1, (z - Z0) / 1.2))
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
    # A tongue inside the joints, so no slit shows between the boards, and a rusted tin sheet nailed over the foot.
    box(root, 'tongue', (x - .006, WET + .016, z0 + .004), (x + .006, F + 1.998, z0 + wide - .004), paint, 0, .9)
    tin = mat('rust', '#5a3a26', .7, .3)
    box(root, 'kick', (x + .0158, WET + .02, z0 + .025), (x + .019, WET + .2 + random.random() * .03, z0 + wide - .025), tin, .001)
    for k in range(6):
        box(root, 'nail', (x + .019, WET + .185, z0 + .05 + k * .105), (x + .022, WET + .193, z0 + .058 + k * .105), iron, .001)
    for k in range(4):
        z = z0 + wide * k / 4
        box(root, 'board', (x - .016, WET + .015, z + .0008), (x + .016, F + 2.0, z + wide / 4 - .0008), paint, .002, .9)
    box(root, 'ledge', (x + .0155, F + 1.08, z0 + .02), (x + .024, F + 1.155, z0 + wide - .02), paint, .002, .9)
    for y in (F + .32, F + 1.82):
        box(root, 'hinge', (x + .0158, y, z0), (x + .02, y + .032, z0 + .19), iron, .001)
    box(root, 'bolt', (x + .016, F + 1.2, z0 + wide - .16), (x + .032, F + 1.22, z0 + wide - .02), iron, .003)
    tube(root, 'handle', bend([(x + .016, F + 1.0, z0 + wide - .07), (x + .046, F + 1.0, z0 + wide - .07),
                               (x + .046, F + .9, z0 + wide - .07), (x + .016, F + .9, z0 + wide - .07)], .012), .006, iron, 8)


def basin(i, root):
    x1, z = ROOMS[i][1], Z0 + .31
    ware, iron = mat('enamel', rough=.12, image='enamel'), mat('iron', rough=.55, metal=.4, image='iron')
    cx, y = x1 - .175, F + .68
    lathe(root, 'bowl', (cx, y, z), [(.001, .0), (.06, .004), (.12, .028), (.152, .075), (.166, .155), (.172, .166), (.166, .175),
                                      (.152, .172), (.138, .14), (.11, .075), (.06, .045), (.02, .038)], ware, 40, .95)
    lathe(root, 'rim', (cx, y + .16, z), [(.166, 0), (.176, .006), (.172, .017), (.163, .014)], mat('blue', '#24345c', .2), 40, .95)
    lathe(root, 'strainer', (cx, y + .0372, z), [(.025, 0), (.021, .004), (.016, .0015)], mat('brass', '#8d7040', .25, .85), 20)
    lathe(root, 'plug', (cx, y + .0385, z), [(.016, 0), (.001, .0005)], mat('pit', '#14100b', .4), 16)
    for s in (-.11, .11):
        box(root, 'plate', (x1 - .012, y - .17, z + s - .018), (x1 - .004, y + .1, z + s + .018), iron, .002)
        tube(root, 'arm', bend([(x1 - .008, y + .075, z + s), (x1 - .09, y + .06, z + s * 1.45), (x1 - .2, y + .06, z + s * 1.35)], .03), .009, iron, 8)
        tube(root, 'stay', [(x1 - .008, y - .15, z + s), (x1 - .15, y + .058, z + s * 1.4)], .009, iron, 8)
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
    iron, brass = mat('galv', rough=.38, metal=.55, image='galv'), mat('brass', '#7d6438', .4, .8)
    pit = mat('pit', '#0c0a07', .4)
    x = x1 - .035
    # Up from an elbow in the wall, through an inline stop valve, to a bell rose.
    tube(root, 'riser', bend([(x1, F + .9, z), (x, F + .9, z), (x, F + 2.04, z), (x - .13, F + 2.05, z), (x - .19, F + 1.995, z)], .045), .0135, iron)
    tube(root, 'flange', [(x1 - .012, F + .9, z), (x1 - .004, F + .9, z)], .034, iron, 16)
    tube(root, 'union', [(x, F + .925, z), (x, F + .95, z)], .02, iron, 6)
    for y in (F + .98, F + 1.075):
        tube(root, 'nut', [(x, y, z), (x, y + .018, z)], .023, brass, 6)
    lathe(root, 'body', (x, F + .996, z), [(.016, 0), (.025, .006), (.025, .074), (.016, .08)], brass, 6)
    tube(root, 'bonnet', [(x - .02, F + 1.036, z), (x - .038, F + 1.036, z)], .018, brass, 6)
    tube(root, 'gland', [(x - .038, F + 1.036, z), (x - .046, F + 1.036, z)], .012, brass, 6)
    tube(root, 'stem', [(x, F + 1.036, z), (x - .062, F + 1.036, z)], .006, brass, 8)
    tube(root, 'hub', [(x - .058, F + 1.036, z), (x - .072, F + 1.036, z)], .01, brass, 8)
    hand = x - .062
    tube(root, 'wheel', [(hand, F + 1.036 + math.sin(a) * .033, z + math.cos(a) * .033) for a in [math.tau * k / 20 for k in range(21)]], .0055, brass, 8, False)
    for a in (0, math.pi / 2):
        tube(root, 'spoke', [(hand, F + 1.036 - math.sin(a) * .033, z - math.cos(a) * .033), (hand, F + 1.036 + math.sin(a) * .033, z + math.cos(a) * .033)], .0035, brass, 6)
    for y in (F + 1.35, F + 1.82):
        tube(root, 'strap', bend([(x1 - .004, y, z - .042), (x1 - .006, y, z - .019), (x - .014, y, z - .018), (x - .02, y, z), (x - .014, y, z + .018), (x1 - .006, y, z + .019), (x1 - .004, y, z + .042)], .008, 3), .006, iron, 8)
        for s in (-.036, .036):
            tube(root, 'screw', [(x1 - .016, y, z + s), (x1 - .004, y, z + s)], .008, brass, 6)
    # The hand wheel is painted red, or was; a bib tap below it fills the pail, and a wire tray holds the soap.
    red = mat('tapred', '#7a2318', .45, .2)
    tube(root, 'redwheel', [(hand - .007, F + 1.036 + math.sin(a) * .047, z + math.cos(a) * .047) for a in [math.tau * k / 24 for k in range(25)]], .0085, red, 8, False)
    for a in (math.pi / 4, math.pi * 3 / 4):
        tube(root, 'redspoke', [(hand - .007, F + 1.036 - math.sin(a) * .047, z - math.cos(a) * .047), (hand - .007, F + 1.036 + math.sin(a) * .047, z + math.cos(a) * .047)], .0048, red, 6)
    tube(root, 'redboss', [(hand - .002, F + 1.036, z), (hand - .02, F + 1.036, z)], .012, brass, 8)
    tube(root, 'bib', bend([(x, F + .915, z), (x - .07, F + .915, z), (x - .085, F + .862, z)], .022), .0115, brass, 10)
    tube(root, 'bibkey', [(x - .045, F + .92, z), (x - .045, F + .952, z)], .0055, brass, 8)
    tube(root, 'bibcross', [(x - .045, F + .952, z - .024), (x - .045, F + .952, z + .024)], .0055, red, 8)
    ty, tz = F + 1.2, z - .17
    for dx in (0, .035, .07):
        tube(root, 'trayrail', [(x1 - .008 - dx, ty, tz - .062), (x1 - .008 - dx, ty, tz + .062)], .0028, iron, 6)
    for dz in (-.062, -.02, .02, .062):
        tube(root, 'traybar', bend([(x1 - .004, ty + .03, tz + dz), (x1 - .006, ty - .002, tz + dz), (x1 - .083, ty - .002, tz + dz), (x1 - .085, ty + .018, tz + dz)], .008, 3), .0026, iron, 6)
    box(root, 'soap', (x1 - .07, ty + .001, tz - .035), (x1 - .022, ty + .027, tz + .038), mat('soap', '#c79a4a', .35), .01)
    top = (x - .2, F + 1.93, z)
    lathe(root, 'rose', top, [(.001, .0), (.058, .0), (.066, .006), (.062, .014), (.04, .026), (.018, .048), (.02, .056), (.013, .072)], iron, 24)
    for r, m in ((.0, 1), (.02, 8), (.042, 14)):
        for k in range(m):
            a = math.tau * k / m
            lathe(root, 'jet', (top[0] + math.cos(a) * r, top[1] - .0012, top[2] + math.sin(a) * r), [(.0042, 0), (.0005, 0)], pit, 8)


def bucket(i, root):
    x0 = ROOMS[i][0]
    cx, cz = x0 + .19, Z1 - .28
    red = mat('plastic', rough=.35, image='plastic')
    lathe(root, 'pail', (cx, WET, cz), [(.001, .004), (.122, .0), (.128, .02), (.1365, .085), (.142, .09), (.141, .097), (.1455, .15), (.15, .2),
                                         (.156, .205), (.155, .213), (.158, .286), (.17, .292), (.174, .303), (.167, .312), (.154, .308),
                                         (.148, .28), (.118, .022), (.001, .018)], red, 36, 1, (2, 1))
    lathe(root, 'water', (cx, WET + .225, cz), [(.1422, 0), (.001, 0)], common.water('wc-pailwater'), 36)
    common.meniscus('wc-meniscus', (cx, WET + .2252, cz), .1425).parent = root
    wire = mat('iron', rough=.55, metal=.4, image='iron')
    # Two lugs under the rim and a wire bail fallen against the front of the pail.
    for side in (-1, 1):
        box(root, 'lug', (cx + side * .157 - .012, WET + .255, cz - .018), (cx + side * .157 + .012, WET + .29, cz + .018), red, .006)
    arc = [(cx + math.cos(a) * .172, WET + .272 - math.sin(a) * .14, cz - math.sin(a) * .172) for a in [math.pi * k / 20 for k in range(21)]]
    tube(root, 'bail', arc, .0035, wire, 6)
    blue = mat('scoop', '#3d5874', .42)
    lathe(root, 'scoop', (cx + .05, WET + .252, cz + .01), [(.001, 0), (.045, .004), (.063, .05), (.069, .058), (.067, .064), (.06, .058), (.046, .014), (.001, .009)], blue, 24)
    tube(root, 'scoophandle', bend([(cx + .095, WET + .308, cz + .045), (cx + .14, WET + .318, cz + .08), (cx + .185, WET + .325, cz + .112)], .02), .012, blue, 8)


def drain(i, root):
    x1 = ROOMS[i][1]
    cx, cz = x1 - .17, Z1 - .5
    iron, pit = mat('iron', rough=.6, metal=.4, image='iron'), mat('pit', '#0c0a07', .4)
    random.seed(31 + i)
    n = 48
    # A soft-edged cement patch dished to a bevelled ring.
    ph = random.random() * 6
    edge = [.115 * (1 + .12 * math.sin(3 * a + ph) + .07 * math.sin(7 * a + ph * 2)) for a in [math.tau * k / n for k in range(n)]]
    ring = [(cx + math.cos(math.tau * k / n) * r, WET + h, cz + math.sin(math.tau * k / n) * r)
            for r_, h in ((None, .0004), (.095, .0025), (.078, .0012)) for k in range(n) for r in [edge[k] if r_ is None else r_]]
    # The very picture and mapping of the floor round it (floor()), or the patch reads as a pad laid on top.
    screed = made.setdefault('floor', common.material('wc-floor', roughness=.22, image='tools-project/blender/b1/maps/wc-floor.png'))
    x0 = ROOMS[i][0]

    def laid(r, k):
        x, _, z = ring[r * n + k % n]
        return ((x1 - x if i else x - x0) / 1.2, (z - Z0) / 1.2)
    patch = ringed(root, 'collar', ring, n, 3, screed, laid)
    lathe(root, 'flange', (cx, WET, cz), [(.078, .001), (.075, .007), (.064, .008), (.058, .002)], iron, 30)
    lathe(root, 'hole', (cx, WET + .001, cz), [(.059, 0), (.001, 0)], pit, 30)
    turn = .5 + i * 1.1
    for k in range(-2, 3):
        off = k * .021
        half = math.sqrt(.059 ** 2 - off ** 2)
        c, q = math.cos(turn), math.sin(turn)
        tube(root, 'bar', [(cx + off * c - t * q, WET + .0038, cz + off * q + t * c) for t in (-half, half)], .0065, iron, 6)
    for k in range(9):
        a, r = random.random() * math.tau, random.random() * .045
        x, z = cx + math.cos(a) * r, cz + math.sin(a) * r
        tube(root, 'hair', [(x, WET + .006, z), (x + random.random() * .03 - .015, WET + .0065, z + random.random() * .03 - .015)], .0008, pit, 4)


def seated(i, root):
    """A sit-on pan some households put in: pedestal and bowl, hinged seat with the lid up, low cistern, short flush bend."""
    cx = sum(ROOMS[i]) / 2
    # Far enough out from the wall that the raised lid, 9 degrees past upright, stops short of the tank's face.
    z = Z1 - .48
    ware, inner = mat('pan', rough=.1, image='pan'), mat('cistern', rough=.12, image='cistern')
    wood = mat('joinery-seat', '#2a1710', .22, 0.0)
    brassy, pale = mat('rust', '#5a3a26', .7, .3), mat('flushpaint', '#8d887c', .55, .15)
    # The old squat pan's hole made good with a low cement plinth.
    plinth = [(cx + x, WET + h, PAN_Z + pz) for s, h in ((1.16, -.012), (1.12, .012), (1.02, .016), (.001, .016)) for x, pz in outline(s, 0, 56)]
    ringed(root, 'plinth', plinth, 56, 4, mat('floor', rough=.5, image='floor'), lambda r, k: (.3 + plinth[r * 56 + k % 56][0] - cx, .3 + plinth[r * 56 + k % 56][2] - PAN_Z))
    # Foot, waist and bowl in one turning, over the rim and down inside to the water.
    lathe(root, 'bowl', (cx, WET, z), [(.118, 0), (.122, .018), (.098, .045), (.078, .11), (.082, .17), (.118, .23), (.158, .29), (.175, .34),
                                        (.178, .372), (.17, .384), (.15, .386), (.134, .374), (.126, .345), (.105, .28), (.07, .215), (.052, .2)],
          inner, 48, 1.18, (.4, .16))
    lathe(root, 'still', (cx, WET, z), [(.085, .247), (.001, .247)], common.water('wc-seatwater'), 48, 1.18)
    lathe(root, 'throat', (cx, WET, z), [(.052, .2), (.001, .17)], mat('pit', '#14100b', .4), 32, 1.18)
    # The back of the pan, a ledge that takes the seat hinges and the flush.
    ledge = box(root, 'ledge', (cx - .12, WET + .3, z + .16), (cx + .12, WET + .384, Z1 - .13), inner, .024, .5)
    for loop in ledge.data.uv_layers[0].data:
        loop.uv = (.3 + loop.uv[0] * .2, .15 + loop.uv[1] * .1)
    for side in (-1, 1):
        lathe(root, 'bolt', (cx + side * .095, WET, z + .03), [(.016, 0), (.016, .012), (.009, .02), (.001, .022)], brassy, 14)
    # The seat: a rounded wooden ring lying on the rim, and its lid stood open against the tank.
    lathe(root, 'seat', (cx, WET + .386, z), [(.128, .004), (.134, .022), (.15, .028), (.174, .025), (.184, .012), (.18, .002), (.128, .004)],
          wood, 56, 1.18, (4, 1))
    for side in (-1, 1):
        tube(root, 'hinge', [(cx + side * .07, WET + .4, z + .2), (cx + side * .07, WET + .42, z + .232)], .012, brassy, 10)
    tube(root, 'pin', [(cx - .095, WET + .42, z + .232), (cx + .095, WET + .42, z + .232)], .006, brassy, 8)
    n = 48
    lean = math.radians(9)
    lid = []
    for r, deep in ((.001, -.012), (.12, -.012), (.165, -.008), (.176, .004), (.165, .012), (.001, .012)):
        for k in range(n):
            a = math.tau * k / n
            up = .21 + math.sin(a) * r * 1.16
            lid.append((cx + math.cos(a) * r, WET + .42 + up * math.cos(lean) - deep * math.sin(lean), z + .222 + up * math.sin(lean) + deep * math.cos(lean)))
    ringed(root, 'lid', lid, n, 6, wood, lambda r, k: (3 * k / n, r / 5))
    # The low tank with its overhanging lid and side lever, and the bend that feeds the pan.
    y0, y1 = WET + .64, WET + .95
    tank = box(root, 'tank', (cx - .23, y0, Z1 - .175), (cx + .23, y1, Z1 - .012), inner, .03, .46, .016)
    uv = tank.data.uv_layers[0].data
    for poly in tank.data.polygons:
        for li in poly.loop_indices:
            v = tank.data.vertices[tank.data.loops[li].vertex_index].co
            uv[li].uv = ((cx + .23 - v.x) / .46, (v.z - y0) / (y1 - y0))
    top = box(root, 'tanklid', (cx - .246, y1 - .002, Z1 - .19), (cx + .246, y1 + .032, Z1 - .008), inner, .012, .5)
    for loop in top.data.uv_layers[0].data:
        loop.uv = (.3 + loop.uv[0] * .2, .15 + loop.uv[1] * .1)
    tube(root, 'lever', [(cx - .15, y1 - .07, Z1 - .176), (cx - .15, y1 - .07, Z1 - .2), (cx - .085, y1 - .082, Z1 - .202)], .008, pale, 10)
    tube(root, 'bend', bend([(cx, y0 + .01, Z1 - .09), (cx, WET + .34, Z1 - .09), (cx, WET + .34, Z1 - .17)], .06), .024, pale, 14)
    lathe(root, 'collar', (cx, y0 - .045, Z1 - .09), [(.026, 0), (.034, .004), (.034, .042), (.026, .046)], brassy, 16)
    grey = mat('greyiron', '#3b3833', .55, .45)
    tube(root, 'supply', bend([(cx - .2, y0 + .02, Z1 - .08), (cx - .2, y0 - .1, Z1 - .08), (cx - .29, y0 - .1, Z1 - .03), (cx - .29, CEIL, Z1 - .03)], .03), .012, grey)
    lathe(root, 'tap', (cx - .29, y0 + .08, Z1 - .03), [(.012, 0), (.025, .006), (.025, .05), (.012, .056)], brassy, 14)
    tube(root, 'taphandle', [(cx - .29, y0 + .105, Z1 - .03), (cx - .335, y0 + .105, Z1 - .045)], .006, brassy, 8)


OUT = common.OUT
PARTS = {'seated': seated, 'pan': pan, 'cistern': cistern, 'vent': vent, 'walls': walls, 'floor': floor, 'ceiling': ceiling, 'door': door,
         'basin': basin, 'shower': shower, 'bucket': bucket, 'drain': drain}

# 'name' builds the part as it ships. 'name:flat' and 'name:h3' build one side of the comparison into .local/wc/.
for arg in sys.argv[sys.argv.index('--') + 1:]:
    name, _, variant = arg.partition(':')
    flat = variant == 'flat' or (not variant and name in UNWRAPPED)
    out = os.path.join(common.ROOT, '.local', 'wc', variant) if variant else OUT
    common.OUT = out
    common.reset()
    made.clear()
    for i in range(2):
        PARTS[name](i, node('%s%d' % (name, i)))
    common.export('wc-' + name)
