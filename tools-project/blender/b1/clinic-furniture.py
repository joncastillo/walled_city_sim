# The clinic's furniture and fittings: stool, doctor's desk and the things on it, swivel chair, washstand, wall clock,
# ceiling fan and the inner joinery of the two windows. No photo evidences them, so all are inferred. Each is built about
# the origin of its furnishing item (x right, y up, z out from the wall).
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/clinic-furniture.py [-- part ...]
import os, sys, math, random, importlib
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

s = importlib.import_module('clinic-small')
box, card, lathe, rod, solid = s.box, s.card, s.lathe, s.rod, s.solid
TAU = math.tau
M = 'tools-project/blender/b1/maps/'


def mats():
    m = s.mats()
    for key, image, rough in (('rosewood', 'room-rosewood', .28), ('paint', 'room-paint', .55), ('face', 'room-clock', .35), ('pages', 'room-pages', .85),
                              ('tin', 'small-enamel', .14), ('cloth', 'small-cotton', .93), ('handtowel', 'small-hand-towel', 1.0)):
        m[key] = common.material('room-' + key, roughness=rough, image=M + image + '.png')
    grime = common.material('room-grime', '#6d6654', roughness=.9)
    grime.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .22
    grime.blend_method = 'BLEND'
    m['grime'] = grime
    return m


def turned(a, b, radii, mat, sides=24):
    """A turned leg or spindle from a to b, in one piece so the grain runs unbroken: radii at equal steps along it."""
    Vector = common.Vector
    p, q = Vector(a), Vector(b)
    axis = (q - p).normalized()
    side = axis.orthogonal().normalized()
    other = axis.cross(side)
    n = len(radii) - 1
    verts = [tuple(p.lerp(q, j / n) + (side * math.cos(k * TAU / sides) + other * math.sin(k * TAU / sides)) * radii[j]) for j in range(n + 1) for k in range(sides + 1)]
    faces = [(j * (sides + 1) + k, j * (sides + 1) + k + 1, (j + 1) * (sides + 1) + k + 1, (j + 1) * (sides + 1) + k) for j in range(n) for k in range(sides)]
    long = (q - p).length
    uvs = [[(j_ // (sides + 1) / n * long * 1.4, (j_ % (sides + 1)) / sides * .25) for j_ in f] for f in faces]
    # Both ends are closed, so no leg shows as an open tube.
    for j, order in ((0, range(sides - 1, -1, -1)), (n, range(sides))):
        faces.append(tuple(j * (sides + 1) + k for k in order))
        uvs.append([(math.cos(k * TAU / sides) * radii[j], math.sin(k * TAU / sides) * radii[j]) for k in order])
    solid('turned', verts, faces, mat, uvs)


def stool(m):
    for x in (-1, 1):
        for z in (-1, 1):
            turned((x * .135, 0, z * .135), (x * .11, .43, z * .11), (.017, .02, .016, .019, .021, .016, .02), m['rosewood'])
    for y, r in ((.13, .132), (.3, .12)):
        for a, b in (((-r, -r), (r, -r)), ((r, -r), (r, r)), ((r, r), (-r, r)), ((-r, r), (-r, -r))):
            if y < .2 or a[0] == b[0]:
                box(((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), (abs(b[0] - a[0]) or .016, .026, abs(b[1] - a[1]) or .016), m['rosewood'], .004)
    for z in (-.11, .11):
        box((0, .4, z), (.22, .045, .018), m['rosewood'], .003)
    for x in (-.11, .11):
        box((x, .4, 0), (.018, .045, .22), m['rosewood'], .003)
    lathe(0, .43, 0, [(.001, 0), (.158, 0), (.168, .012), (.165, .03), (.15, .038), (.001, .034)], m['rosewood'], 36)
    n = 40
    verts = [(.158 * math.cos(k * TAU / n), .4688, .158 * math.sin(k * TAU / n)) for k in range(n)]
    common.mesh('seat', verts, [tuple(range(n))[::-1]], [[(.5 + verts[k][0] * 1.6, .5 + verts[k][2] * 1.6) for k in range(n)][::-1]], m['rosewood'], False)


def consultdesk(m):
    box((0, .757, 0), (1.05, .036, .56), m['rosewood'], .008)
    box((0, .778, 0), (.99, .005, .5), m['glass'], .001)
    for z in (-.25, .25):
        rod((-.495, .778, z), (.495, .778, z), .0028, m['green'], 6)
    for x in (-.495, .495):
        rod((x, .778, -.25), (x, .778, .25), .0028, m['green'], 6)
    # Papers and a card slipped under the glass.
    for x, z, w, d, a, mat in ((-.14, -.1, .15, .1, .12, 'pages'), (.14, .13, .09, .06, -.2, 'calendar'), (-.4, .15, .1, .12, .05, 'certificate')):
        box((x, .7758, z), (w, .0004, d), m[mat], 0, a)
    for x in (-.49, .49):
        for z in (-.245, .245):
            turned((x, 0, z), (x, .14, z), (.019, .028), m['rosewood'])
            box((x, .44, z), (.052, .6, .052), m['rosewood'], .008)
    for z in (-.245, .245):
        box((-.17, .7, z), (.62, .07, .02), m['rosewood'], .004)
    box((-.49, .7, 0), (.02, .07, .46), m['rosewood'], .004)
    box((0, .16, -.245), (.95, .035, .022), m['rosewood'], .004)
    box((0, .46, -.256), (.93, .42, .008), m['rosewood'], .002)
    # The drawer pedestal, each drawer raised from its rail, with a drop handle and a lock.
    box((.32, .52, 0), (.31, .43, .5), m['rosewood'], .006)
    for i in range(3):
        y = .665 - i * .14
        box((.32, y, .251), (.29, .134, .006), m['black'], .001)
        # The middle drawer was left pulled out.
        out = .115 if i == 1 else 0
        if out:
            for dx in (-.128, .128):
                box((.32 + dx, y - .008, .25 + out / 2), (.012, .085, out), m['wood'], .002)
            box((.32, y - .048, .25 + out / 2), (.25, .006, out), m['wood'], .001)
            random.seed(52)
            for k in range(7):
                box((.29 + random.uniform(-.02, .02), y - .042 + k * .0022, .25 + out * .5), (.15, .0012, out * .75), m[('pages', 'mount', 'linen')[k % 3]], 0, random.uniform(-.12, .12))
            lathe(.405, y - .045, .25 + out * .55, [(.001, 0), (.028, 0), (.028, .022), (.024, .027), (.001, .027)], m['red'], 24)
            for k in range(3):
                rod((.215 + k * .013, y - .037, .262), (.222 + k * .016, y - .037, .25 + out - .02), .0045, m[('brass', 'black', 'silver')[k]], 8)
        box((.32, y, .256 + out), (.272, .12, .012), m['rosewood'], .006)
        box((.32, y, .261 + out), (.23, .08, .003), m['rosewood'], .002)
        for dx in (-.035, .035):
            rod((.32 + dx, y, .262 + out), (.32 + dx, y, .272 + out), .006, m['brass'], 10)
        rod((.285, y - .006, .274 + out), (.355, y - .006, .274 + out), .0035, m['brass'], 8)
        rod((.32, y + .032, .262 + out), (.32, y + .032, .266 + out), .006, m['brass'], 10)
        if i == 0:
            # A key left in the top lock, its paper tag on a loop of string.
            rod((.32, y + .032, .266), (.32, y + .032, .282), .0035, m['brass'], 8)
            rod((.32, y + .045, .282), (.32, y + .02, .282), .006, m['brass'], 10)
            rod((.32, y + .02, .282), (.345, y - .03, .283), .0012, m['cord'], 5)
            box((.352, y - .048, .283), (.026, .038, .002), m['mount'], 0)
    # A woven basket of spoiled paper stands in the knee space.
    bx, bz = -.33, .1
    for k in range(26):
        a = k * TAU / 26
        for turn in (.45, -.45):
            rod((bx + .09 * math.cos(a), .012, bz + .09 * math.sin(a)), (bx + .12 * math.cos(a + turn), .27, bz + .12 * math.sin(a + turn)), .0036, m['cork'], 5)
    for h, r in ((.012, .09), (.14, .106), (.27, .12)):
        for k in range(28):
            a, b = k * TAU / 28, (k + 1) * TAU / 28
            rod((bx + r * math.cos(a), h, bz + r * math.sin(a)), (bx + r * math.cos(b), h, bz + r * math.sin(b)), .007 if h != .14 else .004, m['biscuit'], 6)
    lathe(bx, .006, bz, [(.001, 0), (.09, 0)], m['wood'], 28)
    random.seed(19)
    for k in range(11):
        c = (bx + random.uniform(-.05, .05), .13 + k * .011, bz + random.uniform(-.05, .05))
        pts = [tuple(c[n] + random.uniform(-.038, .038) for n in range(3)) for _ in range(6)]
        solid('crumpled', pts, [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 5), (3, 2, 5), (0, 3, 5), (0, 5, 4), (0, 4, 1)], m['mount' if k % 3 else 'pages'], smooth=False)
    box((-.17, .66, .24), (.6, .08, .014), m['rosewood'], .004)
    rod((-.2, .66, .248), (-.2, .66, .262), .012, m['brass'], 12)


def desk_things(m):
    top = .783
    # Pulse cushion: a sagging, piped cotton pillow with a hollow where wrists rest.
    nu, nv = 20, 24
    verts = []
    for j in range(nu + 1):
        a = -math.pi / 2 + math.pi * j / nu
        for k in range(nv):
            b = k * TAU / nv
            c, sn = math.cos(b), math.sin(b)
            sx = math.copysign(abs(c) ** .6, c) * abs(math.cos(a)) ** .35 * .095
            sz = math.copysign(abs(sn) ** .7, sn) * abs(math.cos(a)) ** .35 * .048
            y = .03 + math.copysign(abs(math.sin(a)) ** .8, math.sin(a)) * .029
            if math.sin(a) > 0:
                y -= .012 * math.exp(-((sx / .05) ** 2 + (sz / .03) ** 2))
            verts.append((-.04 + sx, top + y, .1 + sz))
    faces = [(j * nv + k, j * nv + (k + 1) % nv, (j + 1) * nv + (k + 1) % nv, (j + 1) * nv + k) for j in range(nu) for k in range(nv)]
    solid('pillow', verts, faces, m['maroon'], [[((v % nv) / nv, (v // nv) / nu) for v in f] for f in faces])
    mid = verts[(nu // 2) * nv:(nu // 2 + 1) * nv]
    for a, b in zip(mid, mid[1:] + mid[:1]):
        rod(a, b, .0022, m['cord'], 6)
    # The case book, its pages rising into the gutter, and a ballpoint lying on it.
    ct, st = math.cos(.14), math.sin(.14)
    spot = lambda i, k, y: (-.3 + i * ct + k * st, y, .07 - i * st + k * ct)
    for side in (-1, 1):
        box((-.3 + side * .056, top + .004, .07), (.116, .006, .164), m['navy'], .002, .14)
        for leaf in range(5):
            box((-.3 + side * (.054 - leaf * .0006), top + .0085 + leaf * .0016, .07), (.108 - leaf * .002, .0011, .154), m['linen'], 0, .14)
        n = 10
        verts = [spot(side * (.002 + .104 * i / n), k * .076, top + .017 + .007 * math.sin(math.pi * min(1, i / n * 1.6)) - .006 * (i == 0)) for k in (1, -1) for i in range(n + 1)]
        faces = [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)]
        u = lambda i: .5 + side * .5 * i / n
        common.mesh('page', verts, faces, [[(u(v % (n + 1)), 1 - v // (n + 1)) for v in f] for f in faces], m['pages'])
    rod(spot(.02, -.02, top + .027), spot(.085, .055, top + .026), .0033, m['navy'], 10)
    rod(spot(.085, .055, top + .026), spot(.098, .07, top + .0255), .0033, m['silver'], 10, .0006)
    rod(spot(.028, -.009, top + .0308), spot(.05, .016, top + .0303), .0009, m['silver'], 5)
    # Brush pot with brushes.
    lathe(-.4, top, -.15, [(.001, .002), (.03, .002), (.035, .012), (.033, .09), (.036, .1), (.031, .1), (.029, .02)], m['navy'], 28)
    for h in (.02, .082):
        lathe(-.4, top + h, -.15, [(.035, 0), (.0362, .003), (.035, .006)], m['cream'], 28)
    for i in range(5):
        a = i * 1.3
        head = (-.4 + (.024 + i * .006) * math.cos(a), top + (.17, .225, .19, .25, .205)[i], -.15 + (.02 + i * .007) * math.sin(a))
        rod((-.4 + .008 * math.cos(a), top + .02, -.15 + .008 * math.sin(a)), head, (.0035, .005, .0042, .006, .0038)[i], m[('biscuit', 'rosewood', 'cork', 'biscuit', 'black')[i]], 8)
        rod((head[0], head[1] - .012, head[2]), head, .0064, m['gilt'], 10)
        rod(head, (head[0] + .004 * math.cos(a), head[1] + .03, head[2] + .004 * math.sin(a)), .0055, m['black'], 8, .0006)
    # Abacus: a frame, a beam, thirteen rods and their beads.
    cx, cz = .12, -.13
    for dz in (-.064, .064):
        box((cx, top + .014, cz + dz), (.31, .022, .012), m['rosewood'], .003)
    for dx in (-.149, .149):
        box((cx + dx, top + .014, cz), (.012, .022, .128), m['rosewood'], .003)
    box((cx, top + .018, cz - .024), (.29, .014, .007), m['rosewood'], .001)
    for i in range(13):
        x = cx - .132 + i * .022
        rod((x, top + .014, cz - .06), (x, top + .014, cz + .06), .0015, m['brass'], 5)
        random.seed(i)
        up = random.randint(0, 2)
        for k, z in enumerate([-.052, -.04] + [-.013 + j * .0125 + (0 if j < up else .014) for j in range(5)]):
            rod((x, top + .014, cz + z - .0048), (x, top + .014, cz + z), .004, m['wood'], 10, .0095)
            rod((x, top + .014, cz + z), (x, top + .014, cz + z + .0048), .0095, m['wood'], 10, .004)


def swivelchair(m):
    for k in range(5):
        a = k * TAU / 5 + .5
        tip = (.23 * math.cos(a), .045, .23 * math.sin(a))
        turned((.02 * math.cos(a), .15, .02 * math.sin(a)), (tip[0] * .6, .085, tip[2] * .6), (.03, .024), m['rosewood'])
        turned((tip[0] * .6, .085, tip[2] * .6), (tip[0], .055, tip[2]), (.024, .017), m['rosewood'])
        rod((0, .15, 0), (tip[0] * .4, .122, tip[2] * .4), .012, m['rust'], 8)
        side = (-math.sin(a) * .012, 0, math.cos(a) * .012)
        rod((tip[0] - side[0], .022, tip[2] - side[2]), (tip[0] + side[0], .022, tip[2] + side[2]), .022, m['rubber'], 18)
        for k_ in (-1, 1):
            rod((tip[0] + side[0] * k_ * 1.25, .022, tip[2] + side[2] * k_ * 1.25), (tip[0], .05, tip[2]), .0035, m['steel'], 8)
    rod((0, .12, 0), (0, .3, 0), .03, m['rosewood'], 32)
    # A turned hub takes the five legs into the column.
    lathe(0, .095, 0, [(.001, 0), (.034, .002), (.052, .024), (.054, .055), (.044, .075), (.031, .09)], m['rosewood'], 48)
    rod((0, .28, 0), (0, .43, 0), .016, m['steel'], 16)
    lathe(0, .12, 0, [(.001, 0), (.042, .002), (.046, .03), (.036, .05), (.001, .052)], m['steel'], 24)
    box((0, .43, 0), (.14, .012, .14), m['rust'], .002, .5)
    for k in range(9):
        lathe(0, .3 + k * .012, 0, [(.016, 0), (.021, .004), (.016, .008)], m['rust'], 16)
    rod((0, .42, 0), (0, .445, 0), .06, m['black'], 18)
    lathe(0, .445, 0, [(.001, 0), (.175, 0), (.19, .015), (.186, .035), (.17, .044), (.12, .036), (.001, .032)], m['rosewood'], 96)
    lathe(0, .47, 0, [(.15, 0), (.156, .008), (.148, .024), (.11, .038), (.06, .032), (.001, .026)], m['maroon'], 96)
    for k in range(96):
        a, b = k * TAU / 96, (k + 1) * TAU / 96
        rod((.155 * math.cos(a), .479, .155 * math.sin(a)), (.155 * math.cos(b), .479, .155 * math.sin(b)), .0028, m['cord'], 5)
    # The back: two iron stays, a curved top rail and three spindles.
    arc = lambda t, y, d=0: (.19 * math.sin(t), y, -.19 * math.cos(t) - d)
    for t in (-.55, .55):
        turned(arc(t * .9, .47), arc(t, .8, .03), (.016, .013, .012), m['rosewood'])
    for t in (-.25, 0, .25):
        turned(arc(t, .47), arc(t, .75, .03), (.007, .01, .007), m['rosewood'], 10)
    n = 14
    verts = []
    for k in range(n + 1):
        t = -.75 + 1.5 * k / n
        for y, d in ((.75, .016), (.845, .026), (.845, .044), (.75, .034)):
            verts.append(arc(t, y + (math.cos(t * 2) * .012 if y > .8 else 0), d))
    faces = [(k * 4 + j, k * 4 + (j + 1) % 4, (k + 1) * 4 + (j + 1) % 4, (k + 1) * 4 + j) for k in range(n) for j in range(4)] + [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]
    solid('rail', verts, faces, m['rosewood'], [[((v // 4) / n, (v % 4) / 3) for v in f] for f in faces])


def bowl(x, y, z, profile, mat):
    """A basin turned like lathe, but with its map laid from the middle outwards along the surface: wrapped round
    instead, each chip in the enamel would be drawn out into a long wedge running to the centre."""
    n, sides = len(profile), 64
    along = [0.0]
    for (r0, h0), (r1, h1) in zip(profile, profile[1:]):
        along.append(along[-1] + math.hypot(r1 - r0, h1 - h0))
    # Inside and outside are each measured from their own middle; they part under the rim.
    top = max(range(n), key=lambda j: profile[j][0])
    along = [s if j <= top else along[-1] - s for j, s in enumerate(along)]
    verts = [(x + r * math.sin(k * TAU / sides), y + h, z + r * math.cos(k * TAU / sides)) for r, h in profile for k in range(sides)]
    faces = [(j * sides + k, j * sides + (k + 1) % sides, (j + 1) * sides + (k + 1) % sides, (j + 1) * sides + k) for j in range(n - 1) for k in range(sides)]
    uv = lambda v: (.5 + along[v // sides] * 1.25 * math.sin(v % sides * TAU / sides), .5 + along[v // sides] * 1.25 * math.cos(v % sides * TAU / sides))
    common.mesh('bowl', verts, faces, [[uv(v) for v in f] for f in faces], mat)


def hand_towel(m):
    """Thrown over the front rail: round the bar, then hanging in folds that deepen downward, the front fall longer."""
    wide, top, z, r, nu, nv = .26, 1.19, .06, .017, 40, 56
    back, front = .19, .31
    crown = math.pi * r
    verts, uvs = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u = i / nu
            x = u - .5
            # Each fall ends unevenly.
            end_back = back + .006 * math.sin(u * 11)
            end_front = front + .012 * math.sin(u * 4.3 + 1) - .016 * u
            run = j / nv * (end_back + crown + end_front)
            if run < end_back:
                drop, side, a = end_back - run, -1, None
            elif run <= end_back + crown:
                drop, side, a = 0, 0, (run - end_back) / r
            else:
                drop, side, a = run - end_back - crown, 1, None
            hang = min(1, drop / .14)
            # One deep pleat off centre that opens downward, and shallow uneven ones beside it.
            fold = (.022 * math.exp(-((u - .34 - drop * .18) / .09) ** 2) + .013 * math.exp(-((u - .8 + drop * .1) / .07) ** 2)
                    + .004 * math.sin(u * 23 + drop * 9) + .003 * math.sin(u * 41 - drop * 17 + 2)) * hang
            across = .05 + x * wide * (1 - .13 * hang + .06 * max(0, drop - .2) * 4) + .008 * math.sin(drop * 14 + u * 3) * hang
            if a is None:
                # Folds only stand out from the cloth's plane, so none cuts into the rail.
                out = r + max(-.003, fold + .008 * hang) * (1 if side > 0 else .5)
                verts.append((across, top - drop, z + side * out))
            else:
                ridge = .0015 * math.sin(u * 23)
                verts.append((across, top + math.sin(a) * (r + ridge), z - math.cos(a) * (r + ridge)))
            uvs.append((u, j / nv))
    faces = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    o = common.mesh('towel', verts, faces, [[uvs[v] for v in f] for f in faces], m['handtowel'])
    mod = o.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness, mod.offset = .009, 0
    s.bpy.context.view_layer.objects.active = o
    s.bpy.ops.object.modifier_apply(modifier=mod.name)
    # A rolled hem all round, so no edge is a knife edge: fatter along the two ends, with loose loops of pile on it.
    at = lambda i, j: j * (nu + 1) + i
    edges = [([at(i, 0) for i in range(nu + 1)], .0085), ([at(i, nv) for i in range(nu + 1)], .0085),
             ([at(0, j) for j in range(nv + 1)], .0058), ([at(nu, j) for j in range(nv + 1)], .0058)]
    rand = random.Random(7)
    for n, (line, radius) in enumerate(edges):
        points = [Vector(verts[v]) for v in line]
        ring, hv, hf, huv = 8, [], [], []
        for k, p in enumerate(points):
            along = (points[min(k + 1, len(points) - 1)] - points[max(k - 1, 0)]).normalized()
            out = along.orthogonal().normalized()
            other = along.cross(out)
            for q in range(ring):
                turn = math.tau * q / ring
                fat = radius * (rand.uniform(.8, 1.2)) * (.7 if k in (0, len(points) - 1) else 1)
                hv.append(tuple(p + (out * math.cos(turn) + other * math.sin(turn)) * fat))
        for k in range(len(points) - 1):
            for q in range(ring):
                a, b = k * ring + q, k * ring + (q + 1) % ring
                hf.append((a, b, b + ring, a + ring))
                u0, v0 = uvs[line[k]]
                u1, v1 = uvs[line[k + 1]]
                du, dv = (.0, .012) if n < 2 else (.012, .0)
                sign = -1 if (n in (1, 3)) else 1
                huv.append([(u0 + sign * du * q / ring, v0 + sign * dv * q / ring), (u0 + sign * du * (q + 1) / ring, v0 + sign * dv * (q + 1) / ring),
                            (u1 + sign * du * (q + 1) / ring, v1 + sign * dv * (q + 1) / ring), (u1 + sign * du * q / ring, v1 + sign * dv * q / ring)])
        common.mesh('hem%d' % n, hv, hf, huv, m['handtowel'])


def washstand(m):
    for x in (-.2, .2):
        for z in (.06, .34):
            turned((x, 0, z), (x, .72, z), (.016, .019, .015, .017, .019, .015), m['rosewood'])
        rod((x, .22, .06), (x, .22, .34), .01, m['rosewood'])
        rod((x, .7, .06), (x, .7, .34), .012, m['rosewood'])
        turned((x, .72, .06), (x, 1.22, .06), (.017, .014, .016, .013), m['rosewood'])
        lathe(x, 1.22, .06, [(.013, 0), (.02, .015), (.012, .03), (.001, .036)], m['rosewood'])
    for z in (.06, .34):
        rod((-.2, .7, z), (.2, .7, z), .012, m['rosewood'])
    rod((-.2, .22, .2), (.2, .22, .2), .009, m['rosewood'])
    rod((-.2, 1.19, .06), (.2, 1.19, .06), .012, m['rosewood'])
    # Enamel basin: white, with a red rolled rim, chips, and clear water.
    bowl(0, .705, .236, [(.001, 0), (.12, 0), (.15, .012), (.19, .06), (.212, .092), (.205, .096), (.185, .068), (.14, .022), (.001, .016)], m['tin'])
    lathe(0, .705, .236, [(.212, .09), (.222, .097), (.212, .104), (.204, .096)], m['red'], 48)
    lathe(0, .772, .236, [(.001, 0), (.184, 0)], common.water('small-water'), 48)
    common.meniscus('small-meniscus', (0, .772, .236), .1855, 48)
    random.seed(12)
    for k in range(9):
        a = random.uniform(0, TAU)
        lathe(.2125 * math.sin(a), .8095, .236 + .2125 * math.cos(a), [(.007 if k % 2 else .0045, 0), (.001, .0004)], m['rust' if k % 3 else 'black'], 8)
    hand_towel(m)
    for x in (.236, -.236):
        rod((x * .85, .718, .34), (x * .93, .718, .362), .005, m['rust'], 6)
        for k in range(20):
            a, b = k * TAU / 20, (k + 1) * TAU / 20
            rod((x + .038 * math.cos(a), .718, .372 + .038 * math.sin(a)), (x + .038 * math.cos(b), .718, .372 + .038 * math.sin(b)), .003, m['rust'], 5)
    for k in range(6):
        a = k * TAU / 6
        rod((.02 * math.cos(a), .7235, .236 + .02 * math.sin(a)), (.02 * math.cos(a), .7238, .236 + .02 * math.sin(a)), .013, m['red'], 10)
    # Soap in a dish on the front corner, mug and toothbrush on the other.
    lathe(.236, .713, .372, [(.001, 0), (.032, 0), (.042, .014), (.038, .015)], m['tin'])
    box((.236, .73, .372), (.052, .02, .034), m['mount'], .009, .4)
    lathe(-.236, .712, .372, [(.001, .002), (.032, .002), (.035, .085), (.032, .086), (.03, .012)], m['navy'], 28)
    rod((-.236, .73, .372), (-.211, .86, .362), .0042, m['green'], 8)
    box((-.21, .865, .362), (.012, .026, .01), m['linen'], .002, 0)
    turned((-.09, .262, .2), (.05, .268, .22), (.012, .026, .02, .028, .014), m['pink'])
    bowl(-.02, .23, .2, [(.001, 0), (.11, 0), (.13, .07), (.138, .072), (.132, .078), (.12, .07), (.001, .014)], m['tin'])


def wallclock(m):
    def disc(r0, r1, z0, z1, mat, n=40):
        verts = [(r * math.cos(k * TAU / n), 2.0 + r * math.sin(k * TAU / n), z) for r, z in ((r0, z0), (r1, z1)) for k in range(n)]
        common.mesh('ring', verts, [(k, (k + 1) % n, (k + 1) % n + n, k + n) for k in range(n)], finish=mat)
    for r0, z0, r1, z1 in ((.155, .004, .16, .03), (.16, .03, .15, .056), (.15, .056, .134, .062), (.134, .062, .126, .046)):
        disc(r0, r1, z0, z1, m['rosewood'])
    disc(.128, .122, .047, .054, m['brass'])
    disc(.122, .118, .054, .046, m['brass'])
    n = 48
    verts = [(0, 2.0, .046)] + [(.12 * math.cos(k * TAU / n), 2.0 + .12 * math.sin(k * TAU / n), .046) for k in range(n)]
    common.mesh('dial', verts, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)], [[(.5, .5)] + [(.5 + .5 * math.cos(j * TAU / n), .5 + .5 * math.sin(j * TAU / n)) for j in (k, k + 1)] for k in range(n)], m['face'])
    # Ten past ten has not come yet: it is twenty to four.
    for angle, length, width, z in ((-math.radians(20), .062, .006, .05), (math.radians(-150), .098, .004, .053)):
        d = (math.cos(angle), math.sin(angle))
        rod((-d[0] * .018, 2.0 - d[1] * .018, z), (d[0] * length, 2.0 + d[1] * length, z), width, m['black'], 6, width * .3)
    rod((0, 2.0, .046), (0, 2.0, .06), .007, m['brass'], 12)
    common.mesh('glint', [(-.08, 1.93, .0605), (-.045, 1.905, .0605), (.085, 2.06, .0605), (.055, 2.09, .0605)], [(0, 1, 2, 3)], finish=m['glint'], smooth=False)
    random.seed(63)
    for k in range(18):
        a, r = random.uniform(0, TAU), random.uniform(0, .1)
        rod((r * math.cos(a), 2.0 + r * math.sin(a), .0462), (r * math.cos(a), 2.0 + r * math.sin(a), .047), .0007, m['dust'], 6)
    rod((.018, 2.022, .056), (-.062, 1.918, .056), .0013, m['red'], 5)
    rod((0, 2.0, .056), (0, 2.0, .061), .0045, m['red'], 10)


def ceilfan(m):
    # The ceiling rose, drop rod, ribbed motor and four drooping blades on iron arms, furred with dust.
    lathe(0, 2.49, 0, [(.02, 0), (.055, .014), (.06, .03), (.001, .031)], m['cream'])
    rod((0, 2.28, 0), (0, 2.5, 0), .012, m['rust'], 12)
    lathe(0, 2.19, 0, [(.001, 0), (.085, .004), (.12, .016), (.124, .07), (.11, .084), (.04, .092), (.001, .096)], m['cream'], 40)
    for k in range(18):
        a = k * TAU / 18
        box((.1245 * math.cos(a), 2.233, .1245 * math.sin(a)), (.004, .024, .008), m['black'], 0, -a)
    lathe(0, 2.172, 0, [(.001, 0), (.028, .004), (.034, .018)], m['cream'], 24)
    lathe(0, 2.45, 0, [(.014, 0), (.04, .02), (.045, .045)], m['cream'], 24)
    # A round wooden block under the rose, and the twisted flex clipped along the ceiling to the wall.
    lathe(0, 2.497, 0, [(.001, 0), (.084, 0), (.09, .01), (.086, .023)], m['rosewood'], 40)
    random.seed(77)
    run = [(.06, 2.504, .05)] + [(.075 + random.uniform(-.006, .006), 2.508 - (.006 if k % 2 else 0), .06 + k * .122) for k in range(9)]
    run.append((.076, 2.505, 1.03))
    for a, b in zip(run, run[1:]):
        for side, mat in ((-.0038, 'black'), (.0038, 'biscuit')):
            rod((a[0] + side, a[1], a[2]), (b[0] + side, b[1], b[2]), .0042, m[mat], 8)
    for k in range(1, 9, 2):
        x, y, z = run[k + 1]
        box((x, 2.51, z), (.036, .012, .014), m['cream'], .002)
    # The motor's lower cap and its maker's badge.
    lathe(0, 2.152, 0, [(.001, 0), (.012, .001), (.022, .01), (.028, .022)], m['brass'], 24)
    lathe(0, 2.172, 0, [(.028, 0), (.052, .008), (.07, .018), (.084, .019)], m['cream'], 40)
    for h in (.012, .068):
        lathe(0, 2.19 + h, 0, [(.122, 0), (.127, .004), (.122, .008)], m['rust'], 40)
    for i in range(4):
        a = i * TAU / 4 + .4
        c, sn = math.cos(a), math.sin(a)
        at_ = lambda r, w, y: (r * c - w * sn, y, r * sn + w * c)
        iron = [at_(r, w, y) for r, w, y in ((.09, -.022, 2.212), (.17, -.014, 2.208), (.24, -.042, 2.2), (.24, .042, 2.206), (.17, .014, 2.212), (.09, .022, 2.212))]
        common.mesh('iron', iron, [tuple(range(6)), tuple(range(6))[::-1]], finish=m['rust'], smooth=False)
        outline = [(.17, -.038), (.25, -.056), (.44, -.06), (.49, -.044), (.505, 0), (.49, .044), (.44, .06), (.25, .052), (.17, .038)]
        verts = [at_(r, w, 2.214 - (r - .17) * .045 + w * .2 + dy) for dy in (0, .008) for r, w in outline]
        n = len(outline)
        faces = [tuple(range(n)), tuple(range(n, n * 2))] + [(k, (k + 1) % n, (k + 1) % n + n, k + n) for k in range(n)]
        solid('blade', verts, faces, m['rosewood'], [[(outline[v % n][0], outline[v % n][1] + .5) for v in f] for f in faces], False)
        # A cane panel framed in each blade, browned and split.
        cane = [(.275, -.034), (.43, -.038), (.462, -.022), (.462, .022), (.43, .038), (.275, .034)]
        under = [at_(r, w, 2.2132 - (r - .17) * .045 + w * .2) for r, w in cane]
        common.mesh('cane', under, [tuple(range(len(cane)))[::-1], tuple(range(len(cane)))], finish=m['cork'], smooth=False)
        for p_, q_ in zip(under, under[1:] + under[:1]):
            rod(p_, q_, .0035, m['biscuit'], 6)
        for k in range(1, 6):
            w = -.034 + k * .0113
            rod(at_(.278, w, 2.2122 - .108 * .045 + w * .2), at_(.458, w * .9, 2.2122 - .288 * .045 + w * .2), .0011, m['wood'], 5)
        for r, w in ((.195, -.022), (.195, .022), (.23, 0), (.1, -.014), (.1, .014)):
            lathe(*at_(r, w, 2.199 + w * .2), [(.001, 0), (.0075, .0035)], m['steel'], 8)
        rod(at_(.24, -.056, 2.211), at_(.44, -.061, 2.202), .0022 + i * .0006, m['dust'], 6)
        rod(at_(.503, -.02, 2.199), at_(.503, .01 + i * .008, 2.199), .003, m['dust'], 6)
    for k in range(19):
        lathe(.03 + k * .00015, 2.182 - k * .008, .02, [(.0004, 0), (.0028, .0025), (.0004, .005)], m['brass'], 8)
    random.seed(31)
    for k in range(40):
        a = random.uniform(0, TAU)
        r = random.uniform(.03, .12)
        lathe(r * math.cos(a), 2.19 + (0 if r < .08 else .006), r * math.sin(a), [(random.uniform(.003, .009), -.0005), (.001, .0005)], m['dust'], 6)
    lathe(.033, 2.025, .022, [(.001, 0), (.008, .006), (.004, .016)], m['wood'], 10)


def window(m, width):
    low, high, half = .9, 2.15, width / 2
    # Reveal linings, a sill board standing proud with a rounded nose, a mullion and a top light.
    for x in (-half + .016, half - .016):
        box((x, (low + high) / 2, .005), (.032, high - low, .05), m['paint'], .006)
    box((0, high - .018, .005), (width, .036, .05), m['paint'], .006)
    box((0, low + .012, .035), (width + .1, .03, .13), m['paint'], .012)
    box((0, low - .014, .022), (width + .04, .022, .03), m['paint'], .006)
    rail = high - .3
    box((0, rail, -.004), (width - .05, .034, .034), m['paint'], .005)
    for side in (-1, 1):
        inner, outer = .004, half - .036
        cx, wide = side * (inner + outer) / 2, outer - inner
        for y0, y1 in ((low + .03, rail - .018), (rail + .018, high - .038)):
            for x in (side * (inner + .016), side * (outer - .016)):
                box((x, (y0 + y1) / 2, -.006), (.03, y1 - y0, .026), m['paint'], .004)
            for y, tall in ((y0 + .022, .044), (y1 - .015, .03)):
                box((cx, y, -.006), (wide - .06, tall, .026), m['paint'], .004)
        common.mesh('pane', [(cx - wide / 2, low + .04, -.012), (cx + wide / 2, low + .04, -.012), (cx + wide / 2, high - .04, -.012), (cx - wide / 2, high - .04, -.012)], [(0, 1, 2, 3)], finish=m['glint'], smooth=False)
        # A cockspur latch, knuckled hinges and a hooked stay.
        box((side * .02, 1.42, .012), (.02, .055, .008), m['brass'], .003)
        rod((side * .02, 1.42, .016), (side * .062, 1.4, .034), .005, m['brass'], 8)
        for y in (1.05, 1.62, 2.0):
            box((side * (outer - .012), y, .0085), (.022, .07, .003), m['paint'], 0)
            for k in range(3):
                rod((side * outer, y - .036 + k * .025, .013), (side * outer, y - .036 + k * .025 + .022, .013), .006, m['rust'], 10)
        random.seed(int(side + 3))
        for k in range(34):
            x = side * (outer - .03 - abs(random.gauss(0, .09)))
            y = low + .075 + abs(random.gauss(0, .06))
            box((x, y, -.0115), (random.uniform(.012, .05), random.uniform(.008, .035), .0004), m['grime'], 0)
        for k in range(16):
            x = side * random.uniform(.03, outer - .03)
            box((x, random.choice((low + .045, rail - .03, rail + .03)) + random.uniform(-.012, .012), .0075), (random.uniform(.008, .03), random.uniform(.004, .012), .0006), m[random.choice(('biscuit', 'dust'))], 0)
    random.seed(int(width * 10))
    # Grime gathered in the corners of the sill, and paint knocked off its nose.
    for side in (-1, 1):
        for k in range(26):
            x = side * (half - .02 - abs(random.gauss(0, .07)))
            box((x, low + .0274, abs(random.gauss(0, .022))), (random.uniform(.008, .03), .0006, random.uniform(.006, .022)), m[random.choice(('dust', 'dust', 'rust'))], 0, random.uniform(0, 3))
    for k in range(14):
        box((random.uniform(-half, half), low + random.uniform(.004, .022), .1005), (random.uniform(.008, .04), random.uniform(.004, .01), .0006), m['biscuit'], 0)
    # On the sill: a saucer of cigarette ends and an empty phial.
    lathe(half - .22, low + .027, .05, [(.001, 0), (.035, 0), (.048, .012), (.044, .013)], m['tin'])
    for k in range(4):
        rod((half - .24 + k * .012, low + .036, .035 + k * .008), (half - .2 + k * .009, low + .038, .055 - k * .004), .004, m['linen'], 8)
    lathe(-half + .2, low + .027, .045, [(.001, 0), (.018, 0), (.018, .06), (.008, .075), (.008, .092)], m['amber'], 16)


PARTS = {'stool': stool, 'consultdesk': consultdesk, 'desk-things': desk_things, 'swivelchair': swivelchair, 'washstand': washstand,
         'wallclock': wallclock, 'ceilfan': ceilfan, 'east-window': lambda m: window(m, 1.7), 'south-window': lambda m: window(m, 1.2)}
s.build(PARTS, mats, {'stool': .004, 'consultdesk': .005, 'swivelchair': .003, 'washstand': .003})
