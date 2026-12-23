# The rendered cheeks closing each flight's open side, after P38: stepped tops with a small projecting cap on every
# step, corners broken back to the mortar, streaks running down from the steps and grime along the foot.
# Heights follow world/kowloon/buildings/mei-building/stair-detail.ts.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/cheek.py
import os, sys, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
import common

TREAD, TURN, MID, LIP, WAIST = .2625, -4.85, -3.15, .06, .21
common.reset()
plaster = common.material('cheek', '#ffffff', .9, 0, 'tools-project/blender/b1/maps/cheek_flat.png')
nodes, links = plaster.node_tree.nodes, plaster.node_tree.links
bsdf = nodes['Principled BSDF']
texture = next(n for n in nodes if n.type == 'TEX_IMAGE')
paint = nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'Col'
mix = nodes.new('ShaderNodeMix')
mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
mix.inputs['Factor'].default_value = 1
links.new(texture.outputs['Color'], mix.inputs[6])
links.new(paint.outputs['Color'], mix.inputs[7])
links.new(mix.outputs[2], bsdf.inputs['Base Color'])


def fbm(x, y, z=0.0):
    return noise.noise(Vector((x, y, z))) + .5 * noise.noise(Vector((x * 2.7, y * 2.7, z + 5)))


class Build:
    def __init__(self):
        self.verts, self.colors, self.faces, self.uvs = [], [], [], []

    def add(self, p, tone):
        self.verts.append(p)
        self.colors.append(tone)
        return len(self.verts) - 1

    def face(self, ids):
        self.faces.append(ids)
        out = []
        for i in ids:
            x, y, z = self.verts[i]
            out.append(((x + z) / 1.3, y / 1.3))
        self.uvs.append(out)

    def grid(self, rows, flip=False):
        for a, b in zip(rows, rows[1:]):
            for i in range(len(a) - 1):
                q = (a[i], a[i + 1], b[i + 1], b[i])
                self.face(q[::-1] if flip else q)


def drips(seed):
    rnd = random.Random(seed * 7 + 3)
    out = []
    for i in range(22):
        out.append((rnd.uniform(-5.0, -2.1), rnd.uniform(.006, .03), rnd.uniform(.18, .9), rnd.uniform(.2, .6)))
    return out


def shade(x, y, drop, foot, seed):
    """drop is how far below the step top, foot how far above the bottom edge."""
    k = 1.0
    streak = max(0, fbm(x * 17 + seed, y * 1.6) - .12) * max(0, 1 - drop / .7)
    k -= .7 * streak
    k -= .55 * max(0, 1 - foot / .34) * (.5 + max(0, fbm(x * 9, y * 9, seed)))
    k -= .3 * max(0, fbm(x * 4.5, y * 4.5, seed + 3) - .25)
    k -= .3 * max(0, 1 - drop / .06) * (.4 + abs(fbm(x * 11, y * 5, seed)))
    for at, wide, long, deep in drips(seed):
        if abs(x - at) < wide * 3 and drop < long and x > -4.3:
            k -= deep * math.exp(-((x - at + .012 * fbm(y * 7, at)) / wide) ** 2) * (1 - drop / long)
    crack = abs(fbm(x * 3.1 + seed, y * 2.3))
    if crack < .018:
        k -= .35
    # Hand-height smears and a general grey cast, heavier toward the foot.
    k -= .24 * max(0, fbm(x * 2.2 + seed, y * 2.6, 9) + .15)
    k -= .35 * max(0, 1 - foot / .55) * max(0, fbm(x * 6, y * 3, seed + 7) + .2)
    k = max(.16, k) * .86
    return (k, k * (.95 - .08 * (1 - k)), k * (.88 - .18 * (1 - k)), 1)


def fallen(seed, x0, x1):
    """Where the render has dropped off: (x, height as a share of the face, half length, half height)."""
    rnd = random.Random(seed * 13 + 5)
    out = []
    span = x1 - x0
    for i in range(4):
        x = x0 + span * (i + rnd.uniform(.2, .8)) / 4
        out.append((x, rnd.choice((rnd.uniform(.82, 1.02), rnd.uniform(.25, .6))), rnd.uniform(.07, .17), rnd.uniform(.04, .085)))
    return out


def damage(patches, x, y, top, bottom, seed):
    """Below 1 inside a fallen patch, 1 on its ragged edge."""
    best = 9.0
    for px, share, wide, high in patches:
        py = bottom + (top - bottom) * share
        d = math.hypot((x - px) / wide, (y - py) / high)
        d += .42 * fbm(x * 23 + seed, y * 23, 2) + .2 * fbm(x * 71, y * 71, seed)
        best = min(best, d)
    return best


def brick(x, y, seed):
    """The brickwork behind: courses 62 mm high, dusty mortar between, no two bricks one colour."""
    course = math.floor(y / .062)
    along = (x + (course % 2) * .1) / .2
    mortar = (y / .062) % 1 < .17 or along % 1 < .05
    grit = 1 + .3 * fbm(x * 90, y * 90, seed)
    if mortar:
        return (.5 * grit, .45 * grit, .36 * grit, 1), .013
    k = grit * (.8 + .45 * random.Random(int(math.floor(along)) * 131 + course * 7 + seed).random())
    return (.5 * k, .21 * k, .12 * k, 1), .017 + .003 * fbm(x * 40, y * 40, 4)


def cheek(b, flight, z0, z1, top_of, bottom_of, x0, x1, seed, cover=None):
    rnd = random.Random(seed)
    edges = [x0, x1] + [flight[0] + flight[1] * i * TREAD for i in range(9)]
    xs = []
    cuts = sorted(set(round(e, 4) for e in edges if x0 - 1e-4 <= e <= x1 + 1e-4))
    for a, c in zip(cuts, cuts[1:]):
        n = max(2, int((c - a) / .0115))
        for i in range(n + 1):
            xs.append(a + (c - a) * min(max(i / n, .0015), .9985))
    rows = 36
    sides = []
    for z, out in ((z0, -1), (z1, 1)):
        patches = fallen(seed + out * 3, x0, x1)
        grid = []
        for r in range(rows + 1):
            line = []
            for x in xs:
                top, bottom = top_of(x), bottom_of(x)
                # Rows crowd toward the top edge, where the arris is rounded off.
                f = 1 - (1 - r / rows) ** 1.6
                y = bottom + (top - bottom) * f
                lumpy = .0035 * fbm(x * 8 + seed, y * 8) + .0015 * fbm(x * 31, y * 31, seed)
                soft = .009 if r == rows else .0025 if r == rows - 1 else 0
                at = z + out * (lumpy - soft)
                # Past the last step the half landing's slab ends on the middle line; stand just proud of its face.
                if cover is not None and out > 0 and x < cover + .01:
                    at = MID + .006
                tone = shade(x, y, top - y, y - bottom, seed)
                d = damage(patches, x, y, top, bottom, seed)
                if cover is not None and out > 0 and x < cover + .01:
                    d = 9
                if d < 1:
                    # The render's broken wall slopes back fast to the brick face.
                    edge = min(1, (1 - d) * 4)
                    face, deep = brick(x, y, seed)
                    shadow = .55 + .45 * min(1, (1 - d) * 2.2)
                    tone = tuple(c * shadow for c in face[:3]) + (1,) if edge > .5 else (.62, .57, .47, 1)
                    at = z - out * deep * edge
                elif d < 1.16:
                    # The lip left round a fall stands a little proud and shows clean, pale plaster.
                    lift = 1 - (d - 1) / .16
                    at += out * .0028 * lift
                    tone = tuple(min(1, c * (1 + .5 * lift)) for c in tone[:3]) + (1,)
                line.append(b.add((x, y - (.004 if r == rows else 0), at), tone))
            grid.append(line)
        sides.append(grid)
        b.grid(grid, out < 0)
    b.grid([sides[0][-1], sides[1][-1]])
    b.grid([sides[1][0], sides[0][0]])
    for i in (0, -1):
        b.grid([[row[i] for row in sides[0]], [row[i] for row in sides[1]]], i == 0)


def block(b, cx, cy, cz, sx, sy, sz, tone, rough, rnd):
    """A small chamfered, knocked-about stone."""
    ids = []
    for dx in (-1, 1):
        for dy in (-1, 1):
            for dz in (-1, 1):
                j = lambda: 1 - rnd.random() * rough
                ids.append(b.add((cx + dx * sx / 2 * j(), cy + dy * sy / 2 * j(), cz + dz * sz / 2 * j()), tone))
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        b.face([ids[i] for i in f])


def storey(n):
    low, h = (0, 2.88) if n == 0 else (2.88, 2.72)
    rise, half = h / 16, low + h / 2
    entry = -2.16 if n == 0 else -2.75
    end, head = TURN + 8 * TREAD, entry - 8 * TREAD
    b = Build()
    rnd = random.Random(61 + n)

    def top_a(x):
        i = int(math.floor((entry - x) / TREAD))
        return low + (min(7, max(0, i)) + 1) * rise + LIP if x >= head - 1e-4 else half + LIP

    def top_b(x):
        i = int(math.floor((x - TURN) / TREAD))
        return half + (min(7, max(0, i)) + 1) * rise + LIP

    foot_a = (lambda x: 0) if n == 0 else (lambda x: low + (entry - x) / TREAD * rise - WAIST)
    foot_b = lambda x: half + (x - TURN) / TREAD * rise - WAIST
    cheek(b, (entry, -1), MID - .05, MID - .001, top_a, foot_a, TURN, entry, 11 + n, head if head > TURN + .001 else None)
    cheek(b, (TURN, 1), MID + .001, MID + .05, top_b, foot_b, TURN, end, 23 + n)
    # A cap on every step, out past both faces, its front corner often broken away.
    for front, way, base, za, zb in ((entry, -1, low, MID - .05, MID - .001), (TURN, 1, half, MID + .001, MID + .05)):
        face, side = (za, -1) if way < 0 else (zb, 1)
        for i in range(8):
            x0 = front + way * i * TREAD
            y = base + (i + 1) * rise + LIP
            broken = rnd.random() < .4
            lead = rnd.uniform(.03, .08) if broken else -.008
            a, c = x0 + way * lead, x0 + way * (TREAD - .004)
            k = .5 + rnd.random() * .2
            z = (za + zb) / 2
            block(b, (a + c) / 2, y - .001, z, abs(c - a), .012, zb - za + .006, (k, k * .93, k * .85, 1), .16, rnd)
            if broken:
                for _ in range(9):
                    s = rnd.uniform(.008, .026)
                    block(b, x0 + way * rnd.uniform(0, lead), y - rnd.uniform(.004, .03), z + rnd.uniform(-.02, .02), s, s * .7, s,
                          (.5, .45, .36, 1), .7, rnd)
            for _ in range(6):
                s = rnd.uniform(.004, .013)
                block(b, x0 + way * rnd.uniform(0, TREAD), y - rnd.random() * .02, face + side * .002, s, s * rnd.uniform(.5, 1.4), .005,
                      (.55, .5, .42, 1), .8, rnd)
    o = common.mesh('cheek%d' % n, b.verts, b.faces, b.uvs, plaster)
    # Smooth with the arrises kept sharp: flat faces would store every corner four times over.
    o.data.set_sharp_from_angle(angle=math.radians(38))
    layer = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(b.colors):
        layer.data[i].color = c


storey(0)
storey(1)
common.export('cheek')
