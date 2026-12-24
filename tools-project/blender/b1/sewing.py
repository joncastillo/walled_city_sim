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


def folded(x, y, back, front, w, h, finish, r, turn=0.0, rough=0.0):
    """A length folded in three: the front shows two rounded folds with the dark seam between, the sides show the leaves,
    and nothing lies quite square."""
    phase = r.uniform(0, TAU)
    half = h / 2
    side = [(back, 0.0), (back * .5 + front * .5, -.001), (front - h * .45, .001)]
    for base in (0.0, half):  # two bellies, one above the other
        side += [(front - h * .45 + math.sin(a) * h * .4 * (1 if base == 0 else .85), base + half * (1 - math.cos(a)) / 2) for a in (math.pi * k / 6 for k in range(1, 7))]
    side += [(back * .5 + front * .5, h + .004), (back, h)]
    steps, rows = 10 + int(rough * 18), []
    c, s = math.cos(turn), math.sin(turn)
    for j in range(steps + 1):
        u = j / steps - .5
        droop = .8 + .2 * min(1, (.5 - abs(u)) * 9)
        row = []
        for d, lift in side:
            wave = .0035 * math.sin(u * 9 + phase + d * 17) + .002 * math.sin(u * 23 + phase * 2 + lift * 90)
            px, pz = u * w * (1 + .02 * math.sin(lift * 120 + phase)), d - (back + front) / 2 + wave
            up = 0.0
            if rough:  # a handled piece: the fold wanders, one corner has crept out and the top is rumpled
                near = max(0, (d - back) / max(.001, front - back))
                pz += rough * (.02 * noise.noise(Vector((u * 5, lift * 25, phase))) + .022 * max(0, u * math.cos(phase) * 2) ** 2) * near
                up = rough * .012 * noise.noise(Vector((u * 7, d * 14, phase + 3))) * (lift / h) - rough * .011 * max(0, near - .8) * 5 * max(0, noise.noise(Vector((u * 3, 1, phase))))
            row.append((x + px * c + pz * s, y + lift * droop + wave * .6 * (lift > 0) + up, (back + front) / 2 - px * s + pz * c))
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
    sag = lambda x: -.032 * max(0, 1 - ((abs(x) - .48) / .47) ** 2) if abs(x) < .95 else 0  # the board has bowed between brackets
    wood = timber()
    for k in range(21):
        x0, x1 = -1.05 + k * .1, -1.05 + (k + 1) * .1
        v = [(x, 2.12 + sag(x) + dy, z) for x in (x0, x1) for dy in (-.013, .013) for z in (0, .32)]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        common.mesh('plank', v, f, [[(v[i][0] + v[i][2], v[i][1] + v[i][2]) for i in q] for q in f], wood, False)
    for x in (-.95, 0, .95):
        brace(x, 0, 1.98, .28, 2.105)
    top = lambda x: 2.134 + sag(x)
    string = plain('cotton-string', '#8a7a58', .9)
    # Left to right, nothing the same twice: a tall leaning stack, rolls, a tied bundle, a carton, a short heap.
    y = top(-.86)
    for i in range(7):
        h = r.uniform(.028, .05)
        folded(-.86 + .011 * i + r.uniform(-.012, .012), y, .03, r.uniform(.27, .33), r.uniform(.24, .3), h, cloth(r.choice(FABRICS)), r, r.uniform(-.1, .1))
        y += h + .001
    for x, rad, up, z1 in ((-.61, .056, 0, .34), (-.5, .048, 0, .3), (-.555, .044, .088, .33)):
        roll((x, top(x) + rad + up, .02), (x + r.uniform(-.015, .015), top(x) + rad + up, z1), rad, cloth(r.choice(FABRICS)), r, up == 0 and x < -.55)
    # A bundle knotted up in its own wrapper.
    bx, by = -.27, top(-.27)
    rows = []
    for j in range(13):
        t = j / 12
        rad = math.sin(math.pi * (.12 + .8 * t)) * (1 - .25 * t)
        rows.append([(bx + math.cos(a) * .165 * rad * (1 + .08 * math.sin(a * 5 + t * 7)), by + .2 * t - .015 * math.sin(math.pi * t) * math.cos(a * 4), .16 + math.sin(a) * .14 * rad * (1 + .06 * math.sin(a * 3 + 1))) for a in (TAU * k / 24 for k in range(24))])
    sheet(rows, cloth('denim'), closed=True)
    for side in (-1, 1):  # the ears of the knot
        tube([(bx, by + .19, .16), (bx + side * .045, by + .245, .165), (bx + side * .1, by + .225, .18)], lambda t: .03 * (1 - t) + .007, cloth('denim'), 8)
    tube([(bx + math.cos(a) * .045, by + .192, .16 + math.sin(a) * .045) for a in (TAU * k / 16 for k in range(17))], .014, cloth('denim'), 8)
    # A long low fold with a thicker one slewed across it.
    y = pile(.05, top(.05), .025, .31, .29, 3, r, .03)
    folded(.07, y, .05, .27, .21, .06, cloth('check'), r, .28)
    # A carton of offcuts.
    y = top(.37)
    board = plain('paper-carton', '#8a6b42', .95)
    plank(.37, y + .075, .16, .25, .15, .25, board)
    for side, lift in ((-1, .02), (1, -.035)):
        v = [(.37 + side * .125, y + .15, z) for z in (.035, .285)] + [(.37 + side * .21, y + .15 + lift, z) for z in (.285, .035)]
        common.mesh('flap', v, [(0, 1, 2, 3)], [[(p[0], p[2]) for p in v]], board, False)
    for k in range(3):
        folded(.37 + r.uniform(-.02, .02), y + .14 + k * .022, .06, .26, .19, .026, cloth(r.choice(FABRICS)), r, r.uniform(-.3, .3))
    plank(.37, y + .08, .2865, .09, .055, .002, plain('paper-ticket', '#d9cfae', .9))
    # The far end: a stack that has slumped forward, its top lengths trailing over the lip.
    y = top(.7)
    for i in range(4):
        h = r.uniform(.035, .055)
        folded(.69 + r.uniform(-.02, .02), y, .03, .31 + i * .006, .33 - i * .012, h, cloth(r.choice(FABRICS)), r, r.uniform(-.05, .05))
        y += h + .001
    for x0, wide, fall, fabric in ((.58, .17, .24, 'floral'), (.86, .09, .13, 'white')):
        rows = []
        for j in range(17):
            t = j / 16
            if t < .4:
                pz, py = .2 + t / .4 * .14, y + .006 - .02 * (t / .4) ** 3
            else:
                pz, py = .34 + .022 * math.sin((t - .4) * 5), y - .014 - (t - .4) / .6 * fall
            rows.append([(x0 + wide * i / 8 + .012 * math.sin(t * 9 + i), py + .006 * math.sin(i * 1.8 + t * 4), pz + .014 * math.sin(i * 1.5 + 2) * t) for i in range(9)])
        sheet(rows, cloth(fabric))
    pile(.96, top(.93), .03, .28, .17, 3, r, .04)


def stackshelf():
    r = random.Random(19)
    for x in (-.42, 0, .42):
        plank(x, .95, .18, .028, 1.9, .34, timber())
    string, ticket = plain('cotton-string', '#8a7a58', .9), plain('paper-ticket', '#d9cfae', .9)
    for k, z in enumerate((.08, .42, .76, 1.1, 1.44, 1.78)):
        plank(0, z, .18, .87, .022, .345, timber())
        for side, x in enumerate((-.21, .21)):
            y = z + .012
            if (k, side) in ((1, 1), (4, 0)):  # short ends rolled and stuffed in
                for i, (dx, up, rad) in enumerate(((-.12, 0, .062), (.01, 0, .048), (.115, 0, .056), (-.055, .095, .044), (.062, .082, .04))):
                    roll((x + dx, y + rad + up, .03), (x + dx + r.uniform(-.03, .03), y + rad + up, r.uniform(.28, .35)), rad, cloth(r.choice(FABRICS)), r, i == 2)
                continue
            count = r.randint(3, 6) if z < 1.7 else r.randint(1, 3)
            slide = r.uniform(-.008, .008)
            for i in range(count):
                h = .042 * r.uniform(.6, 1.45)
                wide = .355 * r.uniform(.8, 1.0)
                fabric = cloth(r.choice(FABRICS))
                px = x + slide * i + r.uniform(-.016, .016) * (wide < .34)
                front = .325 + r.uniform(-.055, .02)
                if y + h > z + .32:
                    break
                folded(px, y, .035, front, wide, h, fabric, r, r.uniform(-.09, .09), r.uniform(.5, 1.4))
                if (i == 0 and r.random() < .45) or (k, side, i) == (3, 0, 2):  # a layer come undone, over the lip
                    tx, tw, drop = px + r.uniform(-.08, .05), r.uniform(.07, .14), r.uniform(.06, .17)
                    lip = .357
                    rows = []
                    for j in range(13):
                        t = j / 12
                        pz = front - .05 + min(1, t * 2.4) * (lip - front + .05)
                        py = y + h * .35 if pz < lip - .012 else y + h * .35 - max(0, t - .4) / .6 * drop - .004
                        rows.append([(tx + tw * (m / 6 - .5) * (1 - .35 * t * t) + .014 * math.sin(t * 7 + m) * t, py + .006 * math.sin(m * 2 + t * 5), pz + .012 * math.sin(m * 1.7 + 1) * t) for m in range(7)])
                    sheet(rows, fabric)
                    tube(rows[-1], .0022, fabric, 5)
                y += h + .001
                if i == count - 1 and (k + side) % 3 == 0:  # a tied parcel of work, ticketed
                    for dx in (-.07, .08):
                        tube([(px + dx, z + .014, front + .004), (px + dx, y + .004, front + .002), (px + dx, y + .006, .05)], .0022, string, 4)
                    tube([(px + .08, y, front + .004), (px + .1, y - .06, front + .024)], .001, string, 3)
                    plank(px + .1, y - .085, front + .024, .036, .05, .002, ticket)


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


def slack(foot, top, radius, finish, r, bow):
    """A bolt stood on end a long while: it bends, the lower laps spread and wrinkle, the outer lap's edge spirals up
    it and the wound layers show at the head."""
    a, b = Vector(foot), Vector(top)
    d = (b - a).normalized()
    up = Vector((0, 0, 1))
    up = (up - d * up.dot(d)).normalized()
    side = d.cross(up)
    phase = r.uniform(0, TAU)
    centre = lambda t: a.lerp(b, t) - up * bow * math.sin(math.pi * t) + side * .009 * math.sin(t * 5 + phase)

    def radial(t, ang, out=0.0):
        rad = radius * (1 + .2 * max(0, 1 - t * 7) + .045 * math.sin(t * 13 + ang * 2 + phase) + .09 * noise.noise(Vector((math.cos(ang) * 1.5, t * 14, phase + math.sin(ang))))
                        - .09 * max(0, math.sin(t * 46 + phase + ang)) ** 8 * max(0, 1 - abs(t - .45) * 3))
        return tuple(centre(t) + (up * math.cos(ang) + side * math.sin(ang)) * (rad + out))
    rows = [[radial(j / 40, TAU * k / 28) for k in range(28)] for j in range(41)]
    sheet(rows, finish, closed=True)
    # The last lap: a free edge wandering up the face, standing just off the cloth, with its own thickness.
    lap = lambda t: -.5 + 1.5 * t + .16 * math.sin(t * 11 + phase)
    sheet([[radial(t, lap(t) - .02, .0015), radial(t, lap(t) + .42 + .16 * math.sin(t * 7), .006 + .006 * math.sin(t * 9 + phase) ** 2)] for t in (j / 40 for j in range(41))], finish)
    tube([radial(j / 40, lap(j / 40) + .42 + .16 * math.sin(j / 40 * 7), .006 + .006 * math.sin(j / 40 * 9 + phase) ** 2) for j in range(41)], .0022, finish, 5)
    # The head: the card core standing out of a spiral of layers.
    head = centre(1)
    spiral = []
    for k in range(121):
        t = k / 120
        rad = radius * (.97 - .66 * t)
        ang = t * TAU * 4.3 + phase
        spiral.append(head + (up * math.cos(ang) + side * math.sin(ang)) * rad + d * (.004 + .012 * t))
    edge = plain('fold-shadow', '#3a332b', .95)
    tube([p + d * .0015 for p in spiral], .0014, edge, 4)
    for k in range(0, 112, 1):
        a0, a1 = spiral[k], spiral[min(120, k + 28)]
        common.mesh('lap', [tuple(a0), tuple(spiral[k + 1]), tuple(spiral[min(120, k + 29)]), tuple(a1)], [(0, 1, 2, 3)], [[(0, 0), (.05, 0), (.05, .05), (0, .05)]], finish, True)
    tube([head - d * .01, head + d * .05], radius * .27, plain('card', '#a98a5c', .9), 14)
    tube([head + d * .0502, head + d * .0512], radius * .15, plain('core-dark', '#1d160f', 1), 10)


def leanbolts():
    r = random.Random(31)
    for i, (fabric, radius, high) in enumerate((('denim', .06, 1.58), ('white', .045, 1.86), ('floral', .066, 1.44), ('khaki', .037, 1.71))):
        x = -.2 + i * .135
        slack((x + (.085, .03, .06, -.01)[i], .012, .3 + (.02, -.04, .045, -.01)[i]), (x - (.02, .05, .0, .045)[i], high, .085), radius, cloth(fabric), r, (.028, .065, .022, .075)[i])
    # A length pulled off the end roll and left lying on the floor, rumpled into folds.
    rows = []
    for j in range(34):
        t = j / 33
        y = .66 * max(0, 1 - t * 1.55) ** 1.7 + .008
        z = .2 + .06 * min(1, t * 1.55) + .28 * max(0, t - .35)
        low = min(1, t * 2.2)
        rows.append([(.13 + .23 * (i / 12) + .05 * t * math.sin(t * 9 + i * .2),
                      y + low * (.022 * max(0, math.sin(t * 24 + i * .55)) ** 2 + .012 * abs(math.sin(i * 1.1 + t * 5))),
                      z + .016 * math.sin(i * 1.4 + t * 7)) for i in range(13)])
    sheet(rows, cloth('khaki'))
    for edge in (rows[-1], [a[0] for a in rows], [a[-1] for a in rows]):
        tube(edge, .0026, cloth('khaki'), 5)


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
