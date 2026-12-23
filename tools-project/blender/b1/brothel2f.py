# The 2/F brothel parts: two iron beds, the dressing stand, drawer chest, bedside stool, red lantern, the
# two booth linings and the timberwork of the partitions. Each node is built in its own prop coordinates (y up, front
# +z), matching components/household/brothel/index.ts, after the two pink rooms of public/references/arranz.jpg.
#   python tools-project/blender/b1/brothel-maps.py
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/brothel2f.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import garments
from garments import Garment
import bpy, bmesh
from mathutils import Vector, noise

CEIL = 2.6  # underside of the floor above, over the floor
MAPS = 'tools-project/blender/b1/maps/br-'
TAU = math.tau
mats = {}


# The maps the blind checks kept unwrapped, although an H3 paint exists.
KEEP_FLAT = {'rosewood', 'sheetb', 'quiltb', 'paper', 'boards', 'mat', 'silk', 'curtain', 'robe', 'bamboo', 'iron_worn', 'brass', 'gilt', 'thread', 'leather', 'peel'}


def picture(name):
    painted = name not in KEEP_FLAT and os.path.exists(os.path.join(common.ROOT, MAPS + name + '.png'))
    return MAPS + name + ('.png' if painted else '_flat.png')


def mat(name, color='#808080', rough=.8, metal=0.0, image=False):
    if name not in mats:
        mats[name] = common.material('br-' + name, color, rough, metal, picture(name) if image else None)
    return mats[name]


def wood():
    return mat('rosewood', rough=.55, image=True)


def dark():
    return mat('shadow', rough=.65, image=True)


def brass():
    return mat('brass', rough=.35, metal=.35, image=True)


def iron():
    return mat('iron_worn', rough=.45, metal=.1, image=True)


def shade(o, fn=None):
    """Every mesh carries vertex colours, so joining keeps them; fn gives the darkening 0..1 at a game point."""
    c = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(o.data.vertices):
        k = 0 if fn is None else max(0, min(.8, fn((v.co.x, v.co.z, -v.co.y))))
        c.data[i].color = (1 - .6 * k, 1 - .72 * k, 1 - .78 * k, 1)
    return o


def box_uvs(o, tile):
    """Planar maps in metres, one direction per face."""
    data = o.data
    layer = data.uv_layers.active or data.uv_layers.new(name='UVMap')
    for p in data.polygons:
        n = p.normal
        a = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            co = data.vertices[data.loops[li].vertex_index].co
            u, v = ((co.y, co.z), (co.x, co.z), (co.x, co.y))[a]
            layer.data[li].uv = (u / tile, v / tile)


def block(centre, size, finish, bevel=.005, tile=.6, along=None, grime=None, turn=None):
    """A bevelled box. along='x' turns the grain to run across."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[2], v.co.z * size[1]))
    b = min(bevel, min(size) * .4)
    if b > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=1, affect='EDGES', profile=.5)
    if turn:  # (axis in Blender space, angle)
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=__import__('mathutils').Matrix.Rotation(turn[1], 3, turn[0]))
    for v in bm.verts:
        v.co += common.at(centre)
    bm.normal_update()
    data = bpy.data.meshes.new('block')
    bm.to_mesh(data)
    bm.free()
    o = bpy.data.objects.new('block', data)
    bpy.context.scene.collection.objects.link(o)
    data.materials.append(finish)
    box_uvs(o, tile)
    if not along and size[1] > 2 * max(size[0], size[2]):  # the grain runs up a post
        for l in data.uv_layers.active.data:
            l.uv = (l.uv[1], l.uv[0])
    if along:
        for l in data.uv_layers.active.data:
            l.uv = (l.uv[1], l.uv[0])
    return shade(o, grime)


def tube(points, radius, finish, sides=8, caps=True, grime=None):
    pts = [Vector(p) for p in points]
    verts, faces, uvs = [], [], []
    up = None
    length = 0
    lengths = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if up is None:
            up = d.orthogonal().normalized()
        up = (up - d * up.dot(d)).normalized()
        side = d.cross(up)
        r = radius(i / (len(pts) - 1)) if callable(radius) else radius
        for k in range(sides):
            a = TAU * k / sides
            verts.append(tuple(p + up * math.cos(a) * r + side * math.sin(a) * r))
        if i:
            length += (p - pts[i - 1]).length
        lengths.append(length)
    for i in range(len(pts) - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
            u0, u1, v0, v1 = k / sides * .25, (k + 1) / sides * .25, lengths[i] / .4, lengths[i + 1] / .4
            uvs.append([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    if caps:
        faces.append(tuple(range(sides))[::-1])
        uvs.append([(0, 0)] * sides)
        faces.append(tuple(range((len(pts) - 1) * sides, len(pts) * sides)))
        uvs.append([(0, 0)] * sides)
    return shade(common.mesh('tube', verts, faces, uvs, finish), grime)


def lathe(centre, profile, finish, sides=24, ribs=None, grime=None, smooth=True, repeat=1):
    """profile: (radius, height) from the foot up, turned about the vertical through centre."""
    x, y, z = centre
    verts, faces, uvs = [], [], []
    for j, (r, h) in enumerate(profile):
        for k in range(sides):
            a = TAU * k / sides
            rr = r * (ribs(a) if ribs else 1)
            verts.append((x + rr * math.cos(a), y + h, z - rr * math.sin(a)))
    for j in range(len(profile) - 1):
        for k in range(sides):
            a, b = j * sides + k, j * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
            u0, u1 = k / sides * repeat, (k + 1) / sides * repeat
            v0, v1 = j / (len(profile) - 1), (j + 1) / (len(profile) - 1)
            uvs.append([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    return shade(common.mesh('lathe', verts, faces, uvs, finish, smooth), grime)


def grid(fn, nu, nv, finish, uv=None, thick=0, grime=None):
    """A sheet: fn(u, v), both 0..1, gives a game point."""
    verts, faces, uvs = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            verts.append(fn(i / nu, j / nv))
    uv = uv or (lambda u, v: (u, v))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
            uvs.append([uv(i / nu, j / nv), uv((i + 1) / nu, j / nv), uv((i + 1) / nu, (j + 1) / nv), uv(i / nu, (j + 1) / nv)])
    o = common.mesh('sheet', verts, faces, uvs, finish)
    shade(o, grime)
    if thick:
        m = o.modifiers.new('thick', 'SOLIDIFY')
        m.thickness, m.offset = thick, 0
        apply(o)
    return o


def apply(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def floor_grime(amount=.45, high=.22):
    return lambda p: amount * max(0, 1 - p[1] / high) + max(0, noise.noise(Vector((p[0] * 14, p[1] * 14, p[2] * 14))) - .25) * .5


def part(name, build):
    before = set(bpy.context.scene.collection.objects)
    build()
    made = [o for o in bpy.context.scene.collection.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in made:
        o.select_set(True)
    bpy.context.view_layer.objects.active = made[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    print(name, len(o.data.vertices), 'vertices', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')


# ---------------------------------------------------------------- iron bed
def bed_end(x, high, d, finish, knobs=True):
    half = d / 2
    top = lambda z: high - .17 * abs(z / half) ** 2.6
    arch = [(x, top((i / 16 - .5) * d), (i / 16 - .5) * d) for i in range(17)]
    tube([(x, .02, -half), (x, .42, -half)] + arch + [(x, .42, half), (x, .02, half)], .018, finish, 10, grime=floor_grime())
    for z in (-half, half):  # the cast collars where the rails are socketed into the posts
        for h in (.34, high - .24):
            lathe((x, h - .022, z), [(.019, 0), (.027, .008), (.027, .036), (.019, .044)], finish, 10)
    inner = [(x, top(z) - .07, z) for z in [(i / 12 - .5) * (d - .09) for i in range(13)]]
    tube(inner, .009, finish, 6)
    low = .34
    tube([(x, low, -half), (x, low, half)], .013, finish, 8)
    for lean in (-1, 1):
        for i in range(-8, 9):
            start = i * .115
            pts = []
            for k in range(41):
                t = k / 40 * .75
                z, y = start + lean * t * .8, low + t * .9
                if abs(z) <= half - .015 and y <= top(z) - .07:
                    pts.append((x + .0015 * lean, y, z))
            if len(pts) > 2:
                tube([pts[0], pts[-1]], .0065, finish, 4, caps=False)
    for z in (-half, half):
        lathe((x, .0, z), [(0, 0), (.03, 0), (.032, .018), (.022, .03)], dark(), 10)
        if knobs:
            h = high - .17
            lathe((x, h, z), [(.022, -.015), (.034, .0), (.018, .012), (.016, .022), (.031, .04), (.031, .056), (0, .068)], brass(), 14)


def folds(x, z):
    return .013 * math.sin(x * 17 + math.sin(z * 9) * 2.2) * math.cos(z * 7 - x * 3) + \
        .008 * math.sin(x * 31 - z * 23) + .007 * noise.noise(Vector((x * 9, z * 9, 3)))


def over(x, z, w, d, top, fall):
    """Cloth on a mattress w by d: flat on top, hanging past the edges in soft flutes."""
    ox, oz = max(0, abs(x) - w / 2), max(0, abs(z) - d / 2)
    out = math.hypot(ox, oz)
    hang = min(1, out / .05)
    flute = hang * (.016 * math.sin((x if oz > ox else z) * 38 + x * z * 9) * min(1, out / .12))
    creases = .006 * (1 - hang) * noise.noise(Vector((x * 5 + z * 11, z * 3, 7))) - .004 * (1 - hang) * abs(math.sin(x * 23 + z * 41)) ** 8
    px = math.copysign(min(abs(x), w / 2) + hang * .016, x) + (math.copysign(flute, x) if ox > oz else 0)
    pz = math.copysign(min(abs(z), d / 2) + hang * .016, z) + (math.copysign(flute, z) if oz >= ox else 0)
    return (px, top - min(out, fall) + folds(x, z) * (1 - hang * .7) + creases, pz)


def bed(seed):
    w, d = 1.82, .8
    a = 'a' if seed % 2 else 'b'
    for x, high in ((-w / 2, .98), (w / 2, .8)):
        bed_end(x, high, d, iron())
    for z in (-d / 2, d / 2):
        block((0, .335, z), (w - .03, .055, .026), iron(), .004, .5, 'x')
    for i in range(9):  # the flat springs under the mattress
        x = -w / 2 + .12 + i * (w - .24) / 8
        block((x, .325, 0), (.035, .006, d - .02), dark(), 0)
    mw, md = w - .06, d - .05
    block((0, .41, 0), (mw, .12, md), mat('ticking', rough=.95, image=True), .045, .5)
    top = .503
    for y in (.357, .473):  # the piped edges of the mattress
        tube([(-mw / 2 + .012, y, -md / 2 + .004), (mw / 2 - .012, y, -md / 2 + .004), (mw / 2 - .012, y, md / 2 - .004),
              (-mw / 2 + .012, y, md / 2 - .004), (-mw / 2 + .012, y, -md / 2 + .004)], .006, mat('ticking'), 5, False)
    sw, sd = mw - .01, d + .25
    sheet = mat('sheet' + a, rough=.95, image=True)
    grid(lambda u, v: over((u - .5) * sw, (v - .5) * sd, mw, md, top, .17), 68, 40, sheet,
         lambda u, v: (u * sw / .7, v * sd / .7))
    # The quilt over the foot, its near edge folded back on itself to show the pale lining.
    quilt = mat('quilt' + a, rough=.85, image=True)
    lining = mat('lining', '#d8c3ae', .95)
    qw = .86

    def lay(u, v, lift=0.0):
        x, z = (u - .5) * qw, (v - .5) * (d + .24)
        px, y, pz = over(x + .43, z, mw, md, top + .028 + lift, .2)
        edge = x + .43 - z * .1 - .14
        puff = .016 * abs(math.sin(x * 11) * math.sin(z * 11 + .5)) ** .5
        ridge = .05 * math.exp(-((edge - .0) / .08) ** 2) + .018 * math.sin(x * 9 + z * 6) ** 2
        drop = max(0, abs(z) - md / 2)
        return (min(px, w / 2 - .035) if abs(z) < md / 2 else px, y + ridge + puff, pz + math.copysign(min(.014, drop * .4), pz))
    grid(lay, 40, 40, quilt, lambda u, v: (u * qw / .75, v * (d + .24) / .75))
    for v in (.0, 1.0):  # the bound hem
        tube([lay(i / 24, v) for i in range(25)], .006, mat('binding' + a, '#5a1420', .9), 5, False)
    grid(lambda u, v: (lambda p: (p[0], p[1] + .02 + .02 * math.sin(math.pi * u), p[2]))(lay(.02 + u * .2, .03 + v * .94)), 8, 30, lining)
    # The pillow, squarish, pinched at the corners, with its piped seam.
    cx, cz, turn = -w / 2 + .23, .02, .09
    square = lambda v, p: math.copysign(abs(v) ** p, v)

    def pillow(u, v):
        th, ph = u * TAU, (v - .5) * math.pi
        x = square(math.cos(ph), .5) * square(math.cos(th), .55)
        z = square(math.cos(ph), .5) * square(math.sin(th), .55)
        y = square(math.sin(ph), 1.0)
        yy = y * .07 * (1 - .45 * (x * x) * (z * z)) * (1 - .48 * math.exp(-(((x - .1) ** 2 + z * z) / .16))) + .007 * math.sin(x * 9 + z * 7) + .006 * noise.noise(Vector((x * 4, z * 4, seed)))
        lx, lz = x * .165, z * .28
        return (cx + lx * math.cos(turn) + lz * math.sin(turn), .59 + yy, cz - lx * math.sin(turn) + lz * math.cos(turn))
    pm = mat('pillow', rough=.95, image=True)
    grid(pillow, 40, 18, pm, lambda u, v: (u * 2, v))
    tube([pillow(i / 48, .5) for i in range(49)], .0055, mat('piping', '#a8485a', .9), 5, False)


# ---------------------------------------------------------------- furniture
def bottle(x, y, z, color, high=.11, r=.022, cap='#d8c9a0'):
    lathe((x, y, z), [(0, 0), (r * .9, 0), (r, .008), (r, high * .68), (r * .42, high * .84), (r * .38, high)],
          mat('b' + color, color, .18), 14)
    lathe((x, y + high * .22, z), [(r * 1.03, 0), (r * 1.03, high * .32)], mat('label', '#ddd0b0', .8), 14)
    lathe((x, y + high * .32, z), [(r * 1.05, 0), (r * 1.05, high * .08)], mat('labelred', '#8c2028', .7), 14)
    lathe((x, y + high, z), [(r * .48, -.004), (r * .48, .022), (0, .026)], mat('cap' + cap, cap, .4), 10)


def turned_leg(x, z, high, r=.022):
    lathe((x, 0, z), [(0, 0), (r * .7, 0), (r * 1.05, .02), (r * .55, .045), (r * .95, .07), (r, high * .75), (r * .75, high * .8),
                      (r * 1.1, high * .86), (r * 1.1, high)], dark(), 12, grime=floor_grime(.3, .1))


def pull(x, y, z):
    for s in (-1, 1):
        lathe((x + s * .03, y - .006, z), [(0, 0), (.009, .002), (.009, .01), (0, .012)], brass(), 8)
    tube([(x - .03, y, z + .006), (x - .022, y - .018, z + .016), (x, y - .022, z + .018), (x + .022, y - .018, z + .016),
          (x + .03, y, z + .006)], .0035, brass(), 6)


def doily(x, y, z, w, d):
    lace = mat('lace', '#e2d6c4', .95)

    def at(u, v):
        a = u * TAU
        r = v * (1 + .045 * abs(math.sin(a * 14)))
        return (x + math.cos(a) * r * w / 2, y + .0015 * (1 - v), z + math.sin(a) * r * d / 2)
    grid(at, 56, 2, lace)
    for k, rr in enumerate((.55, .8)):
        tube([(x + math.cos(i / 48 * TAU) * rr * w / 2, y + .002, z + math.sin(i / 48 * TAU) * rr * d / 2) for i in range(49)], .0016,
             mat('lacerose', '#b98f8c', .9), 4, False)


def mirror(cx, cy, z, outline, finish, frame=.016):
    """outline: (dx, dy) round the glass. A painted reflection, a moulded frame and a board back."""
    pts = [(cx + dx, cy + dy) for dx, dy in outline]
    n = len(pts)
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    for name, dz, f in (('glass', .006, mat('glass', rough=.08, image=True)), ('back', -.01, dark())):
        verts = [(px, py, z + dz) for px, py in pts]
        uvs = [[((px - min(xs)) / (max(xs) - min(xs)), (py - min(ys)) / (max(ys) - min(ys))) for px, py in pts]]
        order = list(range(n))
        if name == 'back':
            order.reverse()
            uvs = [uvs[0][::-1]]
        shade(common.mesh(name, verts, [tuple(order)], uvs, f, False))
    loop = [(px, py, z) for px, py in pts] + [(pts[0][0], pts[0][1], z)]
    tube(loop, frame, finish, 8, False)
    tube([(cx + dx * .9, cy + dy * .93, z + .012) for dx, dy in outline] + [(cx + outline[0][0] * .9, cy + outline[0][1] * .93, z + .012)],
         .003, brass(), 5, False)
    tube([(cx + dx * .965, cy + dy * .975, z + .008) for dx, dy in outline] + [(cx + outline[0][0] * .965, cy + outline[0][1] * .975, z + .008)],
         .0045, mat('bevel', '#b7a8ac', .12, .3), 5, False)


def dresser():
    for x in (-.25, .25):
        for z in (-.13, .13):
            turned_leg(x, z, .1, .024)
    g = floor_grime()
    for x in (-.268, .268):  # side panels in their frames
        block((x, .39, 0), (.02, .6, .31), wood(), .004, grime=g)
        block((x * 1.03, .39, 0), (.012, .5, .22), dark(), .003, grime=g)
        block((x * 1.04, .39, 0), (.012, .45, .17), wood(), .005, grime=g)
    block((0, .39, -.155), (.52, .6, .012), dark(), .002)
    for y in (.098, .29, .485, .655):
        block((0, y, .0), (.52, .022, .32), wood(), .003, along='x')
    for y, high in ((.57, .148), (.388, .17), (.194, .17)):
        block((0, y, .158), (.51, high - .008, .018), wood(), .006, along='x', grime=g)
        block((0, y, .169), (.45, high - .05, .006), dark(), .002, along='x')
        block((0, y, .172), (.43, high - .068, .008), wood(), .004, along='x', grime=g)
        for x in (-.12, .12):
            pull(x, y + .012, .178)
        lathe((0, y + .03, .176), [(0, 0), (.011, .002), (0, .005)], brass(), 10)
    block((0, .69, .004), (.6, .03, .365), wood(), .01, along='x')
    block((0, .668, .004), (.565, .016, .345), dark(), .004)
    for x in (-.15, .15):
        tube([(x, .70, -.095), (x * 1.1, .86, -.095), (x * 1.13, 1.05, -.095)], .012, dark(), 8)
        lathe((x * 1.13, 1.05, -.095), [(.016, -.006), (.008, .008), (.016, .024), (0, .042)], dark(), 10)
        tube([(x * 1.16, .98, -.095), (x * .92, .98, -.095)], .008, brass(), 8)
        tube([(x, .72, -.095), (x * .5, .80, -.095), (0, .815, -.095)], .008, dark(), 6)
    mirror(0, .985, -.092, [(math.cos(i / 48 * TAU) * .128, math.sin(i / 48 * TAU) * .128) for i in range(48)], dark())
    doily(-.02, .7065, .025, .36, .24)
    bottle(-.21, .706, .05, '#5d8a72', .1)
    bottle(-.155, .706, .11, '#b8506a', .065, .02)
    bottle(.215, .706, -.045, '#d8b46a', .135, .024, '#8c2028')
    lathe((.14, .706, .085), [(0, 0), (.043, 0), (.046, .006), (.046, .03), (.049, .032), (.049, .044), (.04, .05), (0, .052)], mat('tin', '#b83c52', .35, .2), 20)
    lathe((.02, .708, .05), [(0, 0), (.035, 0), (.052, .014), (.047, .016), (.033, .006), (0, .006)], mat('enamel', rough=.25, image=True), 20)
    block((-.055, .714, .12), (.13, .008, .016), mat('comb', '#3a2420', .4), .002)
    for i in range(18):
        block((-.115 + i * .007, .7085, .134), (.0025, .006, .016), mat('comb'), 0)


def stand():
    g = floor_grime()
    for x in (-.2, .2):
        tube([(x, .0, -.085), (x, 1.36, -.085)], .016, dark(), 10, grime=g)
        lathe((x, 1.36, -.085), [(.021, -.008), (.01, .01), (.021, .03), (0, .055)], dark(), 10)
        turned_leg(x, .14, .66, .018)
        tube([(x, .045, -.085), (x, .03, .05), (x, .02, .15)], .012, dark(), 8, grime=g)
        tube([(x, .2, -.085), (x, .2, .14)], .01, dark(), 6)
    block((0, .66, .03), (.47, .028, .31), wood(), .008, along='x')
    block((0, .585, .035), (.4, .12, .25), wood(), .005, along='x')
    block((0, .585, .162), (.34, .082, .01), dark(), .003, along='x')
    block((0, .585, .168), (.31, .058, .008), wood(), .004, along='x')
    pull(0, .598, .174)
    for s in (-1, 1):  # carved brackets under the drawer
        tube([(s * .19, .5, .14), (s * .15, .52, .14), (s * .13, .525, .14)], .008, dark(), 6)
    arch = [(-.145, 0), (.145, 0), (.145, .47)] + [(math.cos(i / 24 * math.pi) * .145, .47 + math.sin(i / 24 * math.pi) * .145) for i in range(1, 24)] + [(-.145, .47)]
    mirror(0, .755, -.075, arch, dark(), .019)
    tube([(-.2, .73, -.085), (.2, .73, -.085)], .012, dark(), 8)
    for s in (-1, 1):
        tube([(s * .2, 1.1, -.083), (s * .165, 1.1, -.078)], .009, brass(), 8)
    block((0, 1.39, -.078), (.09, .045, .022), dark(), .012)
    lathe((0, 1.37, -.06), [(0, 0), (.016, .004), (0, .01)], brass(), 10)
    block((0, .195, .03), (.42, .02, .25), wood(), .004, along='x', grime=g)
    enamel = mat('enamel', rough=.25, image=True)
    lathe((0, .207, .03), [(0, 0), (.085, 0), (.096, .012), (.135, .085), (.146, .095), (.142, .1), (.128, .092), (.09, .02), (0, .016)], enamel, 32)
    tube([(math.cos(i / 40 * TAU) * .145, .304, .03 + math.sin(i / 40 * TAU) * .145) for i in range(41)], .0055, mat('rim', '#7a2830', .3), 6, False)
    doily(0, .6755, .045, .3, .2)
    bottle(-.15, .676, .08, '#b8506a', .09)
    bottle(-.08, .676, .125, '#5d8a72', .055, .019)
    lathe((.09, .676, .07), [(0, 0), (.04, 0), (.058, .012), (.072, .042), (.066, .044), (.05, .016), (0, .012)], enamel, 24)
    # The towel over the side rail.
    towel = mat('towel', rough=1, image=True)
    tube([(.262, .63, -.085), (.262, .63, .14)], .007, brass(), 6)
    for z in (-.085, .14):
        tube([(.2, .63, z), (.262, .63, z)], .006, brass(), 6)

    def hang(u, v):
        s = v * 2 - 1  # -1 inner end, 0 over the rail, 1 outer end
        drop = abs(s) * (.3 if s > 0 else .2)
        z = .03 + (u - .5) * .17 + .006 * math.sin(drop * 20 + u * 6)
        x = .262 + math.copysign(min(.012, abs(s) * .1), s) + .006 * math.sin(u * 17) * min(1, drop * 9)
        return (x, .641 - max(0, drop - .012), z)
    grid(hang, 24, 40, towel, lambda u, v: (u * .5, v * 1.4), .004)


def stool():
    g = floor_grime()
    for s in (-1, 1):
        block((0, .472, s * .15), (.34, .03, .042), wood(), .008, along='x')
        block((s * .15, .472, 0), (.042, .03, .258), wood(), .008)
    block((0, .469, 0), (.26, .018, .26), wood(), .002)
    block((0, .385, -.005), (.29, .145, .285), dark(), .006, along='x')
    block((0, .385, .141), (.245, .112, .014), wood(), .005, along='x')
    lathe((0, .379, .148), [(.006, 0), (.014, .006), (0, .013)], brass(), 10)
    block((0, .385, .149), (.014, .014, .012), brass(), .004)
    for x in (-1, 1):
        for z in (-1, 1):
            tube([(x * .15, .0, z * .15), (x * .128, .46, z * .128)], lambda t: .019 + .007 * t, dark(), 10, grime=g)
    for y, k in ((.13, .144), (.19, .14)):
        if y < .15:
            for z in (-k, k):
                tube([(-k, y, z), (k, y, z)], .009, dark(), 6, grime=g)
        else:
            for x in (-k, k):
                tube([(x, y, -k), (x, y, k)], .009, dark(), 6, grime=g)
    block((-.055, .522, -.05), (.16, .07, .1), mat('tissuebox', '#d79aa4', .7), .012)
    block((-.055, .5585, -.05), (.085, .002, .03), mat('slot', '#4a2028', .9), 0)
    tissue = mat('tissue', '#efe6dc', .95)
    grid(lambda u, v: (-.055 + (u - .5) * .07 * (1 - v * .4), .558 + v * (.045 + .018 * math.sin(u * 7)), -.05 + .014 * math.sin(u * 11 + v * 3) * v),
         12, 8, tissue, thick=.0012)
    lathe((.085, .488, .065), [(0, 0), (.042, 0), (.052, .024), (.045, .026), (.036, .008), (0, .008)], mat('ashtray', '#7f9a92', .15), 20)
    for i, (dx, dz) in enumerate(((.02, .0), (-.012, .016), (-.004, -.02))):
        tube([(.085 + dx * .4, .5, .065 + dz * .4), (.085 + dx * 1.9, .517, .065 + dz * 1.9)], .0042, mat('butt', '#d9cbb4', .9), 6)


# ---------------------------------------------------------------- lamps
def lantern():
    y, r = 1.78, .215
    silk = mat('silk', rough=.75, image=True)
    prof = []
    for j in range(21):
        th = .34 + (math.pi - .68) * (1 - j / 20)
        prof.append((r * math.sin(th), r * .86 * math.cos(th)))
    # Each panel of silk bellies out between its two ribs.
    # The bulb inside burns brightest round the middle: the silk deepens toward both caps and beside every rib.
    mats.setdefault('lampsilk', common.material('br-lampsilk', '#808080', .75, 0, picture('silk')))
    lathe((0, y, 0), prof, mats['lampsilk'], 96, ribs=lambda a: .965 + .05 * abs(math.sin(a * 8)) ** .7,
          grime=lambda p: .62 * min(1, abs(p[1] - y + .02) / (r * .86)) ** 1.7 + .3 * (1 - abs(math.sin(math.atan2(-p[2], p[0]) * 8))) ** 3)
    for i in range(16):
        a = math.pi * i / 8
        tube([(p * .968 * math.cos(a), y + h, -p * .968 * math.sin(a)) for p, h in prof], .0032, mat('rib', '#8a1210', .7), 5)
    gilt = mat('gilt', rough=.35, metal=.35, image=True)
    for s in (-1, 1):
        base = y + s * .172
        lathe((0, base, 0), [(.084, -.024), (.092, -.022), (.092, -.017), (.0855, -.015), (.0855, .015), (.092, .017), (.092, .022), (.084, .024)], gilt, 64)
        for h in (-.0195, .0195):  # beaded rims
            tube([(.0925 * math.cos(i / 48 * TAU), base + h, .0925 * math.sin(i / 48 * TAU)) for i in range(49)], .0028, gilt, 8, False)
        for i in range(36):  # pierced fretwork: crossed strips with a stud where they meet
            a = i / 36 * TAU
            at = lambda t, h, q=.0868: (q * math.cos(t), base + h, q * math.sin(t))
            for way in (1, -1):
                tube([at(a, -.013), at(a + way * .5 / 36 * TAU, 0), at(a + way / 36 * TAU, .013)], .0009, gilt, 4, False)
            lathe(at(a, 0, .0872), [(0, -.0028), (.0026, 0), (0, .0028)], gilt, 6)
        for h in (-.0135, .0135):
            tube([(.0868 * math.cos(i / 48 * TAU), base + h, .0868 * math.sin(i / 48 * TAU)) for i in range(49)], .0012, gilt, 5, False)
        lathe((0, base + s * .024, 0), [(0, -.001), (.082, -.001), (.082, .001), (0, .001)], mat('capin', '#4a1410', .8), 24)
    cord = mat('cord', '#3a1c14', .9)
    for k in (0, math.pi):
        tube([(.0042 * math.cos(i * 1.2 + k) + .011 * math.sin(i / 24 * math.pi), y + .2 + (CEIL - .02 - y - .2) * i / 24,
               .0042 * math.sin(i * 1.2 + k)) for i in range(25)], .0028, cord, 4)
    tube([(0, CEIL - .075, 0), (.018, CEIL - .06, 0), (.014, CEIL - .035, 0), (0, CEIL - .03, 0)], .004, gilt, 6)
    lathe((0, CEIL, 0), [(0, -.035), (.012, -.03), (.035, -.012), (.042, 0)], mat('rose', '#2b2723', .5), 16)
    for s in (-1, 1):  # the wire bail that carries it
        tube([(s * .08, y + .19, 0), (s * .045, y + .235, 0), (0, y + .25, 0)], .003, gilt, 5)
    lathe((0, y - .265, 0), [(0, 0), (.014, .004), (.026, .022), (.016, .04), (.008, .05), (.012, .062), (0, .07)], gilt, 16)
    lathe((0, y - .295, 0), [(.025, 0), (.022, .02), (.012, .032)], mat('knot', '#a5101c', .8), 16)
    thread, rnd = mat('thread', rough=.7, image=True), random.Random(61)
    for i in range(280):
        a = i * 2.39996
        q = .027 * math.sqrt((i + .5) / 280)
        # Locks cling together and end in steps, the odd long thread trailing below.
        lock = math.floor((a % TAU) / TAU * 9)
        end = y - .46 - .022 * (1 + math.sin(lock * 2.7)) - rnd.random() * .025 - (.03 if rnd.random() < .05 else 0) + q * .6
        wave, phase = rnd.uniform(.0015, .0045), lock * 1.9 + rnd.random() * .8
        pts = []
        for k in range(8):
            t = k / 7
            out = q * (1 + .95 * math.sin(t * math.pi * .62))
            pts.append((out * math.cos(a) + wave * math.sin(t * 7 + phase) * t, y - .29 + (end - y + .29) * t, out * math.sin(a) + wave * math.cos(t * 6 + phase) * t))
        deep = .6 * (1 - math.sqrt((i + .5) / 280)) + (.35 if (lock + i) % 4 == 0 else 0)
        tube(pts, lambda t: .0012 * (1 - .45 * t), thread, 4, False,
             grime=lambda p: deep + .3 * max(0, 1 - (y - .29 - p[1]) / .05))
    for h in (-.3, -.3045, -.309):  # the binding wound round the head of the tassel
        tube([(.028 * math.cos(i / 32 * TAU), y + h, .028 * math.sin(i / 32 * TAU)) for i in range(33)], .0022, gilt, 5, False)
    lathe((0, y - .308, 0), [(.027, 0), (.0285, .006), (.026, .012)], gilt, 32)


# ---------------------------------------------------------------- booth linings
def wall_sheet(x0, x1, y0, y1, plane, axis, inward, tile=1.15, seed=0):
    """Paper on a wall: axis 'x' runs along x at z=plane, 'z' along z at x=plane; it ripples toward 'inward'."""
    finish = mat('paper', rough=.95, image=True)
    nu, nv = max(2, int((x1 - x0) / .09)), 22

    def at(u, v):
        s, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * v
        off = .006 + .005 * max(0, noise.noise(Vector((s * 3 + seed, y * 2.2, seed * 7)))) + .002 * math.sin(s * 16) ** 8
        return (s, y, plane + inward * off) if axis == 'x' else (plane + inward * off, y, s)
    flip = (axis == 'x') != (inward > 0)

    def pos(u, v):
        return at(1 - u if flip else u, v)
    damp = lambda p: .42 * max(0, 1 - p[1] / .5) + .2 * max(0, (p[1] - 2.2) / .4) + max(0, noise.noise(Vector((p[0] * 2.3 + seed, p[1] * 2.3, p[2] * 2.3))) - .3) * .8
    grid(pos, nu, nv, finish, lambda u, v: ((x0 + (x1 - x0) * (1 - u if flip else u)) / tile * (-1 if flip else 1), v * (y1 - y0) / tile), grime=damp)


def peel(x, y, z, wide, high, seed, turn=0):
    """A torn corner: the grey plaster bared and the paper curling off it. turn 0 back wall, 1 west, -1 east."""
    rnd = random.Random(seed)
    to = lambda s, t, off: (x + s, y + t, z + off) if turn == 0 else (x + turn * off, y + t, z - turn * s)
    edge = [rnd.random() * .03 for _ in range(12)]
    grid(lambda u, v: to((u - .5) * wide * (.45 + .55 * v) + edge[int(u * 11)] * (1 - v), -high + v * high + edge[int(u * 11)] * (1 - v), .0125),
         11, 6, mat('plaster', '#9a9284', .97))
    grid(lambda u, v: to((u - .5) * wide * (1 - .5 * v) + .02 * v, -v * high * .8 + .012 * math.sin(u * 9),
                         .014 + .05 * math.sin(v * 2.1) * v),
         12, 10, mat('paperback', '#c9ad9c', .95), thick=.0014)


def slipper(x, z, turn):
    sole, strap = mat('sole', '#3c1c20', .8), mat('strap', '#b8283c', .7)
    c, s = math.cos(turn), math.sin(turn)
    to = lambda a, y, b: (x + a * c + b * s, y, z - a * s + b * c)
    wide = lambda t: .045 * (1 - .18 * math.exp(-((t - .55) / .18) ** 2)) * math.sin(math.pi * (.06 + .88 * t)) ** .35
    for y in (.012, .03):
        pass
    def top(u, v, y):
        t = v
        return to((u - .5) * 2 * wide(t), y, (t - .5) * .235)
    grid(lambda u, v: top(u, v, .03), 6, 20, sole)
    ring = [top(1, i / 20, .021) for i in range(21)] + [top(0, 1 - i / 20, .021) for i in range(21)]
    tube(ring + [ring[0]], .009, sole, 6, False)
    grid(lambda u, v: to((u - .5) * 2 * (wide(.3) + .004), .031 + .033 * math.sin(math.pi * u), -.105 + v * .1), 14, 6, strap, thick=.004)


def thermos(x, z):
    body = mat('flask', '#a5283a', .3)
    lathe((x, .012, z), [(0, 0), (.062, 0), (.07, .012), (.07, .3), (.062, .33), (.045, .35)], body, 28)
    steel = mat('steel', '#c9ccc4', .3, .6)
    for y in (.035, .275):
        lathe((x, .012 + y, z), [(.0715, 0), (.0715, .014)], steel, 28)
    lathe((x, .362, z), [(.046, 0), (.046, .012), (.032, .016), (.031, .06), (.026, .068), (0, .07)], steel, 20)
    tube([(x + .062, .31, z), (x + .11, .29, z), (x + .12, .2, z), (x + .11, .11, z), (x + .068, .09, z)], .009, steel, 8)
    lathe((x, .15, z), [(.0712, 0), (.0712, .07)], mat('band', '#e3cda6', .6), 28)


def mat_rug(cx, cz, w, d, turn):
    c, s = math.cos(turn), math.sin(turn)
    to = lambda a, y, b: (cx + a * c + b * s, y, cz - a * s + b * c)
    grid(lambda u, v: to((u - .5) * w, .017 + .004 * max(0, math.sin(u * 11 + v * 5)) + (.012 if u > .93 and v > .9 else 0) * 1, (v - .5) * d),
         30, 20, mat('mat', rough=1, image=True), thick=.006)
    rnd = random.Random(5)
    for side in (-1, 1):
        for i in range(34):
            b = (i / 33 - .5) * (d - .02)
            tube([to(side * w / 2, .016, b), to(side * (w / 2 + .03 + rnd.random() * .012), .013, b + rnd.random() * .014 - .007)], .0022,
                 mat('fringe', '#c9a488', .95), 3, False)


def booth(w, d, door_from, door_to, latticed):
    high, seed = 2.5, 3 if latticed else 8
    wall_sheet(-w / 2, w / 2, 0, high, -d / 2, 'x', 1, seed=seed)
    wall_sheet(-d / 2, d / 2, 0, high, -w / 2, 'z', 1, seed=seed + 1)
    wall_sheet(-d / 2, d / 2, 0, high, w / 2, 'z', -1, seed=seed + 2)
    for a, b in ((-w / 2, door_from), (door_to, w / 2)):
        wall_sheet(a, b, 0, high, d / 2, 'x', -1, seed=seed + 3)
    # Floor boards with open joints, each a little out of true.
    boards, rnd = mat('boards', rough=.7, image=True), random.Random(seed)
    n = 13
    bw = w / n
    for i in range(n):
        x = -w / 2 + bw * (i + .5)
        cut = -d / 2 + d * (.25 + rnd.random() * .5)
        for z0, z1 in ((-d / 2, cut), (cut, d / 2)):
            o = block((x, .003 + rnd.random() * .0025, (z0 + z1) / 2), (bw - .006, .01, z1 - z0 - .004), boards, .0015)
            off = rnd.randrange(8) / 8 + .004
            for poly in o.data.polygons:
                for li in poly.loop_indices:
                    co = o.data.vertices[o.data.loops[li].vertex_index].co
                    o.data.uv_layers.active.data[li].uv = (off + (co.x - x + bw / 2) / bw * .115, co.y / 1.2 + i * .37)
    skirt, rail = dark(), dark()
    g = floor_grime(.5, .1)
    block((0, .055, -d / 2 + .022), (w - .02, .1, .02), skirt, .004, along='x', grime=g)
    block((0, 2.13, -d / 2 + .022), (w - .02, .045, .022), rail, .008, along='x')
    for s in (-1, 1):
        block((s * (w / 2 - .022), .055, 0), (.02, .1, d - .02), skirt, .004, grime=g)
        block((s * (w / 2 - .022), 2.13, 0), (.022, .045, d - .02), rail, .008)
        for z in (-d / 2 + .028, d / 2 - .028):  # corner posts
            block((s * (w / 2 - .028), high / 2, z), (.034, high, .034), dark(), .006, grime=g)
        block((s * (w / 2 - .022), 2.47, 0), (.03, .06, d - .02), dark(), .006)
    for s in (-1, 1):
        block((0, 2.47, s * (d / 2 - .022)), (w - .02, .06, .03), dark(), .006, along='x')
    mat_rug(-.08, .27, .76, .44, .05)
    slipper(.12, .2, -.5 if latticed else .4)
    slipper(.22, .235, -.32 if latticed else .62)
    thermos(-w / 2 + .14, .5 if latticed else -.02)
    litter = random.Random(71 + latticed)
    for i in range(22):
        x, z = (litter.random() - .5) * (w - .25), -.02 + litter.random() * (d / 2 - .08)
        a = litter.random() * TAU
        if i % 3:
            tube([(x, .018, z), (x + .022 * math.cos(a), .018, z + .022 * math.sin(a))], .0042, mat('butt', '#d9cbb4', .9), 6)
            tube([(x + .022 * math.cos(a), .018, z + .022 * math.sin(a)), (x + .032 * math.cos(a), .018, z + .032 * math.sin(a))], .0043, mat('filter', '#b87a3c', .9), 6)
        else:
            o = lathe((x, .013, z), [(0, 0), (.02, .004), (.024, .018), (.012, .032), (0, .03)], mat('screw', '#d8c0b8', .95), 7,
                      ribs=lambda t: 1 + .35 * math.sin(t * 3 + i) * math.cos(t * 2), smooth=False)
    # A surface switch by the door and its conduit up to the ceiling.
    sx = door_to + .1
    z = d / 2 - .03
    block((sx, 1.3, z), (.075, .11, .024), mat('switch', '#c8bda6', .45), .008)
    block((sx, 1.3, z - .017), (.018, .032, .012), mat('bakelite', '#1d1a18', .35), .004)
    tube([(sx, 1.355, z), (sx, 2.45, z), (sx - .02, 2.49, z)], .007, mat('conduit', '#8b867a', .5, .3), 6)
    for y in (1.6, 2.0):
        block((sx, y, z + .002), (.028, .016, .014), mat('conduit'), .002)
    peel(w / 2 - .012, 2.1, .2 if latticed else -.15, .2, .3, seed, -1)
    peel(-w / 2 + .012, 2.45, .35, .16, .22, seed + 1, 1)
    if not latticed:
        peel(.42, 2.45, -d / 2 + .0, .17, .25, seed + 2)
    # The calendar on its nail, one corner curling.
    cal = mat('calendar', rough=.8, image=True)
    cw, ch = .26, .38
    cx, cy = (-.3, 1.55) if latticed else (-w / 2 + .34, 1.42)
    lift = lambda u, v: .018 + .03 * max(0, u - .7) * max(0, .4 - v) * 6
    if latticed:
        grid(lambda u, v: (-w / 2 + lift(u, v), cy - ch / 2 + v * ch, cx + cw / 2 - u * cw), 12, 16, cal, thick=.001)
        tube([(-w / 2 + .02, cy + ch / 2 + .03, cx - .08), (-w / 2 + .024, cy + ch / 2 + .065, cx), (-w / 2 + .02, cy + ch / 2 + .03, cx + .08),
              ], .0016, mat('string', '#3a2420', .9), 4)
    else:
        grid(lambda u, v: (cx - cw / 2 + u * cw, cy - ch / 2 + v * ch - .008 * u, -d / 2 + lift(u, v)), 12, 16, cal, thick=.001)
        tube([(cx - .08, cy + ch / 2, -d / 2 + .02), (cx, cy + ch / 2 + .06, -d / 2 + .024), (cx + .08, cy + ch / 2 - .006, -d / 2 + .02)],
             .0016, mat('string', '#3a2420', .9), 4)
    if latticed:
        pane = mat('pane', rough=.12, image=True)
        putty = mat('putty', '#a89c86', .9)
        frame = wood()
        # The back window of small panes, lit rose from the light-well behind.
        z = -d / 2 + .013
        grid(lambda u, v: (-.94 + u * 1.6, 1.13 + v * .98, z), 2, 2, pane)
        for i in range(8):
            thick = i in (0, 4, 7)
            block((-.94 + i * 1.6 / 7, 1.62, z + .016 + (.006 if thick else 0)), (.045 if thick else .016, 1.02, .022), frame, .004)
        for j in range(5):
            thick = j in (0, 4)
            block((-.14, 1.13 + j * .245, z + .018 + (.006 if thick else 0)), (1.64, .045 if thick else .016, .02), frame, .004, along='x')
        for i in range(8):  # the putty bedding each light, and a torn bill pasted over one
            block((-.94 + i * 1.6 / 7, 1.62, z + .006), (.058 if i in (0, 4, 7) else .03, .98, .008), putty, .002)
        grid(lambda u, v: (-.245 + u * .2, 1.14 + v * .21 + .012 * math.sin(u * 7) * v, z + .008), 6, 4, mat('newsprint', '#cbbf9f', .95))
        tape = mat('tape', '#c9ad78', .6)
        for x0, y0, x1, y1 in ((-.12, 1.36, .02, 1.52), (-.02, 1.34, .05, 1.6), (.52, 1.84, .66, 1.98)):
            tube([(x0, y0, z + .006), (x1, y1, z + .006)], .006, tape, 4, False)
        block((-.14, 1.095, z + .045), (1.7, .03, .09), frame, .008, along='x')
        block((-.14 + .02, 1.62, z + .05), (.012, .07, .012), brass(), .003)
        x = w / 2 - .013
        grid(lambda u, v: (x, 1.13 + v * .98, -.7 + u * .72), 2, 2, pane)
        for i in range(4):
            block((x - .018, 1.62, -.7 + i * .24), (.022, 1.02, .045 if i % 3 == 0 else .016), frame, .004)
        for j in range(5):
            block((x - .02, 1.13 + j * .245, -.34), (.02, .045 if j % 4 == 0 else .016, .76), frame, .004)
        block((x - .04, 1.095, -.34), (.08, .03, .8), frame, .008)
    else:
        before = set(bpy.context.scene.collection.objects)
        bed_end(0, 1.4, .62, iron())
        for o in [o for o in bpy.context.scene.collection.objects if o not in before]:
            for v in o.data.vertices:  # leant against the west wall
                v.co.x += -w / 2 + .085 - .045 * v.co.z / 1.4
                v.co.y += .36
        hx, hy, hz = w / 2 - .34, 1.62, -d / 2 + .05
        lathe((hx, hy - .02, hz - .02), [(0, 0), (.016, .008), (.006, .02), (.014, .036), (0, .042)], brass(), 10)
        robe = mat('robe', rough=.9, image=True)

        def cloth(u, v):
            down = v
            spread = .16 + .84 * min(1, down * 2.2) - .12 * math.exp(-((down - .55) / .12) ** 2)
            x = (u - .5) * .34 * spread
            fold = .022 * spread * math.sin((u - .5) * 34 + math.sin(down * 5)) ** 2
            return (hx + x, hy - down * .8 - .012 * math.sin(u * 17) * down, hz + .004 + fold + .012 * math.sin(math.pi * u))
        grid(cloth, 30, 22, robe, lambda u, v: (u * .8, v * 1.7))
        tube([cloth(.5 + .1 * math.sin(i / 20 * math.pi), i / 20) for i in range(3, 19)], .012, mat('sash', '#a9742c', .8), 6)


# ---------------------------------------------------------------- partitions, in room coordinates
def curtain(x, z, facing, width, left):
    """Gathered to one jamb on a wire across the doorway, on the passage side."""
    cloth = mat('curtain', rough=.95, image=True)
    s = 1 if left else -1
    tube([(x - s * .02, 1.985, z), (x + s * (width + .02), 1.985, z)], .004, mat('steel', '#c9ccc4', .3, .6), 6)

    def at(u, v):  # v from the hem up
        y = .12 + v * 1.85
        tie = math.exp(-((y - 1.02) / .2) ** 2)
        wide = (.25 - .14 * tie) * (1 + .15 * (1 - v)) + .03 * v ** 6
        pleat = .022 * math.sin(u * 8 * math.pi + math.sin(v * 7) * .7 + 1.3 * math.sin(u * 5)) * (.45 + .55 * (1 - tie)) * (.6 + .6 * abs(math.sin(u * 3.7 + 1)))
        return (x + s * (u * wide + .01), y + .01 * math.sin(u * 19) * (1 - v), z + facing * (.012 + pleat * .8 + .012 * (1 - v)))
    grid(at, 34, 24, cloth, lambda u, v: (u * 1.0, v * 3.0), grime=floor_grime(.5, .5))
    for i in range(6):
        p = at(i / 5, 1)
        tube([(p[0] + math.cos(k / 10 * TAU) * .0, 1.985 + math.sin(k / 10 * TAU) * .012, z + math.cos(k / 10 * TAU) * .012) for k in range(11)],
             .0022, brass(), 4, False)
    tie = [(x + s * (.012 + .062 + .066 * math.cos(k / 20 * TAU)), 1.02 + .012 * math.sin(k / 20 * TAU * 2), z + facing * (.014 + .034 * math.sin(k / 20 * TAU)))
           for k in range(21)]
    tube(tie, .008, mat('sash', '#a9742c', .8), 6, False)
    tube([at(i / 24, .02) for i in range(25)], .007, mat('hem', '#4e1826', .95), 5, False)


def partitions():
    doors = [(2, 2.85, 1.58, 1.66, 1, True), (4.1, 4.95, 1.58, 1.66, 1, False), (.95, 1.8, 2.42, 2.5, -1, True), (4.9, 5.75, 2.42, 2.5, -1, False)]
    g = floor_grime(.55, .3)
    head = 2.05
    for x0, x1, z0, z1, facing, left in doors:
        mid, deep = (z0 + z1) / 2, z1 - z0 + .034
        for x, s in ((x0, 1), (x1, -1)):
            block((x + s * .016, head / 2, mid), (.032, head, deep), dark(), .006, .3, grime=g)
            block((x + s * .024, head / 2, mid), (.012, head, deep + .014), wood(), .004, .3, grime=g)
            # Planted beads along both arrises and the nails that hold them, on the passage face.
            proud = mid + facing * (deep / 2 + .009)
            for off in (.004, .028):
                tube([(x + s * off, .02, proud), (x + s * off, head - .045, proud)], .0042, wood(), 8, grime=g)
            for k in range(7):
                lathe((x + s * .016, .14 + k * .3 + .02 * math.sin(k * 2.3 + x), proud - .003), [(0, 0), (.0046, .002), (0, .005)], iron(), 8)
        block(((x0 + x1) / 2, head - .02, mid), (x1 - x0, .04, deep), dark(), .006, along='x')
        block(((x0 + x1) / 2, head + .012, mid), (x1 - x0 + .12, .045, deep + .012), wood(), .01, along='x')
        block(((x0 + x1) / 2, .006, mid), (x1 - x0 - .06, .012, deep - .02), dark(), .003, along='x')
        face = z1 + .03 if facing > 0 else z0 - .03
        curtain(x0 + .04 if left else x1 - .04, face, facing, x1 - x0 - .08, left)
    # Posts, rails and skirting on the passage faces: (from, to, face, facing)
    runs = [(1.3, 2, 1.66, 1), (2.85, 4.1, 1.66, 1), (4.95, 5.54, 1.66, 1),
            (0, .95, 2.42, -1), (1.8, 2.14, 2.42, -1), (4.56, 4.9, 2.42, -1), (5.75, 6.75, 2.42, -1)]
    conduit, black = mat('conduit', '#8b867a', .5, .3), mat('bakelite', '#1d1a18', .35)
    for a, b, face, f in runs:
        z = face + f * .012
        board = mat('ply', rough=.8, image=True)
        grid(lambda u, v: (a + (b - a) * (u if f > 0 else 1 - u), .12 + v * 2.16, face + f * .005), 2, 12, board,
             lambda u, v: (u * (b - a) / .6, v), grime=floor_grime(.55, .5))
        if b - a > .4:  # what is left of a pasted bill
            grid(lambda u, v: (a + (b - a) * .3 + .2 * (u if f > 0 else 1 - u), 1.36 + v * .27 + .012 * math.sin(u * 9) * v, face + f * (.0075 + .006 * u * v)),
                 8, 8, mat('bill', rough=.95, image=True), lambda u, v: (u, v))
        block(((a + b) / 2, .065, z), (b - a, .12, .022), dark(), .005, along='x', grime=g)
        block(((a + b) / 2, 2.3, z), (b - a, .055, .024), dark(), .008, along='x')
        for x in (a + .03, b - .03):
            block((x, 1.19, z + f * .002), (.05, 2.24, .024), dark(), .006, grime=g)
        n = max(1, round((b - a) / .42))
        for i in range(1, n):
            block((a + (b - a) * i / n, 1.19, z - f * .004), (.028, 2.2, .014), wood(), .004, grime=g)
        block(((a + b) / 2, 1.04, z - f * .002), (b - a, .04, .018), wood(), .005, along='x', grime=g)
        tube([(a, 2.37, face + f * .012), ((a + b) / 2, 2.362, face + f * .014), (b, 2.37, face + f * .012)], .007, black, 6)
        for k in range(int((b - a) / .35) + 1):
            block((a + .05 + k * .35, 2.37, face + f * .008), (.022, .026, .016), conduit, .003)


# ---------------------------------------------------------------- the two south rooms. Origin at the wall, out along +z.
def cup(x, y, z, finish, r=.028, high=.045):
    lathe((x, y, z), [(0, 0), (r * .6, 0), (r * .85, high * .35), (r, high), (r * .9, high), (r * .75, high * .4), (0, high * .15)], finish, 14)


def vanity():
    g = floor_grime()
    for x in (-.31, .31):
        for z in (.05, .33):
            turned_leg(x, z, .6, .022)
    block((0, .64, .19), (.68, .1, .33), wood(), .006, along='x', grime=g)
    block((0, .7, .195), (.74, .028, .38), wood(), .009, along='x')
    for x in (-.17, .17):
        block((x, .637, .358), (.3, .075, .012), wood(), .004, along='x')
        pull(x, .647, .366)
    tube([(-.29, .2, .19), (.29, .2, .19)], .012, dark(), 8, grime=g)
    for x in (-.31, .31):
        tube([(x, .2, .05), (x, .2, .33)], .012, dark(), 6)
    for x in (-.245, .245):
        tube([(x, .7, .065), (x, 1.36, .06)], .015, dark(), 8)
        lathe((x, 1.36, .06), [(.019, -.006), (.009, .01), (.018, .028), (0, .048)], dark(), 10)
        tube([(x, 1.13, .062), (x * .9, 1.13, .068)], .008, brass(), 8)
    mirror(0, 1.13, .07, [(math.cos(i / 48 * TAU) * .2, math.sin(i / 48 * TAU) * .24) for i in range(48)], dark(), .022)
    doily(-.02, .7155, .23, .38, .24)
    bottle(-.29, .715, .12, '#5d8a72', .11)
    bottle(-.23, .715, .17, '#b8506a', .07, .02)
    bottle(.3, .715, .11, '#d8b46a', .14, .024, '#8c2028')
    bottle(.22, .715, .09, '#8a5a8c', .09, .018)
    lathe((.17, .715, .22), [(0, 0), (.046, 0), (.05, .006), (.05, .032), (.053, .034), (.053, .046), (0, .054)], mat('tin', '#b83c52', .35, .2), 20)
    lathe((-.12, .715, .28), [(0, 0), (.011, 0), (.011, .045), (.008, .048), (.008, .068), (0, .074)], brass(), 10)
    block((.02, .722, .29), (.14, .008, .018), mat('comb', '#3a2420', .4), .002)
    for i in range(20):
        block((-.045 + i * .0068, .7175, .307), (.0025, .006, .018), mat('comb'), 0)


def short_stool():
    g = floor_grime()
    lathe((0, .4, 0), [(0, 0), (.14, 0), (.155, .008), (.155, .03), (.145, .04), (0, .042)], wood(), 28)
    lathe((0, .442, 0), [(.115, 0), (.118, .01), (.105, .019), (.05, .022), (0, .018)], mat('quilta', rough=.85, image=True), 24, repeat=2)
    for i in range(4):
        a = TAU * i / 4 + math.pi / 4
        tube([(.14 * math.cos(a), 0, .14 * math.sin(a)), (.1 * math.cos(a), .4, .1 * math.sin(a))], .016, dark(), 8, grime=g)
    tube([(.118 * math.cos(TAU * i / 32), .452, .118 * math.sin(TAU * i / 32)) for i in range(33)], .006, mat('piping', '#a8485a', .9), 5, False)
    ring = [(.125 * math.cos(TAU * i / 32), .15, .125 * math.sin(TAU * i / 32)) for i in range(33)]
    tube(ring, .007, dark(), 6, False)


def folding_screen():
    g = floor_grime(.5, .3)
    art, cloth = mat('quilta', rough=.85, image=True), mat('quiltb', rough=.9, image=True)
    ends = [(-.63, -.05), (-.215, .06), (.215, -.05), (.63, .06)]
    for k in range(3):
        (x0, z0), (x1, z1) = ends[k], ends[k + 1]
        at = lambda t, y, off=0.0: (x0 + (x1 - x0) * (.012 + .976 * t), y, z0 + (z1 - z0) * (.012 + .976 * t) + off)
        for t in (0, 1):
            tube([at(t, 0), at(t, 1.62)], .015, dark(), 8, grime=g)
            lathe(at(t, 1.62), [(.019, -.004), (.02, .01), (0, .035)], dark(), 10)
        for y in (.14, .5, 1.36, 1.56):
            tube([at(0, y), at(1, y)], .011, wood(), 6)
        for y0, y1, finish in ((.52, 1.34, art), (.16, .48, cloth)):
            grid(lambda u, v: at(.03 + .94 * u, y0 + (y1 - y0) * v, .006 * math.sin(u * 14 + k) * math.sin(math.pi * v)), 16, 8, finish,
                 lambda u, v: (u * .55 + k * .31, v * (y1 - y0) / .72), grime=g)
        for i in range(1, 4):  # the open lattice along the head
            tube([at(i / 4, 1.37), at(i / 4, 1.55)], .006, wood(), 5)
        tube([at(0, 1.46), at(1, 1.46)], .006, wood(), 5)
    # a stocking and a slip thrown over the top
    pm = mat('slip', '#e3c3bc', .7)
    (x0, z0), (x1, z1) = ends[1], ends[2]
    for side in (-1, 1):
        grid(lambda u, v: (x0 + (x1 - x0) * (.2 + .45 * u), 1.585 - v * (.34 if side > 0 else .2) + .004 * math.sin(u * 19),
                           z0 + (z1 - z0) * (.2 + .45 * u) + side * (.02 + .012 * v + .008 * math.sin(u * 23) * v)), 14, 10, pm)


def soft(*args):
    g = Garment(*args)
    g.soft = 1
    return g


def shaded(build):
    """Shaped garments from the shared module, given the vertex colours every brothel mesh carries."""
    before = set(bpy.context.scene.collection.objects)
    build()
    for o in set(bpy.context.scene.collection.objects) - before:
        if o.type == 'MESH':
            shade(o)
            creases(o)


def creases(o):
    """Darken where cloth turns in on itself: a vertex lying behind the mean of its neighbours."""
    data = o.data
    total = [Vector() for _ in data.vertices]
    count = [0] * len(data.vertices)
    for e in data.edges:
        a, b = e.vertices
        total[a] += data.vertices[b].co
        total[b] += data.vertices[a].co
        count[a] += 1
        count[b] += 1
    colour = data.color_attributes['Col']
    for i, v in enumerate(data.vertices):
        if count[i] < 4:
            continue
        inward = (total[i] / count[i] - v.co).dot(v.normal)
        k = max(0, min(.45, inward * 260))
        colour.data[i].color = (1 - .6 * k, 1 - .72 * k, 1 - .78 * k, 1)


def dresses():
    bamboo = mat('bamboo', rough=.55, image=True)
    tube([(-.47, 1.84, .09), (.47, 1.84, .09)], .012, bamboo, 10)
    for x in (-.37, -.14, .15, .4):
        tube([(x, 1.84, .09), (x + .012, 1.84, .09)], .0148, bamboo, 10)
    for x in (-.43, .43):
        block((x, 1.84, .02), (.035, .07, .035), dark(), .004)
        tube([(x, 1.84, .0), (x, 1.84, .09)], .008, dark(), 6)
    shaded(lambda: soft(-.29, 1.84, .09, .3, 1, .012).dress(garments.cloth('floral'), .92))
    shaded(lambda: soft(.01, 1.84, .09, .36, 4, .012).vest(garments.cloth('rose'), .66))
    shaded(lambda: soft(.3, 1.84, .09, .28, 7, .012).dress(garments.cloth('ochre'), .86))


def coat():
    block((0, 1.72, .012), (.22, .07, .022), dark(), .006)
    lathe((0, 1.715, .03), [(0, 0), (.014, .006), (.008, .02), (.016, .034), (0, .04)], brass(), 10)
    shaded(lambda: Garment(0, 1.722, .062, 0, 5).shirt(garments.cloth('khaki'), .82))


def washstand():
    """Basin and towel rail, no glass, so it can stand under the window: nothing but the rail above .9."""
    g = floor_grime()
    for x in (-.22, .22):
        tube([(x, 0, .1), (x, .93, .09)], .017, dark(), 8, grime=g)
        lathe((x, .93, .09), [(.022, -.006), (.012, .01), (0, .03)], dark(), 10)
        tube([(x, 0, .4), (x, .7, .39)], .017, dark(), 8, grime=g)
        for y in (.3, .69):
            tube([(x, y, .1), (x, y, .39)], .013, wood(), 6)
    for z in (.066, .434):  # outside the basin, not through it
        block((0, .69, z), (.47, .04, .03), wood(), .006, along='x')
    block((0, .3, .245), (.44, .018, .28), wood(), .004, along='x', grime=g)
    tube([(-.22, .9, .09), (.22, .9, .09)], .009, wood(), 6)
    enamel = mat('enamel', rough=.25, image=True)
    lathe((0, .63, .25), [(0, 0), (.1, 0), (.115, .012), (.165, .095), (.178, .102), (.172, .11), (.155, .102), (.11, .025), (0, .02)], enamel, 32)
    tube([(.176 * math.cos(i / 40 * TAU), .738, .25 + .176 * math.sin(i / 40 * TAU)) for i in range(41)], .006, mat('rim', '#2c3f63', .3), 6, False)
    lathe((0, .695, .25), [(0, 0), (.133, 0)], common.water('br-water'), 28)
    shade(common.meniscus('br-meniscus', (0, .695, .25), .134), None)
    block((.15, .72, .12), (.09, .018, .06), mat('soapdish', '#b8cfc4', .3), .006)
    block((.15, .736, .12), (.055, .022, .035), mat('soap', '#d9a3a0', .5), .01)
    towel = mat('towel', rough=1, image=True)

    def hang(u, v):
        # Measured along the cloth from the crown of the rail: half a turn round it, then straight down, the
        # weight drawing the sides into two soft folds.
        s = v * 2 - 1
        along = abs(s) * (.34 if s > 0 else .22)
        r, side = .0122, 1 if s > 0 else -1
        arc = r * math.pi / 2
        out, y = (r * math.sin(along / r), .9 + r * math.cos(along / r)) if along < arc else (r, .9 - (along - arc))
        slack = min(1, max(0, along - arc) * 9)
        fold = slack * (.009 * math.sin(u * 13 + side) + .004 * math.sin(u * 29 + along * 11))
        x = -.15 + u * .2 + (u - .5) * -.026 * slack + .006 * math.sin(along * 17) * slack
        return (x, y, .09 + side * out + fold)
    grid(hang, 24, 60, towel, lambda u, v: (u * .6, v * 1.4), thick=.003)
    for side, long in ((1, .34), (-1, .22)):  # a woven band above each hem and the fringe below it
        v = lambda d: .5 + side * d / long / 2
        for d in (long - .036, long - .026):
            tube([hang(i / 24, v(d)) for i in range(25)], .0022, mat('rim'), 5, False)
        for i in range(34):
            x, y, z = hang(i / 33, v(long))
            tube([(x, y, z), (x + .003 * math.sin(i * 2.3), y - .019 - .006 * math.sin(i * 1.7), z + .003 * math.sin(i * 3.1))], .0009, towel, 3, False)
    for x in (-.22, .22):  # collars where the rail is let into the posts
        for y in (.9, .69, .3):
            lathe((x, y - .014, .092 + (.93 - y) * .0107), [(.0175, 0), (.0225, .006), (.0225, .022), (.0175, .028)], wood(), 12)
    lathe((-.08, .309, .24), [(0, 0), (.06, 0), (.085, .05), (.08, .14), (.045, .19), (.05, .23), (.042, .23), (.038, .19), (0, .15)], enamel, 24)
    tube([(.0, .46, .24), (.045, .45, .24), (.04, .38, .24), (-.005, .37, .24)], .008, mat('rim'), 6)


def tea_table():
    g = floor_grime()
    lathe((0, .6, 0), [(0, 0), (.25, 0), (.268, .006), (.268, .024), (.258, .03), (0, .03)], wood(), 40)
    for s in (-1, 1):
        for t in (-1, 1):
            tube([(t * .17, 0, s * .13), (-t * .15, .6, s * .13)], .014, dark(), 8, grime=g)
        tube([(.17, .04, s * .13), (.17, .04, s * .13 + .001)], .02, dark(), 8)
    for t in (-.17, .17):
        tube([(t, .012, -.13), (t, .012, .13)], .01, dark(), 6, grime=g)
    tube([(0, .3, -.14), (0, .3, .14)], .006, brass(), 6)
    china = mat('china', '#d9d6c8', .15)
    lathe((-.04, .63, -.05), [(0, 0), (.045, 0), (.075, .03), (.072, .065), (.045, .09), (.03, .092), (0, .093)], china, 24)
    lathe((-.04, .723, -.05), [(.03, -.004), (.026, .008), (.008, .014), (.012, .028), (0, .034)], china, 16)
    tube([(.005, .66, -.05), (.06, .675, -.05), (.09, .712, -.05)], lambda t: .013 - .006 * t, china, 8)
    tube([(-.11, .695, -.05), (-.14, .685, -.05), (-.14, .655, -.05), (-.108, .645, -.05)], .007, china, 6)
    for x, z in ((.11, .06), (-.1, .12), (.04, .15)):
        cup(x, .63, z, china)
    lathe((.13, .63, -.1), [(0, 0), (.04, 0), (.052, .022), (.045, .024), (.035, .008), (0, .008)], mat('ashtray', '#7f9a92', .15), 20)
    tube([(.125, .642, -.095), (.19, .66, -.09)], .0042, mat('butt', '#d9cbb4', .9), 6)
    rnd = random.Random(9)
    for i in range(14):  # melon seed husks
        x, z, a = rnd.uniform(-.16, .1), rnd.uniform(.0, .17), rnd.random() * TAU
        lathe((x, .63, z), [(0, 0), (.006, .002), (0, .005)], mat('husk', '#6a4a2a', .9), 5, ribs=lambda t: 1 + .8 * abs(math.cos(t + a)), smooth=False)


def kettle_stand():
    g = floor_grime()
    block((0, .42, .16), (.52, .03, .28), wood(), .008, along='x')
    for x in (-.23, .23):
        for z in (.05, .27):
            tube([(x, 0, z), (x, .41, z)], .016, dark(), 8, grime=g)
    block((0, .16, .16), (.48, .018, .24), wood(), .004, along='x', grime=g)
    before = set(bpy.context.scene.collection.objects)
    thermos(-.13, .15)
    for o in [o for o in bpy.context.scene.collection.objects if o not in before]:
        for v in o.data.vertices:
            v.co.z += .423
    alu = mat('aluminium', '#a9ada8', .35, .6)
    lathe((.1, .435, .16), [(0, 0), (.08, 0), (.092, .02), (.09, .09), (.055, .12), (.03, .123), (0, .125)], alu, 24)
    lathe((.1, .558, .16), [(.012, 0), (.018, .012), (0, .022)], dark(), 12)
    tube([(.17, .48, .16), (.215, .5, .16), (.245, .55, .16)], lambda t: .016 - .007 * t, alu, 8)
    tube([(.03, .53, .16), (.05, .6, .16), (.1, .625, .16), (.15, .6, .16), (.17, .53, .16)], .007, alu, 6)
    enamel = mat('enamel', rough=.25, image=True)
    for x in (-.1, .04):
        lathe((x, .17, .16), [(0, 0), (.042, 0), (.044, .085), (.04, .085), (.037, .01), (0, .01)], enamel, 18)
        tube([(x + .042, .235, .16), (x + .068, .22, .16), (x + .044, .19, .16)], .006, enamel, 6)
    lathe((.16, .17, .15), [(0, 0), (.06, 0), (.064, .02), (.064, .1), (.05, .11), (0, .115)], mat('biscuit', '#8c2028', .35, .3), 24)
    lathe((.16, .198, .15), [(.0655, 0), (.0655, .06)], mat('label', '#ddd0b0', .8), 24)


def hung_bags():
    vinyl, canvas, net = mat('vinyl', '#5c1f28', .35), mat('robe', rough=.9, image=True), mat('net', '#7a6a4a', .9)
    for x, y in ((-.24, 1.62), (.02, 1.7), (.27, 1.58)):
        block((x, y, .009), (.035, .05, .018), wood(), .004)
        tube([(x, y, 0), (x, y + .006, .035)], .004, brass(), 6)
    # a handbag on its long strap: grained leather, piped edges, stitched flap, strap tabs and a turn clasp
    skin = mat('leather', rough=.42, image=True)
    edge, thread, gilt = mat('piping', '#3d141b', .4), mat('stitch', '#c9a878', .8), mat('gilt', rough=.35, metal=.35, image=True)
    tube([(-.3, 1.352, .058), (-.268, 1.52, .04), (-.245, 1.618, .032), (-.235, 1.63, .033), (-.212, 1.52, .04), (-.18, 1.352, .058)], .0055, skin, 8)
    block((-.24, 1.27, .055), (.2, .17, .075), skin, .012)

    def outline(x0, x1, y0, y1, z, c=.028):
        return [(x0 + c, y0, z), (x1 - c, y0, z), (x1 - c * .3, y0 + c * .3, z), (x1, y0 + c, z), (x1, y1 - c, z), (x1 - c * .3, y1 - c * .3, z),
                (x1 - c, y1, z), (x0 + c, y1, z), (x0 + c * .3, y1 - c * .3, z), (x0, y1 - c, z), (x0, y0 + c, z), (x0 + c * .3, y0 + c * .3, z), (x0 + c, y0, z)]

    def stitches(points, step=.011):
        for a, b in zip(points, points[1:]):
            n = int(math.dist(a, b) / step)
            for i in range(n):
                p = [a[k] + (b[k] - a[k]) * (i + .2) / n for k in range(3)]
                q = [a[k] + (b[k] - a[k]) * (i + .75) / n for k in range(3)]
                tube([p, q], .0009, thread, 4, False)
    for z in (.021, .089):  # sewn into the two face edges
        tube(outline(-.337, -.143, 1.188, 1.352, z, .012), .0036, edge, 6, False)
    flap = [(-.34, 1.354), (-.34, 1.3), (-.318, 1.282), (-.27, 1.27), (-.24, 1.264), (-.21, 1.27), (-.162, 1.282), (-.14, 1.3), (-.14, 1.354)]
    grid(lambda u, v: (-.34 + u * .2, 1.357 - v * (.057 + .036 * math.sin(math.pi * u) ** .7), .0975 + .004 * math.sin(math.pi * u) * math.sin(math.pi * v)),
         24, 10, skin, lambda u, v: (u * .5, v * .25), .006)
    lip = [(-.34 + u / 24 * .2, 1.357 - (.057 + .036 * math.sin(math.pi * u / 24) ** .7), .1) for u in range(25)]
    tube(lip, .0034, edge, 6)
    stitches([(x, y + .008, z + .001) for x, y, z in lip])
    for x in (-.3, -.18):
        block((x, 1.35, .086), (.022, .034, .012), edge, .004)
        tube([(x + .008 * math.cos(i / 12 * TAU), 1.366 + .008 * math.sin(i / 12 * TAU), .09) for i in range(13)], .0018, gilt, 6, False)
    lathe((-.24, 1.281, .104), [(0, 0), (.011, .002), (.009, .006), (0, .008)], gilt, 20)
    block((-.24, 1.281, .114), (.006, .02, .006), gilt, .002)
    # a cloth bundle knotted over its nail: the things inside push it out unevenly, it sags to the low side,
    # lies flat against the wall behind and gathers into deep creases that run up into the knot
    ring = [(.0, 0), (.008, .05), (.03, .087), (.07, .113), (.12, .108), (.17, .083), (.212, .048), (.245, .022), (.262, .015)]

    def shape(v):
        k = min(len(ring) - 2, int(v * (len(ring) - 1)))
        t = v * (len(ring) - 1) - k
        p0, p1, p2, p3 = (ring[max(0, min(len(ring) - 1, k + i))] for i in (-1, 0, 1, 2))
        return [.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t
                      + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t ** 3) for n in (0, 1)]

    def crease(a, v):
        # sharp valleys, broad backs; the gathers deepen toward the neck
        wave = 1 - 2 * abs(math.sin(a * 4.5 + 1.7 * math.sin(a * 2 + v * 3) + v * 1.4)) ** .5
        return wave * (.075 + .24 * max(0, min(1, v)) ** 2.2)

    def bundle(u, v):
        a = math.pi + TAU * u
        h, r = shape(v)
        lump = noise.noise(Vector((math.sin(a) * 1.7, math.cos(a) * 1.7, v * 3.3))) * .34 + noise.noise(Vector((math.sin(a) * 5, math.cos(a) * 5, v * 11))) * .09
        r = max(0, r) * (1 + lump * math.sin(math.pi * v) ** .6 - crease(a, v))
        x = .02 + r * math.sin(a) * 1.03 - .016 * math.sin(math.pi * v) * (1 - v)
        z = .08 + r * math.cos(a) * (.74 if math.cos(a) > 0 else .6)
        sag = -.012 * math.sin(a - .9) * (1 - v) ** 2
        return (x, 1.34 + h + sag, max(.006, z))
    grid(bundle, 96, 40, canvas, grime=lambda q: max(0, -crease(math.atan2(q[0] - .02, (q[2] - .08) / .7), (q[1] - 1.34) / .26)) * 4.5 + .35 * max(0, 1 - (q[1] - 1.34) / .08))
    lathe((.02, 1.588, .08), [(0, 0), (.02, .004), (.031, .018), (.024, .036), (.01, .046), (0, .047)], canvas, 32,
          ribs=lambda a: 1 + .22 * math.sin(a * 2 + .6) + .08 * math.sin(a * 5))
    for s in (-1, 1):
        # the loop over the nail, then a loose corner of the cloth flopping out of the knot
        tube([(.02, 1.62, .08), (.02 + s * .03, 1.655, .055), (.02 + s * .022, 1.695, .038), (.02, 1.712, .034)], lambda t: .013 - .006 * t, canvas, 10)
        long, out = (.1, .07) if s < 0 else (.066, .082)

        def ear(u, v):
            wide = .034 * math.sin(math.pi * min(1, v * .85 + .12)) * (1 - v) ** .35
            x = .02 + s * (.012 + out * math.sin(v * 1.9)) + (u - .5) * wide * .8 * s
            y = 1.61 + .026 * math.sin(math.pi * v) - long * v * v - (u - .5) * wide * 1.3
            return (x, y, .112 + .016 * math.sin(math.pi * v) + .007 * math.sin(u * 7 + v * 4))
        grid(ear, 8, 14, canvas, thick=.003)
    # a knotted string bag of oranges
    centres = [(.242, 1.255, .08), (.302, 1.262, .092), (.27, 1.312, .07)]
    for i in range(10):
        a = TAU * i / 10
        for turn in (1, -1):
            pts = [(.27, 1.586, .035), (.27 + .012 * math.cos(a), 1.45, .06 + .01 * math.sin(a))]
            for k, (rad, y) in enumerate(((.045, 1.35), (.066, 1.29), (.068, 1.24), (.048, 1.212), (.006, 1.196))):
                b = a + turn * .32 * k
                pts.append((.27 + rad * math.cos(b), y, .083 + rad * .72 * math.sin(b)))
            tube(pts, .0016, net, 4, False)
            lathe(tuple(pts[4]), [(0, -.003), (.003, 0), (0, .003)], net, 6)
    skin_, green = mat('peel', rough=.45, image=True), mat('calyx', '#4f5a24', .8)
    rnd = random.Random(31)
    for x, y, z in centres:
        prof = [(.0, -.033), (.015, -.031), (.028, -.022), (.0345, -.008), (.0355, .006), (.031, .02), (.02, .03), (.007, .0325), (0, .0305)]
        phase = rnd.random() * TAU
        lathe((x, y, z), prof, skin_, 40, ribs=lambda t: 1 + .022 * math.sin(t * 3 + phase) + .006 * math.sin(t * 11 + phase))
        lathe((x, y + .0308, z), [(.0075, 0), (.004, .0022), (.0022, .005), (0, .0054)], green, 6, ribs=lambda t: 1 + .35 * abs(math.cos(t * 2.5)), smooth=False)


common.reset()
part('br-bed1', lambda: bed(1))
part('br-bed2', lambda: bed(2))
part('br-dresser', dresser)
part('br-stand', stand)
part('br-stool', stool)
part('br-lantern', lantern)
part('br-booth-west', lambda: booth(2.02, 1.58, -.39, .46, False))
part('br-booth-east', lambda: booth(1.98, 1.58, -.37, .48, True))
part('br-partitions', partitions)
for name, build in (('vanity', vanity), ('sstool', short_stool), ('screen', folding_screen), ('dresses', dresses), ('coat', coat),
                    ('washstand', washstand), ('table', tea_table), ('kettle', kettle_stand), ('bags', hung_bags)):
    part('br-' + name, build)
common.export('br2f')
