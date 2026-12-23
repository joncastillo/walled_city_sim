# The stair well wiring after P38: rusty steel conduit on saddles with couplers and junction boxes, sheathed cable
# clipped under it, and slack rubber wires hung from nails, tied and taped. Node 'landing-wiring' hangs from a ceiling
# (height 0); node 'landing-conduit' holds the drops down the walls, measured from the first floor.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/landing-wiring.py
import os, sys, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
import common

NORTH, EAST, WEST, TURN = -4.15, -1.6, -5.95, -4.85
common.reset()
rnd = random.Random(385)
finishes = {
    'steel': common.material('wire-conduit', '#77787a', .6, .5),  # textured in play from public/surfaces (photo.ts)
    'black': common.material('wire-black', '#26231f', .55, 0),
    'tape': common.material('wire-tape', '#5a5348', .8, 0),
    'white': common.material('wire-china', '#b9b4a2', .35, 0),
    'grey': common.material('wire-grey', '#6d6d66', .7, 0),
    'cream': common.material('wire-cream', '#9a907a', .75, 0),
    'wood': common.material('wire-wood', '#5c3d22', .55, 0),
    'brass': common.material('wire-brass', '#8a6c34', .4, .75),
}
sets = {}


def start():
    sets.clear()
    for k in finishes:
        sets[k] = ([], [], [])


def tube(kind, pts, r, sides=20, wobble=0):
    verts, faces, uvs = sets[kind]
    pts = [Vector(p) for p in pts]
    rings, run = [], 0
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        s = t.orthogonal().normalized() if abs(t.y) > .9 else t.cross(Vector((0, 1, 0))).normalized()
        u = t.cross(s)
        if i:
            run += (p - pts[i - 1]).length
        base = len(verts)
        for k in range(sides):
            a = 2 * math.pi * k / sides
            rr = r * (1 + wobble * noise.noise(Vector((a * 3, run * 25, r * 90))))
            verts.append(tuple(p + (s * math.cos(a) + u * math.sin(a)) * rr))
        rings.append((base, run))
    off = rnd.random()
    for (a, ra), (b, rb) in zip(rings, rings[1:]):
        for k in range(sides):
            j = (k + 1) % sides
            faces.append((a + k, a + j, b + j, b + k))
            uvs.append([(k / sides, ra / .45 + off), ((k + 1) / sides, ra / .45 + off), ((k + 1) / sides, rb / .45 + off), (k / sides, rb / .45 + off)])
    for base, flip in ((rings[0][0], True), (rings[-1][0], False)):
        ring = [base + k for k in range(sides)]
        faces.append(tuple(reversed(ring) if flip else ring))
        uvs.append([(0, 0)] * sides)



def lerp(a, b, f):
    return tuple(p + (q - p) * f for p, q in zip(a, b))


def slack(pts, steps=28):
    # A smooth run through the hanging points, with the kinks old rubber keeps.
    out = []
    p = [Vector(v) for v in pts]
    p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    for i in range(1, len(p) - 2):
        for k in range(steps):
            t = k / steps
            v = .5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t
                      + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3)
            kink = Vector((0, noise.noise(v * 11), noise.noise(v * 13 + Vector((4, 0, 0))) * .5)) * .012
            out.append(tuple(v + kink))
    out.append(tuple(p[-2]))
    return out


def along(a, b, r, every):
    # A straight run held by saddles screwed to the wall behind it, with screwed couplers between lengths.
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = d.cross(Vector((0, 0, 1))).normalized()
    length = (b - a).length
    z = every * .4
    i = 0
    while z < length:
        c = a + d * z
        strap = [tuple(c + side * math.cos(t) * (r + .003) + Vector((0, 0, math.sin(t) * (r + .003)))) for t in [math.pi * k / 10 for k in range(11)]]
        tube('steel', [tuple(Vector(strap[0]) + side * .018 + Vector((0, 0, -r)))] + strap + [tuple(Vector(strap[-1]) - side * .018 + Vector((0, 0, -r)))], .0045, 10)
        for s in (-1, 1):
            head = c + side * s * (r + .018) + Vector((0, 0, -r))
            tube('tape', [tuple(head), tuple(head + Vector((0, 0, .007)))], .0055, 10)
        if i % 2 and z + every * .5 + .028 < length:
            m = c + d * every * .5
            tube('steel', [tuple(m - d * .028), tuple(m + d * .028)], r + .005, 20)
        z += every
        i += 1


def box(x, y, z, w, h, deep):
    # A round junction box on its back plate: body, a seam under the raised lid, two screws and three cable glands.
    r = w / 2
    back = z - deep / 2
    tube('tape', [(x, y, back - .004), (x, y, back + .006)], r + .012, 32)
    tube('steel', [(x, y, back + .006), (x, y, z + deep / 2)], r, 32)
    tube('tape', [(x, y, z + deep / 2), (x, y, z + deep / 2 + .004)], r - .006, 32)
    tube('steel', [(x, y, z + deep / 2 + .004), (x, y, z + deep / 2 + .013)], r - .002, 32)
    for s in (-1, 1):
        tube('grey', [(x + s * r * .55, y + s * r * .2, z + deep / 2 + .012), (x + s * r * .55, y + s * r * .2, z + deep / 2 + .016)], .0055, 12)
    for dx, dy in ((0, -1), (1, 0), (-1, 0)):
        tube('tape', [(x + dx * (r - .004), y + dy * (r - .004), z), (x + dx * (r + .022), y + dy * (r + .022), z)], .011, 12)


def slab(kind, x, y, z, w, h, deep, chamfer=.008):
    """A cast box standing off the wall: an eight-cornered outline pushed out from z, its front edge eased."""
    verts, faces, uvs = sets[kind]
    base = len(verts)

    def outline(inset, depth):
        a, b, c = w / 2 - inset, h / 2 - inset, chamfer
        return [(x + px, y + py, z + depth) for px, py in ((a, b - c), (a - c, b), (c - a, b), (-a, b - c), (-a, c - b), (c - a, -b), (a - c, -b), (a, c - b))]
    for ring in (outline(0, 0), outline(0, deep - .004), outline(.004, deep)):
        verts.extend(ring)
    for level in (0, 8):
        for k in range(8):
            j = (k + 1) % 8
            faces.append((base + level + k, base + level + j, base + level + 8 + j, base + level + 8 + k))
            uvs.append([(k / 3, level / 80), ((k + 1) / 3, level / 80), ((k + 1) / 3, (level + 8) / 80), (k / 3, (level + 8) / 80)])
    front = [base + 16 + k for k in range(8)]
    faces.append(tuple(front))
    uvs.append([((verts[i][0] - x) / .45, (verts[i][1] - y) / .45) for i in front])


def square_box(x, y, z, w, h, deep):
    """An oblong cast iron box: ears screwed to the wall, a gasket, a lid on four screws and a gland each way."""
    back = z - deep / 2
    for s in (-1, 1):
        slab('steel', x, y + s * (h / 2 + .012), back, .03, .03, .006, .009)
        tube('tape', [(x, y + s * (h / 2 + .016), back + .006), (x, y + s * (h / 2 + .016), back + .011)], .006, 10)
    slab('steel', x, y, back, w, h, deep)
    slab('tape', x, y, back + deep, w - .012, h - .012, .003)
    slab('steel', x, y, back + deep + .003, w - .008, h - .008, .008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = x + sx * (w / 2 - .016), y + sy * (h / 2 - .016)
            tube('tape', [(px, py, back + deep + .01), (px, py, back + deep + .0145)], .0055, 10)
    # A raised boss where the maker's name was cast.
    slab('steel', x, y, back + deep + .011, w * .46, h * .16, .0025, .006)
    for dx, dy in ((0, -1), (0, 1), (1, 0)):
        edge = (x + dx * (w / 2 - .004), y + dy * (h / 2 - .004), z)
        tube('tape', [edge, (edge[0] + dx * .026, edge[1] + dy * .026, z)], .0115, 6)


def open_box(x, y, z, r, deep):
    """A round box whose cover has lost one screw and swung down: inside, a china connector block and its joints."""
    back = z - deep / 2
    tube('tape', [(x, y, back - .004), (x, y, back + .006)], r + .012, 32)
    tube('steel', [(x, y, back + .006), (x, y, back + .012)], r, 32)
    rim = [(x + r * math.cos(a), y + r * math.sin(a), back + deep) for a in [math.tau * i / 40 for i in range(41)]]
    wall = [(x + r * math.cos(a), y + r * math.sin(a), back + .012) for a in [math.tau * i / 40 for i in range(41)]]
    for i in range(0, 40):
        tube('steel', [wall[i], rim[i]], .0065, 6)
    tube('steel', rim, .0048, 10)
    slab('white', x, y - .004, back + .012, .052, .03, .016, .004)
    for i, (dx, kind) in enumerate(((-.017, 'black'), (0, 'cream'), (.017, 'grey'))):
        tube('tape', [(x + dx, y - .004, back + .027), (x + dx, y - .004, back + .031)], .0045, 8)
        tube(kind, slack([(x + dx, y - .006, back + .026), (x + dx * 1.6, y - .03 - .004 * i, back + .036), (x + dx * .4, y - r + .006, back + .03)], 12), .0032, 8)
        tube(kind, slack([(x + dx, y + .002, back + .026), (x - dx * 1.2, y + .03, back + .03 + .004 * i), (x + dx * .3, y + r - .004, back + .022)], 12), .0032, 8)
    for dx, dy in ((0, -1), (0, 1), (1, 0)):
        tube('tape', [(x + dx * (r - .004), y + dy * (r - .004), z), (x + dx * (r + .022), y + dy * (r + .022), z)], .011, 12)
    # The cover, hanging from its remaining screw at the lower left.
    hinge = Vector((x - r * .72, y - r * .72, back + deep + .004))
    mid = hinge + Vector((-.012, -r * .93, .002))
    tube('steel', [tuple(mid + Vector((0, 0, 0))), tuple(mid + Vector((0, 0, .008)))], r + .003, 32)
    tube('tape', [tuple(mid + Vector((0, 0, .008))), tuple(mid + Vector((0, 0, .011)))], r * .5, 24)
    tube('grey', [tuple(hinge + Vector((0, 0, .004))), tuple(hinge + Vector((0, 0, .014)))], .006, 10)


def coil(kind, x, y, z, r, gauge, turns=4):
    # Spare cable looped over a nail and left to hang.
    pts = []
    for k in range(turns * 24 + 1):
        a = 2 * math.pi * k / 24
        j = .012 * noise.noise(Vector((a * .7, k * .11, x)))
        pts.append((x + math.sin(a) * (r + j) * .72, y - r * 1.15 + math.cos(a) * (r * 1.15 + j * 1.5), z + k * .00015))
    tube(kind, pts, gauge, 10)
    tube('steel', [(x, y - .004, NORTH), (x, y - .004, z + .02)], .0045, 8)


def finish(name):
    first = None
    for kind, (verts, faces, uvs) in sets.items():
        if not verts:
            continue
        o = common.mesh(name if first is None else name + '-' + kind, verts, faces, uvs, finishes[kind])
        if first is None:
            first = o
        else:
            o.parent = first


# Under the ceiling.
start()
z = NORTH + .06
a, b = (-4.9, -.2, z), (EAST - .02, -.08, z)
tube('steel', [a, lerp(a, b, .5), b], .02, 24)
along(a, b, .02, .52)
for f in (.24, .7):
    p = lerp(a, b, f)
    box(p[0], p[1], p[2] + .004, .085, .085, .044)
    tube('black', slack([(p[0], p[1] - .035, p[2] + .02), (p[0] + .03, p[1] - .12, p[2] + .03), (p[0] + .12, p[1] - .1, p[2] + .06)], 26), .005, 10)
c, d = (TURN, -.28, NORTH + .02), (EAST, -.16, NORTH + .02)
tube('black', slack([c, lerp(c, d, .25), lerp(c, d, .5), lerp(c, d, .75), d], 26), .01, 14)
for f in (.08, .22, .38, .55, .66, .83, .95):
    p = lerp(c, d, f)
    tube('steel', [(p[0], p[1] - .017, p[2]), (p[0], p[1] - .012, p[2] + .016), (p[0], p[1] + .012, p[2] + .016), (p[0], p[1] + .017, p[2])], .004, 8)
# Every run ends somewhere: at the west in one big box on the wall, where the conduit feeds them.
HUB = (-4.98, -.23, NORTH + .035)
box(HUB[0], HUB[1], HUB[2] + .006, .17, .17, .065)


def home(k):
    return (HUB[0] + .07, HUB[1] + .045 - .018 * k, NORTH + .05 + .006 * (k % 3))


tube('black', slack([c, (HUB[0] + .07, HUB[1] - .03, NORTH + .04)], 20), .01, 14)
tube('steel', [a, (HUB[0] + .06, HUB[1] + .03, NORTH + .06)], .02, 24)
for k in range(3):
    zz = NORTH + .1 + k * .05
    pts = [(EAST - .02, -.1 - k * .04, zz), (-2.3, -.32 - k * .05, zz + .12), (-2.9, -.12, zz), (-3.6, -.3 - k * .03, zz + .02), (-4.4, -.16, zz), home(k)]
    tube(('black', 'grey', 'black')[k], slack(pts, 40), (.0075, .0042, .0055)[k], 12)
# Nails with china knobs where the wires hang, a tie round the bundle and a taped joint with a loose tail.
for x, y in ((-2.9, -.12), (-4.4, -.16)):
    tube('steel', [(x, y - .01, NORTH), (x, y - .01, NORTH + .22)], .0045, 8)
    for s, rr in ((0, .017), (.009, .011), (.018, .017)):
        tube('white', [(x, y - .01, NORTH + .2 + s), (x, y - .01, NORTH + .208 + s)], rr, 20)
for i, kind in enumerate(('cream', 'grey', 'black', 'cream', 'black')):
    pts, x = [], EAST - .03
    while x > -4.5:
        pts.append((x, -.17 - .03 * i - rnd.uniform(0, .17), NORTH + .05 + rnd.uniform(0, .13)))
        x -= rnd.uniform(.38, .72)
    pts.append(home(i))
    tube(kind, slack(pts, 24), .0022 + .0007 * (i % 3), 8)
# The four that turn down the east corner end in a box of their own.
box(EAST - .1, -1.66, NORTH + .035, .13, .13, .055)
coil('black', -2.02, -.27, NORTH + .1, .085, .0048)
coil('cream', -4.02, -.25, NORTH + .09, .062, .0032, 5)
for k, kind in enumerate(('black', 'grey', 'cream', 'black')):
    x = EAST - .03 - .022 * k
    tube(kind, slack([(x - .1, -.12 - .05 * k, NORTH + .06), (x, -.34, NORTH + .035), (x + .008 * math.sin(k * 3), -.72 - .07 * k, NORTH + .03), (x - .01, -1.3, NORTH + .03), (EAST - .1 + .025 - .016 * k, -1.61, NORTH + .045)], 20), .0036 + .0008 * (k % 2), 10)
for y in (-.42, -.86):
    tube('steel', [(EAST - .11, y, NORTH + .045), (EAST - .02, y, NORTH + .045)], .004, 8)
for x, y, zz in ((-2.3, -.33, NORTH + .22), (-3.12, -.2, NORTH + .1), (-1.9, -.21, NORTH + .1)):
    for j in range(3):
        tube('tape' if j != 1 else 'cream', [(x - .03 + j * .022, y - j * .002, zz), (x - .006 + j * .022, y - j * .004, zz)], .0115 - j * .001, 14)
tube('tape', [(-3.62, -.3, NORTH + .12), (-3.54, -.296, NORTH + .12)], .013, 14)
tube('black', slack([(-3.57, -.3, NORTH + .12), (-3.6, -.42, NORTH + .1), (-3.57, -.5, NORTH + .12), (-3.62, -.53, NORTH + .11)], 26), .0045, 10)
tube('tape', [(-3.62, -.53, NORTH + .11), (-3.645, -.545, NORTH + .11)], .007, 10)
finish('landing-wiring')

# Down the walls.
start()
x, zz = WEST + .06, -3.45
tube('steel', [(x, 2.52, zz), (x, -1.35, zz)], .019, 20)
for y in (2.2, 1.55, .9, -.1, -.75):
    tube('steel', [(x - .06, y, zz - .03), (x + .012, y, zz - .022), (x + .024, y, zz), (x + .012, y, zz + .022), (x - .06, y, zz + .03)], .0045, 8)
tube('steel', [(x, .66, zz), (x, .72, zz)], .025, 20)
tube('steel', [(x - .06, .55, zz), (x + .02, .55, zz)], .085, 28)
tube('steel', [(x + .02, .55, zz), (x + .027, .55, zz)], .074, 28)
for s in (-1, 1):
    tube('tape', [(x + .026, .55, zz + s * .045), (x + .033, .55, zz + s * .045)], .007, 10)
square_box(WEST + .065, -1.4, -3.45, .1, .12, .05)
x, zz = -3.05, NORTH + .05
# Broken at the open box, where the conduit screws into its top and bottom.
tube('steel', [(x, 2.52, zz), (x, 2.098, zz)], .024, 24)
tube('steel', [(x, 2.002, zz), (x, .2, zz)], .024, 24)
along((x, .25, zz), (x, 2.4, zz), .024, .6)
open_box(x, 2.05, zz + .012, .055, .055)
# The landing light switch at hand height on the same conduit: a round bakelite tumbler on a varnished wooden block,
# its cover screwed down and the brass toggle left up.
face = zz + .03
slab('wood', x, 1.318, face - .018, .112, .15, .022, .012)
# Turned bakelite: a skirt, a knurled locking ring and a domed cap.
tube('black', [(x, 1.32, face + .004), (x, 1.32, face + .016)], .047, 40)
for k in range(36):
    t = math.tau * k / 36
    p = (x + .0425 * math.cos(t), 1.32 + .0425 * math.sin(t))
    tube('black', [(*p, face + .015), (*p, face + .027)], .0031, 6)
tube('black', [(x, 1.32, face + .016), (x, 1.32, face + .028)], .041, 36)
for r, near, far in ((.035, .028, .034), (.029, .034, .039), (.02, .039, .0425)):
    tube('black', [(x, 1.32, face + near), (x, 1.32, face + far)], r, 36)
# The brass dolly: a hex collar, a tapered stem and its knob, up.
tube('brass', [(x, 1.32, face + .042), (x, 1.32, face + .048)], .011, 6)
tube('brass', [(x, 1.322, face + .047), (x, 1.338, face + .066)], .0042, 12)
tube('brass', [(x, 1.337, face + .065), (x, 1.342, face + .071)], .0068, 14)
# Four brass screws in the block's corners, their slots turned every way.
for dx, dy, turn in ((-.042, .06, .4), (.042, .06, 2.1), (-.042, -.06, 1.3), (.042, -.06, .1)):
    tube('brass', [(x + dx, 1.318 + dy, face + .004), (x + dx, 1.318 + dy, face + .008)], .0062, 14)
    c, sn = .0052 * math.cos(turn), .0052 * math.sin(turn)
    tube('black', [(x + dx - c, 1.318 + dy - sn, face + .0083), (x + dx + c, 1.318 + dy + sn, face + .0083)], .0011, 4)
# The conduit screws into the block through a gland above and below.
for y in (1.403, 1.233):
    tube('steel', [(x, y - .011, zz), (x, y + .011, zz)], .032, 20)
    tube('steel', [(x, y - .005, zz), (x, y + .005, zz)], .0365, 6)
# The spur to the next box, sagging from two nails.
# The spur leaves the conduit through a clamped tee with its own gland.
tube('steel', [(x, 1.474, zz), (x, 1.526, zz)], .029, 20)
tube('tape', [(x + .014, 1.497, zz + .022), (x + .036, 1.503, zz + .032)], .0105, 8)
pts = [(x + .03, 1.5, zz + .03), (-2.75, 1.82, NORTH + .06), (-2.45, 2.02, NORTH + .05), (-2.2, 2.3, NORTH + .045)]
tube('black', slack(pts, 26), .005, 12)
for p in pts[1:]:
    tube('steel', [(p[0], p[1], NORTH), (p[0], p[1], p[2] + .008)], .004, 8)
square_box(-2.2, 2.33, NORTH + .025, .08, .07, .04)
square_box(x, .2, zz, .085, .095, .045)
finish('landing-conduit')
common.export('landing-wiring')
