# The mustard work jacket and grey towel thrown over the turn of the rail at the first floor (P38). Each is built as
# the shape cloth takes: over the crown of the capping, then hanging in folds that deepen and spread downward.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/shirt.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import rail
import jacket_parts
import bpy
from mathutils import noise, Vector

# Both are seated on the rail's own centre line and section (rail.py), so a change to the rail moves the cloth.
LINE = rail.points(0) + rail.points(1)[1:]
ALONG = [0.0]
for a, b in zip(LINE, LINE[1:]):
    ALONG.append(ALONG[-1] + (b - a).length)
# The furthest point of the level turn at the first floor.
APEX = max((i for i, p in enumerate(LINE) if 3.5 < p.y < 4), key=lambda i: LINE[i].x)
CENTRE = Vector((rail.TURN + 8 * rail.TREAD, LINE[APEX].y, rail.MID))
TOP = LINE[APEX].y + rail.T
UPWARD = Vector((0, 1, 0))


def frame(at):
    """Point, level tangent and outward side of the rail 'at' metres along it from the apex."""
    s = ALONG[APEX] + at
    i = max(0, min(len(LINE) - 2, next((k for k, d in enumerate(ALONG) if d > s), len(LINE) - 1) - 1))
    p = LINE[i].lerp(LINE[i + 1], (s - ALONG[i]) / (ALONG[i + 1] - ALONG[i]))
    t = (LINE[min(i + 2, len(LINE) - 1)] - LINE[max(i - 1, 0)]).normalized()
    side = t.cross(UPWARD).normalized()
    # "Up" across the rail's section leans with the slope of the run.
    lean = side.cross(t).normalized()
    if lean.y < 0:
        lean = -lean
    if side.dot(p - CENTRE) < 0:
        side = -side
    return p, Vector((t.x, 0, t.z)).normalized(), side, lean


def section(gap):
    """The top of the rail's section, grown by 'gap': from the middle of the crown to the widest point."""
    half = [(x, y) for x, y in rail.PROFILE if x >= 0 and y >= .002]
    half.sort(key=lambda q: (-q[1], q[0]))
    out = [(0.0, rail.T + gap)]
    for x, y in half:
        out.append((x + gap * min(1, x / rail.W), y + gap * max(0, min(1, (y - .002) / (rail.T - .002)))))
    fine = [out[0]]
    for a, b in zip(out, out[1:]):
        for k in range(1, 5):
            fine.append((a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4))
    return fine


def stain(p, seed):
    low = max(0, min(1, (TOP - p[1] - .18) / .4))
    blot = max(0, noise.noise(Vector((p[2] * 13 + seed, p[1] * 9, p[0] * 13))) - .12) * 1.7
    fine = max(0, noise.noise(Vector((p[2] * 55, p[1] * 43, seed))) - .3)
    dark = min(.75, low * .4 + blot * .65 + fine * .4)
    return (1 - .5 * dark, 1 - .66 * dark, 1 - .72 * dark, 1)


def drape(name, front, back, top_wide, low_wide, gap, centre, seed, finish):
    """front and back: functions of v (-.5 to .5 across) giving how far each side hangs below the rail's widest point.
    'top_wide' is the length of rail covered and 'centre' its middle, in metres along the rail from the apex."""
    nu, nv = 92, 46
    verts, faces, uvs = [], [], []
    around = section(gap)
    lengths = [0.0]
    for a, b in zip(around, around[1:]):
        lengths.append(lengths[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    over = lengths[-1]
    def point(s, v, lift=0.0):
        """The cloth at s (-1 the back hem, 0 the crown, 1 the front hem) and v across, raised 'lift' off it."""
        side = 1 if s >= 0 else -1
        length = (front if side > 0 else back)(v)
        d = abs(s) * (over + length)
        p, along, outward, lean = frame(centre + v * top_wide)
        if d <= over:
            j = next((j for j, e in enumerate(lengths) if e >= d), len(around) - 1)
            out, up = around[j]
            if j and lengths[j] > d:
                f = (d - lengths[j - 1]) / (lengths[j] - lengths[j - 1])
                out, up = [around[j - 1][c] + (around[j][c] - around[j - 1][c]) * f for c in (0, 1)]
            # Small ridges where the cloth bunches over the crown.
            ridge = .0015 * max(0, math.sin(v * 29 + seed + s * 4)) * min(1, d / .02)
            return p + outward * side * (out + lift * min(1, d / over)) + lean * (up + ridge + lift * max(0, 1 - d / over))
        drop = d - over
        low = min(1, drop / .32)
        # Folds only ever stand out from the cloth's plane, so none cuts back into the rail.
        fold = (.024 * math.sin(v * 17 + seed + drop * 5) + .012 * math.sin(v * 37 + seed * 3 - drop * 11) + .012) * min(1, drop / .14)
        fold = max(-.004, fold)
        crease = .008 * abs(noise.noise(Vector((v * 9 + seed, drop * 11, s * 3)))) + .006 * abs(noise.noise(Vector((v * 23 - drop * 9, drop * 19, seed))))
        flare = fold + crease + .012 * low * low
        # Inside the turn there is little room.
        reach = around[-1][0] + (flare if side > 0 else flare * .35) * min(1, drop / .08)
        spread = (low_wide - top_wide) * v * low ** .7 + .01 * math.sin(drop * 13 + v * 5 + seed) * low
        return p + outward * side * (reach + lift) + along * spread + lean * around[-1][1] - UPWARD * drop

    for i in range(nu + 1):
        for k in range(nv + 1):
            verts.append(tuple(point(-1 + 2 * i / nu, k / nv - .5)))
    for i in range(nu):
        for k in range(nv):
            a = i * (nv + 1) + k
            faces.append((a, a + 1, a + nv + 2, a + nv + 1))
            uvs.append([(k / nv, i / nu), ((k + 1) / nv, i / nu), ((k + 1) / nv, (i + 1) / nu), (k / nv, (i + 1) / nu)])
    o = common.mesh(name, verts, faces, uvs, finish)
    # Stains and floor dirt toward the hems.
    color = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, p in enumerate(verts):
        color.data[i].color = stain(p, seed)
    thick = o.modifiers.new('thick', 'SOLIDIFY')
    thick.thickness, thick.offset = .0045, 0

    def surface(v, drop, lift=0.0):
        """The front of the cloth 'drop' metres below the rail's widest point."""
        return point((over + drop) / (over + front(v)), v, lift)
    return o, surface


def bump(v, at, wide):
    return math.exp(-((v - at) / wide) ** 2)


common.reset()
jacket = common.material('b1-jacket', roughness=.94, image='tools-project/blender/b1/maps/shirt.png')
towel = common.material('b1-towel', roughness=1, image='tools-project/blender/b1/maps/towel.png')
coat, on_coat = drape('shirt', lambda v: .4 + .17 * bump(v, .2, .2) + .06 * bump(v, .17, .08) + .1 * bump(v, -.3, .13) + .007 * math.sin(v * 17),
                      lambda v: .24 + .1 * bump(v, -.1, .25) + .009 * math.sin(v * 13 + 1), .125, .25, .0062, -.012, 1.3, jacket)
jacket_parts.tailor(coat, on_coat, jacket, lambda p: stain(p, 1.3))
drape('towel', lambda v: .27 + .05 * bump(v, -.15, .3) + .012 * math.sin(v * 41),
      lambda v: .11 + .008 * math.sin(v * 37), .08, .12, .0055, -.34, 4.1, towel)
common.export('shirt')
