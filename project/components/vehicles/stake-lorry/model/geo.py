"""Small mesh builder for the lorry. Points are in game coordinates: x to the nose, y up, z to the right.
Every part is added to a bucket named after its material; write() makes one Blender object per bucket."""
import math
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

buckets = {}
# Lighter graphics: square edges and fewer sides on every round part.
light = False


def V(*p):
    return Vector(p[0] if len(p) == 1 else p)


def add(material, points, faces, uvs=None, closed=False, normals=None):
    """faces index into points; uvs is one list per face, or None for a box projection in metres."""
    points = [V(p) for p in points]
    if closed:
        volume = 0.0
        for f in faces:
            a = points[f[0]]
            for i in range(1, len(f) - 1):
                volume += a.dot(points[f[i]].cross(points[f[i + 1]]))
        if volume < 0:
            faces = [f[::-1] for f in faces]
            uvs = [u[::-1] for u in uvs] if uvs else None
    b = buckets.setdefault(material, ([], [], [], []))
    base = len(b[0])
    b[0].extend(points)
    for i, f in enumerate(faces):
        b[1].append([base + k for k in f])
        b[2].append(uvs[i] if uvs else project(material, [points[k] for k in f]))
        # A zero normal leaves Blender's own.
        b[3].append([normals[k] for k in f] if normals else [V(0, 0, 0)] * len(f))


def project(material, pts):
    n = V(0, 0, 0)
    for i in range(1, len(pts) - 1):
        n += (pts[i] - pts[0]).cross(pts[i + 1] - pts[0])
    ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
    if material == 'paint':
        return [paint_uv(p, n) for p in pts]
    if ay >= ax and ay >= az:
        return [(p.x / 2, p.z / 2) for p in pts]
    if az >= ax:
        return [(p.x / 2, p.y / 2) for p in pts]
    return [(p.z / 2, p.y / 2) for p in pts]


def paint_uv(p, n):
    """The paint picture holds four views of the cab: side (top left), front (top right), roof (bottom left)
    and back (bottom right). finishes.ts paints them with the same numbers."""
    h = (p.y - .4) / 1.95
    along = (p.x - 1.05) / 1.9
    across = (p.z + 1.05) / 2.1
    ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
    if ay > ax and ay > az:
        return (along * .5, across * .5)
    if az >= ax:
        return (along * .5, .5 + h * .5)
    if n.x > 0:
        return (.5 + (1 - across) * .5, .5 + h * .5)
    return (.5 + across * .5, h * .5)


def box(material, centre, size, radius=0.0, seg=1, rot=None):
    """A box with rounded edges. rot is a mathutils Matrix applied about the centre."""
    cx, cy, cz = centre
    half = [s / 2 for s in size]
    r = min(radius, min(half) * .999)
    if r < (.03 if light else .009):
        r = 0
    pts, faces, index = [], [], {}

    def axis(h):
        if r <= 0:
            return [-h, h]
        steps = [math.sin(math.pi / 2 * i / seg) for i in range(seg + 1)]
        return [-(h - r) - r * s for s in reversed(steps)] + [(h - r) + r * s for s in steps]

    ax = [axis(h) for h in half]

    def vert(p):
        key = tuple(round(v, 6) for v in p)
        if key not in index:
            q = V(p)
            if r > 0:
                core = V([max(-half[k] + r, min(half[k] - r, p[k])) for k in range(3)])
                d = q - core
                if d.length > 1e-9:
                    q = core + d.normalized() * r
            if rot:
                q = rot @ q
            index[key] = len(pts)
            pts.append(q + V(cx, cy, cz))
        return index[key]

    for k in range(3):
        i, j = (k + 1) % 3, (k + 2) % 3
        for side in (-1, 1):
            for a in range(len(ax[i]) - 1):
                for b in range(len(ax[j]) - 1):
                    quad = []
                    for u, w in ((a, b), (a + 1, b), (a + 1, b + 1), (a, b + 1)):
                        p = [0, 0, 0]
                        p[k], p[i], p[j] = side * half[k], ax[i][u], ax[j][w]
                        quad.append(vert(p))
                    faces.append(quad if side > 0 else quad[::-1])
    add(material, pts, faces, closed=True)


def fewer(sides):
    return max(5, int(sides * (.5 if light else .7)))


def frame(direction):
    d = V(direction).normalized()
    u = d.orthogonal().normalized()
    return d, u, d.cross(u)


def rod(material, a, b, radius, sides=8, cap=True, end=None):
    """A cylinder from a to b; end gives the radius at b for a taper."""
    a, b = V(a), V(b)
    sides = fewer(sides)
    d, u, w = frame(b - a)
    r1 = radius if end is None else end
    pts = []
    for centre, r in ((a, radius), (b, r1)):
        for i in range(sides):
            t = 2 * math.pi * i / sides
            pts.append(centre + (u * math.cos(t) + w * math.sin(t)) * r)
    faces = [[i, (i + 1) % sides, sides + (i + 1) % sides, sides + i] for i in range(sides)]
    if cap:
        faces += [list(range(sides))[::-1], list(range(sides, 2 * sides))]
    add(material, pts, faces, closed=cap)


def tube(material, path, radius, sides=6, loop=False):
    path = [V(p) for p in path]
    sides = 3 if light or radius < .012 else min(sides, 4 if radius < .016 else 6)
    n = len(path)
    pts, faces = [], []
    normal = None
    for i, p in enumerate(path):
        prev = path[(i - 1) % n] if loop or i else p
        nxt = path[(i + 1) % n] if loop or i < n - 1 else p
        t = (nxt - prev).normalized()
        if normal is None:
            normal = t.orthogonal().normalized()
        else:
            normal = (normal - t * normal.dot(t)).normalized()
        other = t.cross(normal)
        for k in range(sides):
            a = 2 * math.pi * k / sides
            pts.append(p + (normal * math.cos(a) + other * math.sin(a)) * radius)
    for i in range(n if loop else n - 1):
        j = (i + 1) % n
        for k in range(sides):
            faces.append([i * sides + k, i * sides + (k + 1) % sides, j * sides + (k + 1) % sides, j * sides + k])
    if not loop:
        faces += [list(range(sides))[::-1], [(n - 1) * sides + k for k in range(sides)]]
    add(material, pts, faces, closed=True)


def lathe(material, centre, axis, profile, sides=32, wobble=None, uv=None):
    """profile is a list of (radius, offset along axis). wobble(angle, i) changes the radius."""
    c = V(centre)
    d, u, w = frame(axis)
    pts, faces, uvs = [], [], []
    for i, (r, h) in enumerate(profile):
        for k in range(sides):
            a = 2 * math.pi * k / sides
            rr = r * (wobble(k, i) if wobble else 1)
            pts.append(c + d * h + (u * math.cos(a) + w * math.sin(a)) * rr)
    for i in range(len(profile) - 1):
        for k in range(sides):
            j = (k + 1) % sides
            faces.append([i * sides + k, i * sides + j, (i + 1) * sides + j, (i + 1) * sides + k])
    # The profile runs from the back to the front of the axis, so this winding faces away from it.
    add(material, pts, faces)


def grid(material, rows, uvs=None, flip=False):
    """rows of equal length make a sheet; uvs has the same shape."""
    n, m = len(rows), len(rows[0])
    pts = [p for row in rows for p in row]
    faces, tex = [], []
    for i in range(n - 1):
        for j in range(m - 1):
            f = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if flip:
                f = f[::-1]
            faces.append([a * m + b for a, b in f])
            if uvs:
                tex.append([uvs[a][b] for a, b in f])
    add(material, pts, faces, tex or None)


def inside(p, poly):
    x, y = p
    hit = False
    for i in range(len(poly)):
        x1, y1 = poly[i]
        x2, y2 = poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def cdt(outer, holes, extra):
    """Triangles filling a 2D outline less its holes, with extra points inside."""
    verts, edges = [], []
    for loop in [outer] + holes:
        base = len(verts)
        verts += loop
        edges += [(base + i, base + (i + 1) % len(loop)) for i in range(len(loop))]
    for p in extra:
        if inside(p, outer) and not any(inside(p, h) for h in holes):
            verts.append(p)
    pts, _, tris, *_ = delaunay_2d_cdt([Vector(v) for v in verts], edges, [], 0, 1e-5)
    out = []
    for t in tris:
        c = (sum(pts[i].x for i in t) / 3, sum(pts[i].y for i in t) / 3)
        if inside(c, outer) and not any(inside(c, h) for h in holes):
            out.append(list(t))
    return [(p.x, p.y) for p in pts], out


def patch(material, points2d, tris, surface, outward, uv=None, normal=None, face_uv=None):
    """Lay a 2D triangulation on surface(u, v); each triangle is turned to face along outward(point)."""
    pts = [surface(*p) for p in points2d]
    faces, tex = [], []
    for t in tris:
        a, b, c = (pts[i] for i in t)
        n = (b - a).cross(c - a)
        f = t if n.dot(outward((a + b + c) / 3)) >= 0 else t[::-1]
        faces.append(f)
        if uv:
            tex.append([uv(*points2d[i]) for i in f])
        if face_uv:
            tex.append(face_uv([points2d[i] for i in f], [pts[i] for i in f]))
    add(material, pts, faces, tex or None, normals=normal and [normal(*p) for p in points2d])


def rounded_rect(x0, y0, x1, y1, r, seg=4):
    r = min(r, (x1 - x0) / 2, (y1 - y0) / 2)
    out = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def write(smooth_angle=40):
    total = 0
    for name, (points, faces, uvs, normals) in buckets.items():
        mesh = bpy.data.meshes.new(name)
        # Blender is z up; the glTF export turns this back into game coordinates.
        mesh.from_pydata([(p.x, -p.z, p.y) for p in points], [], faces)
        layer = mesh.uv_layers.new(name='UVMap')
        i = 0
        for face in uvs:
            for uv in face:
                layer.data[i].uv = uv
                i += 1
        for poly in mesh.polygons:
            poly.use_smooth = True
        mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
        if any(n.length_squared for face in normals for n in face):
            mesh.normals_split_custom_set([(n.x, -n.z, n.y) for face in normals for n in face])
        material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        total += sum(len(f) - 2 for f in faces)
    return total
