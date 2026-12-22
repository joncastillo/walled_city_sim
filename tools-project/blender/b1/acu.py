# The acupuncturist's furniture, one GLB a piece, in the piece's own coordinates (x across, y up, z to the front).
#   blender -b -t 4 --factory-startup --python tools-project/blender/b1/acu.py -- fridge
# No photo shows this home: the pieces follow the household things in References study-6 and period analogues.
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from common import reset, at, material, mesh, export

MAPS = 'tools-project/blender/b1/maps/acu-'
reset()
rng = random.Random(7)
kind = sys.argv[sys.argv.index('--') + 1]
root = bpy.data.objects.new('acu-' + kind, None)
bpy.context.scene.collection.objects.link(root)
mats = {}


def m(name, color='#808080', rough=.7, metal=0.0, image=None):
    if name not in mats:
        src = MAPS + image if image else None
        # The bunk scored higher with the P-H3-Image paint; the others with the procedural maps.
        if kind == 'tubebunk' and image and os.path.exists(os.path.join(os.path.dirname(__file__), 'maps', 'acu-' + image[:-4] + '-h3.jpg')):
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
    o = keep(mesh('lathe', verts, faces, None, mat))
    mod = o.modifiers.new('e', 'EDGE_SPLIT')
    mod.split_angle = math.radians(38)
    return o


def pipe(points, r, mat, smooth=False):
    curve = bpy.data.curves.new('pipe', 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', r, 2, True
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
    thermos(.14, 1.418, -.18, green, .28)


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
    for x in (-.22, .04):
        disc((x, .843, .14), .019, .022, black)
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
    for y in (.94, .875):
        disc((.19, y, .385), .028, .022, black)
        box((.19, y, .41), (.006, .04, .004), chrome, 0)
    box((.19, .755, .388), (.085, .12, .004), black, .002)
    for i in range(8):
        box((.19, .805 - i * .014, .392), (.072, .005, .004), chrome, 0)
    box((-.065, .665, .39), (.11, .028, .003), m('badge', '#b0b0a6', .3, .5, 'badge.jpg'), 0, 1, (0, 0, 1, 1))
    for i in range(5):
        box((-.14 + i * .07, 1.017, .09), (.045, .004, .09), black, 0)
    box((.14, 1.04, .26), (.15, .05, .11), red, .006)
    box((.13, 1.074, .27), (.12, .018, .09), paper, .002)
    lathe((0, 1.015, .2), [(0, 0), (.05, 0), (.045, .02), (.015, .03), (0, .03)], black, 18)
    for s in (-1, 1):
        pipe([(s * .012, 1.035, .2), (s * .24, 1.34, .14)], .004, chrome)
        lathe((s * .243, 1.342, .139), [(0, -.006), (.007, 0), (0, .007)], chrome, 8)
    pipe([(.2, .72, .06), (.28, .62, .03), (.31, .35, .02), (.3, .05, .03)], .006, black, True)
    box((-.17, 1.017, .25), (.13, .034, .09), redlac, .006)
    lathe((-.27, .642, .34), [(0, 0), (.028, 0), (.03, .05), (.026, .052), (0, .02)], white, 16)


def chest():
    wood = m('wood', '#5c3820', .5, 0, 'wood.jpg')
    box((0, .43, -.01), (.58, .8, .4), wood, .008, .7)
    box((0, .84, 0), (.62, .026, .44), wood, .006, .7)
    front = m('wood-flat', '#5c3820', .5, 0, 'wood-flat.jpg')
    box((0, .45, .187), (.55, .72, .006), black, 0)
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
    box((0, .79, -.03), (.79, 1.42, .34), wood, .006, .7)
    box((0, 1.52, -.02), (.85, .05, .4), wood, .012, .7)
    box((0, .065, -.02), (.82, .03, .39), wood, .006, .7)
    for x in (-.37, .37):
        for z in (-.17, .13):
            box((x, .025, z), (.06, .05, .06), wood, .006)
    for x in (-.386, .386):
        box((x, .79, .146), (.022, 1.42, .02), wood, .004, .7)
    for i in range(5):
        for j in range(7):
            x, y = -.3 + i * .15, .19 + j * .187
            out = .045 if (i * 5 + j) % 17 == 4 else 0
            box((x, y, .146 + out), (.14, .176, .022), front, .005, .7, (i / 5, 1 - (6 - j + 1) / 7, (i + 1) / 5, 1 - (6 - j) / 7))
            disc((x, y - .05, .157 + out), .007, .006, brass)
            pipe([(x + .016 * math.cos(a * math.tau / 12), y - .062 + .016 * math.sin(a * math.tau / 12), .165 + out) for a in range(13)], .0028, brass)
            if out:
                box((x, y - .006, .14), (.128, .14, .05), wood, .003)
    jar(-.29, 1.545, -.03, .19, blue)
    jar(-.09, 1.545, -.01, .15, brown)
    jar(.1, 1.545, -.03, .18, white)
    jar(.29, 1.545, -.02, .14, blue)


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
    return sheet_of(40, 18, point, mat, tile, 0)


def bag(x, top, z, r, drop, mat, seed, print_map=None):
    """A full plastic carrier hung by its handles."""
    def point(u, v):
        a = u * math.tau
        belly = (math.sin(min(1, v * 1.04) * math.pi * .86) ** .7) * (.35 + .65 * min(1, v * 1.7))
        k = r * (.14 + belly) * (1 + .16 * crease(u * 2, v, seed) * min(1, v * 3))
        return (x + k * math.cos(a), top - .07 - (drop - .07) * v + .012 * crease(u, v, seed + 4), z - .62 * k * math.sin(a))
    sheet_of(36, 22, point, mat, .5, 0)
    for s in (-1, 1):
        pipe([(x - r * .18, top - .08, z + s * .014), (x, top, z), (x + r * .18, top - .08, z + s * .014)], .006, mat, True)
    if print_map:
        h = drop * .24
        def label(u, v):
            a = math.pi * (1.5 + (u - .5) * .56)
            t = .72 - v * .3
            belly = (math.sin(min(1, t * 1.04) * math.pi * .86) ** .7) * (.35 + .65 * min(1, t * 1.7))
            k = r * (.14 + belly) * (1 + .16 * crease(a / math.tau * 2, t, seed)) * 1.035
            return (x + k * math.cos(a), top - .07 - (drop - .07) * t + .012 * crease(a / math.tau, t, seed + 4), z - .62 * k * math.sin(a))
        o = sheet_of(14, 8, label, print_map, 1, 0)
        layer = o.data.uv_layers[0].data
        for p in o.data.polygons:
            for li in p.loop_indices:
                vi = o.data.loops[li].vertex_index
                layer[li].uv = ((vi % 15) / 14, 1 - (vi // 15) / 8)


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
    soft((-.16, 1.63, .0), (1.34, .3, .68), check, 4, .014, .5)
    soft((-.2, 1.79, .04), (.5, .09, .4), m('cream', '#c6c0ad', .95), 14, .014)
    card = m('card', '#9a7a45', .9)
    box((.64, 1.66, -.2), (.34, .36, .022), card, .003)
    box((.7, 1.62, -.12), (.4, .28, .018), card, .003)
    soft((.62, 1.56, .12), (.38, .15, .36), m('sack', '#b7a33c', .6), 17, .016)
    # Carriers hung from the front rail.
    redbag = m('redbag', '#8e2430', .24)
    yellow = m('yellowbag', '#cdb45a', .28)
    whitebag = m('whitebag', '#cfcdc4', .28)
    logo = m('wellcome', '#ffffff', .3, 0, 'wellcome.jpg')
    bag(.34, 1.45, .4, .13, .5, yellow, 3, logo)
    bag(.62, 1.45, .41, .11, .4, redbag, 8)
    bag(-.08, 1.45, .39, .1, .34, whitebag, 11)
    soft((.12, 1.26, .39), (.11, .26, .07), m('knit', '#33333a', .98), 6, .006)


def bags():
    """Back on the wall at z = 0: baskets and carriers on nails."""
    redbag = m('redbag', '#8e2430', .24)
    whitebag = m('whitebag', '#cfcdc4', .28)
    cane = m('cane', '#8a6a36', .7)
    lathe((-.2, 1.52, .06), [(0, 0), (.09, .012), (.15, .05), (.17, .09), (.158, .092), (.1, .05), (0, .03)], cane, 30, (1, .55))
    for i in range(7):
        k = .03 + i * .022
        pipe([(-.2 + k * math.cos(a * math.tau / 24), 1.53 + .001 * i + .0 * a, .06 + k * .55 * math.sin(a * math.tau / 24)) for a in range(25)], .004, cane)
    bag(.09, 1.78, .08, .11, .46, whitebag, 5, m('wellcome', '#ffffff', .3, 0, 'wellcome.jpg'))
    bag(.3, 1.66, .075, .095, .34, redbag, 2)
    for x, y in ((-.2, 1.72), (.09, 1.78), (.3, 1.66)):
        disc((x, y, 0), .008, .09, iron)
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
    sheet_of(60, 14, lambda u, v: (-.88 + u * .42 + .02 * math.sin(v * 3), 1.19 - v * .83 + .008 * math.sin(u * 25) * v, .41 + (.028 + .02 * v) * math.sin(u * 44 + math.sin(u * 9))), cur, .5, .003)
    for i in range(7):
        pipe([(-.86 + i * .065 + .012 * math.cos(a * math.tau / 10), 1.2 + .012 * math.sin(a * math.tau / 10), .41) for a in range(11)], .003, steel)
    # Stored underneath: cases with straps and clasps, a basin, shoes.
    for x, y, w, h, mt, d in ((-.5, .11, .52, .2, brown, .52), (-.52, .245, .44, .07, m('slate', '#48545c', .6), .46), (.5, .11, .36, .22, m('ochre', '#b39a62', .8), .42)):
        box((x, y, -.02), (w, h, d), mt, .02)
        box((x, y, -.02 + d / 2 + .002), (w, .008, .004), black, 0)
        for s in (-.3, .3):
            box((x + s * w, y, -.02 + d / 2 + .005), (.04, .05, .006), brass, .001)
        pipe([(x - .06, y + h / 2, -.02 + d / 2 - .05), (x - .04, y + h / 2 + .03, -.02 + d / 2 - .05), (x + .04, y + h / 2 + .03, -.02 + d / 2 - .05), (x + .06, y + h / 2, -.02 + d / 2 - .05)], .008, black, True)
    lathe((.06, 0, .06), [(0, 0), (.13, 0), (.175, .1), (.188, .102), (.184, .11), (.15, .1), (.12, .018), (0, .018)], redlac, 32)
    for x, z, mt, k in ((-.14, .3, black, 1), (.24, .33, brown, .85)):
        for s in (-.055, .055):
            soft((x + s, .028 * k, z), (.085 * k, .05 * k, .23 * k), mt, 50, .004)
    # A shirt on a hanger at the upper rail and a towel on the end frame.
    shirt = m('shirt', '#5a6a80', .97)
    sheet_of(20, 18, lambda u, v: (.08 + (u - .5) * (.3 + .06 * min(1, v * 5)), 1.24 - v * .56, .44 + .02 * math.sin(u * 13 + v * 4) * (.3 + v)), shirt, .4, .004)
    for s in (-1, 1):
        sheet_of(6, 12, lambda u, v: (.08 + s * (.17 + .07 * v) + (u - .5) * (.09 - .03 * v), 1.2 - v * .42, .44 + .012 * math.sin(u * 9 + v * 7)), shirt, .4, .004)
    pipe([(-.07, 1.21, .44), (.08, 1.26, .44), (.23, 1.21, .44)], .004, steel)
    pipe([(.08, 1.26, .44), (.08, 1.3, .39)], .0035, steel)
    sheet_of(10, 16, lambda u, v: (-.935, 1.62 - v * .5, -.2 + u * .26 + .014 * math.sin(v * 8 + u * 6)), pink, .4, .006)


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
    box((.11, .7355, .06), (.13, .001, .17), m('timetable', '#b9b49c', .25), 0)
    for k in range(6):
        box((.11, .7364, -.01 + k * .028), (.12, .0005, .0018), blue, 0)
    for k in range(5):
        box((.055 + k * .028, .7365, .06), (.0018, .0005, .16), blue, 0)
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


{'tubebunk': tubebunk, 'desk': desk, 'fridge': fridge, 'stove': stove, 'tv': tv, 'chest': chest, 'herbs': herbs, 'hungbed': hungbed, 'bags': bags}[kind]()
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
