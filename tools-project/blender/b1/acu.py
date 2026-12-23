# The acupuncturist's furniture, one GLB a piece, in the piece's own coordinates (x across, y up, z to the front).
#   blender -b -t 4 --factory-startup --python tools-project/blender/b1/acu.py -- fridge
# No photo shows this home: the pieces follow the household things in References study-6 and period analogues.
import bpy, sys, os, math, random, json
from mathutils import noise, Vector
sys.path.insert(0, os.path.dirname(__file__))
import common
from common import reset, at, material, mesh, export
import garments
from garments import Garment, over_line, pinned, sock, peg

MAPS = 'tools-project/blender/b1/maps/acu-'
reset()
rng = random.Random(7)
kind = sys.argv[sys.argv.index('--') + 1]
root = bpy.data.objects.new('acu-' + kind, None)
bpy.context.scene.collection.objects.link(root)
mats = {}
H3_KINDS = {'tubebunk'}


def m(name, color='#808080', rough=.7, metal=0.0, image=None):
    if name not in mats:
        src = MAPS + image if image else None
        # H3_KINDS scored higher with the P-H3-Image paint; ACU_H3=1 builds that variant of any piece to compare.
        if (kind in H3_KINDS or os.environ.get('ACU_H3')) and image and os.path.exists(os.path.join(os.path.dirname(__file__), 'maps', 'acu-' + image[:-4] + '-h3.jpg')):
            src = MAPS + image[:-4] + '-h3.jpg'
        mats[name] = material(name, color, rough, metal, src)
    return mats[name]


def keep(o):
    o.parent = root
    return o


def bevel(o, width):
    mod = o.modifiers.new('b', 'BEVEL')
    mod.width, mod.segments, mod.limit_method = width, 2, 'ANGLE'


FACES = [((0, 3, 2, 1), 0, 1), ((4, 5, 6, 7), 0, 1), ((0, 1, 5, 4), 0, 2), ((3, 7, 6, 2), 0, 2), ((0, 4, 7, 3), 2, 1), ((1, 2, 6, 5), 2, 1)]


def box(c, s, mat, round=.004, scale=1.0, uv=None):
    """c centre, s size. uv (u0, v0, u1, v1) fits the front face; other faces repeat every 'scale' metres."""
    x, y, z = c
    w, h, d = s
    v = [(x + i * w / 2, y + j * h / 2, z + k * d / 2) for i, j, k in
         ((-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1))]
    faces, uvs = [], []
    for n, (f, a, b) in enumerate(FACES):
        faces.append(f)
        if uv and n == 1:
            uvs.append([(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])])
        else:
            uvs.append([(v[i][a] / scale + .13 * n, v[i][b] / scale) for i in f])
    o = keep(mesh('box', v, faces, uvs, mat, smooth=False))
    if round and min(s) > round * 2.5:
        bevel(o, round)
    return o


def lathe(c, profile, mat, sides=24, scale=(1, 1)):
    """profile is (radius, height) from the bottom."""
    verts = [(c[0] + r * math.cos(i * math.tau / sides) * scale[0], c[1] + h, c[2] - r * math.sin(i * math.tau / sides) * scale[1])
             for r, h in profile for i in range(sides)]
    faces = [(j * sides + i, j * sides + (i + 1) % sides, (j + 1) * sides + (i + 1) % sides, (j + 1) * sides + i)
             for j in range(len(profile) - 1) for i in range(sides)]
    n = max(1, len(profile) - 1)
    uvs = [[(i / sides, j / n), ((i + 1) / sides, j / n), ((i + 1) / sides, (j + 1) / n), (i / sides, (j + 1) / n)]
           for j in range(len(profile) - 1) for i in range(sides)]
    o = keep(mesh('lathe', verts, faces, uvs, mat))
    mod = o.modifiers.new('e', 'EDGE_SPLIT')
    mod.split_angle = math.radians(38)
    return o


def pipe(points, r, mat, smooth=False):
    curve = bpy.data.curves.new('pipe', 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', r, 0 if r < .0045 else 1 if r < .011 else 2, True
    s = curve.splines.new('BEZIER' if smooth else 'POLY')
    pts = [at(p) for p in points]
    if smooth:
        s.bezier_points.add(len(pts) - 1)
        for p, q in zip(s.bezier_points, pts):
            p.co, p.handle_left_type, p.handle_right_type = q, 'AUTO', 'AUTO'
    else:
        s.points.add(len(pts) - 1)
        for p, q in zip(s.points, pts):
            p.co = (*q, 1)
    o = bpy.data.objects.new('pipe', curve)
    bpy.context.scene.collection.objects.link(o)
    curve.materials.append(mat)
    return keep(o)


def disc(c, r, depth, mat, sides=20):
    """A round knob or dial facing the front."""
    return pipe([(c[0], c[1], c[2]), (c[0], c[1], c[2] + depth)], r, mat)


steel = m('steel', '#8d8f88', .34, .8)
chrome = m('chrome', '#b9bab2', .22, .9)
black = m('black', '#1d1b18', .5)
iron = m('iron', '#2e2b27', .55, .5)
brass = m('brass', '#a5853e', .42, .35)
alu = m('alu', '#9a9a92', .38, .8)
soot = m('soot', '#1a1612', .9)
red = m('red', '#8c2a1e', .42)
redlac = m('redlac', '#9d3324', .25, .2)
green = m('green', '#47705c', .3, .3)
white = m('white', '#d2d0c2', .28)
blue = m('blue', '#3f5f7c', .25)
brown = m('brown', '#56301a', .3)
paper = m('paper', '#c9bc98', .9)


def pic(name, rough=.9, file=None):
    """A material carrying one of the small pictures of acu-room-maps.py."""
    return m('pic-' + name, '#ffffff', rough, 0, file or 'cloth-%s.jpg' % name)


def cloth_print(name):
    return pic(name, .95)


def cord():
    return m('string', '#a08c60', .9)


def knob(x, y, z, r, turn=0.0):
    """A bakelite control knob facing +z: a chromed skirt with its printed ticks, a fluted body and a raised grip bar
    with a white pointer."""
    skirt, body = m('chrome', '#b9bab2', .22, .9), m('bakelite', '#4a2a1c', .28)
    sides = 96

    def turned(profile, mat, flute=0.0):
        verts = []
        for radius, d in profile:
            for i in range(sides):
                a = i * math.tau / sides
                k = 1 - flute * abs(math.sin(a * 8))
                verts.append((x + radius * k * math.cos(a), y + radius * k * math.sin(a), z + d))
        faces = [(j * sides + i, j * sides + (i + 1) % sides, (j + 1) * sides + (i + 1) % sides, (j + 1) * sides + i)
                 for j in range(len(profile) - 1) for i in range(sides)]
        o = keep(mesh('knob', verts, faces, None, mat))
        mod = o.modifiers.new('e', 'EDGE_SPLIT')
        mod.split_angle = math.radians(36)
    turned([(r * 1.34, 0), (r * 1.34, r * .12), (r * 1.18, r * .24), (r * 1.02, r * .24)], skirt)
    turned([(r, r * .18), (r, r * .9), (r * .9, r * 1.04), (r * .55, r * 1.1), (.0002, r * 1.12)], body, .14)
    c, s = math.cos(turn), math.sin(turn)

    def bar(half, wide, d0, d1, mat, off=0.0):
        pts = []
        for d, shrink in ((d0, 1.0), (d1, .78)):
            for u, v in ((-wide, -half), (wide, -half), (wide, half), (-wide, half)):
                u, v = u * shrink, (v - off) * shrink + off
                pts.append((x + u * c - v * s, y + u * s + v * c, z + d))
        o = keep(mesh('grip', pts, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None, mat, smooth=False))
        bevel(o, r * .07)
    bar(r * .92, r * .25, r, r * 1.55, body)
    bar(r * .3, r * .07, r * 1.54, r * 1.6, m('white', '#d2d0c2', .28), -r * .52)
    for i in range(9):
        a = math.radians(225 - i * 33.75)
        u, v = math.cos(a), math.sin(a)
        pipe([(x + u * r * 1.48, y + v * r * 1.48, z + .001), (x + u * r * (1.66 if i % 4 == 0 else 1.57), y + v * r * (1.66 if i % 4 == 0 else 1.57), z + .001)],
             r * .045, m('white', '#d2d0c2', .28))


def bowl(x, y, z, r, mat=white):
    lathe((x, y, z), [(0, 0), (r * .45, 0), (r * .5, r * .08), (r * .85, r * .35), (r, r * .62), (r * .94, r * .63), (r * .78, r * .38), (0, r * .14)], mat, 18)


def thermos(x, y, z, mat, h=.32):
    lathe((x, y, z), [(0, 0), (.058, 0), (.062, .012), (.062, h * .72), (.05, h * .8), (.034, h * .86), (.034, h * .9), (0, h * .9)], mat)
    lathe((x, y + h * .9, z), [(.036, 0), (.04, h * .09), (.03, h * .1), (0, h * .1)], chrome)
    for t in (.06, .68):
        lathe((x, y + h * t, z), [(.064, 0), (.064, .012)], chrome)
    pipe([(x + .058, y + h * .66, z), (x + .1, y + h * .58, z), (x + .1, y + h * .3, z), (x + .058, y + h * .2, z)], .008, chrome, True)


def bottle(x, y, z, h, mat):
    r = h * .16
    lathe((x, y, z), [(0, 0), (r, 0), (r, h * .58), (r * .4, h * .74), (r * .36, h * .94), (r * .46, h), (0, h)], mat, 14)
    lathe((x, y + h * .2, z), [(r * 1.02, 0), (r * 1.02, h * .26)], paper, 14)


def jar(x, y, z, s, mat):
    return ginger_jar(x, y, z, s, mat, int(abs(x) * 41 + abs(y) * 17))


def plain_jar(x, y, z, s, mat):
    lathe((x, y, z), [(0, 0), (s * .34, 0), (s * .47, s * .12), (s * .5, s * .5), (s * .42, s * .78), (s * .25, s * .86), (s * .25, s * .94), (0, s * .94)], mat, 18)
    lathe((x, y + s * .93, z), [(s * .3, 0), (s * .3, s * .1), (s * .08, s * .15), (0, s * .18)], brown, 18)
    box((x, y + s * .42, z + s * .495), (s * .3, s * .42, .003), red, 0)


def fridge():
    body = m('enamel', '#c2bc9e', .32, .1, 'fridge.jpg')
    box((0, .74, -.04), (.56, 1.34, .5), body, .045, 1.4)
    box((0, .74, .212), (.535, 1.3, .016), black, .006)
    box((0, .745, .252), (.55, 1.31, .064), body, .03, 1.4, (0, 0, 1, 1))
    for y in (.82, 1.08):
            box((.212, y, .29), (.04, .05, .03), chrome, .008)
    pipe([(.212, .8, .312), (.225, .95, .325), (.212, 1.1, .312)], .014, chrome, True)
    box((0, 1.19, .286), (.54, .007, .004), black, 0)
    for y in (.12, 1.385):
        box((-.262, y, .288), (.03, .045, .018), chrome, .004)
    box((0, .05, .19), (.46, .06, .02), black, .004)
    for i in range(11):
        box((-.2 + i * .04, .05, .202), (.012, .04, .006), steel, 0)
    box((-.09, 1.3, .29), (.12, .028, .003), m('badge', '#b0b0a6', .3, .5, 'badge.jpg'), 0, 1, (0, 0, 1, 1))
    box((-.09, 1.3, .287), (.13, .032, .006), chrome, .002)
    for x in (-.27,):
        for y in (.3, 1.2):
            box((x, y, .25), (.018, .07, .04), steel, .004)
    for x in (-.22, .22):
        for z in (-.24, .2):
            lathe((x, 0, z), [(0, 0), (.03, 0), (.022, .08)], black, 10)
    box((0, 1.414, -.04), (.5, .008, .42), m('cloth', '#8d7a64', .95), .003)
    box((0, 1.37, .175), (.5, .09, .005), mats['cloth'], .002)
    box((-.1, 1.49, -.08), (.24, .14, .2), red, .02)
    box((-.1, 1.566, -.08), (.248, .018, .208), brass, .006)
    jar(.14, 1.418, -.02, .15, blue)


def stove():
    top = m('top', '#a9a597', .35, .35, 'top.jpg')
    wood = m('wood', '#5c3820', .55, 0, 'wood.jpg')
    for x in (-.31, .31):
        for z in (-.21, .19):
            box((x, .39, z), (.032, .78, .032), iron, .004)
    for y in (.16, .5):
        box((0, y, -.01), (.66, .022, .44), wood, .004, .6)
    box((0, .795, -.01), (.68, .03, .48), top, .008, .68)
    # Soy and oil bottles, a chopstick holder and a rag at the front edge.
    bottle(.14, .81, .15, .2, black)
    bottle(.2, .81, .17, .16, brown)
    lathe((.29, .81, .15), [(0, 0), (.032, 0), (.036, .11), (.031, .11), (0, .02)], blue, 16)
    for i in range(6):
        pipe([(.29 + rng.uniform(-.012, .012), .84, .15), (.29 + rng.uniform(-.04, .04), 1.02, .15 + rng.uniform(-.03, .03))], .0032, brown)
    box((-.24, .815, .19), (.13, .012, .08), m('rag', '#8d8a72', .98), .005)
    box((-.24, .77, .236), (.1, .09, .006), mats['rag'], .002)
    box((0, .782, .232), (.684, .016, .008), chrome, .002)
    # Two burner gas stove with its pan rests, knobs and hose.
    box((-.09, .845, -.01), (.44, .07, .3), m('stove', '#b7b5a8', .25, .6), .014)
    for x in (-.2, .02):
        lathe((x, .88, -.01), [(.07, 0), (.066, .008), (.03, .01), (.03, .018), (0, .018)], iron, 20)
        for a in range(4):
            c, s = math.cos(a * math.pi / 2 + .78), math.sin(a * math.pi / 2 + .78)
            pipe([(x + c * .035, .9, -.01 + s * .035), (x + c * .095, .905, -.01 + s * .095), (x + c * .095, .878, -.01 + s * .095)], .005, black)
    for i, x in enumerate((-.22, .04)):
        knob(x, .845, .14, .021, -.5 + i * 1.3)
    for x in (-.29, .11):
        disc((x, .871, .14), .0045, .002, chrome)
    # A blackened wok with its lid, and a kettle of soup.
    lathe((-.2, .906, -.01), [(0, 0), (.06, .004), (.11, .035), (.135, .065), (.128, .068), (.1, .043), (0, .02)], iron, 28)
    lathe((-.2, .9055, -.01), [(0, 0), (.063, .004), (.1, .027)], soot, 28)
    lathe((-.2, .965, -.01), [(.128, 0), (.1, .025), (.04, .045), (0, .048)], alu, 28)
    pipe([(-.325 + .0 , .966, -.01), (-.355, .975, -.01), (-.325, .984, -.01)], .006, black, True)
    lathe((-.2, 1.012, -.01), [(.012, 0), (.022, .02), (0, .026)], black, 12)
    pipe([(-.07, .962, -.01), (.02, .985, .03)], .011, black)
    lathe((.02, .91, -.01), [(0, 0), (.072, 0), (.085, .03), (.082, .075), (.055, .1), (.02, .108), (0, .108)], alu, 24)
    lathe((.02, .9095, -.01), [(0, 0), (.074, 0), (.086, .028)], soot, 24)
    lathe((.02, 1.018, -.01), [(.012, 0), (.018, .016), (0, .02)], black, 12)
    pipe([(-.04, .99, -.01), (-.02, 1.08, -.01), (.06, 1.08, -.01), (.08, .99, -.01)], .007, black, True)
    pipe([(.09, .95, .0), (.14, .985, .01), (.165, 1.02, .01)], .012, steel, True)
    # Electric rice cooker.
    lathe((.245, .81, -.04), [(0, 0), (.085, 0), (.095, .012), (.096, .14), (0, .14)], white, 28)
    lathe((.245, .95, -.04), [(.1, 0), (.098, .012), (.06, .035), (0, .042)], steel, 28)
    lathe((.245, .992, -.04), [(.012, 0), (.02, .022), (0, .026)], black, 12)
    box((.245, .852, .055), (.052, .05, .008), chrome, .003)
    box((.245, .862, .061), (.02, .012, .004), black, 0)
    disc((.245, .84, .058), .006, .006, red)
    # Gas cylinder below, bowls and pots on the shelves.
    lathe((-.17, .172, -.04), [(0, 0), (.09, 0), (.095, .03), (.11, .05), (.11, .24), (.075, .29), (.03, .3), (0, .3)], red, 28)
    lathe((-.17, .472, -.04), [(.05, 0), (.05, .01)], iron, 14)
    pipe([(-.17, .47, -.04), (-.15, .62, -.14), (-.1, .74, -.2), (-.09, .82, -.16)], .009, black, True)
    for i in range(5):
        bowl(.17, .511 + i * .022, .02, .075, white if i % 2 else blue)
    for i in range(4):
        bowl(.02, .511 + i * .018, .08, .055)
    lathe((.17, .172, -.04), [(0, 0), (.11, 0), (.115, .11), (.09, .13), (0, .14)], steel, 24)
    thermos(.04, .172, .08, redlac, .3)
    # A wall shelf of bottles and tins, and plates above, ladles on a rail.
    box((0, 1.42, -.17), (.7, .022, .16), wood, .003, .6)
    for x, h, mt in ((-.29, .24, brown), (-.22, .19, green), (-.14, .27, black), (-.05, .17, brown)):
        bottle(x, 1.431, -.17, h, mt)
    jar(.06, 1.431, -.17, .12, white)
    for i in range(6):
        lathe((.22, 1.431 + i * .014, -.17), [(0, .002), (.05, .002), (.078, .014), (.072, .017), (0, .008)], white, 20)
    pipe([(-.33, 1.31, -.23), (.33, 1.31, -.23)], .006, iron)
    for i, x in enumerate((-.25, -.14, -.02, .1, .22)):
        low = 1.31 - .19 - (i % 3) * .03
        pipe([(x, 1.31, -.223), (x, low, -.223)], .005, steel)
        if i % 2:
            box((x, low - .04, -.223), (.07, .09, .006), steel, .002)
        else:
            lathe((x, low - .05, -.223), [(0, 0), (.032, .008), (.045, .04), (0, .042)], steel, 14, (1, .5))


def tv():
    """Back of the cabinet on the wall at z = 0."""
    wood = m('wood', '#5c3820', .5, 0, 'wood.jpg')
    box((0, .33, .22), (.66, .58, .42), wood, .008, .7)
    box((0, .63, .22), (.7, .024, .46), wood, .006, .7)
    for x in (-.162, .162):
        box((x, .3, .437), (.3, .48, .014), wood, .004, .5)
        for y in (.51, .09):
            box((x, y, .448), (.27, .03, .008), wood, .002, .3)
        for e in (-.12, .12):
            box((x + e, .3, .448), (.03, .39, .008), wood, .002, .4)
        box((x, .3, .444), (.2, .36, .004), wood, .001, .9)
        disc((x + (.11 if x < 0 else -.11), .34, .447), .013, .02, brass)
    for x in (-.3, .3):
        for z in (.05, .39):
            box((x, .025, z), (.05, .05, .05), wood, .004)
    # A 14 inch set: grey case, dark surround, bulging glass, a column of dials and speaker slots.
    case = m('case', '#a5a296', .4, .25)
    box((0, .83, .23), (.52, .37, .3), case, .022)
    box((0, .83, .06), (.36, .26, .1), case, .03)
    box((-.065, .835, .383), (.36, .31, .012), black, .018)
    glass = m('glass', '#4b5a5c', .04, .55)
    cols, rows = 16, 12
    verts = [(-.065 + .31 * (i / cols - .5), .835 + .255 * (j / rows - .5),
              .392 + .018 * (1 - (2 * i / cols - 1) ** 4) * (1 - (2 * j / rows - 1) ** 4)) for j in range(rows + 1) for i in range(cols + 1)]
    faces = [(j * (cols + 1) + i, j * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i) for j in range(rows) for i in range(cols)]
    keep(mesh('screen', verts, faces, None, glass))
    box((.19, .83, .383), (.11, .31, .01), chrome, .004)
    for i, y in enumerate((.944, .868)):
        knob(.19, y, .388, .022, .6 - i * 1.5)
    # The speaker: a dark well behind a raised frame, slats tipped down across it and a centre rib.
    box((.19, .76, .389), (.09, .128, .002), m('soot', '#1a1612', .9), 0)
    for x in (.143, .237):
        box((x, .76, .395), (.008, .14, .014), chrome, .002)
    for y in (.826, .694):
        box((.19, y, .395), (.102, .008, .014), chrome, .002)
    slat = m('alu', '#9a9a92', .38, .8)
    for i in range(10):
        y = .815 - i * .012
        o = keep(mesh('slat', [(.146, y + .001, .39), (.234, y + .001, .39), (.234, y - .006, .401), (.146, y - .006, .401),
                               (.146, y - .0035, .39), (.234, y - .0035, .39), (.234, y - .0095, .4), (.146, y - .0095, .4)],
                      [(0, 3, 2, 1), (4, 5, 6, 7), (3, 7, 6, 2), (0, 1, 5, 4), (0, 4, 7, 3), (1, 2, 6, 5)], None, slat, smooth=False))
        bevel(o, .0008)
    box((.19, .76, .401), (.005, .126, .004), chrome, .001)
    for x in (.145, .235):
        for y in (.97, .7):
            disc((x, y, .388), .0035, .003, black)
    box((-.065, .665, .39), (.11, .028, .003), m('badge', '#b0b0a6', .3, .5, 'badge.jpg'), 0, 1, (0, 0, 1, 1))
    # Vents on the top: a sunk slot under a raised frame, its louvres tipped back.
    box((0, 1.0165, .15), (.34, .003, .082), m('soot', '#1a1612', .9), 0)
    for z in (.106, .194):
        box((0, 1.02, z), (.356, .01, .008), case, .002)
    for i in range(11):
        x = -.172 + i * .0344
        box((x, 1.02, .15), (.008, .01, .088), case, .0025)
    for i in range(3):
        pipe([(-.17, 1.019, .128 + i * .022), (.17, 1.019, .128 + i * .022)], .0022, chrome)
    box((.14, 1.04, .26), (.15, .05, .11), red, .006)
    box((.13, 1.074, .27), (.12, .018, .09), paper, .002)
    lathe((0, 1.015, .2), [(0, 0), (.05, 0), (.045, .02), (.015, .03), (0, .03)], black, 18)
    for s in (-1, 1):
        a, b = (s * .012, 1.035, .2), (s * .243, 1.342, .139)
        def along_rod(t):
            return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
        # A telescopic rod in three sections, a ferrule at each joint and a ball on the tip.
        for t0, t1, thick in ((0, .42, .0052), (.42, .72, .0038), (.72, 1, .0026)):
            pipe([along_rod(t0), along_rod(t1)], thick, chrome)
            pipe([along_rod(max(0, t1 - .03)), along_rod(t1)], thick * 1.45, chrome)
        soft(b, (.016, .016, .016), chrome, 3, 0)
        soft(along_rod(.03), (.02, .02, .02), black, 4, 0)
    pipe([(.2, .72, .06), (.28, .62, .03), (.31, .35, .02), (.3, .05, .03)], .006, black, True)
    box((-.17, 1.017, .25), (.13, .034, .09), redlac, .006)
    lathe((-.27, .642, .34), [(0, 0), (.028, 0), (.03, .05), (.026, .052), (0, .02)], white, 16)


def chest():
    wood = m('wood', '#5c3820', .5, 0, 'wood.jpg')
    box((0, .43, -.01), (.58, .8, .4), wood, .008, .7)
    box((0, .84, 0), (.62, .026, .44), wood, .006, .7)
    front = m('wood-flat', '#5c3820', .5, 0, 'wood-flat.jpg')
    box((0, .45, .1895), (.55, .72, .006), black, 0)  # clear of the body's front face, or the two flicker
    for i, (y, h) in enumerate(((.73, .15), (.555, .17), (.37, .17), (.18, .18))):
        out = .03 if i == 1 else 0
        for x, w in (((-.14, .265), (.14, .265)) if i == 0 else ((0, .545),)):
            box((x, y, .198 + out), (w, h - .022, .022), front, .006, .45 + .07 * i)
            box((x, y, .211 + out), (w - .04, h - .058, .006), front, .002, .3 + .05 * i)
            for s in ((0,) if i == 0 else (-.13, .13)):
                box((x + s, y, .216 + out), (.09, .03, .004), brass, .001)
                for e in (-.038, .038):
                    disc((x + s + e, y, .218 + out), .004, .003, iron)
                disc((x + s, y - .045, .215 + out), .006, .003, black)
                pipe([(x + s - .035, y, .219 + out), (x + s - .025, y - .014, .236 + out), (x + s + .025, y - .014, .236 + out), (x + s + .035, y, .219 + out)], .005, brass, True)
    for x in (-.26, .26):
        for z in (-.18, .16):
            box((x, .016, z), (.05, .032, .05), wood, .003)
    # Flasks, a tray of cups, a valve radio and a folded cloth.
    thermos(-.21, .853, -.07, redlac, .34)
    thermos(-.08, .853, -.11, green, .3)
    lathe((-.11, .853, .08), [(0, 0), (.11, 0), (.12, .014), (.112, .016), (.105, .006), (0, .006)], m('tray', '#a84a34', .3, .3), 28)
    for i in range(4):
        a = i * math.tau / 4 + .4
        lathe((-.11 + .055 * math.cos(a), .859, .08 + .055 * math.sin(a)), [(0, 0), (.022, 0), (.028, .048), (.025, .049), (0, .008)], white, 14)
    box((.15, .945, -.06), (.24, .18, .13), m('bakelite', '#6d5a3c', .35), .025)
    box((.11, .945, .008), (.13, .13, .006), paper, .004)
    for i in range(9):
        box((.11, .89 + i * .014, .013), (.125, .004, .004), brown, 0)
    for y in (.985, .905):
        disc((.225, y, .006), .018, .02, black)
    box((.19, .99, .008), (.06, .034, .004), paper, .001)
    for i in range(9):
        box((.166 + i * .006, .99, .0112), (.0012, .012 if i % 4 else .02, .001), black, 0)
    box((.181, .99, .0114), (.002, .028, .001), red, 0)
    pipe([(.25, 1.03, -.09), (.29, 1.3, -.12)], .0035, chrome)
    box((.13, .862, .12), (.2, .012, .14), paper, .001)
    box((.14, .872, .115), (.19, .008, .13), paper, .001)
    lathe((.23, .853, .02), [(0, 0), (.04, 0), (.04, .07), (.043, .073), (.043, .085), (0, .09)], m('tin', '#7f6a34', .35, .5), 18)


def herbs():
    wood = m('wood', '#4a2a17', .5, 0, 'wood.jpg')
    front = m('drawers', '#6a3e20', .5, 0, 'drawers.jpg')
    # Three drawers wide, so it stands clear of the corner door's frame.
    box((0, .79, -.03), (.49, 1.42, .34), wood, .006, .7)
    box((0, 1.52, -.02), (.55, .05, .4), wood, .012, .7)
    box((0, .065, -.02), (.52, .03, .39), wood, .006, .7)
    for x in (-.22, .22):
        for z in (-.17, .13):
            box((x, .025, z), (.06, .05, .06), wood, .006)
    for x in (-.236, .236):
        box((x, .79, .146), (.022, 1.42, .02), wood, .004, .7)
    for i in range(3):
        for j in range(7):
            x, y = -.15 + i * .15, .19 + j * .187
            out = .045 if (i * 5 + j) % 17 == 4 else 0
            box((x, y, .146 + out), (.14, .176, .022), front, .005, .7, (i / 5, 1 - (6 - j + 1) / 7, (i + 1) / 5, 1 - (6 - j) / 7))
            disc((x, y - .05, .157 + out), .007, .006, brass)
            pipe([(x + .016 * math.cos(a * math.tau / 12), y - .062 + .016 * math.sin(a * math.tau / 12), .165 + out) for a in range(13)], .0028, brass)
            if out:
                box((x, y - .006, .14), (.128, .14, .05), wood, .003)
    jar(-.17, 1.545, -.03, .19, blue)
    jar(.01, 1.545, -.01, .15, brown)
    jar(.17, 1.545, -.03, .16, white)


def sheet_of(nu, nv, point, mat, tile=.6, thick=.004):
    """A grid of cloth: point(u, v) gives its place for u, v in 0..1."""
    verts = [point(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces, uvs, step = [], [], nu + 1
    # Arc lengths along the middle set the repeat, so folds do not stretch the print.
    for j in range(nv):
        for i in range(nu):
            f = (j * step + i, j * step + i + 1, (j + 1) * step + i + 1, (j + 1) * step + i)
            faces.append(f)
    su = sum(math.dist(point(i / nu, .5), point((i + 1) / nu, .5)) for i in range(nu)) / tile
    sv = sum(math.dist(point(.5, j / nv), point(.5, (j + 1) / nv)) for j in range(nv)) / tile
    for j in range(nv):
        for i in range(nu):
            uvs.append([(su * a / nu, sv * b / nv) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))])
    o = keep(mesh('cloth', verts, faces, uvs, mat))
    if thick:  # at nought it would lay a second skin over the first, which bakes black
        mod = o.modifiers.new('t', 'SOLIDIFY')
        mod.thickness = thick
    return o


def crease(u, v, seed):
    return math.sin(u * 17 + seed + 3 * math.sin(v * 5)) * .5 + math.sin(v * 23 - u * 9 + seed * 2) * .3 + math.sin((u + v) * 41 + seed) * .2


def soft(c, s, mat, seed, lumpy=.012, tile=.45):
    """A stuffed bundle or pillow: a squashed, creased ball, squared off toward a box."""
    cx, cy, cz = c
    w, h, d = s

    def point(u, v):
        a, b = u * math.tau, (v - .5) * math.pi
        sq = lambda t, p: math.copysign(abs(t) ** p, t)
        k = 1 + lumpy * 6 * crease(u, v, seed) * math.cos(b)
        return (cx + w / 2 * sq(math.cos(a), .55) * sq(math.cos(b), .5) * k, cy + h / 2 * sq(math.sin(b), .8) * k + lumpy * crease(v, u, seed + 1) * math.cos(b),
                cz - d / 2 * sq(math.sin(a), .55) * sq(math.cos(b), .5) * k)
    o = sheet_of(40, 18, point, mat, tile, 0)
    o.data.update()
    centre = Vector(at(c))
    if sum(p.normal.dot(p.center - centre) * p.area for p in o.data.polygons) < 0:
        o.data.flip_normals()  # outward, as the light bake needs
    if kind in ('highshelf', 'table'):
        data = o.data
        for p in data.polygons:
            axis = max(range(3), key=lambda a: abs(p.normal[a]))
            for li in p.loop_indices:
                v = data.vertices[data.loops[li].vertex_index].co
                q = [v[a] for a in range(3) if a != axis]
                data.uv_layers[0].data[li].uv = (q[0] / tile, q[1] / tile)
    return o


def bag(x, top, z, r, drop, mat, seed, print_map=None, kind=None):
    """A full bag hung by its handles from (x, top, z): a nylon tote, a net of fruit, a drawstring cloth sack or a
    plastic carrier with its printed mark."""
    kind = kind or ('carrier' if print_map else ('tote', 'net', 'pouch', 'carrier')[seed % 4])
    if kind == 'net':
        return net_bag(x, top, z, r, drop, seed)
    if kind == 'tote':
        mat = pic('tote', .55, 'tote.jpg')
    if kind == 'pouch':
        mat = cloth_print(('check', 'floralblue', 'khaki', 'stripe')[seed // 4 % 4])
    neck = top - drop * (.3 if kind != 'tote' else .24)
    low = top - drop

    def point(u, v):
        a = u * math.tau
        c, s = math.cos(a), math.sin(a)
        belly = math.sin(min(1.0, v * 1.02) * math.pi * .8) ** .5 if v > 0 else 0
        if kind == 'pouch':
            # Gathered tight at the neck in radial pleats, a frill above, sagging heavy at the foot.
            k = r * (.2 + .95 * belly * (.55 + .5 * v)) * (1 + .13 * math.sin(u * math.tau * 13) * max(0, 1 - v * 1.6))
            px, pz = k * c, k * .72 * s
            y = neck - (neck - low) * v + .012 * crease(u, v, seed)
        elif kind == 'tote':
            # Flat sided and gusseted, the woven corners standing out.
            k = r * (1.0 + .1 * v)
            px = k * math.copysign(abs(c) ** .45, c)
            pz = r * (.22 + .34 * min(1, v * 1.8)) * math.copysign(abs(s) ** .55, s)
            y = neck - (neck - low) * v - .016 * (1 - v) * (1 - abs(c) ** 3) + .004 * crease(u, v, seed)
        else:
            k = r * (.5 + .55 * belly)
            px = k * math.copysign(abs(c) ** .7, c)
            pz = k * .56 * math.copysign(abs(s) ** .8, s) * (.55 + .45 * min(1, v * 2))
            y = neck - (neck - low) * v - abs(c) ** 4 * -.035 * max(0, 1 - v * 4)
        rumple = (crease(u * 3, v * 1.7, seed) * .5 + noise.noise((c * 3, v * 7, s * 3 + seed))) * r * (.1 if kind == 'tote' else .2)
        if v > .94:
            px, pz = px * (1 - (v - .94) * 6), pz * (1 - (v - .94) * 9)
        return (x + px * (1 + rumple / r), y, z + pz * (1 + rumple / r))
    sheet_of(48, 30, point, mat, .25, .0015)
    pipe([point(i / 48, 0) for i in range(49)], .0042, mat)
    if kind == 'pouch':
        pipe([point(i / 32, .015) for i in range(33)], .0065, cord())
        for s in (-1, 1):
            pipe([(x + s * r * .2, neck, z + r * .18), (x + s * r * .12, top - .02, z + .01), (x, top, z)], .0038, cord(), True)
        pipe([(x, neck - .006, z + r * .2), (x + .012, neck - .06, z + r * .55), (x + .004, neck - .11, z + r * .7)], .0035, cord(), True)
    else:
        deep = .25 if kind == 'tote' else .5
        for s in (-1, 1):
            u = lambda side: .25 * s % 1 + side * .09
            feet = [point(u(-1) % 1, 0), point(u(1) % 1, 0)]
            handle = [feet[0], (x - r * .34, top - (top - neck) * .42, z + s * r * deep * .5), (x - .012, top - .004, z + s * .006),
                      (x, top + .004, z), (x + .012, top - .004, z + s * .006), (x + r * .34, top - (top - neck) * .42, z + s * r * deep * .5), feet[1]]
            pipe(handle, .0062 if kind == 'tote' else .0046, mat if kind != 'tote' else m('webbing', '#2f4668', .8), True)
    if kind == 'tote':
        front = [point(i / 24, .06) for i in range(13)]
        pipe(front, .0032, m('webbing', '#2f4668', .8))
        pipe([(x + r * .55, neck - .02, z + r * .5), (x + r * .57, neck - .05, z + r * .54)], .004, chrome)
    if print_map:
        h = (neck - low)

        def label(u, v):
            a = .25 + (.5 - u) * .16
            px, py, pz = point(a % 1, .66 - v * .34)
            return (px, py, pz + .004)
        o = sheet_of(14, 8, label, print_map, 1, 0)
        layer = o.data.uv_layers[0].data
        for p in o.data.polygons:
            for li in p.loop_indices:
                vi = o.data.loops[li].vertex_index
                layer[li].uv = ((vi % 15) / 14, 1 - (vi // 15) / 8)


def net_bag(x, top, z, r, drop, seed):
    """A string net of oranges: knotted diamonds drawn round the fruit."""
    low = top - drop
    start = top - drop * .34

    def skin(a, v):
        k = r * .95 * math.sin(min(1, .06 + v * .9) * math.pi) ** .55
        return (x + k * math.cos(a), start - (start - low) * v, z + k * .8 * math.sin(a))
    strands = 9
    for i in range(strands):
        for way in (-1, 1):
            pipe([skin(i / strands * math.tau + way * v * 2.6, v) for v in (j / 16 for j in range(17))], .0021, cord())
        a = i / strands * math.tau
        pipe([(x, top, z), skin(a, 0)], .0019, cord())
    pipe([skin(j / 24 * math.tau, 0) for j in range(25)], .004, cord())
    pipe([(x, top, z), (x, start + .03, z)], .005, cord())
    peel = m('tangerine', '#c96a20', .45)
    span_ = start - low
    for i, (dx, dy, dz) in enumerate(((-.42, .26, .05), (.44, .28, -.08), (0, .24, .5), (-.2, .56, -.2), (.3, .6, .2), (0, .84, 0), (.02, .5, .05))):
        c = (x + dx * r, low + dy * span_, z + dz * r)
        soft(c, (r * .82, r * .76, r * .78), peel, seed + i, .004)
        pipe([(c[0], c[1] + r * .36, c[2] + .01), (c[0] + .003, c[1] + r * .43, c[2] + .016)], .0035, m('stalk', '#4f5a24', .8))


def frame_end(x, high, mat, depth=.74):
    z = depth / 2
    pipe([(x, 0, -z), (x, high - .1, -z), (x, high - .02, -z + .07), (x, high, 0), (x, high - .02, z - .07), (x, high - .1, z), (x, 0, z)], .02, mat, False)
    for y in (.34, high - .13):
        pipe([(x, y, -z), (x, y, z)], .012, mat)
    for i in range(1, 6):
        zz = -z + depth * i / 6
        pipe([(x, .34, zz), (x, high - .13, zz)], .007, mat)


def hungbed():
    frame = m('frame', '#7a2018', .32, .35)
    sheet = m('sheet', '#cfccc0', .95, 0, 'sheet.jpg')
    blanket = m('blanket', '#b25a2c', .95, 0, 'blanket.jpg')
    check = m('check', '#8c93a8', .95, 0, 'check.jpg')
    mat_board = m('wood', '#5c3820', .55, 0, 'wood.jpg')
    ochre = m('ochre', '#b39a62', .9)
    for x, high in ((-.88, .86), (.88, .7)):
        frame_end(x, high, frame)
    for z in (-.37, .37):
        box((0, .42, z), (1.76, .05, .028), frame, .008)
    box((0, .435, 0), (1.76, .016, .72), mat_board, .002, .8)
    soft((0, .485, 0), (1.74, .1, .72), sheet, 2, .004, .7)
    box((0, .49, -.377), (1.7, .19, .014), mat_board, .004, .8)
    # The blanket lies bunched along the back and falls over the foot end.
    sheet_of(46, 30, lambda u, v: (-.18 + u * 1.02 + .02 * crease(v, u, 3), .545 + .085 * math.sin(math.pi * v) ** .6 * (.6 + .4 * math.sin(u * 7)) + .022 * crease(u, v, 5),
             -.37 + v * (.5 + .12 * math.sin(u * 5))), blanket, .5, .012)
    soft((-.62, .59, .02), (.34, .12, .52), ochre, 9, .008)
    soft((-.6, .655, .02), (.24, .035, .4), blanket, 12, .004, .3)
    # Black cloth thrown down, tins, bottles and jars under the bed, and a basin.
    soft((.28, .555, .24), (.26, .045, .13), black, 21, .014)
    for i, (x, mt, h) in enumerate(((-.7, red, .16), (-.6, white, .14), (-.5, brown, .28), (-.41, black, .3), (-.3, red, .13), (-.18, steel, .2), (-.06, brown, .24), (.05, green, .26))):
        if h > .22:
            bottle(x, 0, .22 - (i % 3) * .12, h, mt)
        else:
            lathe((x, 0, .2 - (i % 3) * .1), [(0, 0), (.042, 0), (.042, h), (.036, h + .006), (0, h + .006)], mt, 20)
            lathe((x, h * .2, .2 - (i % 3) * .1), [(.0428, 0), (.0428, h * .5)], paper, 20)
    lathe((.45, 0, .04), [(0, 0), (.15, 0), (.2, .11), (.215, .112), (.21, .12), (.17, .11), (.14, .02), (0, .02)], redlac, 32)
    soft((.72, .12, -.05), (.28, .22, .46), check, 31, .014)
    # The loft: a slotted angle shelf slung from the ceiling on rods, loaded with a bundle and flattened cartons.
    for x in (-.88, .88):
        for z in (-.34, .34):
            pipe([(x, 1.46, z), (x, 2.5, z)], .009, iron)
    for z in (-.36, .36):
        box((0, 1.46, z), (1.8, .045, .006), iron, .001)
        for i in range(34):
            box((-.85 + i * .0515, 1.46, z + (.004 if z > 0 else -.004)), (.024, .011, .002), black, 0)
    box((0, 1.475, 0), (1.8, .016, .72), mat_board, .002, .8)
    # Winter quilts rolled and tied, with folded blankets and linen stacked beside them.
    bedroll((-.46, 1.6, .15), .7, .11, cloth_print('floralblue'), 4)
    bedroll((-.42, 1.595, -.17), .76, .11, cloth_print('check'), 9)
    bedroll((-.46, 1.78, -.01), .6, .09, cloth_print('rose'), 6)
    folded(.12, 1.484, .12, .34, .3, ('khaki', 'white', 'stripe', 'denim'), 4)
    folded(.14, 1.484, -.2, .32, .28, ('sage', 'floral', 'ochre'), 8)
    card = m('card', '#9a7a45', .9)
    box((.64, 1.66, -.2), (.34, .36, .022), card, .003)
    box((.7, 1.62, -.12), (.4, .28, .018), card, .003)
    soft((.62, 1.56, .12), (.38, .15, .36), m('sack', '#b7a33c', .6), 17, .016)
    # Carriers hung from the front rail.
    redbag = m('redbag', '#8e2430', .24)
    yellow = m('yellowbag', '#cdb45a', .28)
    whitebag = m('whitebag', '#cfcdc4', .28)
    logo = m('wellcome', '#ffffff', .3, 0, 'wellcome.jpg')
    for x in (.34, .62, -.08):
        pipe([(x, 1.46, .36), (x, 1.45, .29), (x, 1.46, .27)], .004, iron)
    bag(.34, 1.45, .28, .08, .42, yellow, 3, logo)
    bag(.6, 1.45, .28, .075, .34, redbag, 8, kind='net')
    bag(-.08, 1.45, .28, .07, .3, whitebag, 11, kind='pouch')


def bags():
    """Back on the wall at z = 0: baskets and carriers on nails."""
    redbag = m('redbag', '#8e2430', .24)
    whitebag = m('whitebag', '#cfcdc4', .28)
    cane = m('cane', '#8a6a36', .7)
    lathe((-.2, 1.52, .06), [(0, 0), (.09, .012), (.15, .05), (.17, .09), (.158, .092), (.1, .05), (0, .03)], cane, 30, (1, .55))
    for i in range(7):
        k = .03 + i * .022
        pipe([(-.2 + k * math.cos(a * math.tau / 24), 1.53 + .001 * i + .0 * a, .06 + k * .55 * math.sin(a * math.tau / 24)) for a in range(25)], .004, cane)
    bag(.09, 1.78, .08, .1, .46, whitebag, 5, m('wellcome', '#ffffff', .3, 0, 'wellcome.jpg'))
    bag(.31, 1.66, .08, .08, .36, redbag, 2, kind='net')
    for x, y in ((-.2, 1.72), (.09, 1.78), (.3, 1.66)):
        disc((x, y, 0), .008, .09, iron)
        disc((x, y, .088), .012, .004, iron)
    pipe([(-.2, 1.72, .08), (-.2, 1.66, .08)], .004, cane)


def tubebunk():
    frame = m('frame-green', '#4d6a62', .34, .45)
    sheet = m('sheet', '#cfccc0', .95, 0, 'sheet.jpg')
    blanket = m('blanket', '#b25a2c', .95, 0, 'blanket.jpg')
    check = m('check', '#8c93a8', .95, 0, 'check.jpg')
    boards = m('wood', '#5c3820', .55, 0, 'wood.jpg')
    pink = m('pink', '#b07874', .95)
    for x in (-.9, .9):
        frame_end(x, 1.76, frame, .76)
        for y in (.7, 1.02, 1.62):
            pipe([(x, y, -.38), (x, y, .38)], .011, frame)
    for n, y in enumerate((.3, 1.26)):
        for z in (-.38, .38):
            pipe([(-.9, y, z), (.9, y, z)], .021, frame)
        box((0, y + .022, 0), (1.76, .018, .74), boards, .002, .8)
        soft((0, y + .07, 0), (1.73, .085, .72), sheet, 40 + n, .004, .7)
        soft((-.66, y + .155, -.02), (.3, .1, .5), pink if n else sheet, 43 + n, .01)
        # A quilt folded at the foot, loose along its front edge.
        soft((.46, y + .17, -.02), (.66, .13, .66), check if n else blanket, 45 + n, .022, .5)
        sheet_of(30, 8, lambda u, v: (.14 + u * .62 + .012 * math.sin(v * 9), y + .16 - v * (.13 + .04 * math.sin(u * 8 + n)), .34 + .045 * math.sin(math.pi * v) + .01 * math.sin(u * 27) * v), check if n else blanket, .5, .006)
    # Welded collars at the joints, rubber feet, and the household's tins and boxes under the bunk.
    for x in (-.9, .9):
        for z in (-.38, .38):
            for y in (.3, 1.26):
                lathe((x, y - .03, z), [(.027, 0), (.027, .06)], iron, 12)
            lathe((x, 0, z), [(0, 0), (.032, 0), (.028, .045), (0, .045)], black, 12)
    for i, (x, z, mt) in enumerate(((-.82, .26, red), (-.24, .2, green), (.3, .1, steel), (.74, .24, brown))):
        lathe((x, 0, z), [(0, 0), (.055, 0), (.055, .15 + .02 * (i % 2)), (.048, .16 + .02 * (i % 2)), (0, .16 + .02 * (i % 2))], mt, 20)
        lathe((x, .03, z), [(.056, 0), (.056, .08)], paper, 20)
    box((.8, .1, -.1), (.2, .2, .3), m('card', '#9a7a45', .9), .006)
    bag(-.93, 1.0, .46, .085, .34, m('redbag', '#8e2430', .24), 17)
    # Guard rail round the upper berth and the ladder.
    for y in (1.53, 1.66):
        pipe([(-.34, y, .38), (.9, y, .38)], .011, frame)
    for x in (-.34, .08, .5):
        pipe([(x, 1.27, .38), (x, 1.66, .38)], .011, frame)
    for x in (.56, .82):
        pipe([(x, 0, .5), (x, 1.62, .4)], .015, frame)
    for i in range(5):
        y = .26 + i * .27
        pipe([(.56, y, .5 - y * .062), (.82, y, .5 - y * .062)], .013, frame)
    # A printed curtain drawn back to the head end on its wire.
    cur = m('curtain', '#8d8370', .97)
    pipe([(-.9, 1.2, .41), (.1, 1.2, .41)], .004, steel)
    def pleat(u, v):
        gather = math.sin(u * 37 + 2.4 * math.sin(u * 8) + v * 1.3) * (.02 + .03 * v) + .012 * math.sin(u * 13 - v * 4)
        tie = 1 - .28 * math.exp(-((v - .62) / .14) ** 2)
        return (-.88 + u * .44 * tie * (1 + .1 * v) + .014 * math.sin(v * 3 + u * 9) * v, 1.19 - v * (.84 + .018 * math.sin(u * 21)), .41 + gather * tie)
    sheet_of(90, 26, pleat, pic('floral', .97), .3, .002)
    pipe([pleat(i / 30, .62) for i in range(31)], .006, cord())
    for i in range(7):
        pipe([(-.86 + i * .065 + .012 * math.cos(a * math.tau / 10), 1.2 + .012 * math.sin(a * math.tau / 10), .41) for a in range(11)], .003, steel)
    # Stored underneath: cases with straps and clasps, a basin, shoes.
    suitcase((-.5, .11, -.02), (.52, .2, .52), pic('leather', .6, 'leather.jpg'), 3)
    suitcase((-.52, .258, -.02), (.44, .086, .46), pic('denim', .75), 4)
    suitcase((.5, .11, -.02), (.36, .22, .42), pic('leather', .6, 'leather.jpg'), 5)
    lathe((.06, 0, .06), [(0, 0), (.13, 0), (.175, .1), (.188, .102), (.184, .11), (.15, .1), (.12, .018), (0, .018)], redlac, 32)
    for x, z, mt, k in ((-.14, .3, black, 1), (.24, .33, brown, .85)):
        for s in (-.055, .055):
            soft((x + s, .028 * k, z), (.085 * k, .05 * k, .23 * k), mt, 50, .004)
    # A shirt on a hanger at the upper rail and a towel on the end frame.
    Garment(.1, 1.26, .395, .08, 3, .012).shirt(garments.cloth('denim'), .54)
    before = set(bpy.context.scene.collection.objects)
    over_line(0, 1.621, 0, .27, .46, .26, garments.cloth('rose'), 12, pegged=False)
    for o in set(bpy.context.scene.collection.objects) - before:
        # the end rail runs front to back: turn the towel a quarter and set it there
        for v in (o.data.vertices if o.type == 'MESH' else []):
            gx, gy, gz = v.co.x, v.co.z, -v.co.y
            v.co = at((-.9 - gz, gy, -.07 + gx))


def desk():
    """A child's study desk and stool, back to -Z."""
    wood = m('wood', '#6a4226', .45, 0, 'wood.jpg')
    flatw = m('wood-flat', '#5c3820', .5, 0, 'wood-flat.jpg')
    box((0, .72, 0), (.66, .028, .42), flatw, .008, .7)
    for x in (-.29, .29):
        for z in (-.17, .17):
            box((x, .355, z), (.036, .71, .036), wood, .005, .5)
    for x in (-.29, .29):
        box((x, .18, 0), (.022, .03, .32), wood, .003)
        box((x, .675, 0), (.022, .06, .33), wood, .003)
    box((0, .18, -.12), (.56, .03, .022), wood, .003)
    box((0, .645, .172), (.375, .1, .004), black, 0)
    disc((0, .665, .185), .012, .014, brass)
    # Glass over a timetable and photos, and a satchel hung on the side.
    box((.11, .7348, .06), (.13, .001, .17), m('timetable', '#b9b49c', .25), 0)
    for k in range(6):
        box((.11, .737, -.01 + k * .028), (.12, .0005, .0018), blue, 0)
    for k in range(5):
        box((.055 + k * .028, .737, .06), (.0018, .0005, .16), blue, 0)
    box((-.34, .45, .02), (.07, .24, .26), m('satchel', '#5a3a26', .55), .02)
    box((-.378, .52, .02), (.008, .11, .24), mats['satchel'], .003)
    pipe([(-.335, .57, -.08), (-.31, .72, -.04), (-.31, .72, .08), (-.335, .57, .12)], .008, mats['satchel'], True)
    box((.0, .737, .13), (.19, .005, .026), m('ruler', '#c9b070', .4), .001)
    box((0, .645, -.005), (.55, .11, .34), wood, .004, .5)
    box((0, .645, .175), (.36, .085, .018), flatw, .004, .4)
    pipe([(-.035, .645, .186), (-.025, .634, .202), (.025, .634, .202), (.035, .645, .186)], .005, brass, True)
    # Exercise books, a stack of textbooks, a pencil tin, a jointed lamp and an enamel mug.
    for i, mt in enumerate((blue, red, green, paper, brown)):
        box((-.21 + .006 * (i % 2), .747 + i * .026, -.07), (.17 - .006 * i, .024, .23), mt, .003)
        box((-.21 + .006 * (i % 2), .747 + i * .026, .047), (.15 - .006 * i, .017, .004), paper, 0)
    for x in (-.02, .075):
        box((x, .737, .06), (.094, .004, .19), paper, .001)
        for k in range(9):
            box((x, .7394, -.01 + k * .018), (.074, .0006, .0022), black, 0)
    pipe([(.03, .745, .14), (.13, .745, .06)], .004, m('pencil', '#b08a20', .4))
    lathe((.2, .734, -.12), [(0, 0), (.033, 0), (.033, .09), (.029, .09), (.029, .006), (0, .006)], red, 20)
    for i in range(7):
        pipe([(.2 + rng.uniform(-.01, .01), .75, -.12), (.2 + rng.uniform(-.04, .04), .89, -.12 + rng.uniform(-.03, .03))], .0036, brown if i % 2 else blue)
    lathe((.25, .734, .08), [(0, 0), (.036, 0), (.038, .08), (.042, .082), (.034, .082), (.032, .008), (0, .008)], white, 24)
    pipe([(.285, .8, .08), (.31, .775, .08), (.285, .752, .08)], .005, white, True)
    lathe((.02, .734, -.14), [(0, 0), (.06, 0), (.058, .012), (.02, .028), (0, .028)], green, 24)
    pipe([(.02, .76, -.14), (.05, .93, -.17), (-.03, 1.04, -.09)], .007, chrome)
    lathe((-.035, .985, -.075), [(.072, 0), (.066, .03), (.03, .062), (0, .066)], green, 28)
    lathe((-.035, .985, -.075), [(0, .012), (.024, .004), (.02, .03), (0, .034)], white, 14)
    box((0, .43, .27), (.3, .028, .24), flatw, .008, .4)
    for x in (-.12, .12):
        for z in (.18, .36):
            pipe([(x * 1.12, 0, z + (z - .27) * .2), (x, .42, z)], .017, wood)
        pipe([(x * 1.07, .16, .19), (x * 1.07, .16, .35)], .009, wood)


def panel(c, s, mat, name='panel'):
    """A thin flat sheet facing the front with its whole map on it."""
    x, y, z = c
    w, h = s
    keep(mesh(name, [(x - w / 2, y - h / 2, z), (x + w / 2, y - h / 2, z), (x + w / 2, y + h / 2, z), (x - w / 2, y + h / 2, z)],
              [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], mat, smooth=False))


def table():
    """The round folding table with crossed steel legs, laid for tea, at the drawing's height."""
    top = m('wood', '#5c3820', .42, 0, 'wood.jpg')
    lathe((0, .665, 0), [(0, 0), (.3, 0), (.318, .008), (.318, .024), (.308, .03), (0, .03)], top, 48)
    ring = [(.3 * math.cos(a * math.tau / 48), .6956, -.3 * math.sin(a * math.tau / 48)) for a in range(48)]
    keep(mesh('top', ring, [tuple(range(48))], [[(p[0] / .64 + .5, p[2] / .64 + .5) for p in ring]], top, smooth=False))
    lathe((0, .682, 0), [(.319, 0), (.322, .004), (.319, .008)], chrome, 48)
    pipe([(.31 * math.cos(a * math.tau / 48), .697, .31 * math.sin(a * math.tau / 48)) for a in range(49)], .0055, chrome)
    for i in range(26):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, .26)
        x, z = r * math.cos(a), r * math.sin(a)
        pipe([(x, .6958, z), (x + rng.uniform(-.05, .05), .6958, z + rng.uniform(-.02, .02))], .0006, m('scratch', '#a0785a', .5))
    # A dish of braised food, a steamed fish bone, peanut shells and a folded cloth.
    lathe((-.02, .697, -.2), [(0, 0), (.045, 0), (.07, .016), (.065, .019), (.04, .006), (0, .006)], blue, 24)
    for i in range(14):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, .03)
        soft((-.02 + r * math.cos(a), .712 + rng.uniform(0, .008), -.2 + r * math.sin(a)), (.02, .012, .018), brown if i % 3 else m('greens', '#4f6a2a', .5), i, .003)
    for i in range(18):
        soft((.2 + rng.uniform(-.04, .04), .699, -.19 + rng.uniform(-.03, .03)), (.014, .007, .009), m('shell', '#b59a6a', .85), 60 + i, .002)
    box((-.21, .698, -.06), (.09, .008, .07), m('rag', '#8d8a72', .98), .004)
    paint = m('legenamel', '#56706a', .35, .35)
    rust = m('leg-rust', '#8a5630', .85, .3)

    def tube_leg(a, b, seed):
        """A painted steel tube: the enamel stands proud of the rusted metal and has broken away in ragged patches."""
        a, b = common.Vector(a), common.Vector(b)
        d = (b - a).normalized()
        s = d.orthogonal().normalized()
        t = d.cross(s)
        sides, n = 14, int((b - a).length / .009)

        def ring(i, r):
            p = a.lerp(b, i / n)
            return [tuple(p + (s * math.cos(k * math.tau / sides) + t * math.sin(k * math.tau / sides)) * r) for k in range(sides)]
        for r, mat, peel in ((.0125, rust, False), (.0146, paint, True)):
            verts = [v for i in range(n + 1) for v in ring(i, r)]
            faces = []
            for i in range(n):
                for k in range(sides):
                    mid = common.Vector(ring(i, r)[k])
                    worn = noise.noise(mid * 38 + common.Vector((seed, 0, 0))) + noise.noise(mid * 110) * .45
                    worn += max(0, .12 - mid.y) * 4
                    if not (peel and worn > .34):
                        faces.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
            keep(mesh('leg', verts, faces, None, mat))

    def band(c, axis, r, long, mat):
        c, axis = common.Vector(c), common.Vector(axis).normalized()
        pipe([tuple(c - axis * long / 2), tuple(c + axis * long / 2)], r, mat)
    seed = 0
    for x in (-.2, .2):
        for za, zb in ((-.2, .18), (.2, -.18)):
            a, b = (x, .012, za), (x, .665, zb)
            seed += 1
            tube_leg(a, b, seed)
            d = common.Vector(b) - common.Vector(a)
            band(common.Vector(a) + d * .95, d, .018, .022, steel)
            band(common.Vector(a) + d * .075, d, .0172, .012, steel)
            # The plate under the top with its two screws.
            box((x, .66, zb), (.05, .012, .07), rust, .003)
            for e in (-.024, .024):
                lathe((x, .649, zb + e), [(0, 0), (.0045, .001), (.006, .006)], steel, 10)
        # The pivot: washer, domed rivet and a second washer on the far side.
        out = -1 if x < 0 else 1
        for i, (r, w) in enumerate(((.024, .004), (.016, .008), (.009, .013))):
            pipe([(x + out * .012, .338, 0), (x + out * (.012 + w), .338, 0)], r, steel if i != 1 else rust)
        for z in (-.2, .2):
            # Ribbed rubber feet.
            lathe((x, 0, z), [(0, 0), (.021, 0), (.022, .005), (.018, .008), (.021, .012), (.017, .016), (.0185, .021), (.0145, .032)], black, 18)
    for k, (y, z) in enumerate(((.338, 0), (.075, -.171))):
        tube_leg((-.2, y, z), (.2, y, z), 20 + k)
        for x in (-.2, .2):
            band((x, y, z), (1, 0, 0), .0165, .03, steel)
    # Teapot with spout and cane handle, cups on a saucer, bowls of rice, chopsticks, a plate of greens.
    lathe((-.08, .695, -.05), [(0, 0), (.04, 0), (.066, .03), (.066, .062), (.04, .09), (.02, .095), (0, .095)], white, 28)
    lathe((-.08, .79, -.05), [(0, 0), (.022, 0), (.012, .01), (.01, .022), (0, .026)], blue, 16)
    for y in (.718, .748):
        lathe((-.08, y, -.05), [(.0672, 0), (.0672, .006)], blue, 28)
    pipe([(-.02, .73, -.05), (.015, .755, -.05), (.03, .79, -.05)], .009, white, True)
    pipe([(-.13, .775, -.05), (-.11, .85, -.05), (-.05, .85, -.05), (-.03, .775, -.05)], .006, brown, True)
    for x, z in ((.11, .09), (.02, -.15), (-.18, .1), (.13, -.08)):
        bowl(x, .695, z, .048)
        lathe((x, .722, z), [(.0485, 0), (.0485, .004)], blue, 18)
    lathe((.02, .695, .08), [(0, 0), (.06, 0), (.085, .014), (.08, .017), (.055, .006), (0, .006)], white, 28)
    for i in range(9):
        a = rng.uniform(0, math.tau)
        pipe([(.02 + .04 * math.cos(a), .706 + i * .001, .08 + .03 * math.sin(a)), (.02 - .03 * math.cos(a), .712, .08 - .025 * math.sin(a))], .006, green, True)
    for d in (0, .014):
        pipe([(.19 + d, .699, -.04), (.14 + d, .699, .18)], .0028, brown)


def curtain():
    """The flowered cotton sheet drawn on a wire across the bed, back to -Z."""
    print_ = m('curtain', '#a99e86', .97, 0, 'curtain.jpg')

    def point(u, v):
        fold = math.sin(u * 48 + 1.6 * math.sin(u * 11)) * (.022 + .032 * v) + .016 * math.sin(u * 19 + v * 5)
        x = (u - .5) * 1.06 * (1 - .09 * math.sin(v * 2.3)) - .05 * v * v
        return (x, 1.93 - v * (1.72 + .02 * math.sin(u * 27)) - .022 * math.sin(u * 56) ** 2 * (1 - v) ** 8, fold)
    sheet_of(120, 26, point, print_, .55, .003)
    pipe([(-.57, 1.95, 0), (0, 1.938, 0), (.57, 1.95, 0)], .004, steel, True)
    for x in (-.57, .57):
        disc((x, 1.95, -.03), .012, .03, iron)
    for i in range(9):
        x = -.49 + i * .122
        pipe([(x + .017 * math.cos(a * math.tau / 10), 1.935 + .017 * math.sin(a * math.tau / 10), .012 * math.sin(a * math.tau / 10)) for a in range(11)], .0032, chrome)
    # The hem and a clothes peg holding it aside.
    pipe([point(i / 60, .985) for i in range(61)], .005, print_)
    box((.5, 1.9, .05), (.018, .07, .024), m('peg', '#b59a62', .7), .003)


def lamp():
    """The enamel shade on its flex over the table."""
    shade = m('shade', '#2f5446', .14, .4, 'enamel.jpg')
    pipe([(0, 2.5, 0), (.006, 2.3, .003), (0, 1.95, 0)], .0055, black, True)
    pipe([(.006, 2.5, 0), (-.003, 2.28, -.004), (.004, 1.95, 0)], .004, black, True)
    lathe((0, 2.47, 0), [(.045, 0), (.04, .022), (.012, .035), (0, .035)], white, 20)
    profile = [(.034, .15), (.056, .122), (.092, .09), (.17, .042), (.222, .006), (.231, 0)]
    o = lathe((0, 1.76, 0), profile, shade, 48)
    lathe((0, 1.757, 0), [(.028, .137), (.085, .082), (.166, .032), (.218, .002)], m('shade-in', '#d8d3bc', .35), 48)
    pipe([(.231 * math.cos(a * math.tau / 48), 1.759, .231 * math.sin(a * math.tau / 48)) for a in range(49)], .0045, white)
    for i in range(17):
        a = rng.uniform(0, math.tau)
        soft((.229 * math.cos(a), 1.762, .229 * math.sin(a)), (.02, .009, .016), m('rust', '#6a3a1c', .85), 70 + i, .002)
    lathe((0, 1.9, 0), [(0, 0), (.028, 0), (.034, .012), (.034, .062), (.02, .07), (.009, .085), (0, .085)], brass, 24)
    lathe((0, 1.79, 0), [(0, 0), (.022, .006), (.034, .028), (.032, .05), (.016, .082), (.015, .11), (0, .11)], m('bulb', '#f2e6c4', .12), 24)


def clock():
    """A round wall clock, back on the wall."""
    case = m('clockcase', '#7c2a1e', .28, .25)
    y = 1.9
    pipe([(0, y, 0), (0, y, .04)], .122, case)
    pipe([(.128 * math.cos(a * math.tau / 56), y + .128 * math.sin(a * math.tau / 56), .042) for a in range(57)], .012, case)
    pipe([(.113 * math.cos(a * math.tau / 56), y + .113 * math.sin(a * math.tau / 56), .046) for a in range(57)], .004, brass)
    dial = m('dial', '#ded6ba', .55, 0, 'dial.jpg')
    n = 56
    verts = [(0, y, .0415)] + [(.113 * math.cos(a * math.tau / n), y + .113 * math.sin(a * math.tau / n), .0415) for a in range(n)]
    faces = [(0, 1 + a, 1 + (a + 1) % n) for a in range(n)]
    uvs = [[(.5 + verts[i][0] / .232, .5 + (verts[i][1] - y) / .232) for i in f] for f in faces]
    keep(mesh('dial', verts, faces, uvs, dial))
    for angle, long, w, z, mt in ((-1.0, .056, .009, .045, black), (1.05, .09, .006, .047, black), (3.5, .096, .0018, .049, red)):
        pipe([(-math.sin(angle) * .018, y - math.cos(angle) * .018, z), (math.sin(angle) * long, y + math.cos(angle) * long, z)], w / 2, mt)
    disc((0, y, .044), .008, .008, brass)
    pipe([(0, y + .14, .01), (0, y + .175, .002)], .004, iron)


def garment(x, top, z, kind, mat, turn, seed):
    """A faded garment on a hanger or over the pole, hanging in soft folds."""
    ct, st = math.cos(turn), math.sin(turn)

    def place(dx, y, dz):
        return (x + dx * ct + dz * st, y, z - dx * st + dz * ct)

    def cloth(cx, y0, long, half, lean=0, s=seed):
        def point(u, v):
            fold = .022 * math.sin(u * 13 + s + v * 3) + .012 * math.sin(u * 27 - v * 11 + s * 3) + .006 * math.sin(v * 37 + u * 5 + s)
            dx = cx + (u - .5) * 2 * half(v) * (1 + .05 * math.sin(v * 11 + s)) + lean * v
            return place(dx, y0 - v * long + .012 * math.sin(u * 13 + s) * v, fold * (.3 + v))
        sheet_of(18, 20, point, mat, .4, .003)
    if kind == 'towel':
        cloth(0, top, .56, lambda v: .1)
        cloth(0, top, .2, lambda v: .1, 0, seed + 3)
        return
    pipe([place(0, top, 0), place(0, top - .05, 0)], .0032, steel)
    pipe([place(-.13, top - .13, 0), place(0, top - .05, 0), place(.13, top - .13, 0), place(-.13, top - .13, 0)], .0036, steel)
    y0 = top - .085
    if kind == 'trousers':
        cloth(0, y0 - .02, .2, lambda v: .115)
        for s in (-1, 1):
            cloth(s * .058, y0 - .2, .55, lambda v: .056 - .016 * v, s * .014, seed + s)
        return
    long = .55 if kind == 'shirt' else .46
    cloth(0, y0, long, (lambda v: .06 + v * 1.0 if v < .12 else .175) if kind == 'shirt' else (lambda v: .07 + v * .3 if v < .22 else .13))
    if kind == 'shirt':
        for s in (-1, 1):
            cloth(s * .185, y0 - .07, .38, lambda v: .055 - .016 * v, s * .06, seed + s)
        pipe([place(0, y0 - .02, .02), place(0, y0 - long, .026)], .003, mat)
        for i in range(5):
            disc(place(.012, y0 - .08 - i * .09, .022), .006, .006, white)
        for s in (-1, 1):
            pipe([place(s * .006, y0 - .04, .022), place(s * .055, y0, .014)], .012, mat)


def cloths():
    return [m('sheet', '#cfccc0', .95, 0, 'sheet.jpg'), m('check', '#8c93a8', .95, 0, 'check.jpg'), m('blanket', '#b25a2c', .95, 0, 'blanket.jpg'),
            m('drab', '#56523f', .97), m('navy', '#3e4f68', .97), m('vest', '#c4bda8', .97), m('rose', '#9a5a58', .97)]


def pole():
    """Washing on a bamboo pole slung under the ceiling."""
    bamboo = m('bamboo', '#9c7c42', .5)
    pipe([(-.82, 2.3, 0), (.82, 2.3, 0)], .019, bamboo)
    for i in range(8):
        lathe_x = -.75 + i * .21
        pipe([(lathe_x, 2.3, 0), (lathe_x + .014, 2.3, 0)], .0235, brown)
    for x in (-.78, .78):
        pipe([(x, 2.3, 0), (x, 2.52, 0)], .004, iron)
    Garment(-.63, 2.3, 0, .55, 2, .019).vest(garments.cloth('white'), .5)
    Garment(-.31, 2.3, 0, .45, 5, .019).shirt(garments.cloth('denim'), .58)
    Garment(.07, 2.3, 0, .4, 4, .019).trousers(garments.cloth('khaki'))
    Garment(.39, 2.3, 0, .6, 9, .019).dress(garments.cloth('floral'), .72)
    over_line(.7, 2.311, 0, .2, .5, .3, garments.cloth('stripe'), 12, pegged=False)
    for x in (.59, .81):
        peg(x, 2.32, 0)


def line():
    """A line of small washing, at height 2.05."""
    pipe([(-.8, 2.06, 0), (-.3, 2.035, 0), (.3, 2.035, 0), (.8, 2.06, 0)], .0035, steel, True)
    for x in (-.8, .8):
        disc((x, 2.06, -.03), .009, .03, iron)
    y = 2.036
    over_line(-.6, y, 0, .22, .3, .17, garments.cloth('white'), 1)
    pinned(-.36, y, 0, .19, .34, garments.cloth('rose'), 4, 1.15, .42)
    # nothing between -.22 and -.02: the curtain drawn across the bed crosses the line there
    pinned(.11, y, 0, .2, .46, garments.cloth('floralblue'), 7, 1.05)
    Garment(.39, y, 0, .5, 8, .004).vest(garments.cloth('sage'), .46)
    for i, (x, name, trim) in enumerate(((-.745, 'denim', 'white'), (-.705, 'denim', 'white'), (-.485, 'dots', 'rose'), (.245, 'ochre', 'khaki'),
                                         (.55, 'stripe', 'denim'), (.6, 'stripe', 'denim'), (.68, 'floral', 'white'), (.76, 'khaki', 'ochre'))):
        sock(x, y if abs(x) < .6 else 2.043, 0, garments.cloth(name), garments.cloth(trim), 1.25 + .3 * math.sin(i * 2.7), i)


def strip(points, wide, mat, lift=(0, 0, 0)):
    """A flat strap along a path, wide across x."""
    verts = []
    for p in points:
        verts += [(p[0] - wide / 2, p[1], p[2]), (p[0] + wide / 2, p[1], p[2])]
    faces = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(points) - 1)]
    o = keep(mesh('strap', verts, faces, None, mat, smooth=False))
    mod = o.modifiers.new('t', 'SOLIDIFY')
    mod.thickness, mod.offset = .003, 0


def suitcase(c, s, skin, seed):
    """A travelling case: lid and body with a dark welt between, piped edges, two buckled straps round it, capped
    corners, latches and a handle."""
    x, y, z = c
    w, h, d = s
    welt = m('welt', '#2a1a10', .6)
    strap = m('strap-leather', '#5a3620', .6)
    lid = h * .34
    r = min(.022, h * .2)
    box((x, y - lid / 2 - .002, z), (w, h - lid, d), skin, r, .26)
    box((x, y + h / 2 - lid / 2 + .002, z), (w, lid, d), skin, r, .26)
    box((x, y + h / 2 - lid, z), (w - .008, .006, d - .008), welt, 0)
    front = z + d / 2
    for yy in (y - h / 2 + .012, y + h / 2 - .01):
        pipe([(x - w / 2 + .02, yy, front + .001), (x + w / 2 - .02, yy, front + .001)], .0036, strap)
    for e in (-1, 1):
        sx = x + e * w * .27
        strip([(sx, y - h / 2 - .002, front - .03), (sx, y - h / 2, front + .004), (sx, y + h / 2, front + .004), (sx, y + h / 2 + .005, front - .02),
               (sx, y + h / 2 + .005, z - d / 2 + .02)], .028, strap)
        box((sx, y + h * .14, front + .008), (.036, .03, .005), brass, .0015)
        box((sx, y + h * .14, front + .0105), (.02, .016, .003), welt, 0)
        pipe([(sx, y + h * .14 - .012, front + .012), (sx, y + h * .14 + .012, front + .012)], .0018, brass)
        box((x + e * w * .12, y + h / 2 - lid, front + .006), (.026, .03, .008), brass, .002)
        for f in (-1, 1):
            cx, cy = x + e * (w / 2 - .013), y + f * (h / 2 - .013)
            box((cx, cy, front - .006), (.03, .03, .018), brass, .008)
            disc((cx, cy, front + .002), .0028, .003, welt)
    hy = y + h / 2 - lid - .012
    for e in (-1, 1):
        box((x + e * .052, hy, front + .008), (.022, .018, .014), brass, .003)
    pipe([(x - .05, hy, front + .014), (x - .036, hy - .016, front + .032), (x, hy - .02, front + .036), (x + .036, hy - .016, front + .032), (x + .05, hy, front + .014)],
         .0075, strap, True)
    box((x + w * (.1 if seed % 2 else -.1), y - h * .18, front + .0016), (.07, .046, .001), paper, 0)
    box((x + w * (.1 if seed % 2 else -.1), y - h * .18 + .012, front + .0022), (.06, .01, .001), red, 0)


def carton(c, s, seed):
    """A cardboard carton: its printed card, the top flaps standing a little proud with tape along the join, and
    string tied round it."""
    x, y, z = c
    w, h, d = s
    card = pic('carton', .93, 'carton-h3.png')
    box((x, y, z), (w, h, d), card, .006, .3)
    tilt = .012 + .006 * (seed % 3)
    for e in (-1, 1):
        inner, outer = x + e * .003, x + e * (w / 2 + .002)
        verts = [(inner, y + h / 2 + .002, z - d / 2), (outer, y + h / 2 + .002 + tilt * (seed % 2 == (e > 0)), z - d / 2),
                 (outer, y + h / 2 + .002 + tilt * (seed % 2 == (e > 0)), z + d / 2), (inner, y + h / 2 + .002, z + d / 2)]
        o = keep(mesh('flap', verts, [(0, 3, 2, 1) if e > 0 else (0, 1, 2, 3)], [[(0, 0), (w, 0), (w, d), (0, d)]], card, smooth=False))
        mod = o.modifiers.new('t', 'SOLIDIFY')
        mod.thickness, mod.offset = .004, 0
    box((x, y + h / 2 + .007, z), (.05, .002, d + .004), m('tape', '#b7a477', .45), 0)
    box((x, y + h / 2 - .03, z + d / 2 + .0015), (.05, .07, .001), mats['tape'], 0)
    if seed % 2 == 0:
        for dx in (-w * .24, w * .26):
            pipe([(x + dx, y - h / 2, z + d / 2 + .003), (x + dx, y + h / 2 + .006, z + d / 2 + .003), (x + dx, y + h / 2 + .011, z - d / 2 + .01)], .0028, cord())
        soft((x - w * .24, y + h / 2 + .014, z + d / 2 - .02), (.016, .01, .016), cord(), seed, .002)


def bedroll(c, long, r, print_, seed):
    """A quilt rolled up and tied: the spiral of its layers shows at both ends, pinched in where the cords bite."""
    x, y, z = c
    r_ = random.Random(seed)
    phase = r_.uniform(0, 6)
    turns, n, across = 2.6, 64, 24
    rows = []
    for i in range(n + 1):
        t = i / n
        a = phase - t * turns * math.tau
        k = r * (1 - .55 * t)
        row = []
        for j in range(across + 1):
            u = j / across - .5
            pinch = 1 - .16 * math.exp(-((abs(u) - .27) / .035) ** 2) + .05 * math.sin(u * 9 + phase)
            slump = .012 * noise.noise((u * 6, t * 9, seed))
            end = 1 - .05 * (abs(u) * 2) ** 8
            row.append((x + u * long + .006 * math.sin(t * 17 + phase) * (abs(u) * 2) ** 6,
                        y + math.sin(a) * k * pinch * end * .92 + slump, z + math.cos(a) * k * pinch * end + slump * .5))
        rows.append(row)
    garments.sheet([row[::-1] for row in rows], print_, .3)  # wound so that the faces look outward, as the bake needs
    for u in (0, across):
        pipe([rows[i][u] for i in range(n + 1)], .0045, print_)
    pipe([rows[0][j] for j in range(across + 1)], .005, print_)
    for e in (-.27, .27):
        pipe([(x + e * long, y + math.sin(a) * (r * .86) * .92, z + math.cos(a) * r * .86) for a in (k * math.tau / 24 for k in range(25))], .0048, cord())
        soft((x + e * long, y + r * .1, z + r * .88), (.022, .022, .016), cord(), seed, .002)
        for s in (-1, 1):
            pipe([(x + e * long, y + r * .1, z + r * .9), (x + e * long + s * .016, y - r * .35, z + r * .92), (x + e * long + s * .02, y - r * .62, z + r * .82)], .0028, cord(), True)


def folded(x, y, z, w, d, names, seed):
    """Folded cloth in a pile: each piece rounded at its fold, its layers showing, none square to the next."""
    r_ = random.Random(seed)
    for i, name in enumerate(names):
        mat = cloth_print(name)
        high = .03 + r_.random() * .01
        ox, oz = r_.uniform(-.012, .012), r_.uniform(-.012, .006)
        half = w / 2 - r_.random() * .018
        profile = [(-d / 2, .002), (d / 2 - high / 2, .002), (d / 2 - .004, high * .2), (d / 2, high * .5), (d / 2 - .004, high * .8), (d / 2 - high / 2, high * .98),
                   (-d / 2 + .02, high * .9), (-d / 2 + .012, high * .62), (d / 2 - high, high * .55), (d / 2 - high, high * .45), (-d / 2 + .004, high * .36)]
        rows = []
        for j in range(11):
            u = j / 10 - .5
            sag = .004 * math.sin(u * 9 + i) - .012 * (abs(u) * 2) ** 6
            rows.append([(x + ox + u * half * 2, y + i * .034 + py + sag * (py / high), z + oz + pz + .003 * math.sin(u * 17 + i * 3 + py * 90)) for pz, py in profile])
        garments.sheet(rows[::-1], mat, .25)
        for row in (rows[0], rows[-1]):
            pipe(row, .0028, mat)


def basket(x, y, z, r, high):
    """Woven rattan: weavers passing in and out of the upright stakes, a plaited rim."""
    cane = m('cane', '#8a6a36', .75)
    stakes = 18
    for i in range(stakes):
        a = i / stakes * math.tau
        pipe([(x + math.cos(a) * r * k, y + h, z + math.sin(a) * r * k) for k, h in ((.7, .004), (.86, high * .3), (.98, high * .65), (1.0, high))], .0036, cane)
    n = int(high / .011)
    for j in range(n):
        v = (j + .5) / n
        k = .7 + .3 * math.sin(v * math.pi / 2)
        pipe([(x + math.cos(a) * r * k * (1 + .045 * math.cos(a * stakes / 2 + j * math.pi)), y + v * high, z + math.sin(a) * r * k * (1 + .045 * math.cos(a * stakes / 2 + j * math.pi)))
              for a in (q * math.tau / 72 for q in range(73))], .0048, cane)
    for off in (0, math.pi):
        pipe([(x + math.cos(a) * (r + .006 * math.cos(a * 24 + off)), y + high + .006 * math.sin(a * 24 + off), z + math.sin(a) * (r + .006 * math.cos(a * 24 + off)))
              for a in (q * math.tau / 120 for q in range(121))], .006, cane)
    lathe((x, y, z), [(0, .004), (r * .7, .004)], cane, stakes)


def ginger_jar(x, y, z, s, glaze, k):
    """A glazed storage jar: a foot, full shoulders, a collared neck, a domed lid with its knob and a paper label."""
    lathe((x, y, z), [(0, 0), (s * .3, 0), (s * .32, s * .04), (s * .4, s * .12), (s * .5, s * .42), (s * .47, s * .66), (s * .34, s * .8), (s * .25, s * .83),
                      (s * .27, s * .9), (s * .24, s * .91)], glaze, 28)
    lathe((x, y + s * .9, z), [(s * .3, 0), (s * .31, s * .035), (s * .22, s * .09), (s * .06, s * .11), (s * .05, s * .14), (s * .09, s * .18), (0, s * .2)],
          brown if k % 2 else glaze, 24)
    n = 10
    verts, uvs = [], []
    u0 = (k % 8) / 8
    for i in range(n + 1):
        a = -.6 + 1.2 * i / n
        for h in (.3, .62):
            rr = s * (.5 if h < .5 else .485) + .002
            verts.append((x + rr * math.sin(a), y + s * h, z + rr * math.cos(a)))
    faces = [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(n)]
    uvs = [[(u0 + .125 * i / n, 0), (u0 + .125 * (i + 1) / n, 0), (u0 + .125 * (i + 1) / n, 1), (u0 + .125 * i / n, 1)] for i in range(n)]
    keep(mesh('jarlabel', verts, faces, uvs, pic('labels', .85, 'labels.png')))


def biscuit_tin(c, s):
    x, y, z = c
    w, h, d = s
    steel_ = m('tin', '#9aa09a', .35, .8)
    box((x, y - .008, z), (w, h - .016, d), m('tinred', '#94302a', .35, .3), .012)
    box((x, y + h / 2 - .014, z), (w + .008, .026, d + .008), m('tinred', '#94302a', .35, .3), .007)
    pipe([(x - w / 2, y + h / 2 - .028, z + d / 2 + .004), (x + w / 2, y + h / 2 - .028, z + d / 2 + .004)], .0025, steel_)
    panel((x, y - .014, z + d / 2 + .0012), (w - .018, h - .046), pic('tin', .3, 'tin.jpg'), 'tinface')
    soft((x, y + h / 2 + .002, z), (.03, .012, .03), steel_, 4, .001)


def pan(x, y, r=.095):
    pipe([(x, y, .045), (x, y - .06, .045)], .004, black)
    box((x, y - .12, .05), (.022, .12, .012), black, .004)
    pipe([(x, y - .18 - r, .035), (x, y - .18 - r, .07)], r, alu)
    pipe([(x + r * math.cos(a * math.tau / 30), y - .18 - r + r * math.sin(a * math.tau / 30), .073) for a in range(31)], .007, iron)


def wall_print(c, w, h, name, frame):
    """A printed paper on the wall in a moulded frame or under a bulldog clip."""
    x, y, z = c
    face = m('print-' + name, '#ffffff', .8, 0, name + '.jpg')
    verts = [(x - w / 2, y - h / 2, z + .008), (x + w / 2, y - h / 2, z + .008), (x + w / 2, y + h / 2, z + .008), (x - w / 2, y + h / 2, z + .008)]
    keep(mesh('print', verts, [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], face, smooth=False))
    box((x, y, z + .003), (w, h, .006), paper, 0)
    if name == 'calendar':
        pipe([(x - w / 2, y + h / 2, z + .012), (x + w / 2, y + h / 2, z + .012)], .005, iron)
        pipe([(x - .02, y + h / 2, z + .012), (x, y + h / 2 + .028, z + .004), (x + .02, y + h / 2, z + .012)], .0015, iron)
    else:
        for a, b in (((-1, -1), (1, -1)), ((-1, 1), (1, 1)), ((-1, -1), (-1, 1)), ((1, -1), (1, 1))):
            pipe([(x + a[0] * w / 2, y + a[1] * h / 2, z + .012), (x + b[0] * w / 2, y + b[1] * h / 2, z + .012)], .0075, frame)
        pipe([(x - w * .25, y + h / 2, z + .008), (x, y + h / 2 + .035, z + .002), (x + w * .25, y + h / 2, z + .008)], .0012, iron)


def garlic(at_, seed, n=7):
    """A plait of garlic heads: each cloved bulb with its papery neck and root tuft."""
    x, y, z = at_
    r = random.Random(seed)
    skin = m('garlic', '#bfae8c', .7)
    pipe([(x + .006 * math.sin(i), y - i * .03, z) for i in range(10)], .006, cane_())
    for i in range(n):
        side = 1 if i % 2 else -1
        cx, cy, cz = x + side * .013, y - .08 - i * .032, z + .008 + r.uniform(-.006, .008)
        verts, faces = [], []
        for j in range(9):
            t = j / 8
            rad = .024 * math.sin(math.pi * min(1, .06 + t * .94)) ** .8 * (1 - .55 * t ** 3) + .0016
            for k in range(18):
                a = k / 18 * math.tau
                lobe = 1 + .13 * abs(math.sin(a * 3 + i)) * math.sin(math.pi * t)
                verts.append((cx + math.cos(a) * rad * lobe + side * .012 * t * t, cy - .022 + t * .05, cz + math.sin(a) * rad * lobe))
        faces = [(j * 18 + k, (j + 1) * 18 + k, (j + 1) * 18 + (k + 1) % 18, j * 18 + (k + 1) % 18) for j in range(8) for k in range(18)]
        keep(mesh('garlic', verts, faces, None, skin))
        for k in range(4):
            pipe([(cx, cy - .022, cz), (cx + r.uniform(-.01, .01), cy - .034, cz + r.uniform(-.006, .008))], .0008, cane_())


def chillies(at_, seed, n=16):
    """Dried red chillies threaded on a string, each curved, wrinkled and capped."""
    x, y, z = at_
    r = random.Random(seed)
    red_, stalk = m('chilli', '#8a2016', .45), m('stalk', '#5a5a28', .8)
    pipe([(x, y, z), (x, y - .3, z)], .0022, cane_())
    for i in range(n):
        top = Vector((x, y - .05 - i * .015, z))
        a = r.uniform(-.3, math.pi + .3)
        out = Vector((math.cos(a), -1.1, math.sin(a) * .7)).normalized()
        long, bend = r.uniform(.05, .08), r.uniform(-.02, .02)
        pts = [tuple(top + out * long * (k / 6) + Vector((bend * math.sin(k / 6 * math.pi), -.01 * (k / 6) ** 2, 0))) for k in range(7)]
        pipe(pts[:2], .0024, stalk)
        for k in range(1, 6):
            pipe([pts[k], pts[k + 1]], .0085 * (1 - (k - 1) / 6) * (1 + .18 * math.sin(k * 4 + i)), red_)


def trinket(at_, drop, seed, colour):
    """A small thing on a short string under a shelf: an enamel mug, a gourd, a tied sachet or a bunch of garlic."""
    x, y, z = at_
    k = seed % 4
    low = y - drop
    pipe([(x, y, z), (x, low, z)], .0018, cord())
    if k == 0:
        rim = m('mug-rim', '#1f3a66', .25)
        pipe([(x + .02 * math.cos(a * math.pi / 8), low - .014 + .018 * math.sin(a * math.pi / 8), z) for a in range(17)], .0038, white, True)
        lathe((x - .044, low - .068, z), [(0, 0), (.027, 0), (.031, .006), (.031, .064), (.027, .066), (.025, .01), (0, .01)], white, 24)
        pipe([(x - .044 + .031 * math.cos(a * math.tau / 24), low - .002, z + .031 * math.sin(a * math.tau / 24)) for a in range(25)], .0022, rim)
    elif k == 1:
        gourd = m('gourd', '#b98c42', .4)
        lathe((x, low - .118, z), [(0, 0), (.022, .004), (.037, .022), (.038, .04), (.024, .062), (.013, .072), (.021, .086), (.022, .096), (.012, .11), (.004, .118), (0, .118)], gourd, 28)
        pipe([(x + .014 * math.cos(a * math.tau / 16), low - .046, z + .014 * math.sin(a * math.tau / 16)) for a in range(17)], .0028, red)
        for e in (-1, 1):
            pipe([(x + .014, low - .047, z + .004), (x + .02 + e * .006, low - .085, z + .012)], .0022, red)
    elif k == 2:
        bag(x, low, z, .034, .11, colour, seed, kind='pouch')
    else:
        garlic((x, low + .05, z), seed, 3)


def cane_():
    return m('string', '#8a7a55', .9)


def stand(x, y, k, colours):
    """What stands on a shelf whose top is at y."""
    c = colours[rng.randrange(len(colours))]
    z = .11
    seed = int(abs(x) * 997 + y * 131)
    cloths_ = ('floral', 'check', 'denim', 'stripe', 'khaki', 'rose', 'white', 'sage', 'ochre')
    if k == 0:
        folded(x, y, z, .19, .17, [cloths_[(seed + i * 4) % len(cloths_)] for i in range(2 + rng.randrange(3))], seed)
    elif k == 1:
        for i in range(2 + rng.randrange(4)):
            bowl(x, y + i * .026, z, .072)
    elif k == 2:
        jar(x - .055, y, z, .16, c)
        lathe((x + .065, y, z), [(0, 0), (.042, 0), (.042, .1), (.036, .11), (0, .11)], alu, 18)
        lathe((x + .065, y + .025, z), [(.043, 0), (.043, .05)], paper, 18)
    elif k == 3:
        if seed % 3 == 0:
            biscuit_tin((x, y + .068, z), (.2, .136, .16))
        elif seed % 3 == 1:
            suitcase((x, y + .064, z), (.23, .124, .17), pic('leather', .6, 'leather.jpg'), seed)
        else:
            carton((x, y + .064, z), (.21, .124, .17), seed)
    elif k == 4:
        lathe((x, y, z), [(0, 0), (.085, 0), (.098, .02), (.096, .1), (0, .1)], alu, 24)
        lathe((x, y + .1, z), [(.1, 0), (.07, .022), (0, .03)], alu, 24)
        lathe((x, y + .128, z), [(.016, 0), (.02, .018), (0, .024)], black, 12)
    elif k == 5:
        thermos(x - .03, y, z, c, .27)
        bottle(x + .08, y, z, .19, brown)
    else:
        for i, dx in enumerate((-.07, .01, .08)):
            bottle(x + dx, y, z - .02 * (i % 2), .15 + .04 * (i % 2), [brown, green, black][i])


def hang(x, y, k, colours, cane):
    """What hangs from a nail at x, from y down."""
    c = colours[rng.randrange(len(colours))]
    disc((x, y, 0), .007, .06, iron)
    pipe([(x, y + .006, .058), (x - .022, y - .022, .05), (x, y - .045, .048), (x + .022, y - .022, .05), (x, y + .006, .058)], .0025, m('string', '#8a7a55', .9), True)
    if k == 3 and y < 1.7:  # no room to hang a garment over the lower shelves
        k = 2
    if k == 0:
        pan(x, y)
    elif k == 1:
        pipe([(x - .065, y - .01, .045), (x + .065, y - .01, .045)], .004, iron)  # the bar they hang on
        for dx, long in ((-.05, .26), (.05, .21)):
            pipe([(x + dx, y, .045), (x + dx, y - long, .045)], .0055, alu)
            lathe((x + dx, y - long - .06, .045), [(0, 0), (.022, .008), (.031, .032), (0, .034)], alu, 16, (1, .6))
    elif k == 2:
        pipe([(x - .06, y - .004, .06), (x + .07, y - .004, .06)], .004, iron)
        bag(x - .06, y, .07, .062, .28, m('whitebag', '#cfcdc4', .28), int(x * 50) % 37)
        bag(x + .07, y, .06, .05, .36, m('redbag', '#8e2430', .24), int(x * 90) % 31 + 1)
    elif k == 3:
        pipe([(x, y, .05), (x, y, .085), (x, y + .02, .094)], .006, iron)
        g = Garment(x, y, .072, .06, int(x * 70) % 23, .007)
        which = int(abs(x) * 37) % 3
        if which == 0:
            g.shirt(garments.cloth(('denim', 'white', 'check')[int(abs(x) * 11) % 3]), .5)
        elif which == 1:
            g.vest(garments.cloth(('white', 'sage')[int(abs(x) * 11) % 2]), .46)
        else:
            g.dress(garments.cloth(('floral', 'floralblue', 'rose')[int(abs(x) * 11) % 3]), .62)
    elif k == 4:
        pipe([(x, y - .16, .02), (x, y - .16, .032)], .14, cane)
        lathe((x, y - .2, .03), [(.0, .0), (.001, .0)], cane, 6)
        for r_ in (.14, .11, .072, .04):
            pipe([(x + r_ * math.cos(a * math.tau / 36), y - .16 + r_ * math.sin(a * math.tau / 36), .036 + (.14 - r_) * .35) for a in range(37)], .008, cane)
        pipe([(x, y - .16, .036), (x, y - .16, .075)], .05, cane)
    elif k == 5:
        box((x, y - .17, .018), (.22, .27, .022), brown, .006)
        box((x, y - .17, .032), (.18, .23, .006), paper, .001)
        keep(mesh('photo', [(x - .07, y - .26, .038), (x + .07, y - .26, .038), (x + .07, y - .1, .038), (x - .07, y - .1, .038)], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], m('print-photo', '#ffffff', .8, 0, 'photo.jpg'), smooth=False))
        pipe([(x - .1, y - .035, .02), (x, y, .03), (x + .1, y - .035, .02)], .0022, black)
    elif k == 6:
        pipe([(x - .066, y - .01, .04), (x + .078, y - .01, .04)], .004, iron)
        box((x - .055, y - .09, .035), (.028, .18, .018), brown, .005)
        for i in range(12):
            pipe([(x - .085 + i * .0055, y - .18, .037), (x - .095 + i * .0075, y - .3, .042)], .0022, cane)
        pipe([(x + .065, y - .02, .035), (x + .065, y - .14, .035)], .0022, black)
        pipe([(x + .065, y - .2, .035), (x + .065, y - .2, .042)], .07, cane)
        pipe([(x + .065, y - .26, .036), (x + .065, y - .34, .036)], .006, brown)
    else:
        (chillies if int(abs(x) * 31) % 2 else garlic)((x, y, .05), seed=int(abs(x) * 71))


def crowd(width, seed):
    """A panel of the homes' crowded walls: the layout of components/household/crowded-wall, each thing modelled.
    Only what fits round the furniture standing on that wall is kept (maps/acu-crowd-taken.json: 4 cm cells, rows from
    the floor up, '#' where something else stands within 25 cm of the wall)."""
    global rng
    with open(os.path.join(os.path.dirname(__file__), 'maps', 'acu-crowd-taken.json')) as file:
        taken = json.load(file)[kind]

    def blocked(x0, x1, y0, y1):
        return any('#' in row[max(0, int((x0 + width / 2) / .04)):max(0, int((x1 + width / 2) / .04) + 1)]
                   for row in taken[max(0, int(y0 / .04)):int(y1 / .04) + 1])

    def fit(build, *args, **kw):
        """Builds one thing whole, and takes it away again if any of it would stand in something else."""
        before = set(bpy.context.scene.collection.objects)
        build(*args, **kw)
        bpy.context.view_layer.update()
        made = [o for o in bpy.context.scene.collection.objects if o not in before]
        points = [o.matrix_world @ Vector(c) for o in made for c in o.bound_box]
        # Blender's x is the game's, its z the game's height.
        if not points:
            return
        x0, x1 = min(p.x for p in points) + .006, max(p.x for p in points) - .006
        z0, z1 = min(p.z for p in points) + .006, max(p.z for p in points) - .006
        if blocked(x0, x1, z0, z1) or any(x0 < b and a < x1 and z0 < d and c < z1 for a, b, c, d in placed):
            for o in made:
                bpy.data.objects.remove(o, do_unlink=True)
        else:
            placed.append((x0, x1, z0, z1))

    placed = []

    def runs(x0, x1, y0, y1):
        """The stretches of [x0, x1] clear at heights y0 to y1."""
        start, x = None, x0
        while x < x1 - 1e-6:
            clear = not blocked(x + .001, min(x + .039, x1), y0, y1)
            if clear and start is None:
                start = x
            if not clear and start is not None:
                yield start, x
                start = None
            x += .04
        if start is not None:
            yield start, x1
    rng = random.Random(seed)
    wood = m('wood', '#5c3820', .55, 0, 'wood.jpg')
    cane = m('cane', '#8a6a36', .75)
    colours = [m('c%d' % i, col, .6) for i, col in enumerate(('#843c30', '#4c6574', '#b3ac97', '#66704a', '#70566f', '#9e7a3e', '#394f6c'))]

    def shelf(a, b, y, full=.94):
        for x0, x1 in runs(a, b, y - .035, y + .02):
            if x1 - x0 > .3:
                plank(x0, x1, y, full)

    def plank(x0, x1, y, full):
        placed.append((x0, x1, y - .007, y + .007))
        box(((x0 + x1) / 2, y, .11), (x1 - x0, .026, .22), wood, .004, .6)
        for x in (x0 + .05, x1 - .05):
            pipe([(x, y - .13, .008), (x, y - .016, .008), (x, y - .016, .16)], .006, iron)
            pipe([(x, y - .13, .008), (x, y - .02, .12)], .0045, iron)
        x = x0 + .13
        while x < x1 - .1:
            if rng.random() < full:
                fit(stand, x + rng.uniform(-.03, .03), y + .013, rng.randrange(7), colours)
            x += .245 + rng.uniform(-.025, .015)
    left, right = -width / 2, width / 2
    for a, b in runs(left, right, 2.37, 2.43):
        box(((a + b) / 2, 2.4, .035), (b - a, .045, .07), wood, .004, .6)
    x = left + .14
    while x < right - .1:
        k = rng.random()
        c = colours[rng.randrange(7)]
        if k < .35:
            fit(bedroll, (x, 2.47, .062), .21, .05, cloth_print(('floral', 'check', 'denim', 'rose', 'stripe')[int(abs(x) * 23) % 5]), int(abs(x) * 61))
        elif k < .65:
            if int(abs(x) * 19) % 2:
                fit(suitcase, (x, 2.458, .06), (.21, .068, .11), pic('leather', .6, 'leather.jpg') if int(abs(x) * 7) % 2 else pic('denim', .75), int(abs(x) * 9))
            else:
                fit(carton, (x, 2.455, .062), (.19, .062, .11), int(abs(x) * 29))
        elif k < .85:
            fit(bowl, x, 2.423, .06, .05)
        else:  # a pan hung here would reach down through the top shelf
            fit(bowl, x, 2.423, .06, .062)
        x += .27
    def small(x, y, k, c):
        if k < .25:
            # A peg through the handle, so the mug hangs from it.
            pipe([(x + .042, y - .01, 0), (x + .042, y - .01, .072), (x + .042, y + .004, .076)], .0042, iron)
            lathe((x, y - .045, .065), [(0, 0), (.028, 0), (.033, .06), (.029, .06), (.025, .006), (0, .006)], white, 16)
            pipe([(x + .03, y, .065), (x + .055, y - .012, .065), (x + .03, y - .03, .065)], .004, white, True)
        elif k < .5:
            # The home has its one wall calendar already: a tear-off calendar on every panel read as copies.
            wall_print((x, y, 0), .1, .135, 'charm', iron)
        elif k < .7:
            box((x, y - .05, .045), (.15, .012, .09), wood, .002)
            for e in (-1, 1):
                pipe([(x + e * .06, y - .095, .006), (x + e * .06, y - .058, .07)], .0035, iron)
            jar(x - .036, y - .044, .045, .085, c)
            bottle(x + .04, y - .044, .045, .1, brown)
        elif k < .8:
            wall_print((x, y, 0), .11, .11, 'charm', wood)

    shelf(left, right, 2.1)
    x = left + .15
    while x < right - .1:
        if rng.random() < .5:
            d = .05 + rng.random() * .06
            fit(trinket, (x, 2.087, .2), d, int(abs(x) * 53 + seed), colours[rng.randrange(7)])
        x += .21
    turn = seed
    x = left + .16
    while x < right - .12:
        y = 1.93 - rng.random() * .06
        fit(hang, x, y, turn % 8, colours, cane)
        turn += 1
        if turn % 3 == 0 and x + .34 < right:
            shelf(x - .13, x + .37, 1.38 + rng.random() * .08)
        else:
            fit(hang, x, 1.5 - rng.random() * .05, (turn * 3 + 1) % 8, colours, cane)
        x += .3
    shelf(left + .04, right - .04, .82, .86)
    # Small things last, into what is left between the shelves and the hung things.
    x = left + .31
    while x < right - .1:
        for y in (1.73, 1.24, 1.03):
            fit(small, x, y, rng.random(), colours[rng.randrange(7)])
        x += .3


def highshelf():
    """A plank shelf just under the ceiling: bedding, cases and a basket, pots hung beneath. Back on the wall."""
    wood = m('wood', '#5c3820', .55, 0, 'wood.jpg')
    sheet, check, blanket, drab, navy, vest, rose = cloths()
    cane = m('cane', '#8a6a36', .75)
    box((0, 2.08, .15), (1.46, .028, .3), wood, .005, .7)
    for x in (-.66, .66):
        pipe([(x, 1.86, .008), (x, 2.065, .008), (x, 2.065, .27)], .008, iron)
        pipe([(x, 1.86, .008), (x, 2.06, .22)], .006, iron)
    bedroll((-.4, 2.196, .15), .62, .1, cloth_print('floralblue'), 3)
    suitcase((.17, 2.17, .15), (.36, .152, .27), pic('leather', .6, 'leather.jpg'), 1)
    suitcase((.19, 2.299, .15), (.3, .1, .24), pic('denim', .75), 2)
    basket(.53, 2.094, .15, .125, .165)
    folded(.53, 2.19, .15, .17, .16, ('ochre', 'check'), 5)
    for i, x in enumerate((-.6, -.5, -.06, .14, .4)):
        drop = 1.98 - (i % 3) * .04
        pipe([(x, 2.065, .2), (x, drop, .2)], .0035, iron)
        if i % 3 == 0:
            lathe((x, drop - .1, .2), [(0, 0), (.055, 0), (.07, .1), (.074, .102), (0, .11)], alu, 24)
            lathe((x, drop - .003, .2), [(.076, 0), (.076, .008)], iron, 24)
            pipe([(x - .07, drop - .01, .2), (x, drop + .02, .2), (x + .07, drop - .01, .2)], .004, iron, True)
        elif i % 3 == 1:
            bag(x, drop + .03, .2, .07, .24, m('redbag', '#8e2430', .24), 9 + i, kind=('net', 'pouch')[i // 3 % 2])
        else:
            lathe((x, drop - .08, .2), [(0, 0), (.05, 0), (.062, .06), (.066, .062), (.058, .068), (0, .07)], cane, 24)


def chart():
    """The wall chart of channels and points on two wooden rods."""
    sheet = m('chart', '#d9cba6', .9, 0, 'chart.jpg')
    def point(u, v):
        return ((u - .5) * .56, 1.95 - v * .8, .016 + .006 * math.sin(v * 3.1) + .003 * math.sin(u * 9 + v * 5) * v)
    nu, nv = 16, 24
    verts = [point(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces = [(j * 17 + i, (j + 1) * 17 + i, (j + 1) * 17 + i + 1, j * 17 + i + 1) for j in range(nv) for i in range(nu)]
    uvs = [[(a % 17 / nu, 1 - (a // 17) / nv) for a in f] for f in faces]
    keep(mesh('chart', verts, faces, uvs, sheet))
    rod = m('rod', '#3b2214', .4)
    for y in (1.962, 1.142):
        pipe([(-.305, y, .022), (.305, y, .022)], .013, rod)
        for x in (-.31, .31):
            pipe([(x - .012, y, .022), (x + .012, y, .022)], .018, brass)
    pipe([(-.24, 1.97, .02), (0, 2.08, .008), (.24, 1.97, .02)], .0025, black)
    disc((0, 2.08, 0), .008, .02, iron)


{'table': table, 'curtain': curtain, 'lamp': lamp, 'clock': clock, 'pole': pole, 'line': line, 'highshelf': highshelf, 'chart': chart,
 'crowd26': lambda: crowd(2.6, 67), 'crowd22': lambda: crowd(2.2, 53), 'crowd18': lambda: crowd(1.8, 41), 'crowd8': lambda: crowd(.8, 11),
 'tubebunk': tubebunk, 'desk': desk, 'fridge': fridge, 'stove': stove, 'tv': tv, 'chest': chest, 'herbs': herbs, 'hungbed': hungbed, 'bags': bags}[kind]()
for o in bpy.context.scene.collection.objects:
    if o != root and o.parent is None:
        o.parent = root
# The game merges meshes of one finish, so each mesh needs the same attributes: all get one UV layer.
for o in list(root.children):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if o.type == 'CURVE':
        bpy.ops.object.convert(target='MESH')
        o = bpy.context.view_layer.objects.active
    layers = o.data.uv_layers
    while len(layers) > 1:
        layers.remove(layers[-1])
    if layers:
        layers[0].name = 'UVMap'
    else:
        layers.new(name='UVMap')
export('acu-' + kind)
