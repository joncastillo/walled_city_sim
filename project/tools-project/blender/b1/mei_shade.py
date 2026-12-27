# Baked shading for the hung washing. Thin cloth takes no shadow in the game, so the hollow of every fold, the
# corners under collars, plackets and pockets, and the wear of each garment are painted into vertex colours.
import bpy, math, random
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

GOLD = math.pi * (3 - 5 ** .5)


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def smooth(a, b, x):
    k = clamp((x - a) / (b - a))
    return k * k * (3 - 2 * k)


def rays(count=20):
    """Directions spread over the hemisphere about +z, more of them near the normal."""
    out = []
    for i in range(count):
        r = ((i + .5) / count) ** .5
        a = i * GOLD
        out.append((r * math.cos(a), r * math.sin(a), (1 - r * r) ** .5))
    return out


DIRS = rays()


def bake(objects, local, paint=None, reach=.05):
    """objects: the meshes of one garment. local(world) gives (x, y, z) in the garment's own frame, for paint(x, y, z,
    name) which returns a tint (r, g, b) over the baked shade."""
    verts, polys = [], []
    for o in objects:
        base = len(verts)
        verts += [o.matrix_world @ v.co for v in o.data.vertices]
        polys += [[base + i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(verts, polys)

    for o in objects:
        data = o.data
        name = data.materials[0].name
        if not name.startswith('sw-mg-'):
            continue   # hangers and clips share their steel and wood with the rest of the building
        co = [o.matrix_world @ v.co for v in data.vertices]
        normal = [v.normal.copy() for v in data.vertices]
        near = [[] for _ in co]
        for e in data.edges:
            a, b = e.vertices
            near[a].append(b)
            near[b].append(a)
        # How far each point stands behind or before the cloth round it: the hollows of the folds read dark.
        flat = co
        for _ in range(10):
            flat = [sum((flat[j] for j in near[i]), Vector()) / len(near[i]) if near[i] else flat[i] for i in range(len(flat))]
        colours = []
        for i, p in enumerate(co):
            n = normal[i]
            side = n.orthogonal().normalized()
            other = n.cross(side)
            hit = 0.0
            for dx, dy, dz in DIRS:
                d = side * dx + other * dy + n * dz
                found = tree.ray_cast(p + n * .0012 + d * .0005, d, reach)
                if found[0] is not None:
                    hit += 1 - .6 * found[3] / reach
            hollow = clamp((p - flat[i]).dot(n) * 30, -.17, .1)
            shade = clamp(.93 * (1 - .6 * hit / len(DIRS)) + hollow, .34, 1)
            x, y, z = local(p)
            tint = paint(x, y, z, name) if paint else (1, 1, 1)
            colours.append([clamp(shade * t) for t in tint])
        layer = data.color_attributes.new('shade', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(colours):
            layer.data[i].color = (*c, 1)
        data.color_attributes.active_color = layer


def wear(seed, top, foot, half, fade=.1, damp=.2, soil=.14, collar=None):
    """The wear of washed clothes: sun-faded across the shoulders, darker where the hem still holds water, grey-brown
    where hands and collar have rubbed, and uneven patches between."""
    phase = random.Random(seed).uniform(0, 60)

    def paint(x, y, z, name):
        down = clamp((top - y) / max(.01, top - foot))
        blot = noise.noise(Vector((x * 14 + phase, y * 11, z * 9)))
        fine = noise.noise(Vector((x * 47, y * 39 + phase, z * 21)))
        v = 1 + .09 * blot + .05 * fine
        r = g = b = v
        sun = (1 - smooth(0, .3, down)) * fade * (.7 + .5 * blot)
        r, g, b = r + sun * 1.1, g + sun, b + sun * .7
        wet = smooth(.74 + .1 * blot, .98, down) * damp
        r, g, b = r * (1 - wet), g * (1 - wet), b * (1 - wet * .85)
        dirt = smooth(.55, 1, abs(x) / max(.01, half)) * smooth(.35, .7, down) * soil * (1 + blot)
        if collar:
            dirt += soil * 1.6 * math.exp(-((math.hypot(x, y - collar[0]) - collar[1]) / .014) ** 2)
        return r * (1 - dirt * .6), g * (1 - dirt * .9), b * (1 - dirt * 1.3)
    return paint
