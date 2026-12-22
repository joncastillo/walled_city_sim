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
crepe = common.material('couchCrepe', roughness=.72, image=M + 'couch-crepe.png')
terry = common.material('couchTerry', roughness=.97, image=M + 'couch-terry.png')
vinyl = common.material('couchVinyl', roughness=.45, image=M + 'couch-vinyl.png')
sheet = common.material('couchSheet', roughness=.9, image=M + 'couch-sheet.png')
wood = common.material('couchWood', roughness=.6, image=M + 'couch-wood.png')
enamel = common.material('couchEnamel', '#d6d3c4', roughness=.22)
rim = common.material('couchRim', '#24406a', roughness=.3)
random.seed(8)


def film(name, colour, alpha):
    m = common.material(name, colour, roughness=.7)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = alpha
    m.surface_render_method = 'BLENDED'
    return m


oil = film('couchOil', '#8a6a34', .2)
ring = film('couchRing', '#6e4e24', .3)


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


relief(crepe, 'couch-crepe', 1.0)
relief(terry, 'couch-terry', 1.0)
relief(sheet, 'couch-sheet', .7)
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


def torn(v, seed):
    """How far a ripped edge wanders: a slow wave, then fine ragged teeth."""
    return n3(v * 7, seed, 0) * .04 + n3(v * 34, seed, 1) * .03 + n3(v * 110, seed, 2) * .012


def drape(s, t):
    """The paper drape: crumpled into flat facets, ridged where it was folded, torn at the edges."""
    x = .02 + s * .76 + (torn(t, 3 + s) if s in (0, 1) else 0)
    u = (t - .5) * 1.1 + (torn(s, 9 + t) * 1.5 if t in (0, 1) else 0)
    # One notch torn out of the near side.
    if t > .93 and .42 < s < .5:
        u -= .1 * (1 - abs(s - .46) / .04) * (t - .93) / .07
    over = max(0.0, abs(u) - .366)
    ridge = lambda v: (1 - abs(math.sin(v))) ** 3
    y = .74 - over * .95 + ridge(x * 15 + u * 6 + n3(x * 4, u * 4, 7) * 3) * .017 + ridge(u * 21 - x * 8 + n3(x * 5, u * 5, 8) * 2) * .012 \
        + n3(x * 14, u * 14, 9) * .009
    # Two corners curl up.
    y += max(0, 1 - math.hypot(x - .05, abs(u) - .36) / .12) * .03
    z = math.copysign(.366 + min(over, .02) + .03 + n3(x * 10, u * 12, 11) * .014 * min(1, over * 12), u) if over else u
    return (x, y, z)


grid('drape', 52, 72, drape, crepe, .4, smooth=False)
def stain(x, y, z, rx, rz, mat, seed):
    """A ragged mark lying on the cloth."""
    pts = [(x + rx * (1 + .45 * n3(k * .9, seed, 4)) * math.cos(k * math.tau / 18), y, z - rz * (1 + .45 * n3(k * .7, seed, 7)) * math.sin(k * math.tau / 18))
           for k in range(18)]
    common.mesh('stain', pts, [tuple(range(18))], finish=mat)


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
        # Creases run in from the pinched corners, and the head has left a hollow.
        turn = math.atan2(b, a)
        rim = max(0, min(1, (math.hypot(a, b) - .35) * 1.6))
        crease = (1 - abs(math.sin(turn * 6 + n3(a * 2, b * 2, 15) * 3))) ** 3 * rim * min(1, puff * 2.5) * .011
        y = .765 + (puff * .062 + n3(a * 3, b * 3, 13) * .012 * puff - .03 * math.exp(-((a * a + b * b) * 5)) - crease if top else -puff * .032)
        return (-.63 + a * .165 * (1 - .07 * b * b), y, (b if top else -b) * .235 * (1 - .06 * a * a))
    return point


grid('pillowTop', 56, 64, pillow(True), sheet, .4)
# The stitched edge: a narrow welt all round the seam.
edge = pillow(True)
for k, line in enumerate((lambda s: (s, 0), lambda s: (s, 1), lambda s: (0, s), lambda s: (1, s))):
    grid('seam%d' % k, 40, 2, lambda s, t: (lambda p: (p[0], p[1] + (t - .5) * .008, p[2]))(edge(*line(s))), hem, .4)
grid('pillowUnder', 24, 28, pillow(False), sheet, .4)


def roll(s, t):
    """The towel, a sheet wound two and a half times; s runs along its length, across the couch."""
    turn = t * math.tau * 2.6
    r = .018 + .052 * t + .006 * n3(t * 45, s * 18, 14) + .005 * n3(t * 140, s * 80, 15)
    z = -.22 + s * .44 + (n3(t * 30, s, 16) * .008 if s in (0, 1) else 0)
    return (.73 + r * math.cos(turn + 2.2), .81 + r * math.sin(turn + 2.2) * (.9 if math.sin(turn + 2.2) > 0 else .7), z)


grid('towel', 56, 170, roll, terry, .2, smooth=False)
grid('towelEdge', 40, 2, lambda s, t: (roll(s, 1)[0] + t * .075, roll(s, 1)[1] - t * t * .062 + n3(s * 30, t * 4, 17) * .004, roll(s, 1)[2] + (n3(s * 8, t, 18) * .02 if t == 1 else 0)), terry, .2)


def lathe(x, z, profile, mat, sides=28):
    verts = [(x + r * math.sin(k * math.tau / sides), h, z + r * math.cos(k * math.tau / sides)) for r, h in profile for k in range(sides)]
    faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k)
             for i in range(len(profile) - 1) for k in range(sides)]
    common.mesh('lathe', verts, faces, finish=mat)


for z in (-.175, .17):
    grid('band', 30, 1, lambda s, t: (lambda p: (p[0] + (p[0] - .73) * .03, p[1] + (p[1] - .81) * .03 + .0012, z + t * .022))(roll(.5, .8 + s * .2)), band)


lathe(-.5, -.02, [(.001, .004), (.11, .004), (.13, .02), (.12, .06), (.085, .085), (.16, .12), (.172, .127)], enamel)
lathe(-.5, -.02, [(.172, .127), (.176, .131), (.166, .133), (.08, .093), (.001, .09)], rim)

bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.context.scene.collection.objects[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.name = o.data.name = 'couch'
common.export('couch')
