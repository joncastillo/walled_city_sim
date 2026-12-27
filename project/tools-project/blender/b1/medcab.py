# The clinic's wall shelving after the white shelves and glazed case in the U10 surgery photo: open painted shelves,
# a wood framed glass fronted case with glass shelves beside them, and the stock of a practitioner. Built at the
# prop's own origin: back on the wall at z 0, between 1.05 and 2.18 above the floor.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/medcab.py     (B1_FLAT=1: flat maps only)
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import common

common.reset()
M = 'tools-project/blender/b1/maps/'
white = common.material('medWhite', roughness=.42, image=M + 'medcab-white.png')
label = common.material('medLabel', roughness=.6, image=M + 'medcab-labels.png')
wood = common.material('medWood', roughness=.4, image=M + 'medcab-wood.png')
amber = common.material('medAmber', '#5a2c0c', roughness=.14)
brown = common.material('medBrown', '#2c160a', roughness=.18)
green = common.material('medGreen', '#1f4632', roughness=.16)
milk = common.material('medMilk', '#cfcab8', roughness=.22)
blue = common.material('medBlue', '#1d3a72', roughness=.35)
red = common.material('medRed', '#8f241c', roughness=.4)
black = common.material('medBlack', '#24211d', roughness=.45)
paper = common.material('medPaper', '#a98a58', roughness=.9)
buff = common.material('medBuff', '#c9b184', roughness=.9)
chipped = common.material('medChip', '#6e4a2c', roughness=.8)
edge = common.material('medGlassEdge', '#8fc4ae', roughness=.08)
tin = common.material('medTin', '#8f8a7a', roughness=.35, metalness=.8)
glass = common.material('medGlass', '#c4d4cc', roughness=.06)
g = glass.node_tree.nodes['Principled BSDF']
g.inputs['Alpha'].default_value = .09
glass.surface_render_method = 'BLENDED'
random.seed(1989)


def film(name, colour, alpha):
    """A see-through coat: grime on paint, or a glint on glass."""
    m = common.material(name, colour, roughness=.5)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = alpha
    m.surface_render_method = 'BLENDED'
    return m


grime = film('medGrime', '#6a5434', .34)
tide = film('medTide', '#9a7436', .22)
glint = film('medGlint', '#ffffff', .09)


def blot(x, y, z, w, h, mat, sides=11):
    """A ragged flat patch facing the room."""
    pts = [(x + w * random.uniform(.55, 1) * math.cos(k * math.tau / sides), y + h * random.uniform(.55, 1) * math.sin(k * math.tau / sides), z) for k in range(sides)]
    common.mesh('blot', pts, [tuple(range(sides))], finish=mat, smooth=False)


def box(at, size, mat, bevel=.003, turn=0):
    x, y, z = at
    w, h, d = size[0] / 2, size[1] / 2, size[2] / 2
    c, s = math.cos(turn), math.sin(turn)
    pts = [(x + i * w * c + k * d * s, y + j * h, z - i * w * s + k * d * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    # Planar maps, half a metre to the picture.
    uvs = []
    for f in faces:
        span = [max(p[a] for p in (pts[i] for i in f)) - min(p[a] for p in (pts[i] for i in f)) for a in range(3)]
        flat = span.index(min(span))
        a, b = [(2, 1), (0, 2), (0, 1)][flat]
        uvs.append([(pts[i][a] / .5 + .37 * flat, pts[i][b] / .5) for i in f])
    o = common.mesh('box', pts, faces, uvs, mat, smooth=False)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width, m.segments = bevel, 2
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def tile(n, u, v):
    return ((n % 4 + .02 + u * .96) / 4, 1 - (n // 4 + .98 - v * .96) / 4)


def lathe(x, y, z, profile, mat, sides=16):
    """profile is (radius, height) from the foot up."""
    verts = [(x + r * math.sin(k * math.tau / sides), y + h, z + r * math.cos(k * math.tau / sides)) for r, h in profile for k in range(sides)]
    faces = []
    for i in range(len(profile) - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(sides))[::-1])
    faces.append(tuple(range((len(profile) - 1) * sides, len(profile) * sides)))
    return common.mesh('lathe', verts, faces, finish=mat)


def wrap(x, y, z, r, low, high, n, turn):
    """A paper label bent round the front of a bottle."""
    steps = 8
    angle = [turn - 1.25 + 2.5 * k / steps for k in range(steps + 1)]
    verts = [(x + r * math.sin(a), y + h, z + r * math.cos(a)) for h in (low, high) for a in angle]
    faces = [(k, k + 1, k + steps + 2, k + steps + 1) for k in range(steps)]
    uvs = [[tile(n, k / steps, 0), tile(n, (k + 1) / steps, 0), tile(n, (k + 1) / steps, 1), tile(n, k / steps, 1)] for k in range(steps)]
    common.mesh('wrap', verts, faces, uvs, label)


def bottle(x, y, z, r, h):
    body = random.choice((amber, amber, brown, brown, green, milk))
    lathe(x, y, z, [(r * .9, 0), (r, .006), (r, h * .66), (r * .8, h * .75), (r * .42, h * .8), (r * .42, h * .9)], body)
    lathe(x, y + h * .9, z, [(r * .5, 0), (r * .5, h * .1), (r * .4, h * .11)], random.choice((black, red, milk, tin)), 12)
    if random.random() < .85:
        wrap(x, y, z, r + .0007, h * .17, h * .56, random.randrange(16), random.uniform(-.35, .35))


def jar(x, y, z, r, h):
    mat = random.choice((milk, brown, tin, blue, red))
    lathe(x, y, z, [(r * .92, 0), (r, .005), (r, h * .82), (r * .9, h * .86)], mat)
    lathe(x, y + h * .86, z, [(r * .94, 0), (r * .94, h * .12), (r * .8, h * .14)], random.choice((black, tin, blue)))
    wrap(x, y, z, r + .0007, h * .2, h * .66, random.randrange(16), random.uniform(-.3, .3))


def carton(x, y, z, w, h, d, n, turn):
    box((x, y + h / 2, z), (w, h, d), random.choice((paper, paper, buff)), .002, turn)
    c, s = math.cos(turn), math.sin(turn)
    off = d / 2 + .0006
    pts = [(x + i * w * .47 * c + off * s, y + h / 2 + j * h * .46, z - i * w * .47 * s + off * c) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    common.mesh('face', pts, [(0, 1, 2, 3)], [[tile(n, 0, 0), tile(n, 1, 0), tile(n, 1, 1), tile(n, 0, 1)]], label, smooth=False)


def stock(left, right, floor, room, z, deep):
    """Fills one shelf from left to right."""
    x = left + random.uniform(.004, .03)
    while x < right - .035:
        pick = random.random()
        if pick < .5:
            r = random.uniform(.019, .032)
            bottle(x + r, floor, z + random.uniform(-.012, .012), r, min(room, random.uniform(.1, .19)) * deep)
            w = r * 2
        elif pick < .58:
            # A bundle of herbs in brown paper, tied across.
            w, h = random.uniform(.05, .085), min(room, random.uniform(.04, .075))
            turn = random.uniform(-.4, .4)
            box((x + w / 2, floor + h / 2, z), (w, h, .06), paper, .014, turn)
            box((x + w / 2, floor + h / 2, z), (w + .003, .004, .063), chipped, 0, turn)
        elif pick < .7:
            r = random.uniform(.027, .044)
            jar(x + r, floor, z, r, min(room, random.uniform(.07, .12)) * deep)
            w = r * 2
        else:
            w, h = random.uniform(.05, .11), random.uniform(.05, .15) * deep
            y, n = floor, random.randrange(16)
            for k in range(random.choice((1, 2, 3, 4))):
                t = min(h if k == 0 else h * random.uniform(.35, .8), room - (y - floor))
                if t < .02:
                    break
                carton(x + w / 2, y, z + random.uniform(-.008, .008), w, t, .055, n, random.uniform(-.16, .16))
                y += t + .001
        x += w + (random.uniform(.004, .012) if random.random() < .8 else random.uniform(.03, .07))


LOW, HIGH, SPLIT = 1.05, 2.18, .09
box((0, (LOW + HIGH) / 2, .006), (.9, HIGH - LOW, .012), white, 0)
for x in (-.439, SPLIT):
    box((x, (LOW + HIGH) / 2, .102), (.024, HIGH - LOW + .03, .19), white, .004)
shelves = [LOW, 1.33, 1.6, 1.88, HIGH]
for y in shelves:
    box(((SPLIT - .44) / 2, y, .102), (SPLIT + .43, .022, .19), white, .003)
box(((SPLIT - .45) / 2, HIGH + .028, .11), (SPLIT + .475, .034, .22), white, .007)
for i in range(4):
    for deep, z in ((1, .06), (.8, .145)):
        stock(-.425, SPLIT - .014, shelves[i] + .011, shelves[i + 1] - shelves[i] - .03, z, deep)
# The glazed case: a wood frame, glass shelves and one sliding door pushed a little open.
for x in (SPLIT + .022, .439):
    box((x, (LOW + HIGH) / 2, .11), (.022, HIGH - LOW + .06, .21), wood, .004)
for y in (LOW, HIGH + .02):
    box(((SPLIT + .461) / 2, y, .11), (.46 - SPLIT, .034, .215), wood, .005)
levels = [LOW + .017, 1.3, 1.52, 1.74, 1.96]
for y in levels[1:]:
    box(((SPLIT + .46) / 2, y - .004, .1), (.43 - SPLIT, .006, .17), glass, 0)
    box(((SPLIT + .46) / 2, y - .004, .186), (.43 - SPLIT, .006, .003), edge, 0)
for i, y in enumerate(levels):
    for deep, z in ((1, .055), (.75, .135)):
        stock(SPLIT + .035, .427, y, (levels[i + 1] if i < 4 else HIGH) - y - .03, z, deep)
dx, dw = (SPLIT + .46) / 2 + .012, .42 - SPLIT
box((dx, (LOW + HIGH) / 2 + .006, .203), (dw - .02, HIGH - LOW - .05, .003), glass, 0)
for x in (dx - dw / 2 + .012, dx + dw / 2 - .012):
    box((x, (LOW + HIGH) / 2 + .006, .206), (.022, HIGH - LOW - .03, .012), wood, .003)
for y in (LOW + .033, 1.62, HIGH - .012):
    box((dx, y, .206), (dw, .024 if y != 1.62 else .012, .012), wood, .003)
box((dx - dw / 2 + .022, 1.56, .216), (.008, .06, .008), tin, .002)
# Paint knocked off the shelf lips and the uprights.
for i in range(60):
    if i < 44:
        y = shelves[i % 5] + random.uniform(-.008, .008)
        box((random.uniform(-.42, SPLIT - .02), y, .1975), (random.uniform(.004, .022), random.uniform(.003, .007), .001), chipped, 0)
    else:
        box((random.choice((-.439, SPLIT)) + random.uniform(-.008, .008), LOW + random.random() ** 2 * 1.1, .1975),
            (random.uniform(.003, .007), random.uniform(.008, .05), .001), chipped, 0)
# Damp from above, and the dark that settles where shelf meets back and side.
for y in shelves[:4]:
    box(((SPLIT - .44) / 2, y + .016, .0125), (SPLIT + .405, .014, .0006), grime, 0)
    for x in (-.425, SPLIT - .014):
        blot(x, y + .03, .0128, .022, .04, grime)
    blot(random.uniform(-.38, .02), y + random.uniform(.12, .22), .0124, random.uniform(.03, .08), random.uniform(.03, .08), tide)
for x, w, h in ((-.33, .05, .2), (-.12, .022, .13), (.02, .035, .26)):
    blot(x, HIGH - .011 - h / 2, .0126, w, h / 2, tide, 14)
for y in shelves:
    for i in range(5):
        blot(random.uniform(-.41, SPLIT - .04), y + random.uniform(-.006, .006), .1978, random.uniform(.015, .05), .007, grime)
# Light off the case glass.
for x, w, low, high in ((.17, .03, 1.12, 2.1), (.225, .01, 1.2, 2.14), (.38, .016, 1.1, 1.75)):
    common.mesh('glint', [(x, low, .2062), (x + w, low, .2062), (x + w + .07, high, .2062), (x + .07, high, .2062)], [(0, 1, 2, 3)], finish=glint, smooth=False)
# Hinges and a catch on the case.
for y in (1.18, 2.04):
    box((.446, y, .217), (.01, .05, .004), tin, .001)
box((dx - dw / 2 + .022, 1.56, .222), (.016, .016, .012), tin, .006)
# Two iron brackets carry it.
for x in (-.33, .34):
    box((x, LOW - .075, .012), (.02, .13, .008), black, .002)
    box((x, LOW - .02, .09), (.02, .008, .17), black, .002)

bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.context.scene.collection.objects[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.name = o.data.name = 'medcab'
common.export('medcab', soft=0.004, textured=True)
