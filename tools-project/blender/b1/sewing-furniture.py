# The 3/F sewing workshop's furniture and fittings, standing in for the drawn props of the same names. Each node is in
# its own prop coordinates (y up, front +z, floor or wall heights built in).
#   python tools-project/blender/b1/sewing-maps.py
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/sewing-furniture.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, draft_colour
import bpy, bmesh
from mathutils import Vector, noise

TAU = math.tau
mats = {}
DRAFTS = os.environ.get('B1_DRAFTS') or os.path.join(common.ROOT, '.local', 'drafts')


def plain(name, color, rough=.8, metal=0.0):
    if name not in mats:
        mats[name] = common.material('sw-' + name, color, rough, metal)
    return mats[name]


def cloth(name, rough=.93):
    if name not in mats:
        mats[name] = common.material('sw-' + name, '#ffffff', rough, image='tools-project/blender/b1/maps/sw-%s.png' % name)
    return mats[name]


# Names pick the run-time library surface: 'wood' grain, 'rust' pitted metal, 'paper', 'brass'.
def wood(): return plain('wood-red', '#6e4228', .55)
def pale(): return plain('wood-pale', '#8d6a44', .6)
def dark(): return plain('wood-dark', '#3d2819', .55)
def iron(): return plain('iron-black', '#1c1b1a', .45, .5)
def rust(): return plain('rust', '#5e4434', .8, .4)
def brass(): return plain('brass', '#a8853c', .4, .8)
def steel(): return plain('steel', '#9b9d97', .35, .75)
def enamel(): return plain('paint-cream', '#cfc7ac', .4)
def card(): return plain('paper-pattern', '#c9b48a', .9)


def mesh(name, verts, faces, finish, smooth=False, uv=.3):
    uvs = []
    for f in faces:
        a, b, c = (Vector(verts[i]) for i in f[:3])
        n = (b - a).cross(c - a)
        axis = max(range(3), key=lambda i: abs(n[i]))
        keep = [i for i in range(3) if i != axis]
        uvs.append([(verts[i][keep[0]] / uv, verts[i][keep[1]] / uv) for i in f])
    return common.mesh(name, verts, faces, uvs, finish, smooth)


def block(c, size, finish, bevel=.006, turn=0.0, lean=0.0, uv=.3):
    """A box with rounded arrises. turn about the vertical, lean about the depth axis."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    b = min(bevel, min(size) * .3)
    if b > .001:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2, affect='EDGES', profile=.7)
    bm.verts.ensure_lookup_table()
    verts = []
    ct, st, cl, sl = math.cos(turn), math.sin(turn), math.cos(lean), math.sin(lean)
    for v in bm.verts:
        x, y, z = v.co
        x, y = x * cl - y * sl, x * sl + y * cl
        x, z = x * ct + z * st, -x * st + z * ct
        verts.append((c[0] + x, c[1] + y, c[2] + z))
    bm.verts.index_update()
    faces = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return mesh('block', verts, faces, finish, False, uv)


def tube(points, radius, finish, sides=8, caps=True):
    pts = [Vector(p) for p in points]
    verts, faces, up = [], [], None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        up = d.orthogonal().normalized() if up is None else (up - d * up.dot(d)).normalized()
        side = d.cross(up)
        r = radius(i / (len(pts) - 1)) if callable(radius) else radius
        verts += [tuple(p + up * math.cos(TAU * k / sides) * r + side * math.sin(TAU * k / sides) * r) for k in range(sides)]
    for i in range(len(pts) - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    if caps:
        faces += [list(range(sides))[::-1], [(len(pts) - 1) * sides + k for k in range(sides)]]
    return mesh('tube', verts, faces, finish, sides > 5)


def smooth(points, steps=5):
    """A Catmull-Rom curve through the points."""
    pts = [Vector(p) for p in points]
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(steps):
            t = k / steps
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)))
    return out + [tuple(pts[-1])]


def ring(c, radius, thick, finish, plane='xy', sides=40):
    pts = []
    for i in range(sides + 1):
        a, b = TAU * i / sides, (math.cos(TAU * i / sides) * radius, math.sin(TAU * i / sides) * radius)
        pts.append({'xy': (c[0] + b[0], c[1] + b[1], c[2]), 'zy': (c[0], c[1] + b[1], c[2] + b[0]), 'xz': (c[0] + b[0], c[1], c[2] + b[1])}[plane])
    tube(pts, thick, finish, 8, False)


def sheet(fn, nu, nv, finish, uv=.3, both=0.0):
    """fn(u, v) gives a point; UVs are u and v in metres."""
    verts = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    wide = sum((Vector(verts[i + 1]) - Vector(verts[i])).length for i in range(nu))
    high = sum((Vector(verts[(j + 1) * (nu + 1)]) - Vector(verts[j * (nu + 1)])).length for j in range(nv))
    faces, uvs = [], []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
            uvs.append([(i / nu * wide / uv, j / nv * high / uv), ((i + 1) / nu * wide / uv, j / nv * high / uv),
                        ((i + 1) / nu * wide / uv, (j + 1) / nv * high / uv), (i / nu * wide / uv, (j + 1) / nv * high / uv)])
    return common.mesh('sheet', verts, faces, uvs, finish)


def folds(x, y, z, w, d, layers, r, fabrics=('white', 'khaki', 'denim', 'rose', 'floral', 'sage', 'check', 'stripe', 'ochre')):
    for i in range(layers):
        h = r.uniform(.022, .034)
        block((x + r.uniform(-.012, .012), y + h / 2, z + r.uniform(-.01, .01)), (w * r.uniform(.9, 1.03), h, d * r.uniform(.9, 1.02)), cloth(r.choice(fabrics)), h * .42, r.uniform(-.09, .09))
        y += h + .0008
    return y


def shears(x, y, z, turn):
    c, s = math.cos(turn), math.sin(turn)
    at = lambda a, b, h=0.0: (x + a * c - b * s, y + h, z + a * s + b * c)
    for side in (-1, 1):
        tube([at(-.02, side * .006), at(.14, -side * .012)], lambda t: .007 * (1 - .8 * t), steel(), 6)
        tube([at(-.02, side * .006), at(-.085, side * .032)], .005, iron(), 8)
        ring(at(-.11, side * .042), .026, .006, iron(), 'xz', 18)
    tube([at(0, 0, -.006), at(0, 0, .01)], .006, brass(), 10)


# ---------------------------------------------------------------- machine and stool
def machine():
    """A treadle machine on its cast iron stand; the worker sits on the +z side."""
    r = random.Random(5)
    top = .74
    block((0, top, 0), (.84, .038, .43), wood(), .008)
    block((0, top - .019, 0), (.8, .012, .39), dark(), .003)
    for x in (-.27, .27):  # a drawer under each end
        block((x, .672, .0), (.23, .082, .34), wood(), .006)
        block((x, .672, .176), (.2, .062, .008), pale(), .004)
        for k in (0, 1):
            tube([(x, .672, .178), (x, .672, .2)], .009 - k * .003, brass(), 10)
    for x in (-.34, .34):  # the pierced iron ends: feet, crossing scrolls, a medallion
        for s in (-1, 1):
            tube([(x, .0, s * .21), (x, .035, s * .15), (x, .2, s * .085), (x, .42, s * .11), (x, .62, s * .165), (x, .72, s * .185)], .014, iron())
            tube([(x, .09, s * .12), (x, .26, s * .02), (x, .42, -s * .03), (x, .56, -s * .09), (x, .72, -s * .17)], .007, iron(), 6)
            block((x, .012, s * .205), (.05, .024, .06), iron(), .008)
        ring((x, .42, 0), .055, .008, iron(), 'zy', 20)
        ring((x, .62, 0), .09, .006, iron(), 'zy', 24)
        tube([(x, .715, -.19), (x, .715, .19)], .012, iron())
    tube([(-.34, .16, 0), (.34, .16, 0)], .012, iron())
    # The treadle: a slatted plate rocking on its bar, and the pitman rod up to the wheel.
    for k in range(7):
        x = -.19 + k * .058
        tube([(x, .09, .14), (x, .13, -.1)], .007, iron(), 6)
    for z, y in ((.14, .09), (.02, .11), (-.1, .13)):
        tube([(-.2, y, z), (.17, y, z)], .009, iron(), 6)
    tube([(.16, .1, .09), (.27, .25, .03)], .006, steel(), 6)
    ring((.29, .32, 0), .13, .012, iron(), 'zy')
    for i in range(6):
        a = i * TAU / 6
        tube([(.29, .32, 0), (.29, .32 + math.sin(a) * .128, math.cos(a) * .128)], .006, iron(), 5)
    tube([(.27, .32, 0), (.34, .32, 0)], .022, rust())
    belt = plain('leather-cord', '#6a4526', .8)
    for s in (-1, 1):
        tube([(.29, .34, s * .13), (.268, .93, s * .068)], .0055, belt, 6)
    # The head: bed, pillar, the swelling arm, needle end, hand wheel, gilt scrolls.
    black = plain('black-japan-tin', '#0d0c0c', .1, .35)
    block((-.02, .775, 0), (.47, .028, .175), black, .012)
    tube(smooth([(.15, .78, 0), (.155, .86, 0), (.15, .915, 0), (.11, .945, 0), (.0, .955, 0), (-.12, .95, 0), (-.19, .93, 0)]),
         lambda t: .052 - .02 * math.sin(math.pi * min(1, t * 1.3)) - .006 * t, black, 24)
    block((-.19, .895, 0), (.062, .125, .072), black, .022)
    block((-.19, .9, .037), (.042, .075, .004), steel(), .008)
    tube([(-.19, .835, .012), (-.19, .79, .012)], .0032, steel(), 6)
    tube([(-.176, .835, 0), (-.176, .8, 0), (-.19, .795, 0)], .004, steel(), 6)
    block((-.19, .791, .006), (.06, .004, .09), steel(), .001)
    tube([(.2, .93, 0), (.25, .93, 0)], .05, black, 20)
    ring((.245, .93, 0), .05, .006, steel(), 'zy', 24)
    for flip in (-1, 1):  # gilt scrollwork along the arm and the bed, and the maker's oval
        tube(smooth([(-.13 + k * .03, .948 + flip * .014 * (1 if k % 2 else -.3), .046) for k in range(9)]), .0016, brass(), 5)
        tube(smooth([(-.2 + k * .045, .7895, .068 + flip * .012 * (1 if k % 2 else -.4)) for k in range(10)]), .0012, brass(), 5)
    for r2 in (1, .72):
        tube([(-.01 + math.cos(TAU * k / 24) * .034 * r2, .95 + math.sin(TAU * k / 24) * .017 * r2, .0475) for k in range(25)], .0017, brass(), 5, False)
    for x in (-.11, .09):
        ring((x, .95, .047), .011, .0022, brass(), 'xy', 14)
    block((-.19, .7905, .0), (.085, .004, .1), steel(), .001)  # the stitch plate and presser foot
    tube([(-.165, .86, .02), (-.165, .806, .012)], .0045, steel(), 8)
    for side in (-.01, .01):
        block((-.165 + side, .7975, .018), (.008, .004, .045), steel(), .001)
    for x, y in ((-.215, .935), (-.215, .875), (-.14, 1.0)):
        ring((x, y, .045), .007, .0016, steel(), 'xy', 12)
    ring((.262, .93, 0), .066, .011, black, 'zy', 30)
    ring((.272, .93, 0), .066, .005, steel(), 'zy', 30)
    for i in range(5):
        a = i * TAU / 5
        tube([(.262, .93, 0), (.262, .93 + math.sin(a) * .064, math.cos(a) * .064)], .006, black, 6)
    tube([(.25, .93, 0), (.285, .93, 0)], .016, steel(), 12)
    tube([(.02, .98, 0), (.02, 1.045, 0)], .003, steel(), 6)
    thread = plain('cotton-red', '#8d2f28', .75)
    tube([(.02, .985, 0), (.02, .99, 0), (.02, 1.03, 0), (.02, 1.035, 0)], lambda t: .024 if t in (0, 1) else .019, thread, 16)
    tube([(.02, 1.02, .018), (-.1, .99, .04), (-.19, .96, .04), (-.195, .87, .042), (-.19, .8, .014)], .0008, thread, 4)
    # Work in hand fed under the needle and falling off the front, offcuts and pins beside it.
    def work(u, v):
        x = -.34 + u * .3 + .012 * math.sin(v * 13)
        run = v * .62
        if run < .28:
            return (x, .7955 + .006 * abs(math.sin(u * 14 + v * 9)) * min(1, abs(u - .5) * 3), -.07 + run)
        fall = run - .28
        return (x + .02 * fall * math.sin(u * 9), .794 - fall * .98 + .004 * math.sin(u * 17), .21 + .03 * math.sin(u * 11) * fall * 3 + .014)
    sheet(work, 16, 30, cloth('floral'))
    folds(.3, top + .02, .06, .17, .2, 3, r)
    shears(.27, top + .022, -.13, .5)
    tube([(.36, top + .02, .16), (.36, top + .06, .16)], .022, plain('cotton-blue', '#3c5878', .8), 14)


def stool():
    r = random.Random(9)
    for x in (-.11, .11):
        for s in (-1, 1):
            tube([(x, .008, -s * .12), (x, .2, -s * .006), (x, .405, s * .11)], lambda t: .017 - .004 * math.sin(math.pi * t), wood(), 10)
            block((x, .006, -s * .12), (.03, .012, .03), iron(), .004)
        tube([(x - .012, .207, 0), (x + .012, .207, 0)], .012, brass(), 10)
    tube([(-.11, .1, -.066), (.11, .1, -.066)], .008, rust())
    tube([(-.11, .1, .066), (.11, .1, .066)], .008, rust())
    block((0, .418, 0), (.31, .03, .27), wood(), .012, .04)
    # A flat cushion tied on, its corners pinched.
    def cushion(u, v):
        x, z = (u - .5) * .27, (v - .5) * .23
        puff = max(0, (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)) ** .45
        return (x * (.96 + .04 * puff), .436 + .05 * puff - .016 * max(0, 1 - 9 * ((u - .48) ** 2 + (v - .55) ** 2)) + .004 * math.sin(u * 17) * math.sin(v * 13), z)
    sheet(cushion, 18, 16, cloth('check'))
    tube([(cushion(k / 16, 0) if k <= 16 else cushion(1, (k - 16) / 16) if k <= 32 else cushion(1 - (k - 32) / 16, 1) if k <= 48 else cushion(0, 1 - (k - 48) / 16)) for k in range(65)], .0065, cloth('rose'), 6)
    for x in (-.13, .13):
        for tail in (-.015, .02):
            tube([(x, .436, -.115), (x * 1.22, .41, -.13 + tail), (x * 1.16, .33 + tail, -.14 + tail)], .003, cloth('check'), 5)


# ---------------------------------------------------------------- tables and chests
def cuttingtable():
    r = random.Random(13)
    for x in (-.6, .6):
        for z in (-.3, .3):
            block((x, .38, z), (.055, .76, .055), dark(), .008)
    for z in (-.3, .3):
        block((0, .7, z), (1.2, .07, .025), dark(), .004)
        block((0, .2, z), (1.2, .035, .025), dark(), .004)
    for x in (-.6, .6):
        block((x, .7, 0), (.025, .07, .6), dark(), .004)
    for k in range(5):
        block((0, .778, -.296 + k * .148), (1.34, .042, .146), wood(), .004)
    # The length being cut: lies on the boards, creased, and hangs over the front.
    def laid(u, v):
        x = -.57 + u * .9
        run = v * 1.02
        ripple = .0045 * abs(math.sin(u * 13 + v * 5)) + .003 * abs(math.sin(u * 29 - v * 17))
        if run < .72:
            return (x, .8 + ripple, -.33 + run)
        fall = run - .72
        return (x + .01 * math.sin(fall * 30), .8 - fall + ripple * .3, .39 + .012 * math.sin(u * 21) * min(1, fall * 8) + .006)
    sheet(laid, 30, 34, cloth('denim'))
    for x, z, w, d, turn in ((-.3, -.03, .3, .42, .2), (.02, .1, .2, .24, -.35)):  # paper patterns, pinned
        c, s = math.cos(turn), math.sin(turn)
        outline = [(-.5, -.5), (.1, -.5), (.18, -.24), (.5, -.14), (.42, .5), (-.44, .5)]
        pts = [(x + a * w * c - b * d * s, .8095, z + a * w * s + b * d * c) for a, b in outline]
        mesh('pattern', pts, [list(range(len(pts)))[::-1]], card())
        for p in pts:
            tube([(p[0] * .96 + x * .04, .81, p[2] * .96 + z * .04), (p[0] * .96 + x * .04, .818, p[2] * .96 + z * .04)], .004, plain('cotton-red', '#8d2f28', .75), 8)
    shears(.33, .815, -.12, 2.6)
    block((-.5, .812, .24), (.05, .014, .035), plain('paint-blue', '#6c8fb0', .5), .006, .4)  # tailor's chalk
    block((.02, .807, -.26), (.5, .006, .035), pale(), .001, -.08)  # the yardstick
    folds(.5, .802, .16, .25, .29, 5, r)
    # The basket of offcuts underneath.
    cane = plain('wood-cane', '#9c7a48', .7)
    for k in range(13):
        y = .012 + k * .022
        ring((-.3, y, 0), .15 + .04 * k / 12 + .004 * (k % 2), .011, cane, 'xz', 28)
    for k in range(18):
        a = TAU * k / 18
        tube([(-.3 + math.cos(a) * .15, .01, math.sin(a) * .15), (-.3 + math.cos(a) * .2, .29, math.sin(a) * .2)], .006, cane, 5)
    ring((-.3, .29, 0), .195, .016, dark(), 'xz', 28)
    for k in range(14):
        a, rad = k * 2.4, .11 * math.sqrt(k / 14)
        cx, cz, cy, turn = -.3 + math.cos(a) * rad, math.sin(a) * rad, .24 + .08 * r.random(), r.uniform(0, TAU)
        def scrap(u, v, cx=cx, cz=cz, cy=cy, turn=turn):
            p, q = (u - .5) * .16, (v - .5) * .09
            return (cx + p * math.cos(turn) - q * math.sin(turn), cy + .03 * math.sin(u * 7 + turn) * math.sin(v * 5 + turn) - abs(p) * .35, cz + p * math.sin(turn) + q * math.cos(turn))
        sheet(scrap, 7, 5, cloth(r.choice(('white', 'denim', 'rose', 'floral', 'khaki', 'check', 'dots'))))


def sewbench():
    r = random.Random(17)
    for x in (-.49, .49):
        for z in (-.27, .27):
            block((x, .36, z), (.055, .72, .055), dark(), .008)
    for k in range(4):
        block((0, .752, -.232 + k * .155), (1.05, .046, .153), wood(), .005)
    for z in (-.27, .27):
        block((0, .69, z), (.98, .07, .022), dark(), .004)
    block((0, .5, 0), (.96, .022, .52), dark(), .004)
    block((0, .1, -.29), (.94, .2, .02), pale(), .004)
    for x in (-.3, 0, .3):
        block((x, .1, -.302), (.02, .2, .012), rust(), .002)
        for y in (.04, .16):
            tube([(x, y, -.3), (x, y, -.314)], .007, iron(), 8)
    for x in (-.25, .22):
        folds(x, .512, .02, .36, .36, r.randint(3, 4), r)
    folds(-.02, .0, .0, .78, .4, 3, r, ('khaki', 'white'))
    # On the top: a pin cushion, a tin of buttons, a tape measure and a piece half stitched.
    def piece(u, v):
        return (-.34 + u * .42 + .02 * math.sin(v * 7), .778 + .012 * abs(math.sin(u * 11 + v * 4)) * math.sin(math.pi * u), -.16 + v * .34)
    sheet(piece, 18, 14, cloth('floralblue'))
    tube([(.3, .776, -.12), (.3, .815, -.12)], .06, plain('paint-tin', '#8a3b2c', .4, .3), 20)
    ring((.3, .815, -.12), .06, .005, steel(), 'xz', 24)
    for k in range(14):
        a = k * 2.4
        tube([(.3 + math.cos(a) * .04 * r.random(), .808, -.12 + math.sin(a) * .04), (.3 + math.cos(a) * .04, .818, -.12 + math.sin(a) * .03)], .009, enamel(), 8)
    tube([(.16, .776, .12), (.16, .79, .12), (.16, .815, .12)], lambda t: .045 * (1 - t * t) + .004, cloth('dots'), 16)
    for k in range(9):
        a = k * 2.4
        x, z = .16 + math.cos(a) * .025, .12 + math.sin(a) * .025
        tube([(x, .8, z), (x + math.cos(a) * .012, .835, z + math.sin(a) * .012)], .0012, steel(), 4)
        tube([(x + math.cos(a) * .012, .835, z + math.sin(a) * .012), (x + math.cos(a) * .013, .84, z + math.sin(a) * .013)], .004, enamel(), 6)
    scorch, chalk = plain('paper-scorch', '#3a2414', .95), plain('paper-chalk', '#cfd4d6', .95)
    for k in range(46):  # knife cuts and pin scratches in the top, with cut threads lying about
        x, z, turn = r.uniform(-.48, .48), r.uniform(-.28, .28), r.uniform(-.5, .5)
        block((x, .7757, z), (r.uniform(.02, .11), .0006, .0016), scorch if k % 4 else chalk, 0, turn)
    for k in range(30):
        x, z, a = r.uniform(-.45, .47), r.uniform(-.26, .27), r.uniform(0, TAU)
        tube(smooth([(x, .777, z), (x + .025 * math.cos(a), .777, z + .025 * math.sin(a)), (x + .04 * math.cos(a + 1), .777, z + .04 * math.sin(a + 1))], 3), .0008,
             plain(('cotton-red', 'cotton-blue', 'cotton-white')[k % 3], ('#8d2f28', '#3c5878', '#ddd8cc')[k % 3], .8), 3)
    for i, fabric in enumerate(('denim', 'rose', 'white', 'khaki', 'floral')):  # a heap of cut pieces waiting
        def heap(u, v, i=i):
            return (.31 + (u - .5) * (.24 - i * .018) + .02 * math.sin(v * 9 + i), .778 + i * .011 + .014 * math.sin(u * 8 + i) * math.sin(v * 7 + i * 2) + .006, .14 + (v - .5) * (.2 - i * .012))
        sheet(heap, 12, 10, cloth(fabric))
    # The flat iron on its stand.
    block((-.4, .786, .16), (.19, .016, .12), rust(), .004, .3)
    block((-.4, .815, .16), (.17, .04, .1), iron(), .018, .3)
    tube(smooth([(-.46, .83, .179), (-.44, .878, .172), (-.37, .878, .15), (-.35, .83, .143)]), .011, dark(), 8)
    block((-.34, .776, -.2), (.13, .012, .1), plain('paper-scorchpad', '#8c7656', .95), .004, -.2)
    tape = plain('paper-tape', '#d5bc62', .7)
    sheet(lambda u, v: (.34 + .1 * math.sin(u * 9) * u, .778 + .001 * u if u < .75 else .778 - (u - .75) * 1.6, .03 + u * .34 + v * .016), 30, 1, tape)


def drawers():
    r = random.Random(21)
    block((0, .39, -.008), (.8, .69, .384), wood(), .006)
    block((0, .742, 0), (.835, .028, .425), dark(), .008)
    block((0, .055, .006), (.81, .035, .395), dark(), .006)
    for x in (-.36, .36):
        for z in (-.15, .15):
            block((x, .02, z), (.055, .04, .055), dark(), .008)
    for i in range(3):
        for s in (-1, 1):
            y, pull = .185 + i * .197, .0 if (i, s) != (1, 1) else .045
            block((s * .2, y, .19 + pull), (.372, .178, .022), pale() if (i + s) % 3 == 0 else wood(), .007)
            if pull:
                block((s * .2, y - .03, .165), (.35, .1, .06), dark(), .003)
                def stuffed(u, v, y=y, s=s):
                    return (s * .2 - .15 + u * .3, y + .075 + .022 * math.sin(u * 8) * math.sin(v * 5 + 1) - .09 * max(0, v - .75) * 3, .19 + v * .058)
                sheet(stuffed, 12, 8, cloth('rose'))
            # A brass plate, a drop handle and a keyhole.
            block((s * .2, y, .203 + pull), (.11, .032, .003), brass(), .001)
            for e in (-1, 1):
                tube([(s * .2 + e * .035, y, .204 + pull), (s * .2 + e * .035, y, .218 + pull)], .006, brass(), 8)
            tube([(s * .2 - .035, y, .218 + pull), (s * .2 - .02, y - .022, .22 + pull), (s * .2 + .02, y - .022, .22 + pull), (s * .2 + .035, y, .218 + pull)], .0042, brass(), 8)
            tube([(s * .2, y + .045, .201 + pull), (s * .2, y + .045, .204 + pull)], .007, iron(), 10)
    folds(-.2, .758, 0, .28, .3, 3, r)
    tube([(.2, .756, -.05), (.2, .86, -.05), (.2, .885, -.05), (.2, .9, -.05)], lambda t: (.05, .055, .03, .032)[min(3, int(t * 3.99))], plain('paint-tin', '#8a3b2c', .4, .3), 20)
    block((.29, .77, .09), (.12, .03, .085), plain('paint-tinblue', '#3f5f74', .4, .3), .006, .3)


def cupboard():
    r = random.Random(25)
    y = 1.72
    block((0, y, .006), (.72, .42, .012), pale(), .003)  # an open carcass, so the china shows through the panes
    for x in (-.351, 0, .351):
        block((x, y, .14), (.018, .42, .28), wood(), .004)
    for h in (-.201, 0, .201):
        block((0, y + h, .14), (.72, .018, .278), wood(), .004)
    block((0, y + .218, .15), (.75, .022, .3), dark(), .006)
    glass = common.material('sw-glass', '#8fa3a8', .08)
    glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .13
    glass.blend_method = 'BLEND'
    for s in (-1, 1):
        x = s * .178
        for a, b, w, h in ((0, .166, .34, .042), (0, -.166, .34, .042), (-.149, 0, .042, .29), (.149, 0, .042, .29)):
            block((x + a, y + b, .292), (w, h, .018), dark(), .004)
        block((x, y, .29), (.012, .29, .008), dark(), .002)
        block((x, y, .282), (.29, .29, .002), glass, 0)
        china, blue = plain('paint-china', '#dcd9cc', .15), plain('paint-chinablue', '#33547e', .25)
        base = y + .009
        if s < 0:  # a teapot with its cups above, rice bowls and plates below
            body = lambda t: (.028, .05, .055, .045, .024)[min(4, int(t * 4.99))]
            tube([(x - .05, base + k * .022, .17) for k in range(5)], body, china, 18)
            tube([(x - .05, base + .089, .17), (x - .05, base + .105, .17)], .012, blue, 12)
            tube(smooth([(x - .005, base + .03, .17), (x + .025, base + .055, .17), (x + .04, base + .085, .17)]), .007, china, 8)
            ring((x - .11, base + .05, .17), .022, .006, china, 'xy', 16)
            for cx in (x + .07, x + .12):
                tube([(cx, base, .2), (cx, base + .042, .2)], lambda t: .015 + .01 * t, china, 16)
                ring((cx, base + .03, .2), .022, .0022, blue, 'xz', 18)
            for k in range(5):
                tube([(x - .08, y - .192 + k * .011, .18), (x - .08, y - .185 + k * .011, .18)], lambda t: .045 + .022 * t, china, 22)
                ring((x - .08, y - .185 + k * .011, .18), .067, .0018, blue, 'xz', 24)
            for k in range(3):
                tube([(x + .07, y - .19 + k * .025, .17), (x + .07, y - .15 + k * .025, .17)], lambda t: .025 + .02 * t, china, 18)
                ring((x + .07, y - .15 + k * .025, .17), .045, .0022, blue, 'xz', 20)
        else:  # biscuit tins, jars of buttons and a tall flask
            block((x - .06, base + .045, .17), (.1, .09, .09), plain('paint-tin', '#8a3b2c', .4, .3), .008, .2)
            block((x - .06, base + .045, .218), (.06, .045, .002), card(), 0, .2)
            tube([(x + .07, base, .18), (x + .07, base + .115, .18), (x + .07, base + .15, .18)], lambda t: (.036, .036, .02)[min(2, int(t * 2.99))], plain('paint-flask', '#3d6a55', .2, .2), 18)
            tube([(x + .07, base + .15, .18), (x + .07, base + .17, .18)], .024, steel(), 14)
            for i, cx in enumerate((x - .09, x - .01, x + .08)):
                tall = (.07, .1, .055)[i]
                tube([(cx, y - .192, .19), (cx, y - .192 + tall, .19)], .032, plain(('paint-jar', 'paint-tinblue', 'paint-jar')[i], ('#9a7b3a', '#3f5f74', '#6c3f52')[i], .25), 16)
                tube([(cx, y - .192 + tall, .19), (cx, y - .192 + tall + .014, .19)], .034, rust(), 16)
        tube([(x - s * .128, y, .3), (x - s * .128, y, .318)], .01, brass(), 10)
        for h in (-.13, .13):
            block((x + s * .168, y + h, .303), (.012, .05, .006), rust(), .001)
    for x in (-.3, .3):
        tube([(x, 1.36, .004), (x, 1.5, .24)], .008, iron(), 6)
        tube([(x, 1.36, .004), (x, 1.505, .004)], .008, iron(), 6)
    folds(-.18, y + .23, .15, .29, .23, 5, r)
    folds(.14, y + .23, .15, .25, .22, 3, r)
    block((.14, y + .365, .15), (.19, .08, .18), cloth('cardboard'), .008, .2)


def tvshelf():
    block((0, 1.52, .17), (.56, .03, .34), dark(), .006)
    for x in (-.22, .22):
        tube([(x, 1.3, .004), (x, 1.5, .3)], .01, iron(), 6)
        tube([(x, 1.3, .004), (x, 1.51, .004)], .01, iron(), 6)
    case = plain('wood-case', '#5a3520', .35)
    block((0, 1.69, .17), (.43, .3, .27), case, .03)
    block((-.055, 1.69, .306), (.29, .235, .008), plain('black-bezel', '#15140f', .35), .012)
    def screen(u, v):
        a, b = 2 * u - 1, 2 * v - 1
        return (-.055 + a * .125, 1.69 + b * .098, .311 + .014 * (1 - a * a) * (1 - b * b))
    sheet(screen, 16, 14, plain('screen-tin', '#1f2a29', .03, .25))
    block((.15, 1.69, .306), (.085, .25, .006), plain('paint-silver', '#9a958a', .35, .6), .003)
    for k, y in enumerate((1.77, 1.72)):
        tube([(.15, y, .308), (.15, y, .33)], .019, iron(), 16)
        block((.15, y + .009, .332), (.004, .016, .004), enamel(), .001)
    for k in range(8):
        block((.15, 1.66 - k * .011, .311), (.06, .004, .004), iron(), .001)
    block((.15, 1.562, .311), (.062, .016, .004), brass(), .002)  # the maker's badge
    tube(smooth([(-.2, 1.65, .04), (-.27, 1.52, .12), (-.26, 1.3, .06), (-.3, 1.05, .012), (-.3, .8, .012)]), .0045, plain('black-rubber', '#1a1917', .7), 6)
    for x in (-.17, .17):
        block((x, 1.536, .24), (.04, .012, .04), iron(), .003)
    for s in (-1, 1):
        tube([(s * .02, 1.85, .16), (s * .19, 2.13, .12)], .0032, steel(), 6)
        tube([(s * .19, 2.13, .12), (s * .193, 2.135, .12)], .007, steel(), 8)
    tube([(.0, 1.84, .16), (.0, 1.852, .16)], .035, iron(), 16)
    tube([(.18, 1.6, .04), (.26, 1.52, .02), (.3, 1.3, .006), (.31, .9, .006)], .004, plain('black-rubber', '#1a1917', .7), 6)
    doily = lambda u, v: (-.16 + u * .32, 1.842 if .12 < v < .88 else 1.842 - (.12 - min(v, 1 - v)) * .6, .06 + v * .25)
    sheet(doily, 8, 16, cloth('white'))


# ---------------------------------------------------------------- goods
def carton(c, w, h, d, turn, r, open_top=False, mark=0):
    x, y, z = c
    ct, st = math.cos(turn), math.sin(turn)
    at = lambda a, b, e: (x + a * ct + e * st, y + b, z - a * st + e * ct)
    board = cloth('cardboard', .9)
    seed = r.uniform(0, 50)
    def side(face):  # each wall bellies, creases and has its corners knocked in
        def fn(u, v):
            a, b = 2 * u - 1, v
            half_w, half_d = (w / 2, d / 2) if face % 2 == 0 else (d / 2, w / 2)
            n = noise.noise((a * 2.3 + seed + face * 7, b * 3.1, face))
            out = half_d + .014 * (1 - a * a) * math.sin(math.pi * b) + .009 * n * (1 - a * a)
            out -= .016 * max(0, 1 - abs(noise.noise((a * 1.3 + seed, b * 1.9 + face * 3, 5.5))) * 7) * (1 - a * a) * math.sin(math.pi * b)
            crush = max(0, abs(a) - .8) * max(0, b - .75) * 4 * (1 if noise.noise((seed + face + (a > 0), 1.5, 2.5)) > 0 else .15)
            px, pz = a * half_w * (1 - crush * .12), out - crush * .02
            px, pz = ((px, pz), (pz, -px), (-px, -pz), (-pz, px))[face]
            return at(px, h * b - crush * .05, pz)
        return fn
    for face in range(4):
        sheet(side(face), 14, 10, board)
    inside = plain('paper-inside', '#3b2e1f', .95)
    block(at(0, h - .022, 0), (w - .01, .004, d - .01), inside, 0, turn)
    tape = plain('paper-packtape', '#9a7438', .18)
    flute, scuff = plain('paper-flute', '#5d4327', .95), plain('paper-scuff', '#b79a6c', .95)
    # Board has thickness: the fluted cut edge shows round the rim, and the folded corners are rubbed pale.
    for a0, b0 in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
        high = r.uniform(.5, 1)
        tube([at(a0 * w / 2 * .997, h * (.01 + (1 - high) * k / 6 + high * 0), b0 * d / 2 * .997) for k in range(7)], lambda t: .0016 + .0022 * math.sin(t * math.pi) ** 2, scuff, 5, False)
        tube([at(a0 * w / 2 * .99, h * .995, b0 * d / 2 * .99), at(a0 * w / 2 * .99, h * (.995 - r.uniform(.08, .5)), b0 * d / 2 * .99)], .0022, scuff, 4, False)
    for p, q in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))):
        tube([at((p[0] + (q[0] - p[0]) * k / 8) * w / 2, h + .0015 * math.sin(k * 2.3), (p[1] + (q[1] - p[1]) * k / 8) * d / 2) for k in range(9)], .0042, flute, 6, False)
    if open_top:
        for s in (-1, 1):
            for fold, out, lean in ((0, .048, -s * (.6 if s > 0 else 1.15)), (1, .028, 0)):
                if fold == 0:
                    block(at(s * (w / 2 + out), h - .022 - (.035 if s < 0 else 0), 0), (.115, .011, d * .97), board, .003, turn, lean)
                else:
                    block(at(0, h + .03, s * (d / 2 + out)), (w * .96, .075, .011), board, .003, turn)
                    block(at(0, h + .0685, s * (d / 2 + out)), (w * .95, .003, .007), flute, .001, turn)
        folds(x, y + h - .09, z, w * .78, d * .78, 3, r)
    else:
        for s in (-1, 1):  # two flaps that never quite meet or lie flat
            def flap(u, v, s=s):
                a = s * (.005 + (1 - u) * (w / 2 - .005))
                lift = .013 * (1 - u) ** 2 * (1.7 if s > 0 else .4)
                return at(a, h + .006 + lift, (v - .5) * d)
            sheet(flap, 8, 8, board)
            tube([flap(1, k / 8) for k in range(9)], .0038, flute, 5, False)
        sheet(lambda u, v: at((u - .5) * w * .9, h + .019 + .003 * math.sin(u * 21) - .006 * abs(u - .5), (v - .5) * .055 + .003 * math.sin(u * 13)), 18, 2, tape)
        for s in (-1, 1):
            sheet(lambda u, v, s=s: at(s * (w / 2 + .014), h + .008 - u * (.08 + .025 * abs(math.sin(v * 9 + s))), (v - .5) * .055), 6, 6, tape)
    ink, red, blue = plain('paper-ink', '#2c2a26', .9), plain('paper-chop', '#a2342a', .9), plain('paper-marker', '#2a3556', .7)
    face = d / 2 + .015
    paper = plain('paper-label', '#d8d0ba', .9)
    if mark == 0:  # the mill's printed label
        lx = r.uniform(-.06, .02)
        block(at(lx, h * .52, face), (.13, .085, .0015), paper, 0, turn, r.uniform(-.09, .09))
        for k in range(4):
            wide = r.uniform(.05, .1)
            for i in range(int(wide / .011)):
                block(at(lx - .052 + i * .011 + .004, h * .52 + .026 - k * .017, face + .0014), (r.uniform(.004, .009), r.uniform(.006, .01), .0006), ink, 0, turn)
        for i in range(20):
            ring_a = TAU * i / 20
            block(at(lx + .042 + math.cos(ring_a) * .017, h * .52 - .018 + math.sin(ring_a) * .017, face + .002), (.006, .0035, .0006), red, 0, turn, ring_a + math.pi / 2)
    elif mark == 1:  # characters daubed with a brush, and this way up
        for col in range(3):
            cx = -.07 + col * .07
            for k in range(7):
                flat = k % 2 == 0
                block(at(cx + r.uniform(-.012, .012), h * .55 + r.uniform(-.022, .022), face + k * .0001), (r.uniform(.018, .042), .0055, .0006) if flat else (.0055, r.uniform(.016, .036), .0006), blue, 0, turn, r.uniform(-.3, .3))
        for k in (0, 1):
            for s in (-1, 1):
                block(at(w * .26 + k * .035 + s * .007, h * .24 + .035, face), (.022, .005, .0006), ink, 0, turn, -s * .8)
            block(at(w * .26 + k * .035, h * .24 + .018, face), (.005, .042, .0006), ink, 0, turn)
    else:  # an old label torn off, and tied up with string to be used again
        for k in range(9):
            block(at(-.03 + r.uniform(-.035, .035), h * .6 + r.uniform(-.018, .018), face + k * .0001), (r.uniform(.015, .045), r.uniform(.006, .02), .001), paper, 0, turn, r.uniform(-.8, .8))
        twine = plain('cotton-twine', '#8a7a58', .9)
        ex, ez = w / 2 + .016, d / 2 + .018
        tube([at(-ex, h * .34, -ez), at(-ex, h * .34, ez), at(0, h * .33, ez + .006), at(ex, h * .34, ez), at(ex, h * .34, -ez), at(-ex, h * .34, -ez)], .0028, twine, 5, False)
        tube([at(.03, 0, ez), at(.03, h * .34, ez + .008), at(.03, h + .022, ez), at(.03, h + .022, -ez)], .0028, twine, 5, False)
        for s in (-1, 1):
            tube([at(.03, h * .34, ez + .01), at(.03 + s * .025, h * .34 - .02, ez + .014), at(.03 + s * .03, h * .34 - .065, ez + .012)], .002, twine, 4)


def cartons():
    r = random.Random(29)
    carton((-.2, 0, .02), .38, .28, .4, .06, r, mark=2)
    carton((.22, 0, -.03), .36, .3, .34, -.09, r, mark=1)
    carton((.0, .304, -.02), .34, .24, .32, .16, r, True)


def kept():
    """The sacks already in the built file, for a checkout without the untracked draft. Call right after reset."""
    if os.path.exists(os.path.join(DRAFTS, 'b1-3f-sewing-sacks', 'mesh.glb')):
        return None
    bpy.ops.import_scene.gltf(filepath=os.path.join(common.ROOT, 'components/architecture/b1-parts/sewing-furniture.glb'))
    data = bpy.data.objects['sw-sacks'].data.copy()
    data.transform(bpy.data.objects['sw-sacks'].matrix_world)
    data.materials.clear()
    for group in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for item in list(group):
            if item != data:
                group.remove(item)
    return data


def sacks():
    """The Hunyuan draft of two tied sacks (shape only), woven jute laid over it in metres."""
    if KEPT:
        o = bpy.data.objects.new('draft', KEPT)
        bpy.context.scene.collection.objects.link(o)
        KEPT.materials.append(cloth('burlap'))
        return
    o = draft_colour.load(os.path.join(DRAFTS, 'b1-3f-sewing-sacks', 'mesh.glb'), 7000)
    high = .58
    bm = bmesh.new()  # drop the doubled faces the draft carries, then thin it again
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004)
    bm.to_mesh(o.data)
    bm.free()
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('skin', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', .012  # in draft units, one unit high
    bpy.ops.object.modifier_apply(modifier=m.name)
    less = o.modifiers.new('less', 'DECIMATE')
    less.ratio = min(1.0, 4500 / max(1, len(o.data.polygons)))
    bpy.ops.object.modifier_apply(modifier=less.name)
    print('draft faces', len(o.data.polygons))
    for v in o.data.vertices:
        v.co = v.co * high
    o.data.update()
    data = o.data
    data.materials.clear()
    data.materials.append(cloth('burlap'))
    layer = data.uv_layers.active or data.uv_layers.new(name='UVMap')
    for p in data.polygons:
        axis = max(range(3), key=lambda i: abs(p.normal[i]))
        keep = [i for i in range(3) if i != axis]
        p.use_smooth, p.material_index = True, 0
        for li in p.loop_indices:
            co = data.vertices[data.loops[li].vertex_index].co
            layer.data[li].uv = (co[keep[0]] / .13, co[keep[1]] / .13)
    # The twine round each neck is in the draft; a tag hangs from the front one.
    wide = max(abs(v.co.x) for v in data.vertices)
    if wide > .38:
        for v in data.vertices:
            v.co.x *= .38 / wide
    o.name = 'draft'


# ---------------------------------------------------------------- on the walls and overhead
def awning():
    r = random.Random(33)
    sags = (.018, .044, .026, .034)  # each panel has stretched by its own amount
    def droop(u, v):
        k = min(3, int(u * 4))
        t = u * 4 - k
        crease = .005 * math.sin(u * 40 + v * 9) + .004 * math.sin(u * 97 - v * 31) * v
        return sags[k] * math.sin(math.pi * t) * math.sin(math.pi * v * .9) - crease
    def canopy(u, v):
        return (-.73 + u * 1.46, 1.99 - .06 * v - droop(u, v), .004 + v * .42)
    sheet(canopy, 96, 18, cloth('awning'), .3)
    def lip(u):  # the lower edge: round scallops, one torn away and ragged
        i, t = int(min(11.999, u * 12)), (u * 12) % 1
        if u >= 1:
            i, t = 11, 1.0
        deep = .1 + .042 * math.sqrt(max(0, 1 - (2 * t - 1) ** 2)) * (1 - .15 * ((i * 7) % 3 == 0))
        if i == 8:
            deep = .085 + .018 * t + .012 * math.sin(t * 23) * math.sin(t * 7)
        return deep
    def hang(u, v):
        drop = droop(u, 1)
        belly = (.014 * math.sin(u * 60 + 1) + .009 * math.sin(u * 23)) * v
        return (-.73 + u * 1.46, 1.93 - drop + .004 - v * lip(u), .424 + belly)
    sheet(hang, 192, 6, cloth('awning'), .3)
    binding = plain('cotton-binding', '#2c4260', .9)
    tube([hang(k / 192, 1) for k in range(193) if not 8 / 12 < k / 192 < 9 / 12][:128], .0032, binding, 5, False)
    tube([hang(k / 192, 1) for k in range(144, 193)], .0032, binding, 5, False)
    tube([hang(k / 96, 0) for k in range(97)], .0045, binding, 5, False)
    for u in (.25, .5, .75):  # the sewn joins between widths
        for side in (-.006, .006):
            tube([(canopy(u, j / 12)[0] + side, canopy(u, j / 12)[1] - .0015, canopy(u, j / 12)[2]) for j in range(13)], .0011, binding, 3, False)
    for k in range(40):  # a loose thread or two where the scallop tore
        u = 8 / 12 + r.random() / 12
        x, y, z = hang(u, 1)
        if k < 7:
            tube([(x, y, z), (x + r.uniform(-.008, .008), y - r.uniform(.015, .06), z + .004)], .0008, binding, 3, False)
    patch = lambda a, b: (canopy(.3 + a * .1, .42 + b * .34)[0], canopy(.3 + a * .1, .42 + b * .34)[1] - .004, canopy(.3 + a * .1, .42 + b * .34)[2])
    sheet(patch, 8, 6, cloth('khaki'), .3)
    for edge in ([patch(k / 8, 0) for k in range(9)], [patch(k / 8, 1) for k in range(9)], [patch(0, k / 6) for k in range(7)], [patch(1, k / 6) for k in range(7)]):
        tube([(x, y - .001, z) for x, y, z in edge], .0014, plain('cotton-twine', '#8a7a58', .9), 3, False)
    bamboo = plain('wood-bamboo', '#a8874e', .55)
    tube([(-.77, 1.92, .424), (.77, 1.92, .424)], .012, bamboo, 10)
    twine = plain('cotton-twine', '#8a7a58', .9)
    for i in range(9):  # canvas tabs round the rod
        x = -.7 + i * .175
        ring((x, 1.922, .424), .0165, .0055, cloth('awning'), 'zy', 16)
    for x in (-.55, 0, .55):  # nodes of the bamboo
        tube([(x + .03 - .006, 1.92, .424), (x + .03 + .006, 1.92, .424)], .0145, plain('wood-node', '#6e4c24', .6), 10)
    for x in (-.75, .75):
        tube([(x, 1.76, .004), (x, 1.92, .42)], .012, bamboo, 8)
        block((x, 1.76, .006), (.05, .08, .012), rust(), .002)
        block((x, 1.99, .006), (.05, .05, .012), rust(), .002)
        tube([(x, 1.99, .006), (x, 1.99, .03)], .012, rust(), 10)
        for y in (1.79, 1.9):
            ring((x, y, .004 + (y - 1.76) * 2.6), .016, .004, twine, 'xy', 12)
        for k in range(4):  # lashing at the rod end, with a tail hanging
            ring((x - .012 + k * .006, 1.92, .422), .016, .0022, twine, 'zy', 14)
        tube(smooth([(x, 1.905, .43), (x + .012, 1.86, .44), (x + .004, 1.81, .437)]), .0018, twine, 4)


def spoolrack():
    r = random.Random(37)
    for k in range(4):
        block((-.285 + k * .19, 1.66, .012), (.187, .5, .022), pale(), .003)
    for y in (1.41, 1.91):
        block((0, y, .028), (.78, .035, .014), dark(), .003)
    colours = ('#8d2f28', '#2f4d78', '#d8d2c2', '#4c6a45', '#a8802f', '#1f1d1a', '#b06d70', '#6a4a68')
    for j, y in enumerate((1.5, 1.68, 1.84)):
        block((0, y - .018, .06), (.74, .014, .09), dark(), .003)
        block((0, y - .006, .103), (.74, .012, .008), dark(), .002)
        for i in range(6):
            x = -.3 + i * .12 + r.uniform(-.012, .012)
            colour = colours[(i + j * 3) % len(colours)]
            thread = plain('cotton-' + colour[1:], colour, .55)
            fill = r.uniform(.2, 1)
            if (i, j) in ((4, 0), (1, 2)):
                ring((x, y - .007, .062), .022, .003, thread, 'xz', 16)
                continue
            tube([(x, y - .011, .062), (x, y - .006, .062)], .036, card(), 20)
            steps = 18
            tube([(x, y - .006 + .088 * k / steps, .062) for k in range(steps + 1)],
                 lambda t: (.016 + (.017 * fill) * (1 - t)) * (1 + .035 * math.sin(t * steps * math.pi)), thread, 20)
            tube([(x, y + .08, .062), (x, y + .1, .062)], .011, card(), 12)
            wound = []
            for k in range(161):  # the crossed winding, standing proud of the cone
                t, a = k / 160, k / 160 * TAU * 7
                rad = (.0168 + .017 * fill * (1 - t)) * 1.035
                wound.append((x + rad * math.sin(a), y - .004 + .083 * t, .062 + rad * math.cos(a)))
            tube(wound, .0011, plain('cotton-lit-' + colour[1:], '#%02x%02x%02x' % tuple(min(255, int(int(colour[c:c + 2], 16) * 1.35) + 24) for c in (1, 3, 5)), .45), 3, False)
            if r.random() < .3:
                tube([(x + .02, y + .03, .08), (x + .035, y - .03, .11), (x + .025, y - .08 - r.random() * .05, .114)], .0009, thread, 4)
    for x in (-.3, .3):  # the straps it hangs by, hooked over nails above
        tube([(x, 1.9, .03), (x * .55, 2.04, .012)], .004, plain('cotton-twine', '#8a7a58', .9), 5)
        tube([(x * .55, 2.04, .004), (x * .55, 2.04, .03)], .007, rust(), 8)
    for x, y in ((-.36, 1.88), (.36, 1.88), (-.36, 1.44), (.36, 1.44)):
        tube([(x, y, .02), (x, y, .034)], .009, iron(), 10)
    tube([(.44, 1.72, .004), (.44, 1.72, .045)], .006, rust(), 8)
    for s in (-1, 1):
        ring((.44 + s * .036, 1.645, .042), .03, .0065, iron(), 'xy', 20)
        tube([(.44 + s * .02, 1.67, .042), (.44 - s * .004, 1.735, .042), (.44 - s * .022, 1.52, .042)], lambda t: .007 * (1 - .75 * t), steel(), 6)
    tape = plain('paper-tape', '#d5bc62', .7)
    sheet(lambda u, v: (-.43 - .025 * u + v * .018 + .012 * math.sin(u * 11), 1.86 - u * .66, .05 + .012 * math.sin(u * 7)), 30, 1, tape)


def patternladder():
    r = random.Random(41)
    bamboo = plain('wood-bamboo', '#a8874e', .55)
    pole = lambda x, t: (x + .2 * (1 - t) - .12 * t, 2.3 * t, .34 - .31 * t)
    for x in (-.11, .03):
        tube([pole(x, k / 12) for k in range(13)], lambda t: .022 - .006 * t, bamboo, 10)
        for k in range(1, 8):
            p = Vector(pole(x, k / 8))
            d = (Vector(pole(x, k / 8 + .02)) - p).normalized()
            tube([p - d * .009, p, p + d * .009], lambda t: .022 - .005 * k / 8 + .006 * math.sin(math.pi * t), plain('wood-node', '#6e4c24', .6), 12)
    for i in range(12):
        t = (i + .5) / 12
        tube([pole(-.11, t), pole(.03, t)], .011, bamboo, 8)
        for x in (-.11, .03):
            at_joint = Vector(pole(x, t))
            for s in (-1, 1):
                for off in (-.008, .008):
                    tube([at_joint + Vector((-.024, -.022 * s + off, .022)), at_joint + Vector((.024, .022 * s + off, .022))], .0028, plain('cotton-twine', '#5f5034', .9), 5)
    # Paper patterns in the curves of sleeves and bodices, strung from the rungs.
    for i, (t, w, h) in enumerate(((.86, .2, .34), (.74, .16, .26), (.58, .22, .4), (.46, .14, .2))):
        p = Vector(pole(-.04, t))
        x, y, z = p.x + r.uniform(-.06, .06), p.y - .05, p.z + .034 + i * .004
        outline = [(-.3, 0), (.3, 0), (.34, -.3), (.5, -.42), (.42, -1), (-.4, -.96), (-.5, -.4), (-.34, -.28)]
        curl = lambda a, b: z + .016 * math.sin(a * 5 + b * 4) + .055 * max(0, -b - .7) ** 1.5 * 3 + .02 * a * a
        pts = [(x + a * w, y + b * h, curl(a, b)) for a, b in outline]
        mid = (x, y - .5 * h, curl(0, -.5))
        for j in range(len(pts)):
            mesh('pattern', [mid, pts[(j + 1) % len(pts)], pts[j]], [[0, 1, 2]], card())
        ink = plain('paper-ink', '#2c2a26', .9)
        inner = [(x + a * w * .84, y - .5 * h + (b + .5) * h * .84, curl(a * .84, -.5 + (b + .5) * .84) + .002) for a, b in outline]
        for j in range(len(inner)):  # the stitch line, broken into dashes
            a0, b0 = Vector(inner[j]), Vector(inner[(j + 1) % len(inner)])
            for k in range(5):
                tube([a0.lerp(b0, k / 5 + .03), a0.lerp(b0, k / 5 + .14)], .0014, ink, 3, False)
        for k in range(3):
            for m_ in range(5 - k):
                px = -.14 + m_ * .06
                block((x + px * w, y - (.34 + k * .09) * h, curl(px, -.34 - k * .09) + .004), (.008, .011 - k * .002, .001), ink, 0, lean=r.uniform(-.4, .4))
        tube([(x, y - .28 * h, curl(0, -.28) + .006), (x, y - .72 * h, curl(0, -.72) + .006)], .0014, plain('cotton-red', '#8d2f28', .8), 3)
        tube([(x, y - .02, z + .004), (p.x, p.y, p.z + .02)], .002, plain('cotton-twine', '#5f5034', .9), 5)
        ring((x, y - .022, z + .006), .008, .0022, steel(), 'xy', 10)
        tube([(x - .01, y - .035, z + .012), (x + .012, y + .004, z + .012)], .0035, rust(), 6)


def hatchwin():
    r = random.Random(43)
    frame = plain('paint-frame', '#3f6152', .55)
    y = 1.75
    for a, b, w, h in ((0, .325, 1.2, .055), (0, -.325, 1.2, .055), (-.573, 0, .055, .6), (.573, 0, .055, .6), (-.19, 0, .035, .6), (.19, 0, .035, .6)):
        block((a, y + b, .033), (w, h, .06), frame, .006)
    block((0, y - .366, .05), (1.24, .032, .1), frame, .006)
    glass = common.material('sw-wireglass', '#93aaa4', .16)
    glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .72
    glass.blend_method = 'BLEND'
    for x in (-.38, 0, .38):
        sheet(lambda u, v, x=x: (x - .175 + u * .35, y - .298 + v * .596, .03 + .0016 * math.sin(u * 17) * math.sin(v * 23)), 16, 24, glass)
    wire = plain('rust-wire', '#4c4a44', .7, .5)
    for k in range(-13, 30):
        for s in (-1, 1):
            a, b = (-.55 + k * .075, y - .298), (-.55 + k * .075 + s * .596, y + .298)
            t0, t1 = sorted(((-.55 - a[0]) / (b[0] - a[0]), (.55 - a[0]) / (b[0] - a[0])))
            t0, t1 = max(0, t0), min(1, t1)
            if t1 - t0 > .03:
                tube([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .034) for t in (t0, t1)], .0009, wire, 3, False)
    for x in (-.5, .5):
        for b in (-.325, .325):
            tube([(x, y + b, .062), (x, y + b, .068)], .008, rust(), 8)
    block((.19, y - .02, .07), (.02, .07, .012), rust(), .003)
    ring((.19, y - .02, .085), .024, .005, rust(), 'xy', 16)
    for x in (-.55, .55):
        for h in (-.2, .2):
            block((x, y + h, .066), (.03, .085, .006), rust(), .001)
            tube([(x + math.copysign(.02, x), y + h - .05, .068), (x + math.copysign(.02, x), y + h + .05, .068)], .008, iron(), 8)
    putty = plain('paint-putty', '#b7ab8e', .8)
    for x in (-.38, 0, .38):
        for a, b, w, h in ((0, .296, .35, .012), (0, -.296, .35, .012), (-.17, 0, .012, .6), (.17, 0, .012, .6)):
            block((x + a, y + b, .041), (w, h, .014), putty, .004)
    block((-.36, y + .12, .0345), (.14, .2, .001), plain('paper-patch', '#b9ad8c', .9), 0, lean=.06)


def ceilfan():
    r = random.Random(47)
    body = plain('paint-fan', '#c3bba0', .45, .2)
    tube([(0, 2.52, 0), (0, 2.49, 0)], lambda t: .055 - .02 * t, body, 20)
    tube([(0, 2.5, 0), (0, 2.3, 0)], .014, body, 12)
    for y in (2.47, 2.33):
        tube([(0, y, 0), (0, y + .018, 0)], .022, rust(), 12)
    ring((0, 2.262, 0), .105, .007, rust(), 'xz', 36)
    for k in range(18):
        a = TAU * k / 18
        tube([(math.cos(a) * .06, 2.292, math.sin(a) * .06), (math.cos(a) * .096, 2.276, math.sin(a) * .096)], .0028, iron(), 4)
    profile = ((2.31, .025), (2.292, .055), (2.275, .095), (2.25, .11), (2.22, .108), (2.2, .085), (2.185, .05), (2.175, .0))
    tube([(0, y, 0) for y, _ in profile], lambda t: max(.001, profile[min(len(profile) - 1, round(t * (len(profile) - 1)))][1]), body, 28, False)
    ring((0, 2.235, 0), .111, .004, brass(), 'xz', 36)
    blade = plain('paint-blade', '#a9b09a', .45, .25)
    for i in range(3):
        a = i * TAU / 3 + .4
        c, s = math.cos(a), math.sin(a)
        at = lambda along, across, h: (c * along - s * across, h, -(s * along + c * across))
        tube([at(.08, 0, 2.228), at(.17, 0, 2.224)], .014, rust(), 8)
        sag = (.018, .034, .01)[i]  # no two blades have drooped the same
        half = lambda x: (.028 + .05 * min(1, (x - .14) / .24)) * (1 if x < .54 else math.sqrt(max(.02, 1 - ((x - .54) / .095) ** 2)))
        def height(x, y, thick=0.0):
            t = (x - .14) / .49
            return 2.224 + y * .26 - sag * t * t + .012 * max(0, 1 - (y / .078) ** 2) * min(1, t * 4) + thick
        for thick in (0.0, .006):
            def skin(u, v, thick=thick):
                x = .14 + .495 * (u if thick else 1 - u)
                y = half(x) * (2 * v - 1)
                return at(x, y, height(x, y, thick))
            sheet(skin, 24, 8, blade, .4)
        rim = [(x, half(x)) for x in (.14 + .495 * k / 24 for k in range(25))]
        rim = rim + [(x, -y) for x, y in rim[::-1]] + rim[:1]
        tube([at(x, y, height(x, y, .003)) for x, y in rim], .0042, blade, 6, False)
        for k in range(26):  # fly dirt and greasy dust under the blade, thickest along the leading edge
            along, across = r.uniform(.2, .6), r.uniform(-.05, .05) if k % 2 else r.uniform(-.066, -.045)
            dot = [(along + math.cos(j * TAU / 6) * r.uniform(.004, .014), across + math.sin(j * TAU / 6) * r.uniform(.001, .004)) for j in range(6)]
            mesh('dust', [at(x, y, height(x, y, -.0012)) for x, y in dot], [list(range(6))], plain('paint-grime', '#6b6248', .85))
        for k in range(22):  # a fur of lint hanging off the leading edge
            x = r.uniform(.24, .6)
            y = -half(x)
            tube([at(x, y, height(x, y)), at(x + r.uniform(-.006, .006), y - .003, height(x, y) - r.uniform(.004, .016))], .0009, plain('cotton-lint', '#8b8471', .95), 3, False)
        for k in (-.02, .02):
            tube([at(.17, k, 2.216 + k * .14), at(.17, k, 2.236 + k * .14)], .006, brass(), 8)
    tube([(0.03, 2.19, .03), (.03, 2.08, .03), (.032, 1.99, .03)], .0012, steel(), 4)
    tube([(.032, 1.99, .03), (.032, 1.97, .03)], .007, brass(), 8)


def tubelight():
    for x in (-.4, .4):
        for k in range(6):
            ring((x, 2.433 + k * .016, 0), .012, .0032, steel(), 'xy' if k % 2 else 'zy', 12)
        tube([(x, 2.52, 0), (x, 2.51, 0)], .02, rust(), 10)
    tray = plain('paint-tray', '#c7c2aa', .45, .2)
    block((0, 2.412, 0), (1.12, .032, .075), tray, .008)
    for s in (-1, 1):
        block((0, 2.398, s * .046), (1.1, .006, .034), tray, .001)
        block((s * .545, 2.38, 0), (.03, .045, .04), plain('paint-holder', '#d9d4c2', .35), .008)
        tube([(s * .525, 2.375, 0), (s * .5, 2.375, 0)], .018, steel(), 16)
    glow = common.material('sw-glow', '#f4f1e2', .3)
    bsdf = glow.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Emission Color'].default_value = (1.0, .93, .78, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.4
    tube([(-.36, 2.4, .05), (-.36, 2.37, .05)], .011, steel(), 12)  # the starter in its holder, and the lead up to the ceiling
    block((-.36, 2.405, .05), (.035, .014, .035), tray, .003)
    tube(smooth([(-.545, 2.4, .02), (-.6, 2.43, .03), (-.57, 2.48, .02), (-.62, 2.52, .02)]), .006, plain('black-rubber', '#1a1917', .7), 6)
    tube([(-.5, 2.375, 0), (.5, 2.375, 0)], .0162, glow, 16)
    block((.2, 2.433, 0), (.16, .016, .045), rust(), .004)
    tube([(.55, 2.42, 0), (.62, 2.45, .02), (.66, 2.52, .02)], .004, plain('black-rubber', '#1a1917', .7), 6)


PARTS = {'sw-machine': machine, 'sw-stool': stool, 'sw-cuttingtable': cuttingtable, 'sw-sewbench': sewbench, 'sw-drawers': drawers,
         'sw-cupboard': cupboard, 'sw-tvshelf': tvshelf, 'sw-cartons': cartons, 'sw-sacks': sacks, 'sw-awning': awning, 'sw-spoolrack': spoolrack,
         'sw-patternladder': patternladder, 'sw-hatchwin': hatchwin, 'sw-ceilfan': ceilfan, 'sw-tubelight': tubelight}


def build(name, make):
    before = set(bpy.context.scene.collection.objects)
    make()
    made = [o for o in bpy.context.scene.collection.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in made:
        o.select_set(True)
    bpy.context.view_layer.objects.active = made[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    print(name, len(o.data.vertices), 'vertices', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')


common.reset()
KEPT = kept()
for name, make in PARTS.items():
    build(name, make)
common.export('sewing-furniture', textured=True)
