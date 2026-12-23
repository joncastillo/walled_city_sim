# The clinic's treatment couch: a braced hardwood frame, a vinyl pad under an old sheet that hangs down both sides,
# a small pillow, the photographed couch's crinkled blue paper drape and rolled terry towel, and an enamel spittoon.
# Built at the prop's own origin: length along x (head at -x), standing on y 0.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/couch.py     (B1_FLAT=1: flat maps only)
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, noise
import common

common.reset()
M = 'tools-project/blender/b1/maps/'
terry = common.material('couchTowel', '#bab5a4', roughness=.97)
vinyl = common.material('couchVinyl', roughness=.45, image=M + 'couch-vinyl.png')
sheet = common.material('couchCottonSheet', '#b3ae9c', roughness=.9)
wood = common.material('couchWood', roughness=.6, image=M + 'couch-wood.png')
enamel = common.material('couchEnamel', '#d6d3c4', roughness=.22)
rim = common.material('couchRim', '#24406a', roughness=.3)
random.seed(8)


def film(name, colour, alpha):
    m = common.material(name, colour, roughness=.7)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = alpha
    m.surface_render_method = 'BLENDED'
    return m


# Faint: stronger ones read as flat cut-out shapes.
oil = film('couchOil', '#8a6a34', .1)
ring = film('couchRing', '#6e4e24', .14)


def relief(mat, name, strength):
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    picture = nodes.new('ShaderNodeTexImage')
    picture.image = bpy.data.images.load(os.path.join(common.ROOT, M + name + '-normal.png'))
    picture.image.colorspace_settings.name = 'Non-Color'
    picture.image.pack()
    bend = nodes.new('ShaderNodeNormalMap')
    bend.inputs['Strength'].default_value = strength
    links.new(picture.outputs['Color'], bend.inputs['Color'])
    links.new(bend.outputs['Normal'], nodes['Principled BSDF'].inputs['Normal'])


hem = common.material('couchHem', '#a9a595', roughness=.95)
band = common.material('couchBand', '#8f9aa0', roughness=.95)
crack = common.material('couchCrack', '#b08a66', roughness=.8)


def n3(x, y, z):
    return noise.noise(Vector((x, y, z)))


def grid(name, nx, nz, point, mat, scale=.5, smooth=True):
    """A cloth: point(s, t) gives the game position for s, t from 0 to 1; the map is laid in metres."""
    verts = [point(i / nx, j / nz) for j in range(nz + 1) for i in range(nx + 1)]
    faces, uvs = [], []
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i
            faces.append((k, k + nx + 1, k + nx + 2, k + 1))
            uvs.append([((c % (nx + 1)) / nx / scale, (c // (nx + 1)) / nz / scale) for c in (k, k + nx + 1, k + nx + 2, k + 1)])
    return common.mesh(name, verts, faces, uvs, mat, smooth=smooth)


def box(at, size, mat, bevel=.006):
    x, y, z = at
    w, h, d = size[0] / 2, size[1] / 2, size[2] / 2
    pts = [(x + i * w, y + j * h, z + k * d) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    uvs = []
    for f in faces:
        span = [max(pts[i][a] for i in f) - min(pts[i][a] for i in f) for a in range(3)]
        flat = span.index(min(span))
        a, b = [(2, 1), (0, 2), (0, 1)][flat]
        uvs.append([(pts[i][a] / .5 + .21 * flat, pts[i][b] / .5) for i in f])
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


# Frame: four legs, rails, stretchers and a diagonal brace at each end.
for x in (-.82, .82):
    for z in (-.3, .3):
        box((x, .31, z), (.065, .62, .065), wood, .01)
        box((x, .012, z), (.074, .024, .074), wood, .004)
for z in (-.3, .3):
    box((0, .585, z), (1.71, .09, .042), wood)
    box((0, .17, z), (1.6, .042, .03), wood)
for x in (-.82, .82):
    box((x, .585, 0), (.042, .09, .55), wood)
    box((x, .17, 0), (.03, .042, .55), wood)
# The padded top.
box((0, .668, 0), (1.76, .09, .69), vinyl, .032)


def hanging(s, t):
    """The sheet: over the pad and down both long sides in loose folds."""
    x = -.66 + s * 1.53
    u = (t - .5) * 1.16
    over = max(0.0, abs(u) - .352)
    y = .722 - over * .94 + n3(x * 7, u * 7, 0) * .006
    z = u
    if over:
        fold = math.sin(x * 19 + n3(x * 3, u, 1) * 5) * .01 + n3(x * 9, u * 5, 2) * .008
        z = math.copysign(.352 + min(over, .025) + .006 + fold * min(1, over * 9), u)
        y += n3(x * 4, 0, 3) * .02 * min(1, over * 8)
    else:
        # Long creases where it has been pulled across the pad, flat where the pillow lies.
        y += (1 - abs(math.sin(x * 17 + u * 7 + n3(x * 3, u * 3, 5) * 3))) ** 4 * .007 * min(1, max(0, x + .42) * 5)
    return (x, y, z)


grid('sheet', 80, 44, hanging, sheet)


# The blue cotton draw sheet, laid over the white one: soft creases across it, loose folds down the sides.
cotton = common.material('couchBlueCotton', '#79a2b2', roughness=.93)


def draw_sheet(s, t, lift=0.0):
    x = .02 + s * .76 + (n3(t * 5, s * 3, 31) * .012 if s in (0, 1) else 0)
    u = (t - .5) * 1.12
    over = max(0.0, abs(u) - .362)
    # Creases run across where it was tugged straight, with a few finer ones off them.
    broad = (1 - abs(math.sin(x * 11 + u * 3.5 + n3(x * 3, u * 3, 7) * 2.4))) ** 3
    fine = (1 - abs(math.sin(u * 19 - x * 9 + n3(x * 7, u * 7, 8) * 2))) ** 4
    y = .7415 + lift - over * .93 + (broad * .012 + fine * .0035 + n3(x * 9, u * 9, 9) * .004) * (1 - min(1, over * 25)) * min(1, .3 + max(0, .362 - abs(u)) * 12)
    z = u
    if over:
        fold = math.sin(x * 27 + n3(x * 4, u, 11) * 4) * .016 + n3(x * 12, u * 6, 12) * .006
        # Never inside the white sheet's own folds, which it lies over.
        under = hanging((x + .66) / 1.53, u / 1.16 + .5)
        z = math.copysign(abs(under[2]) + .012 + fold * .35 * min(1, over * 7), u)
        y += n3(x * 6, 2, 13) * .026 * min(1, over * 6)
    return (x, y, z)


grid('drape', 96, 128, draw_sheet, cotton, .5)
# Its hems, turned over twice and stitched: a thicker band along every edge.
for k, (a, b) in enumerate((((0, .028), (0, 1)), ((.972, 1), (0, 1)), ((0, 1), (0, .022)), ((0, 1), (.978, 1)))):
    nx, nz = (3, 128) if k < 2 else (96, 3)
    grid('drapeHem%d' % k, nx, nz, lambda s, t: draw_sheet(a[0] + s * (a[1] - a[0]), b[0] + t * (b[1] - b[0]), .0028), cotton, .5)


def stain(x, y, z, rx, rz, mat, seed):
    """A ragged mark lying on the cloth."""
    pts = [(x + rx * (1 + .45 * n3(k * .9, seed, 4)) * math.cos(k * math.tau / 18), y, z - rz * (1 + .45 * n3(k * .7, seed, 7)) * math.sin(k * math.tau / 18))
           for k in range(18)]
    # Soften the outline: eighteen corners read as a cut-out.
    pts = [tuple((-a + 9 * b + 9 * c - d) / 16 if h else b for h, a, b, c, d in zip((j % 2,) * 3, pts[(i - 1) % 18], pts[i], pts[(i + 1) % 18], pts[(i + 2) % 18])) for i in range(18) for j in (0, 1)]
    common.mesh('stain', pts, [tuple(range(len(pts)))], finish=mat)


# Head oil on the pillow, sweat where shoulders lay, drip rings.
stain(-.63, .8235, .01, .07, .1, oil, 1)
stain(-.4, .7345, .02, .13, .16, oil, 2)
stain(-.2, .7342, -.17, .05, .04, ring, 3)
stain(-.34, .7343, .24, .028, .024, ring, 4)
stain(-.55, .7346, -.22, .018, .02, ring, 5)
for k in range(9):
    stain(random.uniform(-.62, .0), .7348 + k * .00003, random.uniform(-.29, .29), random.uniform(.012, .07), random.uniform(.008, .05), random.choice((oil, oil, ring)), 20 + k)
# Grey, rubbed hems where the sheet hangs.
for side in (0, 1):
    grid('hem%d' % side, 80, 2, lambda s, t: (lambda p: (p[0], p[1] + (1 - t) * .001 + t * .016, p[2] + (.0025 if side else -.0025)))(hanging(s, side)), hem)
# Cracks in the vinyl at the bare head end.
for k in range(16):
    x, z = random.uniform(-.875, -.8), random.uniform(-.31, .31)
    a = random.uniform(0, math.pi)
    dx, dz = math.cos(a) * .02, math.sin(a) * .02
    common.mesh('crack', [(x - dx, .7137, z - dz), (x + .002, .7137, z - .002), (x + dx, .7137, z + dz)], [(0, 1, 2)], finish=crack, smooth=False)

# The pillow, a plump pad with pinched corners.


def pillow(top):
    def point(s, t):
        a, b = s * 2 - 1, t * 2 - 1
        puff = max(0, 1 - abs(a) ** 3) ** .5 * max(0, 1 - abs(b) ** 3) ** .5
        # A few broad, soft folds toward the slack side, and the head has left a hollow.
        rim = max(0, min(1, (math.hypot(a, b) - .3) * 1.4))
        crease = (1 - abs(math.sin(a * 3.7 + b * 2.3 + n3(a * 1.6, b * 1.6, 15) * 2.6))) ** 2 * rim * min(1, puff * 2.5) * .011
        y = .765 + (puff * .078 + n3(a * 3, b * 3, 13) * .012 * puff - .03 * math.exp(-((a * a + b * b) * 5)) - crease if top else -puff * .032)
        return (-.63 + a * .165 * (1 - .07 * b * b), y, (b if top else -b) * .235 * (1 - .06 * a * a))
    return point


grid('pillowTop', 56, 64, pillow(True), sheet, .4)
# The stitched edge: a narrow welt all round the seam.
edge = pillow(True)
for k, line in enumerate((lambda s: (s, 0), lambda s: (s, 1), lambda s: (0, s), lambda s: (1, s))):
    grid('seam%d' % k, 40, 2, lambda s, t: (lambda p: (p[0], p[1] + (t - .5) * .008, p[2]))(edge(*line(s))), hem, .4)
grid('pillowUnder', 24, 28, pillow(False), sheet, .4)


TURNS, THICK, PITCH = 2.7, .0135, .0198


def roll(s, t, side=1.0):
    """A towel wound on itself, with its own thickness. s runs along the roll, across the couch; t from the heart of the
    spiral to the loose end; side picks the face of the cloth."""
    angle = t * math.tau * TURNS + 4.712 - TURNS * math.tau
    r = .013 + PITCH * t * TURNS + .0035 * n3(t * 9, s * 4, 14) + .0016 * n3(t * 40, s * 22, 15)
    r += side * THICK / 2 * (.88 + .3 * n3(t * 20, s * 7, 18))
    z = -.225 + s * .45 + (n3(t * 11, s * 3, 16) * .016 if s in (0, 1) else 0)
    y = r * math.sin(angle)
    return (.73 + r * math.cos(angle) * 1.04, .815 + y * (.92 if y > 0 else .74) + .004 * n3(s * 7, angle, 19), z)


def face(o, outward):
    """Turns a sheet's faces the way outward(centre, normal) is positive (Blender axes: the game's y is z, its z is -y).
    A layer facing into the cloth bakes black."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    bm.normal_update()
    if sum(outward(f.calc_center_median(), f.normal) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(o.data); bm.free()


for side, name in ((1, 'towel'), (-1, 'towelInner')):
    face(grid(name, 36, 190, lambda s, t: roll(s, t, side), terry, .2), lambda c, n: side * ((c.x - .73) * n.x + (c.z - .815) * n.z))
# Both ends show the wound layers: the cut edge of the cloth, rounded out a little.
for end in (0, 1):
    def layer(s, t):
        p = roll(end, t, s * 2 - 1)
        return (p[0], p[1], p[2] + (end * 2 - 1) * .005 * math.sin(s * math.pi))
    face(grid('towelEnd%d' % end, 6, 190, layer, terry, .2), lambda c, n: (end * 2 - 1) * -n.y)
for k, at in enumerate((0, 1)):
    grid('towelLip%d' % k, 36, 6, lambda s, t: roll(s, at, t * 2 - 1), terry, .2)


# The loose end lies out on the sheet.
def flap(s, t, side):
    x, y, z = roll(s, 1, side)
    return (x + t * .085, y + (.7515 + side * .005 - y) * min(1, t * 2.2) + n3(s * 24, t * 5, 17) * .0035, z + (n3(s * 8, t, 18) * .018 if t > .9 else 0))


for side in (1, -1):
    face(grid('towelFlap%d' % side, 36, 8, lambda s, t: flap(s, t, side), terry, .2), lambda c, n: side * n.z)
grid('towelFlapLip', 36, 3, lambda s, t: flap(s, 1, t * 2 - 1), terry, .2)


def lathe(x, z, profile, mat, sides=28):
    verts = [(x + r * math.sin(k * math.tau / sides), h, z + r * math.cos(k * math.tau / sides)) for r, h in profile for k in range(sides)]
    faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k)
             for i in range(len(profile) - 1) for k in range(sides)]
    common.mesh('lathe', verts, faces, finish=mat)


for z in (-.175, .17):
    face(grid('band', 30, 1, lambda s, t: (lambda p: (p[0] + (p[0] - .73) * .03, p[1] + (p[1] - .81) * .03 + .0012, z + t * .022))(roll(.5, .63 + s * .37)), band), lambda c, n: (c.x - .73) * n.x + (c.z - .815) * n.z)


lathe(-.5, -.02, [(.001, .004), (.11, .004), (.13, .02), (.12, .06), (.085, .085), (.16, .12), (.172, .127)], enamel)
lathe(-.5, -.02, [(.172, .127), (.176, .131), (.166, .133), (.08, .093), (.001, .09)], rim)

# A patient's cloth slippers kicked off beside the couch, on the open side.
felt = common.material('couchSlipperCloth', '#23262f', roughness=.96)
sole = common.material('couchSlipperSole', '#b59a6a', roughness=.85)
inside = common.material('couchSlipperLining', '#6a2a24', roughness=.95)


def slipper(cx, cz, turn):
    ct, st = math.cos(turn), math.sin(turn)
    at = lambda a, b, y: (cx + a * ct + b * st, y, cz - a * st + b * ct)
    n = 28
    # Toe toward +b; narrower at the waist and the heel.
    outline = [(math.sin(k * math.tau / n) * (.046 + .007 * math.cos(k * math.tau / n)), math.cos(k * math.tau / n) * .118) for k in range(n)]
    for name, lo, hi, grow, mat in (('sole', .001, .016, 1.04, sole), ('welt', .016, .022, 1.0, felt)):
        verts = [at(a * grow, b * grow, h) for h in (lo, hi) for a, b in outline]
        faces = [(k, (k + 1) % n, (k + 1) % n + n, k + n) for k in range(n)] + [tuple(range(n))[::-1], tuple(range(n, n * 2))]
        common.mesh(name, verts, faces, finish=mat, smooth=False)
    common.mesh('lining', [at(a * .9, b * .92, .0226) for a, b in outline], [tuple(range(n))], finish=inside, smooth=False)
    # The cloth upper humps over the toes.
    grid('upper', 14, 10, lambda s, t: at((s - .5) * 2 * (.051 - .016 * t * t), .004 + t * .11, .022 + math.sin(s * math.pi) ** .6 * (.043 - .03 * t * t * t)), felt, .2)
    grid('mouth', 14, 2, lambda s, t: at((s - .5) * .104, .004 - t * .008, .022 + math.sin(s * math.pi) ** .6 * (.043 + .003 * t)), sole, .2)


slipper(.5, .47, 2.75)
slipper(.68, .5, 3.4)

bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.context.scene.collection.objects[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.name = o.data.name = 'couch'
common.export('couch', soft=0.004, textured=True)
