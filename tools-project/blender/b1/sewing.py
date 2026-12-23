# The 3/F sewing workshop's cloth: finished garments on their hangers. Each node is built in its own prop coordinates
# (y up, front +z) and stands in for the drawn prop of the same name in rooms/sewing-workshop.
#   python tools-project/blender/b1/sewing-maps.py
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/sewing.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import bpy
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
    def __init__(self, x, hook, z, turn, seed):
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
                deep = depth * (.35 + .65 * min(1, v * 5)) * (1 - .15 * v)
                # Pleats that wander and fork, and short slanting creases where the cloth has been handled.
                wander = noise.noise(Vector((c * 2.2, v * 3.5, phase)))
                fold = (math.sin(c * folds * 1.9 + phase + v * 2.2 + wander * 3) * .013 * min(1, v * 1.6) * (.6 + .8 * abs(wander))
                        + noise.noise(Vector((c * 7 + v * 9, v * 6 - c * 3, phase + s))) * .009)
                x = half * math.copysign(abs(c) ** .75, c) * (1 + .045 * math.sin(v * 9 + phase + c * 2) * v)
                z = deep * math.copysign(abs(s) ** .8, s) + fold
                y = top - v * long - abs(c) ** 2.2 * .048 * max(0, 1 - v * 7) + .012 * math.sin(c * 7 + phase) * max(0, v - .85) * 6
                row.append(self.p(x, y, z))
            rows.append(row)
        sheet(rows, finish, closed=True)
        tube(rows[-1] + [rows[-1][0]], .0055, finish, 6)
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
        for s in (-1, 1):
            self.sleeve(s, finish, .14, .1)
        band = trim or plain('frog', '#d8b45a', .5)
        tube([self.p(-.04, -.064, .022), self.p(0, -.076, .03), self.p(.04, -.064, .022)], .005, band, 6)
        tube([self.p(0, -.09, .027), self.p(.045, -.14, .042), self.p(.095, -.2, .037)], .003, band, 5)
        for k in (.25, .6, .92):
            x, y = .095 * k, -.09 - .11 * k
            z = .03 + .014 * min(1, k * 2)
            tube([self.p(x - .006, y - .006, z), self.p(x + .006, y + .006, z)], .0032, band, 6)

    def trousers(self, finish):
        self.hanger(.14, wire=True)
        tube([self.p(-.14, -.125, 0), self.p(.14, -.125, 0)], .006, plain('steel', '#9a9c96', .35, .7), 6)
        phase = self.r.uniform(0, TAU)
        for leg, shift in ((0, -.07), (1, .07)):
            rows = []
            for j in range(41):
                # Down the back, over the bar, down the front.
                t = j / 40
                if t < .45:
                    y, z = -.6 + (t / .45) * .47, -.016 - .006 * (1 - t / .45)
                elif t < .55:
                    a = (t - .45) / .1 * math.pi
                    y, z = -.125 + .014 * math.sin(a) - .005, -.016 * math.cos(a)
                else:
                    y, z = -.13 - (t - .55) / .45 * .52, .016 + .006 * (t - .55)
                rows.append([self.p(shift * 1.25 + (i / 8 - .5) * .165 * (1 + .12 * abs(y)), y,
                                    z + .007 * math.sin(i * 1.7 + phase + y * 9) * min(1, -y * 3 - .3) + (.008 if i == 4 else 0) * (1 if z > 0 else -1))
                             for i in range(9)])
            sheet(rows, finish)
            for end in (rows[0], rows[-1]):
                tube(end, .0035, finish, 5)


def dresses():
    """The rail on the wall: two dresses, a blouse and a child's frock waiting to be fetched."""
    bamboo = plain('bamboo', '#a8874e', .55)
    tube([(-.46, 1.84, .1), (.46, 1.84, .1)], .012, bamboo, 10)
    for x in (-.43, .43):
        tube([(x, 1.84, 0), (x, 1.84, .1)], .01, plain('wood-bracket', '#5a3a22', .7), 6)
        tube([(x, 1.84, .001), (x, 1.84, .012)], .028, plain('wood-bracket', '#5a3a22', .7), 10)
    # Spread out, each half before the next, so none runs through another.
    Garment(-.3, 1.84, .13, .2, 3).dress(cloth('floral'), .92)
    Garment(.01, 1.84, .1, .14, 5).shirt(cloth('rose'), .56)
    Garment(.31, 1.84, .13, .22, 8).dress(cloth('floralblue'), .84)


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
    work = [('shirt', 'white', .62), ('shirt', 'stripe', .6), ('dress', 'floral', .86), ('trousers', 'khaki', 0), ('shirt', 'check', .64),
            ('dress', 'sage', .8), ('trousers', 'denim', 0), ('shirt', 'ochre', .58), ('dress', 'floralblue', .9)]
    for i, (kind, fabric, long) in enumerate(work):
        x = -.64 + i * .16 + r.uniform(-.015, .015)
        g = Garment(x, 2.05, .24, .72 + r.uniform(-.1, .1), 20 + i)
        if kind == 'shirt':
            g.shirt(cloth(fabric), long, pocket=i % 2 == 0)
        elif kind == 'dress':
            g.dress(cloth(fabric), long)
        else:
            g.trousers(cloth(fabric))


PARTS = {'sw-dresses': dresses, 'sw-rail': rail}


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
