# Mesh primitives in game coordinates: x forward, y up, z right, metres. Faces wind anticlockwise seen from outside.
# Geometry is gathered by material name and written as one Blender object for each.
import math
import bpy
from mathutils import Vector

parts = {}
low = False


def steps(n, least=2):
    return max(least, n // 2) if low else n


def face(mat, pts, uvs=None):
    verts, faces, tex = parts.setdefault(mat, ([], [], []))
    at = len(verts)
    verts.extend(tuple(p) for p in pts)
    faces.append(tuple(range(at, at + len(pts))))
    tex.append(uvs)


def grid(mat, rows, uv=None, flip=False, keep=None):
    # rows[j][i] are points; the outside faces (d/di) x (d/dj).
    for j in range(len(rows) - 1):
        for i in range(len(rows[j]) - 1):
            quad = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]]
            if flip:
                quad.reverse()
            if keep and not keep(sum((Vector(p) for p in quad), Vector()) / 4):
                continue
            face(mat, quad, uv(quad) if uv else None)


def rbox(mat, c, size, r=0.01, seg=2, uv=None):
    if low and max(size) < 0.12:
        return box(mat, c, size)
    # A box with rounded edges, built as six grids of one rounded surface.
    seg = 1 if low or r < 0.045 else seg
    half = [s / 2 for s in size]
    r = min(r, *half)
    inner = [h - r for h in half]

    def cuts(a):
        if r <= 0:
            return [-half[a], half[a]]
        ts = [k / seg for k in range(seg + 1)]
        return [-inner[a] - r * math.cos(t * math.pi / 2) for t in ts] + [inner[a] + r * math.sin(t * math.pi / 2) for t in ts]

    def round_off(p):
        core = [max(-inner[a], min(inner[a], p[a])) for a in range(3)]
        d = Vector([p[a] - core[a] for a in range(3)])
        if r > 0 and d.length > 0:
            d = d.normalized() * r
        return tuple(c[a] + core[a] + d[a] for a in range(3))

    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        for side in (-1, 1):
            rows = []
            for b in cuts(v):
                row = []
                for a in cuts(u):
                    p = [0, 0, 0]
                    p[axis], p[u], p[v] = side * half[axis], a, b
                    row.append(round_off(p))
                rows.append(row)
            grid(mat, rows, uv, flip=side < 0)


def box(mat, c, size):
    half = [s / 2 for s in size]
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        for side in (-1, 1):
            quad = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = list(c)
                p[axis] += side * half[axis]
                p[u] += a * half[u]
                p[v] += b * half[v]
                quad.append(tuple(p))
            face(mat, quad[::side])


def frame(direction):
    d = Vector(direction).normalized()
    helper = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
    a = d.cross(helper).normalized()
    return a, d.cross(a)


def tube(mat, path, radius, sides=6, closed=False, caps=True):
    sides = max(3 if low else 4, steps(sides, 3 if low else 4))
    pts = [Vector(p) for p in path]
    n = len(pts)
    rings = []
    for i, p in enumerate(pts):
        before = pts[i - 1] if (i or closed) else p
        after = pts[(i + 1) % n] if (i < n - 1 or closed) else p
        a, b = frame(after - before)
        if rings and a.dot(last) < 0:
            a, b = -a, -b
        last = a
        rings.append([p + (a * math.cos(k / sides * 6.28319) + b * math.sin(k / sides * 6.28319)) * radius for k in range(sides + 1)])
    if closed:
        rings.append(rings[0])
    # Ring points turn anticlockwise about the path direction, so (around) x (along) faces out.
    grid(mat, rings)
    if caps and not closed:
        face(mat, rings[0][-2::-1])
        face(mat, rings[-1][:-1])


def lathe(mat, centre, axis, profile, sides=32, wave=None, uv=None):
    # profile: (radius, offset along axis). The outside is to the right of travel, with offset increasing.
    sides = max(6, steps(sides))
    d = Vector(axis).normalized()
    a, b = frame(d)
    rows = []
    for k, (r, h) in enumerate(profile):
        row = []
        for i in range(sides + 1):
            t = i / sides * 6.28319
            rr = r + (wave(k, i % sides) if wave else 0)
            row.append(Vector(centre) + d * h + (a * math.cos(t) + b * math.sin(t)) * rr)
        rows.append(row)
    grid(mat, rows, uv)


def stud(mat, centre, axis, radius, height, sides=5):
    # A rivet or nut head: a low pyramid.
    d = Vector(axis).normalized()
    a, b = frame(d)
    c = Vector(centre)
    ring = [c + (a * math.cos(i / sides * 6.28319) + b * math.sin(i / sides * 6.28319)) * radius for i in range(sides)]
    for i in range(sides):
        face(mat, [ring[i], ring[(i + 1) % sides], c + d * height])


def disc(mat, centre, axis, radius, sides=16):
    d = Vector(axis).normalized()
    a, b = frame(d)
    n = max(8, steps(sides))
    face(mat, [Vector(centre) + (a * math.cos(i / n * 6.28319) + b * math.sin(i / n * 6.28319)) * radius for i in range(n)])


def round_rect(cy, cz, h, w, r, n=3):
    # Outline of a rounded rectangle as (y, z) pairs, anticlockwise.
    out = []
    n = steps(n)
    for k, (sy, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
        for i in range(n + 1):
            t = (k + i / n) * math.pi / 2
            y0, z0 = cy + sy * (h / 2 - r), cz + sz * (w / 2 - r)
            out.append((y0 + r * math.sin(t), z0 + r * math.cos(t)))
    return out


def write(names_with_uv):
    total = 0
    for name, (verts, faces, tex) in parts.items():
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x, -z, y) for x, y, z in verts], [], faces)
        if name in names_with_uv:
            layer = mesh.uv_layers.new(name='UVMap')
            for poly, uvs in zip(mesh.polygons, tex):
                for k, loop in enumerate(poly.loop_indices):
                    layer.data[loop].uv = uvs[k] if uvs else (0, 0)
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
        bmesh.ops.dissolve_degenerate(bm, dist=0.0002, edges=bm.edges)
        bm.to_mesh(mesh)
        bm.free()
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(38))
        material = bpy.data.materials.new(name)
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        mesh.calc_loop_triangles()
        total += len(mesh.loop_triangles)
        if not low:
            print('PART', name, len(mesh.loop_triangles))
    return total
