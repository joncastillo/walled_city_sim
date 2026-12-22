# The stair infill of P38: thin painted posts at every tread, a flat stringer along the noses and one stepped bar
# in each bay (along the bottom to the middle, straight up, then along the top to the next post).
#   blender -b -t 4 --factory-startup --python tools-project/blender/b1/infill.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
from mathutils import Vector

TREAD, ENTRY, TURN, MID, FIRST_ENTRY = .2625, -2.75, -4.85, -3.15, -1.45 - .71
FLOOR = [0, 2.88, 5.6]
UP, SIDE, LIP = .86, .045, .06
verts, faces, uvs = [], [], []
travelled = [0]
colors = []
floor_line = [lambda x: 0]


def bar(a, b, wide, thick):
    """A flat bar from a to b: 'wide' in the plane of the stair, 'thick' across it."""
    a, b = Vector(a), Vector(b)
    t = (b - a).normalized()
    across = Vector((0, 0, 1))
    face = t.cross(across).normalized()
    a, b = a - t * wide * .4, b + t * wide * .4
    base = len(verts)
    s, length = travelled[0], (b - a).length
    travelled[0] += length
    cuts = max(1, int(length / .07))
    for c in range(cuts + 1):
        p = a.lerp(b, c / cuts)
        # Rust and grime in patches along the steel, heaviest toward the steps.
        r = (math.sin((s + length * c / cuts) * 91.7) * 43758.5453) % 1
        low = max(0, 1 - (p.y - floor_line[0](p.x)) / .28)
        rust = min(1, max(0, r - .72) * 3 + low * .7)
        for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            verts.append(p + face * u * wide / 2 + across * v * thick / 2)
            colors.append((1 + .35 * rust, 1 - .3 * rust, 1 - .55 * rust, 1))
    for c in range(cuts):
        o = base + c * 4
        for i in range(4):
            j = (i + 1) % 4
            faces.append((o + i, o + j, o + 4 + j, o + 4 + i))
            u0, u1 = s + length * c / cuts, s + length * (c + 1) / cuts
            uvs.append([(u0, i / 4), (u0, (i + 1) / 4), (u1, (i + 1) / 4), (u1, i / 4)])
    faces.append((base + 3, base + 2, base + 1, base)); uvs.append([(0, 0)] * 4)
    end = base + cuts * 4
    faces.append((end, end + 1, end + 2, end + 3)); uvs.append([(0, 0)] * 4)


def flight(n, south):
    entry = ENTRY if n else FIRST_ENTRY
    low, h = FLOOR[n], FLOOR[n + 1] - FLOOR[n]
    rise, half = h / 16, low + h / 2
    z = MID + SIDE if south else MID - SIDE
    if south:
        x0, step = TURN, TREAD
        rail = lambda x: half + (x - TURN) / TREAD * rise + UP + .03
        nose = lambda x: half + (x - TURN) / TREAD * rise + rise + LIP
        foot = lambda x: half + math.ceil((x - TURN) / TREAD) * rise + LIP
    else:
        x0, step = entry, -TREAD
        rail = lambda x: min(half + UP, low + (entry - x) / TREAD * rise + UP + .03)
        nose = lambda x: min(half + LIP, low + (entry - x) / TREAD * rise + rise + LIP)
        foot = lambda x: min(half, low + math.ceil((entry - x) / TREAD) * rise) + LIP
    # Six open bays a flight, each with one long stepped bar.
    step *= 8 / 6
    posts = [x0 + (i + .5) * step for i in range(6)]
    floor_line[0] = nose
    bottom = lambda x: nose(x) + .095
    under = lambda x: rail(x) - .022
    low_bar = lambda x: bottom(x) + .07
    high_bar = lambda x: rail(x) - .14
    for i, x in enumerate(posts):
        bar((x, foot(x) - .03, z), (x, under(x), z), .015, .012)
        if i < 5:
            e = posts[i + 1]
            m = (x + e) / 2
            bar((x, bottom(x), z), (e, bottom(e), z), .032, .01)
            bar((x, low_bar(x), z), (m, low_bar(m), z), .013, .006)
            bar((m, low_bar(m), z), (m, high_bar(m), z), .013, .006)
            bar((m, high_bar(m), z), (e, high_bar(e), z), .013, .006)
    if not south and entry - 8 * TREAD > TURN + .001:
        # The level run of the street flight's longer half landing.
        a, b = posts[5], TURN + .1
        for p, q in ((a, (a + b) / 2), ((a + b) / 2, b)):
            m = (p + q) / 2
            bar((q, half + LIP - .09, z), (q, under(q), z), .016, .012)
            bar((p, bottom(p), z), (q, bottom(q), z), .018, .007)
            bar((p, low_bar(p), z), (m, low_bar(m), z), .013, .006)
            bar((m, low_bar(m), z), (m, high_bar(m), z), .013, .006)
            bar((m, high_bar(m), z), (q, high_bar(q), z), .013, .006)


common.reset()
paint = common.material('b1-infill-paint', roughness=.48, metalness=.25, image='tools-project/blender/b1/maps/infill_flat.png')
for n in (0, 1):
    verts.clear(); faces.clear(); uvs.clear(); colors.clear()
    flight(n, False)
    flight(n, True)
    half = (FLOOR[n] + FLOOR[n + 1]) / 2
    # The newel at the turn of the half landing.
    bar((TURN - .06, half + .02, MID), (TURN - .06, half + UP + .03, MID), .032, .032)
    o = common.mesh('infill%d' % n, verts, faces, uvs, paint, smooth=False)
    color = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(colors):
        color.data[i].color = c
common.export('infill')
