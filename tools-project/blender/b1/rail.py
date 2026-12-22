# The red enamel handrail of the first two flights, after P38: a broad rounded capping with a flat crown that
# runs on without a joint through the turns.
#   blender -b -t 4 --factory-startup --python tools-project/blender/b1/rail.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
from mathutils import Vector

# The stair's own numbers, from world/kowloon/buildings/mei-building/plan.ts.
TREAD, ENTRY, TURN, MID, FIRST_ENTRY = .2625, -2.75, -4.85, -3.15, -1.45 - .71
FLOOR = [0, 2.88, 5.6]
UP = .86
SIDE = .045  # half the gap between the two runs, wide enough for the capping to turn without pinching


def path(n):
    entry = ENTRY if n else FIRST_ENTRY
    low, h = FLOOR[n], FLOOR[n + 1] - FLOOR[n]
    rise, half = h / 16, low + h / 2
    head, end = entry - 8 * TREAD, TURN + 8 * TREAD
    ha = lambda x: min(half + UP, low + (entry - x) / TREAD * rise + UP + .03)
    hb = lambda x: half + (x - TURN) / TREAD * rise + UP + .03
    za, zb, top = MID - SIDE, MID + SIDE, hb(end)
    if n:
        # Starts exactly where the street flight's level first-floor turn ends, so the two meet flush.
        below = FLOOR[1] / 2 + 8 * FLOOR[1] / 16 + UP + .03
        pts = [(entry - .02, below, za), (entry - .2, ha(entry - .2), za)]
    else:
        pts = [(entry + .02, ha(entry) - .5, za), (entry + .05, ha(entry) - .12, za), (entry, ha(entry - .02) + .005, za),
               (entry - .2, ha(entry - .2), za)]
    if head > TURN + .001:
        pts += [(head + .14, ha(head + .14), za), (head - .14, half + UP, za)]
    # The half landing turn: a plan U, level, round the end of the cheek.
    pts += [(TURN + .2, ha(TURN + .2), za), (TURN + .04, ha(TURN) + .004, za)]
    # It swings wide of the cheek as it goes round, as in P38.
    for k in range(1, 8):
        a = math.pi * k / 8
        pts.append((TURN - .02 - .11 * math.sin(a), half + UP + .014, MID - .072 * math.cos(a)))
    pts += [(TURN + .04, hb(TURN) - .004, zb), (TURN + .2, hb(TURN + .2), zb), (end - .2, hb(end - .2), zb), (end - .02, top, zb)]
    if n == 0:
        # A level U at the first floor, ending where the next flight's capping starts up.
        for k in range(1, 8):
            a = math.pi * k / 8
            pts.append((end + .11 * math.sin(a), top, MID + .072 * math.cos(a)))
        pts += [(end - .02, top, za)]
    else:
        pts += [(end + .03, top, zb)]
    return [Vector(p) for p in pts]


def catmull(p, step=.008):
    """Centripetal Catmull-Rom through the control points, sampled about every 'step' metres."""
    q = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    out = [p[0]]
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i - 1:i + 3]
        t0 = 0
        t1 = t0 + max((p1 - p0).length, 1e-4) ** .5
        t2 = t1 + max((p2 - p1).length, 1e-4) ** .5
        t3 = t2 + max((p3 - p2).length, 1e-4) ** .5
        n = max(2, int((p2 - p1).length / step))
        for k in range(1, n + 1):
            t = t1 + (t2 - t1) * k / n
            a1 = p0.lerp(p1, (t - t0) / (t1 - t0)); a2 = p1.lerp(p2, (t - t1) / (t2 - t1)); a3 = p2.lerp(p3, (t - t2) / (t3 - t2))
            b1 = a1.lerp(a2, (t - t0) / (t2 - t0)); b2 = a2.lerp(a3, (t - t1) / (t3 - t1))
            out.append(b1.lerp(b2, (t - t1) / (t2 - t1)))
    return out


def resample(p, step):
    length = [0]
    for a, b in zip(p, p[1:]):
        length.append(length[-1] + (b - a).length)
    n = int(length[-1] / step) + 1
    out, j = [], 0
    for k in range(n + 1):
        s = length[-1] * k / n
        while j < len(p) - 2 and length[j + 1] < s:
            j += 1
        out.append(p[j].lerp(p[j + 1], (s - length[j]) / max(length[j + 1] - length[j], 1e-6)))
    return out


def smooth(p, rounds):
    for _ in range(rounds):
        p = [p[0]] + [(p[i - 1] + p[i] * 2 + p[i + 1]) / 4 for i in range(1, len(p) - 1)] + [p[-1]]
    return p


# Cross section (across, up), anticlockwise from under the middle: flat underside, rounded sides, low crowned top.
# A moulded capping: waisted underneath, a full rounded shoulder and a broad flat crown.
W, T = .043, .029
PROFILE = [(0, -.022), (.022, -.022), (.025, -.012), (.036, -.008), (W, .002), (W, .012), (.038, .023), (.025, .028), (.009, T),
           (-.009, T), (-.025, .028), (-.038, .023), (-W, .012), (-W, .002), (-.036, -.008), (-.025, -.012), (-.022, -.022)]


def sweep(name, pts, finish, free=(True, True)):
    ring = [0]
    for a, b in zip(PROFILE, PROFILE[1:] + PROFILE[:1]):
        ring.append(ring[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    round_ = ring[-1]
    verts, faces, uvs, dist, side = [], [], [], [0], Vector((0, 0, 1))
    n = len(PROFILE)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        s = t.cross(Vector((0, 1, 0)))
        if s.length > .25:
            side = s.normalized()
        side = (side - t * side.dot(t)).normalized()
        up = side.cross(t).normalized()
        if up.y < 0:
            up, side = -up, -side
        # The ends taper slightly into the post and the wall.
        # Ends round off over the last few centimetres.
        d = min(i if free[0] else 99, (len(pts) - 1 - i) if free[1] else 99) * .022
        # A knob at a free end, rounded off.
        k = (.3 + .7 * math.sqrt(min(1, d / .035))) * (1 + .28 * math.exp(-((d - .055) / .035) ** 2))
        for x, y in PROFILE:
            verts.append(p + side * x * k + up * y * k)
        if i:
            dist.append(dist[-1] + (p - pts[i - 1]).length)
    top = PROFILE.index((-.009, T))
    crown = (ring[top] + ring[top - 1]) / 2
    for i in range(len(pts) - 1):
        for k in range(n):
            j = (k + 1) % n
            faces.append((i * n + k, (i + 1) * n + k, (i + 1) * n + j, i * n + j))
            v0 = ring[k] / round_ - crown / round_ + .5
            v1 = ring[k + 1] / round_ - crown / round_ + .5
            uvs.append([(dist[i], v0), (dist[i + 1], v0), (dist[i + 1], v1), (dist[i], v1)])
    faces.append(tuple(range(n)))
    uvs.append([(0, .5)] * n)
    faces.append(tuple(reversed(range((len(pts) - 1) * n, len(pts) * n))))
    uvs.append([(0, .5)] * n)
    o = common.mesh(name, verts, faces, uvs, finish)
    wear(o, pts, len(PROFILE), free)
    return o


def wear(o, pts, n, free):
    """Grime and rubbed paint as vertex colour: heavy at the bends and ends, patchy along the runs."""
    bend, dist = [0] * len(pts), [0] * len(pts)
    for i in range(1, len(pts)):
        dist[i] = dist[i - 1] + (pts[i] - pts[i - 1]).length
    for i in range(6, len(pts) - 6):
        a, b = (pts[i] - pts[i - 6]).normalized(), (pts[i + 6] - pts[i]).normalized()
        bend[i] = min(1, a.angle(b) / .9)
    color = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(len(pts)):
        s = dist[i]
        ends = math.exp(-min(s if free[0] else 9, dist[-1] - s if free[1] else 9) / .09)
        for k in range(n):
            patch = max(0, math.sin(s * 5.3 + 2 * math.sin(s * 2.1 + k * .7)) * math.sin(s * 13.7 + k * 1.9) - .35) * 1.6
            speck = (math.sin(s * 311.7 + k * 127.1) * 43758.5453) % 1
            under = 1 if PROFILE[k][1] < 0 else 0
            dark = min(1, .5 * bend[i] + .55 * ends + patch * .6 + under * .4 + (.25 if speck > .93 else 0))
            c = (1 - .72 * dark, 1 - .62 * dark, 1 - .55 * dark, 1)
            color.data[i * n + k].color = c if i * n + k < len(color.data) else c


def points(n):
    """The capping's sampled centre line. The cloth thrown over it (shirt.py) is built from this same line."""
    return resample(smooth(catmull(path(n)), 26), .022)


if __name__ == '__main__':
    common.reset()
    paint = common.material('b1-rail-enamel', roughness=.17, metalness=.05, image='tools-project/blender/b1/maps/rail_flat.png')
    for n in (0, 1):
        # The street flight's capping runs on into the next one, so the two meet without ends.
        sweep('rail%d' % n, points(n), paint, (True, False) if n == 0 else (False, True))
    common.export('rail')
