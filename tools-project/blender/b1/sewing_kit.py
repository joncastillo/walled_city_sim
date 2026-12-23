# Shapes and finishes shared by the 3/F sewing workshop's furniture scripts (sewing-furniture.py).
import math, random
import common
import bpy, bmesh
from mathutils import Vector

TAU = math.tau
mats = {}


def plain(name, color, rough=.8, metal=0.0):
    if name not in mats:
        mats[name] = common.material('sw-' + name, color, rough, metal)
    return mats[name]


def cloth(name, rough=.93):
    if name not in mats:
        mats[name] = common.material('sw-' + name, '#ffffff', rough, image='tools-project/blender/b1/maps/sw-%s.png' % name)
    return mats[name]


# Names pick the run-time library surface: 'wood' grain, 'rust' pitted metal, 'paper', 'brass'.
def wood(): return plain('wood-red', '#6e4228', .55)
def pale(): return plain('wood-pale', '#8d6a44', .6)
def dark(): return plain('wood-dark', '#3d2819', .55)
def iron(): return plain('iron-black', '#1c1b1a', .45, .5)
def rust(): return plain('rust', '#5e4434', .8, .4)
def brass(): return plain('brass', '#a8853c', .4, .8)
def steel(): return plain('steel', '#9b9d97', .35, .75)
def enamel(): return plain('paint-cream', '#cfc7ac', .4)
def card(): return plain('paper-pattern', '#c9b48a', .9)


def mesh(name, verts, faces, finish, smooth=False, uv=.3):
    uvs = []
    for f in faces:
        a, b, c = (Vector(verts[i]) for i in f[:3])
        n = (b - a).cross(c - a)
        axis = max(range(3), key=lambda i: abs(n[i]))
        keep = [i for i in range(3) if i != axis]
        uvs.append([(verts[i][keep[0]] / uv, verts[i][keep[1]] / uv) for i in f])
    return common.mesh(name, verts, faces, uvs, finish, smooth)


def block(c, size, finish, bevel=.006, turn=0.0, lean=0.0, uv=.3):
    """A box with rounded arrises. turn about the vertical, lean about the depth axis."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    b = min(bevel, min(size) * .3)
    if b > .001:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2, affect='EDGES', profile=.7)
    bm.verts.ensure_lookup_table()
    verts = []
    ct, st, cl, sl = math.cos(turn), math.sin(turn), math.cos(lean), math.sin(lean)
    for v in bm.verts:
        x, y, z = v.co
        x, y = x * cl - y * sl, x * sl + y * cl
        x, z = x * ct + z * st, -x * st + z * ct
        verts.append((c[0] + x, c[1] + y, c[2] + z))
    bm.verts.index_update()
    faces = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return mesh('block', verts, faces, finish, False, uv)


def tube(points, radius, finish, sides=8, caps=True):
    pts = [Vector(p) for p in points]
    verts, faces, up = [], [], None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        up = d.orthogonal().normalized() if up is None else (up - d * up.dot(d)).normalized()
        side = d.cross(up)
        r = radius(i / (len(pts) - 1)) if callable(radius) else radius
        verts += [tuple(p + up * math.cos(TAU * k / sides) * r + side * math.sin(TAU * k / sides) * r) for k in range(sides)]
    for i in range(len(pts) - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    if caps:
        faces += [list(range(sides))[::-1], [(len(pts) - 1) * sides + k for k in range(sides)]]
    return mesh('tube', verts, faces, finish, sides > 5)


def smooth(points, steps=5):
    """A Catmull-Rom curve through the points."""
    pts = [Vector(p) for p in points]
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(steps):
            t = k / steps
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)))
    return out + [tuple(pts[-1])]


def ring(c, radius, thick, finish, plane='xy', sides=40):
    pts = []
    for i in range(sides + 1):
        a, b = TAU * i / sides, (math.cos(TAU * i / sides) * radius, math.sin(TAU * i / sides) * radius)
        pts.append({'xy': (c[0] + b[0], c[1] + b[1], c[2]), 'zy': (c[0], c[1] + b[1], c[2] + b[0]), 'xz': (c[0] + b[0], c[1], c[2] + b[1])}[plane])
    tube(pts, thick, finish, 8, False)


def sheet(fn, nu, nv, finish, uv=.3, both=0.0):
    """fn(u, v) gives a point; UVs are u and v in metres."""
    verts = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    wide = sum((Vector(verts[i + 1]) - Vector(verts[i])).length for i in range(nu))
    high = sum((Vector(verts[(j + 1) * (nu + 1)]) - Vector(verts[j * (nu + 1)])).length for j in range(nv))
    faces, uvs = [], []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
            uvs.append([(i / nu * wide / uv, j / nv * high / uv), ((i + 1) / nu * wide / uv, j / nv * high / uv),
                        ((i + 1) / nu * wide / uv, (j + 1) / nv * high / uv), (i / nu * wide / uv, (j + 1) / nv * high / uv)])
    return common.mesh('sheet', verts, faces, uvs, finish)


def folds(x, y, z, w, d, layers, r, fabrics=('white', 'khaki', 'denim', 'rose', 'floral', 'sage', 'check', 'stripe', 'ochre')):
    for i in range(layers):
        h = r.uniform(.022, .034)
        block((x + r.uniform(-.012, .012), y + h / 2, z + r.uniform(-.01, .01)), (w * r.uniform(.9, 1.03), h, d * r.uniform(.9, 1.02)), cloth(r.choice(fabrics)), h * .42, r.uniform(-.09, .09))
        y += h + .0008
    return y


def shears(x, y, z, turn):
    c, s = math.cos(turn), math.sin(turn)
    at = lambda a, b, h=0.0: (x + a * c - b * s, y + h, z + a * s + b * c)
    for side in (-1, 1):
        tube([at(-.02, side * .006), at(.14, -side * .012)], lambda t: .007 * (1 - .8 * t), steel(), 6)
        tube([at(-.02, side * .006), at(-.085, side * .032)], .005, iron(), 8)
        ring(at(-.11, side * .042), .026, .006, iron(), 'xz', 18)
    tube([at(0, 0, -.006), at(0, 0, .01)], .006, brass(), 10)
