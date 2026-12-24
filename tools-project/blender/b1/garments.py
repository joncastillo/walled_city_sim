# Shaped garments and draped cloth, shared by the 3/F sewing workshop (sewing.py) and the homes (acu.py).
import math, random
import common
from mathutils import Vector, noise

TAU = math.tau
mats = {}


def cloth(name):
    if name not in mats:
        mats[name] = common.material('sw-' + name, '#ffffff', .93, image='tools-project/blender/b1/maps/sw-%s.png' % name)
    return mats[name]


def plain(name, color, rough=.8, metal=0.0):
    if name not in mats:
        mats[name] = common.material('sw-' + name, color, rough, metal)
    return mats[name]


def sheet(rows, finish, uv=.3, closed=False):
    """rows of game points, all the same length; UVs run in metres along each row and down the columns."""
    n = len(rows[0])
    verts = [p for row in rows for p in row]
    # One set of widths for every row, so woven stripes hang straight.
    run = [0.0]
    for i in range(n):
        run.append(run[-1] + sum((Vector(row[(i + 1) % n]) - Vector(row[i])).length for row in rows) / len(rows))
    us = [run] * len(rows)
    vs = [[0.0] * n]
    for a, b in zip(rows, rows[1:]):
        vs.append([vs[-1][i] + (Vector(b[i]) - Vector(a[i])).length for i in range(n)])
    faces, uvs = [], []
    for j in range(len(rows) - 1):
        for i in range(n if closed else n - 1):
            k = (i + 1) % n
            faces.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
            uvs.append([(us[j][i] / uv, -vs[j][i] / uv), (us[j][i + 1] / uv, -vs[j][k] / uv),
                        (us[j + 1][i + 1] / uv, -vs[j + 1][k] / uv), (us[j + 1][i] / uv, -vs[j + 1][i] / uv)])
    return common.mesh('cloth', verts, faces, uvs, finish)


def tube(points, radius, finish, sides=8, uv=.3):
    pts = [Vector(p) for p in points]
    rows, up = [], None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        up = d.orthogonal().normalized() if up is None else (up - d * up.dot(d)).normalized()
        side = d.cross(up)
        r = radius(i / (len(pts) - 1)) if callable(radius) else radius
        rows.append([tuple(p + up * math.cos(TAU * k / sides) * r + side * math.sin(TAU * k / sides) * r) for k in range(sides)])
    return sheet(rows, finish, uv, closed=True)


def along(profile, v):
    for (a, x), (b, y) in zip(profile, profile[1:]):
        if a <= v <= b:
            return x + (y - x) * (v - a) / (b - a)
    return profile[-1][1]


class Garment:
    """One garment hung at (x, hook, z), turned about its hanger so a full rail shows fronts and sides."""
    def __init__(self, x, hook, z, turn, seed, bar=None, full=1.0, hem=0.0):
        self.bar, self.full, self.hem = bar, full, hem  # full deepens the body; hem is a turned band's radius
        # Soft garments drape: deeper folds, sleeves that fall and a collar that stands. 0 keeps the flat cut.
        self.soft = 0
        self.o = Vector((x, hook, z))
        self.c, self.s = math.cos(turn), math.sin(turn)
        self.r = random.Random(seed)

    def p(self, x, y, z):
        return (self.o.x + x * self.c + z * self.s, self.o.y + y, self.o.z - x * self.s + z * self.c)

    def hanger(self, half, wire=False):
        steel = plain('steel', '#9a9c96', .35, .7)
        wood = plain('wood-hanger', '#8a5c34', .5)
        bow = [self.p((i / 10 - .5) * 2 * half, -.075 - (abs(i / 10 - .5) * 2) ** 1.6 * .045, 0) for i in range(11)]
        tube(bow, .004 if wire else .009, steel if wire else wood, 6)
        if wire:
            tube([bow[0], self.p(0, -.125, 0), bow[-1]], .003, steel, 5)
        neck = [self.p(0, -.075, 0), self.p(0, -.035, 0), self.p(.018, -.018, 0), self.p(.022, .006, 0), self.p(.004, .02, 0), self.p(-.016, .008, 0)]
        if self.bar:  # the hook goes right over a pole or nail of this radius running along x, and rests on it
            r = self.bar + .0032
            neck = [self.p(0, -.075, 0)] + [(self.o.x, self.o.y + math.cos(a) * r, self.o.z + math.sin(a) * r)
                                            for a in (math.radians(d) for d in range(180, -100, -20))]
        tube(neck, .003, steel, 5)

    def body(self, finish, long, widths, depth=.048, folds=6, top=-.068):
        phase = self.r.uniform(0, TAU)
        n, rows = 40, []
        for j in range(33):
            v = j / 32
            row = []
            for k in range(n):
                a = TAU * k / n
                c, s = math.cos(a), math.sin(a)
                # Flat as hung cloth is: nearly a slab at the shoulders, falling into deeper pleats toward the hem.
                half = along(widths, v)
                deep = depth * self.full * (.35 + .65 * min(1, v * 5)) * (1 - .15 * v)
                # Pleats that wander and fork, and short slanting creases where the cloth has been handled.
                wander = noise.noise(Vector((c * 2.2, v * 3.5, phase)))
                fold = (math.sin(c * folds * 1.9 + phase + v * 2.2 + wander * 3) * .019 * min(1, v * 1.6) * (.6 + .8 * abs(wander))
                        + noise.noise(Vector((c * 7 + v * 9, v * 6 - c * 3, phase + s))) * .009)
                if self.soft:
                    # Long falls from the shoulders and hips, drifting as they drop, and drag creases at the waist.
                    hang = 1 - abs(math.sin(c * 7.5 + phase + wander * 2.2 + v * 1.3)) ** .6
                    waist = math.exp(-((v - .34) / .09) ** 2)
                    fold += self.soft * (-.016 * hang * min(1, v * 2.2) + .007 * waist * math.sin(v * 95 + c * 9 + wander * 5))
                x = half * math.copysign(abs(c) ** .75, c) * (1 + .045 * math.sin(v * 9 + phase + c * 2) * v)
                z = deep * math.copysign(abs(s) ** .8, s) + fold
                y = top - v * long - abs(c) ** 2.2 * .048 * max(0, 1 - v * 7) + .012 * math.sin(c * 7 + phase) * max(0, v - .85) * 6
                row.append(self.p(x, y, z))
            rows.append(row)
        sheet(rows, finish, closed=True)
        tube(rows[-1] + [rows[-1][0]], self.hem or .0055, finish, 6)
        if self.hem:  # the turned-up band, stood a little proud, with its line of stitching
            for row, out in ((rows[-2], .0045), (rows[-3], .0025)):
                middle = sum((Vector(p) for p in row), Vector()) / len(row)
                proud = [tuple(Vector(p) + (Vector(p) - middle).normalized() * out) for p in row]
                tube(proud + proud[:1], .0022 if out < .003 else .004, finish if out > .003 else plain('stitch', '#6d6250', .9), 5)
        return phase

    def sleeve(self, side, finish, shoulder, long, cuff=None):
        """Flat as an empty sleeve hangs, its head sewn into the shoulder slope and a crease or two at the elbow."""
        sway, phase = self.r.uniform(-.015, .02), self.r.uniform(0, TAU)
        rows, steps = [], 22
        for i in range(steps + 1):
            t = i / steps
            join = min(1, t * 6)
            cx = side * (shoulder - .045 + .058 * join - .016 * t + .006 * math.sin(t * 9 + phase))
            cy = -.108 - t * long
            cz = .004 + sway * t + .008 * math.sin(t * 11 + phase)
            wide = (.026 + .014 * join - .013 * t) * (1 + .09 * math.sin(t * 23 + phase))
            deep = .007 + .011 * join * (1 - .4 * t)
            row = []
            for k in range(16):
                a = TAU * k / 16
                crease = .004 * math.sin(a * 3 + t * 17 + phase) * join
                # The head follows the shoulder, higher on the inner side.
                tilt = -side * math.cos(a) * .022 * (1 - join)
                row.append(self.p(cx + math.cos(a) * wide, cy + tilt, cz + math.sin(a) * deep + crease))
            rows.append(row)
        sheet(rows, finish, closed=True)
        tube(rows[-1] + [rows[-1][0]], .0045, cuff or finish, 5)

    def capsleeve(self, side, finish, band):
        """A short sleeve with nothing in it: it leaves the shoulder and falls against the side."""
        phase, rows = self.r.uniform(0, TAU), []
        for i in range(13):
            t = i / 12
            row = []
            for k in range(20):
                a = TAU * k / 20
                wide = (.02 - .006 * t) * (1 + .18 * math.sin(a * 3 + phase + t * 4))
                deep = .024 - .008 * t + .004 * math.sin(a * 2 + t * 9)
                cx = side * (.104 + .026 * math.sin(t * math.pi * .55) - .006 * t * t)
                # The hem is cut on the slant, longer at the back of the arm.
                cy = -.1 - t * (.086 + .016 * math.cos(a) * side) - (1 - t) * .016 * math.cos(a) * side
                row.append(self.p(cx + math.cos(a) * wide, cy, .002 + math.sin(a) * deep))
            rows.append(row)
        sheet(rows, finish, closed=True)
        tube(rows[-1] + [rows[-1][0]], .0032, band, 6)

    def standing_collar(self, finish, band):
        rows = []
        for j in range(4):
            v = j / 3
            rows.append([self.p(math.sin(a) * (.047 - .008 * v), -.07 + .036 * v - .012 * max(0, math.cos(a)) ** 6 * v,
                                math.cos(a) * (.027 - .006 * v)) for a in (math.radians(8 + 344 * i / 28) for i in range(29))])
        sheet(rows, finish)
        for row in (rows[0], rows[-1]):
            tube(row, .0028, band, 6)

    def collar(self, finish, depth=.036):
        for s in (-1, 1):
            flap = [[self.p(0, -.066, depth * .5), self.p(s * .05, -.06, depth * .35)], [self.p(s * .012, -.098, depth + .012), self.p(s * .072, -.108, depth + .004)]]
            sheet(flap, finish)

    def buttons(self, count, start, step, z, x=0.0):
        button = plain('button', '#d8cdb0', .35)
        for i in range(count):
            y = start - i * step
            tube([self.p(x, y, z - .004), self.p(x, y, z + .006)], lambda t: .009 * (1 - .5 * t), button, 8)

    def placket(self, finish, top, long, z):
        rows = [[self.p(-.014, top - long * i / 12, z), self.p(.014, top - long * i / 12, z + .001)] for i in range(13)]
        sheet(rows, finish)

    def shirt(self, finish, long=.62, pocket=True):
        self.hanger(.165)
        self.body(finish, long, [(0, .045), (.07, .175), (.16, .19), (.4, .165), (1, .18)])
        for s in (-1, 1):
            self.sleeve(s, finish, .19, .5)
        self.collar(finish)
        self.placket(finish, -.1, long - .06, .052)
        self.buttons(5, -.14, (long - .12) / 5, .055)
        if pocket:
            rows = [[self.p(.04 + i * .025, -.21 - j * .1 - (.012 if j and i == 2 else 0), .053) for i in range(5)] for j in range(2)]
            sheet(rows, finish)
            tube(rows[0], .003, finish, 5)

    def dress(self, finish, long=.9, trim=None):
        self.hanger(.115, wire=True)
        self.body(finish, long, [(0, .042), (.06, .135), (.13, .14), (.2, .12), (.36, .092), (.52, .14), (.78, .13), (1, .14)], folds=7)
        if self.soft:
            for s in (-1, 1):
                self.capsleeve(s, finish, trim or plain('frog', '#d8b45a', .5))
            self.standing_collar(finish, trim or plain('frog', '#d8b45a', .5))
        else:
            for s in (-1, 1):
                self.sleeve(s, finish, .14, .1)
        band = trim or plain('frog', '#d8b45a', .5)
        tube([self.p(-.04, -.064, .022), self.p(0, -.076, .03), self.p(.04, -.064, .022)], .005, band, 6)
        tube([self.p(0, -.09, .027), self.p(.045, -.14, .042), self.p(.095, -.2, .037)], .003, band, 5)
        for k in (.25, .6, .92):
            x, y = .095 * k, -.09 - .11 * k
            z = .03 + .014 * min(1, k * 2)
            tube([self.p(x - .006, y - .006, z), self.p(x + .006, y + .006, z)], .0032, band, 6)

    def qipao(self, finish, long=.9, trim=None):
        """A cheongsam: full cap sleeves, a stand collar, the flap closing piped to the side and knotted frogs on it,
        piping round the hem and up the side slits."""
        self.hanger(.115, wire=True)
        widths = [(0, .045), (.06, .14), (.13, .148), (.2, .126), (.36, .096), (.52, .142), (.78, .128), (1, .138)]
        self.body(finish, long, widths, folds=7)
        band = trim or plain('frog', '#d8b45a', .5)
        for s in (-1, 1):  # the cap over each shoulder, gathered so it stands away, open underneath
            rows = []
            for i in range(7):
                t = i / 6
                row = []
                for k in range(17):
                    a = math.pi * (k / 16 * 1.3 - .15)  # from behind, over the shoulder, to the front
                    wide = .03 + .025 * math.sin(t * math.pi * .62)
                    pucker = .006 * math.sin(k * 2.6 + t * 3) * t
                    cx = s * (.085 + .066 * t + .006 * math.sin(a))
                    cy = -.096 - t * .07 + math.sin(a) * .016 * (1 - t * .4) + pucker
                    row.append(self.p(cx, cy, -math.cos(a) * wide * self.full + pucker))
                rows.append(row)
            sheet(rows, finish)
            tube(rows[-1], .0052, band, 6)
        collar = [[self.p(math.sin(a) * .04, -.066 - .004 * math.cos(a) + up, math.cos(a) * .024 + .004) for a in (TAU * k / 24 + .12 for k in range(23))] for up in (0, .034)]
        sheet(collar, finish)
        for row in collar:
            tube(row, .0035, band, 6)

        def front(y):
            v = max(0, min(1, (-.068 - y) / long))
            return .048 * self.full * (.35 + .65 * min(1, v * 5)) * (1 - .15 * v) + .02
        closing = [(.0, -.078), (.022, -.102), (.055, -.118), (.085, -.15), (.102, -.19), (.11, -.235)]
        tube([self.p(x, y, front(y)) for x, y in closing], .0042, band, 6)
        for x, y in ((.004, -.085), (.072, -.135), (.11, -.235)):
            z = front(y) + .006
            tube([self.p(x, y, z - .008), self.p(x, y, z + .004), self.p(x, y, z + .011)], lambda t: (.006, .011, .004)[min(2, int(t * 2.99))], band, 10)
            for side in (-1, 1):  # the coiled ends of the braid
                for rad, out in ((.0085, .02), (.004, .02)):
                    ring = [self.p(x + side * out * .8 + math.cos(a) * rad, y - side * out * .55 + math.sin(a) * rad, z) for a in (TAU * k / 14 for k in range(15))]
                    tube(ring, .0022, band, 5)
                tube([self.p(x, y, z), self.p(x + side * .012, y - side * .008, z)], .0032, band, 5)
        for side in (-1, 1):  # the slit, piped
            tube([self.p(side * along(widths, .74 + .26 * i / 6) * .8, -.068 - long * (.74 + .26 * i / 6), front(-.068 - long * (.74 + .26 * i / 6)) - .006) for i in range(7)], .0032, band, 6)

    def trousers(self, finish, long=.66):
        """Clipped up by the waistband: the seat, the crotch and two legs hanging apart, each with its pressed crease
        and turned hem."""
        self.hanger(.14, wire=True)
        steel = plain('steel', '#9a9c96', .35, .7)
        tube([self.p(-.135, -.122, 0), self.p(.135, -.122, 0)], .005, steel, 6)
        for x in (-.1, .1):
            tube([self.p(x, -.114, 0), self.p(x, -.152, 0)], .009, steel, 6)
        phase = self.r.uniform(0, TAU)
        top, rise = -.14, .22

        def ring(cx, y, wide, deep, v, n=28):
            row = []
            for k in range(n):
                a = TAU * k / n
                c, s = math.cos(a), math.sin(a)
                fold = noise.noise(Vector((c * 3 + cx * 9, v * 7, s * 3 + phase))) * .009 * min(1, v * 3)
                press = .005 * max(0, 1 - abs(c) * 5) * math.copysign(1, s)
                row.append(self.p(cx + c * wide + fold * .6, y + fold * .4, math.copysign(abs(s) ** .8, s) * deep + fold + press))
            return row
        seat = [ring(0, top - rise * j / 8, .122 + .014 * math.sin(j / 8 * 2.4), .02 + .012 * math.sin(j / 8 * 3), j / 8 * .4, 40) for j in range(9)]
        sheet(seat, finish, closed=True)
        for row in (seat[0], seat[1]):
            tube(row + [row[0]], .0038, finish, 5)
        tube([self.p(0, top - .03, .024), self.p(0, top - .17, .033), self.p(.012, top - rise + .015, .03)], .0028, finish, 5)
        for side in (-1, 1):
            rows, sway = [], self.r.uniform(-.012, .02)
            for j in range(23):
                v = j / 22
                cx = side * (.069 + .022 * v + sway * v * v)
                rows.append(ring(cx, top - rise + .04 - v * (long - rise + .04), .067 - .02 * v, .026 - .012 * v, .35 + v))
            sheet(rows, finish, closed=True)
            for row in (rows[-1], rows[-3]):
                tube(row + [row[0]], .0036, finish, 5)


    def vest(self, finish, long=.52):
        """A cotton singlet: narrow straps, deep neck and armholes, soft gravity folds below."""
        self.hanger(.125, wire=True)
        phase = self.r.uniform(0, TAU)
        for side in (1, -1):
            rows = []
            for j in range(25):
                v = j / 24
                row = []
                for i in range(29):
                    s = i / 14 - 1
                    strap = 1 - min(1, abs(abs(s) - .62) / .2)
                    scoop = max(0, 1 - (s / .5) ** 2) * (.13 if side > 0 else .08)
                    arm = max(0, abs(s) - .72) / .28 * .15
                    top = -.078 - abs(s) * .045 - (1 - strap) * max(scoop, arm)
                    half = .112 + .03 * min(1, v * 2.6) + .006 * math.sin(v * 9 + phase)
                    y = top - v * (long + top + .078)
                    fold = (math.sin(s * 8 + phase + v * 2) * .012 + noise.noise(Vector((s * 4, v * 5, phase))) * .008) * min(1, v * 2)
                    if self.soft:  # a few deep falls from under the straps, opening toward the hem
                        fold -= self.soft * .02 * (1 - abs(math.sin(s * 5.2 + phase + noise.noise(Vector((s * 2, v * 2.5, phase))) * 2)) ** .6) * min(1, v * 1.6)
                    row.append(self.p(s * half, y, side * (.012 + .014 * (1 - s * s)) + fold))
                rows.append(row)
            sheet([row[::-side] for row in rows], finish)  # each face looks away from the other
            for edge in (rows[0], rows[-1], [r[0] for r in rows], [r[-1] for r in rows]):
                tube(edge, .0038, finish, 5)


def peg(x, y, z):
    """A wooden clothes peg gripping a line at (x, y, z): two tapered slats and the wire spring."""
    wood = plain('wood-peg', '#c39b62', .65)
    for s in (-1, 1):
        tube([(x, y - .028, z + s * .0032), (x, y - .004, z + s * .0046), (x, y + .008, z + s * .0026), (x, y + .03, z + s * .0075)],
             lambda t: .0044 - .0012 * t, wood, 5)
    spring = plain('steel', '#9a9c96', .35, .7)
    tube([(x + .0052 * math.cos(a * math.pi / 6), y + .006 + .0052 * math.sin(a * math.pi / 6), z) for a in range(13)], .0011, spring, 4)


def over_line(x, y, z, width, front, back, finish, seed, pegged=True, uv=.3):
    """Cloth thrown over a line running along x at (y, z) and hanging down both sides: it lies on the line, and folds
    open wider the further they fall. front and back are the two drops."""
    r = random.Random(seed)
    phase = r.uniform(0, TAU)
    n, rows = 30, []
    total = front + back
    for j in range(45):
        d = j / 44 * total - front  # signed distance along the cloth from the line
        low = abs(d)
        side = 1 if d < 0 else -1
        row = []
        for i in range(n + 1):
            u = i / n
            fold = (math.sin(u * 17 + phase + low * 4) * .65 + math.sin(u * 31 - phase * 2 - low * 7) * .35)
            grow = min(1, low / .2)
            wrap = .0075 * min(1, low / .012)
            sag = .01 * math.sin(u * math.pi) * max(0, 1 - low / .1) if pegged else 0
            row.append((x + (u - .5) * width * (1 - .08 * grow + .04 * math.sin(low * 11 + phase) * grow) + .008 * noise.noise(Vector((u * 5, d * 7, phase))),
                        y + .0075 - low - sag + (.012 * math.sin(u * 9 + phase) + .007 * noise.noise(Vector((u * 8, phase, side)))) * grow * (low / max(front, back)),
                        z + side * wrap + fold * .019 * grow + noise.noise(Vector((u * 9, low * 9, phase + side))) * .007 * grow))
        rows.append(row)
    sheet(rows, finish, uv)
    for edge in (rows[0], rows[-1], [a[0] for a in rows], [a[-1] for a in rows]):
        tube(edge, .0028, finish, 5)
    if pegged:
        for e in (-.42, .42):
            peg(x + e * width, y + .006, z)


def pinned(x, y, z, width, long, finish, seed, flare=1.0, notch=0.0, uv=.3):
    """A small piece hung by two pegs at its top corners: the top edge droops between them and the folds run down from
    the pegs. notch splits the foot into two legs (shorts, drawers), as a share of the drop."""
    r = random.Random(seed)
    phase = r.uniform(0, TAU)
    n, rows = 28, []
    for j in range(31):
        v = j / 30
        row = []
        for i in range(n + 1):
            u = i / n
            s = u * 2 - 1
            drop = long * v
            if notch and v > 1 - notch and abs(s) < .5 * (v - 1 + notch) / notch:
                drop = long * (1 - notch + .5 * abs(s) * notch * 2)
            droop = .022 * (1 - s * s) * (1 - v) + .008 * math.sin(u * 13 + phase) * v
            fold = (math.sin(u * math.pi * 5 + phase * .3) * .016 + noise.noise(Vector((u * 7, v * 6, phase))) * .01) * (.25 + v * .75)
            row.append((x + s * width / 2 * (1 + (flare - 1) * v - .1 * math.sin(v * math.pi)), y - .006 - drop - droop, z + fold + .006))
        rows.append(row)
    sheet(rows, finish, uv)
    for edge in (rows[0], rows[-1], [a[0] for a in rows], [a[-1] for a in rows]):
        tube(edge, .003, finish, 5)
    for e in (-1, 1):
        peg(x + e * width * .46, y, z)


def sock(x, y, z, finish, trim, turn, seed):
    """A knitted sock hung by its ribbed cuff from a peg on a line at (x, y, z): leg, heel, foot and closed toe."""
    c, s = math.cos(turn), math.sin(turn)
    r = random.Random(seed)
    path = [(0, -.004), (0, -.05), (.002, -.11), (.0, -.155), (.004, -.18), (.022, -.198), (.05, -.208), (.082, -.214), (.102, -.218), (.112, -.22)]
    wide = [.027, .025, .022, .023, .027, .024, .022, .024, .019, .004]
    rows = []
    for k in range(len(path)):
        (px, py), w = path[k], wide[k]
        a_, b_ = path[max(0, k - 1)], path[min(len(path) - 1, k + 1)]
        dx, dy = b_[0] - a_[0], b_[1] - a_[1]
        l = math.hypot(dx, dy) or 1
        nx, ny = -dy / l, dx / l
        row = []
        for q in range(18):
            t = TAU * q / 18
            rib = 1 + (.09 * abs(math.sin(t * 9)) if k < 2 else .05 * noise.noise(Vector((t * 3, k, seed))))
            ox = px + nx * math.cos(t) * w * rib
            oy = py + ny * math.cos(t) * w * rib
            oz = math.sin(t) * w * (.34 if k < 4 else .55) * rib
            row.append((x + ox * c + oz * s, y + oy, z - ox * s + oz * c))
        rows.append(row)
    sheet(rows[:3], trim, .12, closed=True)
    sheet(rows[2:8], finish, .12, closed=True)
    sheet(rows[7:], trim, .12, closed=True)
    for k in (0, 2):
        tube(rows[k] + [rows[k][0]], .0026, trim, 5)
    peg(x, y, z)
