# The brothel's small fittings on 2/F: the wall shrine with its figure of Guan Yu, the pedestal fan and the clock.
# The figure is a Hunyuan shape draft coloured from its own picture (draft_colour.py); the drafts are kept out of the
# repository, so point B1_DRAFTS at the folder that holds them.
# Run: python tools-project/blender/b1/brothel-small-maps.py
#      blender -b --factory-startup --python tools-project/blender/b1/brothel-small.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(__file__))
import common, draft_colour
import bpy
from mathutils import Matrix, Vector

common.reset()
MAPS = 'tools-project/blender/b1/maps/'
DRAFTS = os.environ.get('B1_DRAFTS', os.path.join(common.ROOT, '.local', 'drafts'))
rand = random.Random(27)
made = {}


def mat(name, color='#808080', rough=.6, metal=0.0, image=None):
    if name not in made:
        made[name] = common.material('br-' + name, color, rough, metal, MAPS + image + '.png' if image else None)
    return made[name]


def mesh(verts, faces, finish, uvs=None, smooth=True):
    o = common.mesh('piece', verts, faces, uvs or [[(verts[v][0] + verts[v][2], verts[v][1]) for v in f] for f in faces], finish, smooth)
    return o


def box(centre, size, finish, bevel=.004, turn=None):
    x, y, z = centre
    w, h, d = (s / 2 for s in size)
    v = [(x + i * w, y + j * h, z + k * d) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh(v, f, finish, smooth=False)
    if bevel:
        m = o.modifiers.new('round', 'BEVEL')
        m.width, m.segments = bevel, 2
    return o


def lathe(centre, profile, finish, sides=32, axis='y'):
    """profile is (radius, along) pairs; axis 'y' stands up, 'z' points out of the wall."""
    cx, cy, cz = centre
    verts, faces = [], []
    for r, t in profile:
        for i in range(sides):
            a = math.tau * i / sides
            if axis == 'y':
                verts.append((cx + r * math.cos(a), cy + t, cz + r * math.sin(a)))
            else:
                verts.append((cx + r * math.cos(a), cy - r * math.sin(a), cz + t))
    for k in range(len(profile) - 1):
        for i in range(sides):
            a, b = k * sides + i, k * sides + (i + 1) % sides
            faces.append((a, a + sides, b + sides, b))
    return mesh(verts, faces, finish)


def tube(points, radius, finish, sides=6, closed=False):
    pts = [Vector(p) for p in points]
    verts, faces = [], []
    n = len(pts)
    side = None
    for i, p in enumerate(pts):
        a, b = pts[(i - 1) % n if closed else max(i - 1, 0)], pts[(i + 1) % n if closed else min(i + 1, n - 1)]
        t = (b - a).normalized()
        side = t.orthogonal().normalized() if side is None else (side - t * side.dot(t)).normalized()
        other = t.cross(side)
        for k in range(sides):
            q = math.tau * k / sides
            verts.append(tuple(p + (side * math.cos(q) + other * math.sin(q)) * radius))
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for k in range(sides):
            l = (k + 1) % sides
            faces.append((i * sides + k, i * sides + l, j * sides + l, j * sides + k))
    if not closed:
        faces.append(tuple(range(sides))[::-1])
        faces.append(tuple((n - 1) * sides + k for k in range(sides)))
    return mesh(verts, faces, finish)


def ring(centre, radius, gauge, finish, n=56):
    x, y, z = centre
    tube([(x + radius * math.cos(math.tau * i / n), y + radius * math.sin(math.tau * i / n), z) for i in range(n)], gauge, finish, 6, True)


def part(name, build, turn=0):
    before = set(bpy.context.scene.collection.objects)
    build()
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    for o in bpy.context.scene.collection.objects:
        if o not in before and o != root:
            o.parent = root
            # The fan is turned off the wall behind it, to blow across the bed.
            if turn:
                o.data.transform(Matrix.Rotation(math.radians(turn), 4, 'Z'))


def kept(file, name):
    """One named mesh brought back from a built parts file."""
    before, old = set(bpy.data.objects), set(bpy.data.materials)
    bpy.ops.import_scene.gltf(filepath=os.path.join(common.OUT, file + '.glb'))
    for o in set(bpy.data.objects) - before:
        if o.name.split('.')[0] == name:
            found = o
        else:
            bpy.data.objects.remove(o)
    found.parent = None
    found.matrix_world.identity()
    found.name = name
    # Its own material stays; the rest would take the names that the parts built here need.
    for m in set(bpy.data.materials) - old - set(found.data.materials):
        bpy.data.materials.remove(m)


def shrine():
    wood, dark, brass = mat('rosewood', '#5a2e1c', .42), mat('shadow-wood', '#331a10', .5), mat('brass', '#b08a44', .35, .7)
    china, red = mat('china', '#d8d2c0', .22), mat('red-paint', '#8e2318', .4)
    # The shelf on two shaped brackets, with a lip along the front, and the board behind the red paper.
    box((0, 1.5, .1), (.52, .024, .19), wood)
    box((0, 1.49, .197), (.53, .03, .012), dark)
    for x in (-.2, .2):
        tube([(x, 1.49, .17), (x, 1.455, .12), (x, 1.445, .08), (x, 1.41, .03), (x, 1.37, .012)], .012, dark, 8)
        box((x, 1.42, .007), (.04, .16, .012), dark)
        box((x, 1.482, .09), (.03, .014, .17), dark)
    box((0, 1.712, .008), (.3, .4, .012), dark)
    # A gilt fillet along the lip, a bead under it, and a scalloped apron cut between the brackets.
    tube([(-.262, 1.497, .205), (.262, 1.497, .205)], .0022, brass, 8)
    tube([(-.262, 1.479, .2), (.262, 1.479, .2)], .0045, wood, 8)
    edge = [(-.182 + i * .364 / 48, 1.45 - .022 * abs(math.sin(math.pi * i / 16)) - .014 * math.exp(-((i - 24) / 5) ** 2)) for i in range(49)]
    mesh([(x, y, .184) for x, y in edge] + [(x, 1.477, .184) for x, y in edge], [(i, i + 1, i + 50, i + 49) for i in range(48)], wood)
    tube([(x, y, .185) for x, y in edge], .0032, wood, 6)
    tube([(x, y + .009, .1855) for x, y in edge], .0012, brass, 4)
    ring((0, 1.462, .186), .0085, .0018, brass, 20)
    # Mouldings round the backing board, turned finials at its corners and a carved crest.
    frame = [(-.147, 1.53, .016), (-.147, 1.91, .016), (.147, 1.91, .016), (.147, 1.53, .016)]
    for a, b in zip(frame, frame[1:]):
        tube([a, b], .0065, wood, 8)
        tube([(a[0] * .92, min(1.9, max(1.53, a[1])), .0172), (b[0] * .92, min(1.9, max(1.53, b[1])), .0172)], .0016, brass, 5)
    for x in (-.147, .147):
        lathe((x, 1.91, .016), [(.008, -.004), (.011, .004), (.005, .012), (.0085, .022), (.0001, .032)], brass, 14)
    crest = [(-.11 + i * .22 / 40, 1.917 + .03 * math.sin(math.pi * i / 40) ** 2 + .009 * abs(math.sin(math.pi * i / 8))) for i in range(41)]
    mesh([(x, 1.912, .014) for x, y in crest] + [(x, y, .014) for x, y in crest], [(i, i + 1, i + 42, i + 41) for i in range(40)], wood)
    tube([(x, y, .015) for x, y in crest], .003, brass, 6)
    lathe((0, 1.931, .015), [(.0001, .009), (.007, .006), (.011, 0)], red, 16, 'z')
    w, low, high = .13, 1.53, 1.9
    mesh([(-w, low, .0155), (w, low, .0155), (w, high, .0155), (-w, high, .0155)], [(0, 1, 2, 3)], mat('shrine-red-paper', '#ffffff', .85, 0, 'small-shrine-paper'),
         [[(0, 0), (1, 0), (1, 1), (0, 1)]], False)
    for x, y in ((-w + .008, low + .008), (w - .008, low + .008), (-w + .008, high - .008), (w - .008, high - .008)):
        lathe((x, y, .015), [(.0001, .006), (.004, .005), (.005, 0)], brass, 8, 'z')
    # The figure on a low stepped stand.
    box((0, 1.519, .08), (.2, .016, .12), dark)
    draft = os.path.join(DRAFTS, 'b1-2f-brothel-shrine', 'mesh.glb')
    if not os.path.exists(draft):
        # Drafts are not committed: keep the coloured figure already in the built file.
        kept('brothel-small', 'guanyu')
    else:
        figure = draft_colour.load(draft, 30000)
        # The same places picked on the draft seen from the front and on the picture it was made from.
        marks = [((.003, .992), (461, 30)), ((.01, .788), (505, 228)), ((-.13, .60), (390, 420)), ((.21, .335), (712, 640)),
                 ((-.21, .315), (405, 722)), ((-.17, .045), (442, 975)), ((.027, .42), (553, 588)), ((-.088, .91), (364, 112)),
                 ((.008, .70), (489, 298))]
        camera = draft_colour.fit_view(figure, marks)
        draft_colour.project(figure, camera, (1024, 1024), mat('figure-glaze', '#ffffff', .2, 0, 'small-guanyu'), (335, 560))
        for v in figure.data.vertices:
            v.co = (v.co.x * .235, v.co.y * .235 - .078, v.co.z * .235 + 1.527)
        figure.name = 'guanyu'
    # Incense: a three legged brass pot full of ash, sticks of different lengths burnt to different heights.
    z = .172
    ring_at = 1.5455
    tube([(.0325 * math.cos(math.tau * i / 24), ring_at, z + .0325 * math.sin(math.tau * i / 24)) for i in range(24)], .0022, brass, 6, True)
    for i in range(16):
        a = math.tau * i / 16
        lathe((.0322 * math.cos(a), 1.537, z + .0322 * math.sin(a)), [(.0001, -.003), (.0026, 0), (.0001, .003)], brass, 6)
    lathe((0, 1.512, z), [(.012, .006), (.028, .012), (.033, .028), (.028, .042), (.031, .05), (.025, .05), (.022, .042), (.0001, .042)], brass)
    for a in (0, 2.1, 4.2):
        tube([(.02 * math.sin(a), 1.526, z + .02 * math.cos(a)), (.026 * math.sin(a), 1.512, z + .026 * math.cos(a))], .004, brass)
    stick, ash, glow = mat('incense-paint', '#8a3a28', .9), mat('ash-paint', '#8f8a80', 1), mat('glow', '#ff6a30', .4)
    ember = mat('ember-paint', '#e0561c', .6)
    lathe((0, 1.554, z), [(.0235, 0), (.012, .004), (.0001, .005)], ash, 20)
    for x, dz, tall, lean in ((-.009, 0, .075, -.22), (.001, .006, .095, .02), (.01, -.003, .065, .24), (-.002, -.008, .045, -.06), (.006, .008, .055, .12)):
        top = (x + lean * tall, 1.555 + tall, z + dz)
        tube([(x, 1.55, z + dz), top], .0013, stick, 5)
        tube([top, (top[0] + lean * .014, top[1] + .014, top[2])], .0016, ash, 5)
        lathe((top[0], top[1] - .001, top[2]), [(.0001, -.002), (.0021, 0), (.0001, .002)], ember, 8)
    # Grey ash sifted round the pot: a fine dust, thickest under the sticks, and two dropped curls of it.
    dust = mat('dust-paint', '#8d877c', 1)
    for i in range(520):
        a, far = rand.uniform(0, math.tau), .028 + abs(rand.gauss(0, .024))
        x, zz, r = far * math.cos(a), min(.19, z + far * math.sin(a) * .45), rand.uniform(.0005, .0016)
        lathe((x, 1.5121 + rand.random() * .0002, zz), [(r, 0), (.0001, .0004)], dust, 5)
    for x, zz, dx, dz in ((.052, .182, .022, .004), (-.046, .158, .004, -.018)):
        tube([(x, 1.5132, zz), (x + dx * .5, 1.5132, zz + dz * .5 + .004), (x + dx, 1.5132, zz + dz)], .0014, ash, 5)
    # A pair of electric candles: brass holder, red stem, flame shaped bulb, and the flex tacked down the wall.
    for x in (-.205, .205):
        lathe((x, 1.512, .07), [(.034, 0), (.03, .008), (.01, .014), (.008, .03), (.016, .036), (.0001, .036)], brass)
        lathe((x, 1.548, .07), [(.011, 0), (.011, .11), (.0135, .114), (.009, .122), (.0001, .122)], red, 20)
        flame = [(.0138 * math.sin(math.pi * (.16 + .84 * i / 16)) ** .9 * (1 - .35 * i / 16) + .0001, .056 * i / 16) for i in range(17)]
        lit = lathe((x, 1.67, .07), flame, glow, 24)
        # Hottest round the filament, cooling to a deep orange at the tip and the foot of the glass.
        colour = lit.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, v in enumerate(lit.data.vertices):
            h = (v.co.z - 1.67) / .056
            k = min(1, abs(h - .3) / .55) ** 1.4
            colour.data[i].color = (1 - .12 * k, .92 - .7 * k, .72 - .66 * k, 1)
        # Old wax runs down the stems and pools in the holders, and the filament shows in the bulb.
        wax = mat('wax-paint', '#b5473a', .3)
        for a, long in ((1.2, .06), (2.3, .032), (.5, .045), (1.9, .02)):
            dx, dz = .0115 * math.cos(a), .0115 * math.sin(a)
            tube([(x + dx, 1.657, .07 + dz), (x + dx, 1.657 - long * .6, .07 + dz), (x + dx, 1.657 - long, .07 + dz)], .0022, wax, 6)
            lathe((x + dx, 1.657 - long, .07 + dz), [(.0001, -.004), (.0032, -.001), (.0022, .003), (.0001, .005)], wax, 8)
        lathe((x, 1.5125, .07), [(.022, 0), (.017, .003), (.0001, .004)], wax, 14)
        lathe((x, 1.66, .07), [(.008, 0), (.009, .008), (.007, .012)], brass, 16)
        tube([(x, 1.52, .045), (x * 1.08, 1.515, .012), (x * 1.16, 1.46, .006), (x * 1.13, 1.2, .006)], .0028, mat('cord-rubber', '#1c1a18', .7))
    # Three cups of wine in front, and three oranges on a saucer beside them.
    for x in (-.135, -.1, -.065):
        lathe((x, 1.512, .165), [(.009, 0), (.011, .004), (.016, .026), (.0145, .027), (.01, .006), (.0001, .006)], china, 24)
        lathe((x, 1.53, .165), [(.0128, 0), (.0001, .0005)], mat('wine-paint', '#7a5a22', .08), 24)
    lathe((.125, 1.512, .14), [(.03, 0), (.058, .008), (.062, .012), (.056, .012), (.03, .006), (.0001, .006)], china)
    peel, stalk = mat('orange-skin', '#ffffff', .45, 0, 'small-orange'), mat('leaf-paint', '#3c5a24', .6)
    for x, y, zz, r in ((.1, 1.546, .128, .029), (.152, 1.545, .143, .027), (.124, 1.589, .136, .026)):
        skin = [(r * math.sin(math.pi * max(.001, i / 18)), -r * .92 * math.cos(math.pi * i / 18)) for i in range(18)]
        ball = lathe((x, y, zz), skin + [(r * .1, r * .84), (.0001, r * .8)], peel, 36)
        for loop in ball.data.uv_layers.active.data:
            loop.uv = (loop.uv[0] * 11, loop.uv[1] * 11)
        tube([(x, y + r * .8, zz), (x + .004, y + r * 1.08, zz)], .0028, stalk)


def fan():
    enamel, cream = mat('fan-paint', '#6f8f7a', .34), mat('blade-gloss', '#5f98a6', .16)
    wire, black = mat('steel-chrome', '#b3b5ad', .28, .9), mat('cord-rubber', '#1c1a18', .7)
    # A weighted round foot with its speed keys, the two part pole and its clamp.
    lathe((0, 0, 0), [(.19, 0), (.205, .008), (.2, .022), (.15, .04), (.06, .052), (.03, .075), (.022, .1)], enamel, 48)
    for i, x in enumerate((-.054, -.018, .018, .054)):
        box((x, .052, .132), (.031, .026, .042), mat('key-paint', '#8e2318' if i == 0 else '#d8d2c0', .3), .004)
    lathe((0, .1, 0), [(.019, 0), (.019, .48), (.026, .485), (.026, .535), (.019, .54), (.0145, .545), (.0145, 1.0)], wire, 24)
    lathe((0, .585, 0), [(.026, 0), (.03, .008), (.03, .03), (.026, .038)], black, 24)
    tube([(.03, .604, 0), (.062, .604, 0)], .005, black)
    head = (0, 1.3, 0)
    # Gearbox, motor with its cooling slots, and the oscillating knob.
    # The neck: a socket on the pole, the tilt joint with its wing nut, and the gearbox under the motor.
    lathe((0, 1.08, 0), [(.0165, 0), (.028, .006), (.028, .045), (.019, .058)], enamel, 24)
    tube([(0, 1.125, 0), (0, 1.15, -.025), (0, 1.175, -.065), (0, 1.2, -.082)], .021, enamel, 16)
    for x in (-.026, .026):
        box((x, 1.19, -.08), (.012, .05, .04), enamel, .006)
    tube([(-.042, 1.19, -.08), (.046, 1.19, -.08)], .007, wire, 10)
    box((.052, 1.19, -.08), (.012, .034, .012), black, .003)
    box((0, 1.212, -.1), (.064, .05, .09), enamel, .014)
    lathe(head, [(.0001, -.248), (.05, -.242), (.076, -.214), (.084, -.13), (.081, -.06), (.058, -.026), (.02, -.012)], enamel, 48, 'z')
    lathe(head, [(.0845, -.152), (.087, -.148), (.0855, -.14)], mat('steel-chrome', '#b3b5ad', .28, .9), 48, 'z')
    tube([(0, 1.375, -.17), (0, 1.41, -.17)], .007, wire, 10)
    lathe((0, 1.405, -.17), [(.0001, 0), (.018, .004), (.016, .02), (.0001, .024)], black, 20)
    for i in range(14):
        a = math.tau * i / 14
        tube([(.0815 * math.cos(a), 1.3 + .0815 * math.sin(a), -.205), (.0848 * math.cos(a), 1.3 + .0848 * math.sin(a), -.162)], .003, black, 5)
    lathe((0, 1.3, 0), [(.009, -.284), (.012, -.28), (.012, -.258), (.006, -.248)], black, 16, 'z')
    # Three twisted blades on a hub.
    for i in range(3):
        base = math.tau * i / 3 + .5
        verts, faces = [], []
        nu, nv = 24, 22
        for j in range(nv + 1):
            # A broad paddle: narrow where it leaves the hub, fullest past the middle, the tip struck round.
            t = j / nv
            r = .03 + .14 * t
            chord = .48 + .98 * math.sin(math.pi * .5 * min(1, t / .68))
            if t > .68:
                chord *= max(.04, 1 - ((t - .68) / .32) ** 2) ** .5
            for k in range(nu + 1):
                s = k / nu - .5
                a = base + s * chord + .22 * j / nv
                verts.append((r * math.cos(a), 1.3 + r * math.sin(a), .04 + s * (.11 - .045 * j / nv) + .028 * (j / nv) ** 2))
        for j in range(nv):
            for k in range(nu):
                a = j * (nu + 1) + k
                faces.append((a, a + 1, a + nu + 2, a + nu + 1))
        o = mesh(verts, faces, cream)
        m = o.modifiers.new('thick', 'SOLIDIFY')
        m.thickness, m.offset = .0022, 0
    lathe(head, [(.0001, .065), (.022, .06), (.034, .045), (.036, .005), (.018, -.012)], enamel, 32, 'z')
    # The guard: two cages of bent wire meeting at a band.
    for z, r in ((-.02, .11), (.0, .2), (.06, .212), (.095, .19), (.122, .12)):
        ring((0, 1.3, z), r, .0032, wire)
    # The deep rim band that joins the two cages, its spring clips, and the maker's badge ring.
    lathe(head, [(.21, .045), (.219, .049), (.219, .071), (.21, .075), (.207, .06), (.21, .045)], enamel, 72, 'z')
    for i in range(4):
        a = math.tau * (i + .5) / 4
        box((.219 * math.cos(a), 1.3 + .219 * math.sin(a), .06), (.018, .018, .046), wire, .004)
    for i in range(36):
        a = math.tau * i / 36
        c, s = math.cos(a), math.sin(a)
        for line in (((.035, .128), (.12, .122), (.19, .095), (.212, .06)), ((.212, .06), (.2, .0), (.11, -.022), (.05, -.022))):
            tube([(r * c, 1.3 + r * s, z) for r, z in line], .0015, wire, 4)
    lathe(head, [(.0001, .136), (.044, .133), (.054, .124), (.05, .12)], enamel, 32, 'z')
    lathe(head, [(.0001, .138), (.026, .137), (.028, .135)], mat('badge-red-paint', '#8e2318', .3), 24, 'z')
    # The badge: chrome rims round the enamel, a struck gilt star and its boss, held by three screws.
    for z, r, g in ((.1385, .028, .0024), (.135, .047, .0022)):
        ring((0, 1.3, z), r, g, wire)
    gilt = mat('brass', '#b08a44', .35, .7)
    for i in range(5):
        a = math.tau * i / 5 + math.pi / 2
        tube([(0, 1.3, .1405), (.02 * math.cos(a), 1.3 + .02 * math.sin(a), .1395)], .0022, gilt, 6)
    lathe(head, [(.0001, .146), (.006, .144), (.0075, .139)], gilt, 20, 'z')
    for i in range(3):
        a = math.tau * i / 3 + .3
        lathe((.038 * math.cos(a), 1.3 + .038 * math.sin(a), 0), [(.0001, .1405), (.0034, .1385), (.0042, .134)], wire, 10, 'z')
    # The flex, curling across the floor to a two pin plug.
    path = [(0, .025, -.19), (.03, .006, -.245), (.11, .006, -.245), (.19, .006, -.19), (.2, .006, -.1), (.165, .006, -.03), (.19, .006, .045), (.27, .006, .05), (.33, .006, -.02), (.34, .006, -.1)]
    pts = [Vector(path[0])] + [Vector(p) for p in path] + [Vector(path[-1])]
    smooth = []
    for a, b, c, d in zip(pts, pts[1:], pts[2:], pts[3:]):
        for i in range(6):
            s = i / 6
            smooth.append(tuple(.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - a - 3 * c + d) * s ** 3)))
    tube(smooth + [path[-1]], .0045, black, 8)
    box((.34, .016, -.128), (.036, .028, .055), mat('plug-paint', '#d8d0bc', .35), .007)
    for x in (.332, .348):
        box((x, .016, -.166), (.005, .008, .024), mat('brass', '#b08a44', .35, .7), .001)


def clock():
    case, brass = mat('clockcase-paint', '#7a2a1e', .3), mat('brass', '#b08a44', .35, .7)
    y = 2.0
    lathe((0, y, 0), [(.175, 0), (.182, .012), (.178, .032), (.165, .046), (.15, .05), (.147, .04), (.145, .026)], case, 64, 'z')
    ring((0, y, .042), .1465, .0035, brass, 72)
    n = 64
    verts = [(0, y, .027)] + [(.146 * math.cos(math.tau * i / n), y + .146 * math.sin(math.tau * i / n), .027) for i in range(n)]
    faces = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    mesh(verts, faces, mat('clock-face-paper', '#ffffff', .4, 0, 'small-clock-face'),
         [[((verts[v][0]) / .292 + .5, (verts[v][1] - y) / .292 + .5) for v in f] for f in faces], False)
    lathe((0, y, 0), [(.006, .028), (.007, .036), (.003, .04), (.0001, .041)], brass, 16, 'z')
    glass = common.water('br-clockglass')
    glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .055
    # The domed cover glass, a chromed bezel holding it, and the hanging eye pressed out of the back.
    lathe((0, y, 0), [(.148, .046), (.13, .052), (.1, .057), (.06, .06), (.0001, .062)], glass, 64, 'z')
    # Two curved streaks of lamp light lying on the glass.
    shine = common.water('br-clockshine')
    shine.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1)
    shine.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .3
    for r0, wide, from_, to in ((.118, .016, 1.75, 2.85), (.103, .005, 1.95, 2.6), (.122, .007, 5.2, 5.75)):
        verts, faces = [], []
        for i in range(21):
            s = i / 20
            q = from_ + (to - from_) * s
            for r in (r0 - wide / 2 * math.sin(math.pi * s) - .0004, r0 + wide / 2 * math.sin(math.pi * s) + .0004):
                verts.append((r * math.cos(q), y + r * math.sin(q), .046 + .018 * (1 - (r / .148) ** 2) + .001))
        for i in range(20):
            faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        mesh(verts, faces, shine)
    ring((0, y, .047), .149, .0048, mat('steel-chrome', '#b3b5ad', .28, .9), 72)
    box((0, y + .183, .006), (.036, .03, .01), case, .006)
    tube([(-.008, y + .185, .012), (0, y + .2, .008), (.008, y + .185, .012)], .002, brass)
    tube([(0, y + .2, 0), (0, y + .2, .016)], .0028, mat('iron-nail', '#3a342c', .5, .6))


part('br-shrine', shrine)
part('br-fan', fan, -150)
part('br-clock', clock)
common.export('brothel-small', textured=True)
