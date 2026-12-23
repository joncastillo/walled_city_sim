# The 3/F sewing workshop's cloth: finished garments on their hangers. Each node is built in its own prop coordinates
# (y up, front +z) and stands in for the drawn prop of the same name in rooms/sewing-workshop.
#   python tools-project/blender/b1/sewing-maps.py
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/sewing.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import bpy
from mathutils import Vector, noise

from garments import TAU, mats, cloth, plain, sheet, tube, along, Garment


def dresses():
    """The rail on the wall: two dresses, a blouse and a child's frock waiting to be fetched."""
    bamboo = plain('bamboo', '#a8874e', .55)
    tube([(-.46, 1.84, .1), (.46, 1.84, .1)], .012, bamboo, 10)
    for x in (-.43, .43):
        tube([(x, 1.84, 0), (x, 1.84, .1)], .01, plain('wood-bracket', '#5a3a22', .7), 6)
        tube([(x, 1.84, .001), (x, 1.84, .012)], .028, plain('wood-bracket', '#5a3a22', .7), 10)
    # Spread out, each half before the next, so none runs through another.
    Garment(-.3, 1.84, .13, .2, 3, hem=.0075).qipao(cloth('floral'), .92, plain('silk-red', '#8d2f28', .45))
    Garment(.01, 1.84, .1, .14, 5, hem=.007).shirt(cloth('rose'), .56)
    Garment(.31, 1.84, .13, .22, 8, hem=.0075).qipao(cloth('floralblue'), .84, plain('silk-cream', '#e3d6ae', .45))


def rail():
    """The long rail hung from the ceiling across the room, full of finished work."""
    steel = plain('steel', '#9a9c96', .35, .7)
    rust = plain('rust-fixing', '#6a4a34', .8, .3)
    tube([(-.8, 2.05, .24), (.8, 2.05, .24)], .014, steel, 10)
    for x in (-.76, .76):
        tube([(x, 2.05, .24), (x, 2.52, .24)], .009, steel, 8)
        tube([(x, 2.495, .24), (x, 2.52, .24)], .034, rust, 10)
        tube([(x - .02, 2.05, .24), (x + .02, 2.05, .24)], .022, rust, 10)
    r = random.Random(41)
    # Fewer pieces with more air between them, so each shows its front and not only a narrow edge.
    work = [('shirt', 'white', .62), ('dress', 'floral', .9), ('shirt', 'check', .66), ('trousers', 'denim', .7),
            ('dress', 'sage', .76), ('shirt', 'stripe', .56), ('dress', 'floralblue', .86)]
    for i, (kind, fabric, long) in enumerate(work):
        x = -.63 + i * .208 + r.uniform(-.014, .014)
        # Swung towards the room's middle; the rail at the far end is mirrored (components/household/sewing).
        g = Garment(x, 2.05, .24, -.55 + r.uniform(-.08, .09), 20 + i, full=1.3, hem=.0085)
        if kind == 'shirt':
            g.shirt(cloth(fabric), long, pocket=i % 2 == 0)
        elif kind == 'dress':
            g.dress(cloth(fabric), long)
        else:
            g.trousers(cloth(fabric), long)
        if i in (1, 4):  # a ticket with the customer's name, tied at the neck
            ticket = plain('paper-ticket', '#d9cfae', .9)
            top, low = g.p(.02, -.075, .05), g.p(.05, -.19, .085)
            tube([top, low], .0012, plain('cotton-string', '#8a7a58', .9), 4)
            sheet([[g.p(.03, -.19, .085), g.p(.075, -.19, .085)], [g.p(.032, -.255, .09), g.p(.077, -.255, .09)]], ticket)


# ---- Folded and rolled cloth ----
FABRICS = ('white', 'white', 'khaki', 'denim', 'stripe', 'rose', 'floral', 'sage', 'ochre', 'check', 'floralblue', 'dots')


def timber(name='wood-shelf', color='#5c3d26'):
    return plain(name, color, .65)


def plank(x, y, z, w, h, d, finish):
    v = [(x + sx * w / 2, y + sy * h / 2, z + sz * d / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return common.mesh('plank', v, f, [[(v[i][0] + v[i][2], v[i][1] + v[i][2]) for i in q] for q in f], finish, False)


def folded(x, y, back, front, w, h, finish, r, turn=0.0):
    """A length folded in three: the front shows two rounded folds with the dark seam between, the sides show the leaves,
    and nothing lies quite square."""
    phase = r.uniform(0, TAU)
    half = h / 2
    side = [(back, 0.0), (back * .5 + front * .5, -.001), (front - h * .45, .001)]
    for base in (0.0, half):  # two bellies, one above the other
        side += [(front - h * .45 + math.sin(a) * h * .4 * (1 if base == 0 else .85), base + half * (1 - math.cos(a)) / 2) for a in (math.pi * k / 6 for k in range(1, 7))]
    side += [(back * .5 + front * .5, h + .004), (back, h)]
    steps, rows = 10, []
    c, s = math.cos(turn), math.sin(turn)
    for j in range(steps + 1):
        u = j / steps - .5
        droop = .8 + .2 * min(1, (.5 - abs(u)) * 9)
        row = []
        for d, lift in side:
            wave = .0035 * math.sin(u * 9 + phase + d * 17) + .002 * math.sin(u * 23 + phase * 2 + lift * 90)
            px, pz = u * w * (1 + .02 * math.sin(lift * 120 + phase)), d - (back + front) / 2 + wave
            row.append((x + px * c + pz * s, y + lift * droop + wave * .6 * (lift > 0), (back + front) / 2 - px * s + pz * c))
        rows.append(row)
    sheet(rows, finish, closed=True)
    # The sides: the leaves seen edge-on.
    n = len(side)
    for row, flip in ((rows[0], False), (rows[-1], True)):
        face = list(range(n))[::-1] if flip else list(range(n))
        common.mesh('end', row, [face], [[(row[i][2] / .3, row[i][1] / .05) for i in face]], finish, False)
    mid = [(p[0], p[1], p[2] + .001) for p in (rows[j][8] for j in range(steps + 1))]
    tube(mid, .0016, plain('fold-shadow', '#3a332b', .95), 4)


def pile(x, y, back, front, w, layers, r, high=.046):
    for i in range(layers):
        h = high * r.uniform(.78, 1.12)
        folded(x + r.uniform(-.014, .014), y, back, front + r.uniform(-.022, .012), w * r.uniform(.9, 1.04), h,
               cloth(r.choice(FABRICS)), r, r.uniform(-.06, .06))
        y += h + .001
    return y


def brace(x, z0, y0, z1, y1):
    tube([(x, y0, z0), (x, y1, z1)], .009, plain('rust-bracket', '#5a4232', .7, .4), 6)
    plank(x, (y0 + y1) / 2 + .02, z0 + .006, .03, abs(y1 - y0) + .08, .012, plain('rust-bracket', '#5a4232', .7, .4))


def highstacks():
    r = random.Random(7)
    plank(0, 2.12, .16, 2.1, .026, .32, timber())
    for x in (-.95, 0, .95):
        brace(x, 0, 1.98, .28, 2.105)
    x = -1.0
    while x < .9:
        w = r.uniform(.23, .34)
        w = min(w, 1.04 - x)
        pile(x + w / 2, 2.134, .025, .3, w, r.randint(2, 5), r, .05)
        x += w + .025


def stackshelf():
    r = random.Random(19)
    for x in (-.42, 0, .42):
        plank(x, .95, .18, .028, 1.9, .34, timber())
    for z in (.08, .42, .76, 1.1, 1.44, 1.78):
        plank(0, z, .18, .87, .022, .345, timber())
        for x in (-.21, .21):
            pile(x, z + .012, .035, .325, .355, r.randint(3, 6) if z < 1.7 else r.randint(1, 3), r, .042)


def roll(a, b, radius, finish, r, tail=False, bow=0.0):
    """Cloth wound on a card tube: the layers step in at the end, the card shows in the middle."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    up = d.orthogonal().normalized()
    side = d.cross(up)
    phase = r.uniform(0, TAU)
    def ring(t, rad):
        return [tuple(a.lerp(b, t) + Vector((0, 0, -bow * math.sin(math.pi * min(1, max(0, t))))) + (up * math.cos(TAU * k / 20) + side * math.sin(TAU * k / 20)) * rad * (1 + .045 * math.sin(k * .9 + phase + t * 5) + (.05 if k == 3 else 0))) for k in range(20)]
    length = (b - a).length
    rows = [ring(0, radius * .93)] + [ring(t, radius * (1 + .03 * math.sin(t * 17 + phase))) for t in (.04, .2, .4, .6, .8, .96)] + [ring(1, radius * .93)]
    sheet(rows, finish, closed=True)
    # The end: rings of cloth, each a little proud or sunk, round the card core.
    steps = [(.93, 0), (.78, .004), (.74, -.002), (.55, .003), (.5, -.002), (.3, .002)]
    sheet([ring(1 + lift / length, radius * s) for s, lift in steps], finish, closed=True)
    card = plain('card', '#a98a5c', .9)
    sheet([ring(1 + .002 / length, radius * .3), ring(1 + .006 / length, radius * .24), ring(1 - .02 / length, radius * .17)], card, closed=True)
    sheet([ring(1 - .02 / length, radius * .17), ring(1 - .02 / length, .001)], plain('core-dark', '#1d160f', 1), closed=True)
    if tail:
        low = [ring(t, radius * 1.04)[10] for t in (.02, .5, .96)]
        sheet([low, [(p[0], p[1] - .06, p[2] + .012) for p in low], [(p[0] + .008, p[1] - r.uniform(.1, .17), p[2] + .004) for p in low]], finish)


def stock(x0, z, r):
    """One bay's rolls: a floor row of unlike sizes, then others nestling in the gaps. Returns (x, y, radius)."""
    big = r.choice((.085, .06, .043))
    row, x = [], x0 - .205
    while True:
        s = big * r.uniform(.6, 1.08)
        if x + 2 * s > x0 + .21:
            break
        row.append((x + s, z + s, s))
        x += 2 * s + r.uniform(.001, .008)
    done = list(row)
    for level in range(2 if big < .06 else 1):
        above = []
        for (ax, ay, ar), (bx, by, br) in zip(row, row[1:]):
            s = big * r.uniform(.55, .9)
            p, q, d = ar + s, br + s, math.hypot(bx - ax, by - ay)
            if d >= p + q or r.random() < .22:
                continue
            along = (p * p - q * q + d * d) / (2 * d)
            off = math.sqrt(max(0, p * p - along * along))
            cx = ax + (bx - ax) / d * along - (by - ay) / d * off
            cy = ay + (by - ay) / d * along + (bx - ax) / d * off
            if cy + s < z + .43 and all(math.hypot(cx - u, cy - v) > s + w - .006 for u, v, w in done + above):
                above.append((cx, cy, s))
        done += above
        row = above
    return done


def boltshelf():
    r = random.Random(23)
    for x in (-.45, 0, .45):
        plank(x, .98, .2, .028, 1.96, .4, timber('wood-dark', '#432c1c'))
    twine = plain('cotton-string', '#8a7a58', .9)
    for k, z in enumerate((.05, .52, .99, 1.46, 1.94)):
        plank(0, z, .2, .93, .024, .4, timber())
        if k == 4:
            break
        for side, x0 in enumerate((-.225, .225)):
            if (k, side) in ((1, 0), (2, 1)):  # bolts wound flat on boards, laid unevenly
                y = z + .012
                for i in range(r.randint(5, 7)):
                    h = r.uniform(.032, .056)
                    folded(x0 + r.uniform(-.02, .02), y, .02, r.uniform(.34, .44), r.uniform(.3, .39), h, cloth(r.choice(FABRICS)), r, r.uniform(-.09, .09))
                    y += h + .002
                continue
            for i, (x, y, s) in enumerate(stock(x0, z + .012, r)):
                front = r.uniform(.34, .455)
                wrapped = (k, side, i) in ((0, 1, 0), (3, 0, 1))  # still in the mill's brown paper
                roll((x, y, .025), (x + r.uniform(-.014, .014), y, front), s, plain('paper-wrap', '#8c6f4a', .9) if wrapped else cloth(r.choice(FABRICS)), r,
                     y < z + .012 + s * 1.05 and r.random() < .2)
                if wrapped:
                    for t in (.3, .72):
                        tube([(x + math.cos(TAU * j / 16) * s * 1.07, y + math.sin(TAU * j / 16) * s * 1.07, front * t) for j in range(17)], .002, twine, 4)
                elif r.random() < .16:  # a price ticket hung from the card tube
                    tx, ty = x + r.uniform(-.02, .02), y - s - r.uniform(.01, .04)
                    tube([(x, y, front + .008), (tx, ty + .03, front + .022)], .0009, twine, 3)
                    plank(tx, ty, front + .022, .034, .05, .002, plain('paper-ticket', '#d9cfae', .9))
                    plank(tx, ty - .002, front + .0236, .022, .004, .001, plain('paper-inkmark', '#3a2a24', .9))


def leanbolts():
    r = random.Random(31)
    for i, fabric in enumerate(('denim', 'white', 'floral', 'khaki')):
        x = -.2 + i * .132
        top = (x - .02, 1.62 + i % 2 * .2, .08)
        roll((x + .05, .004 + .03, .3), top, .056, cloth(fabric), r, i % 2 == 1, .022 + .008 * i)
        tube([top, (x - .024, top[1] + .06, .07)], .017, plain('card', '#a98a5c', .9), 10)
    # A length pulled off the end roll and left lying on the floor.
    rows = []
    for j in range(14):
        t = j / 13
        y = .62 * (1 - t) ** 1.7 + .006
        z = .2 + .08 * (1 - t) + .24 * t
        rows.append([(.14 + .2 * (i / 8) + .03 * t * math.sin(i), y + .012 * math.sin(i * 1.9 + t * 7) * t + .004 * math.sin(i * 1.3), z + .014 * math.sin(i * 1.4 + t * 3)) for i in range(9)])
    sheet(rows, cloth('khaki'))


PARTS = {'sw-dresses': dresses, 'sw-rail': rail, 'sw-highstacks': highstacks, 'sw-stackshelf': stackshelf, 'sw-boltshelf': boltshelf, 'sw-leanbolts': leanbolts}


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
for name, make in PARTS.items():
    build(name, make)
common.export('sewing', textured=True)
