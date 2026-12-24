# Blow-moulded water can. Metres, Z up; the front is -Y. Run: blender -b -P water-can.py
import bpy
import bmesh
import math
from pathlib import Path

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)


def mesh_object(name, bm, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def step(edge0, edge1, x):
    t = max(0, min(1, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


# Height, half width, half depth, corner radius.
PROFILE = [(0, .112, .068, .02), (.004, .124, .080, .024), (.014, .131, .086, .028), (.034, .132, .087, .028),
           (.042, .127, .083, .028), (.262, .127, .083, .028), (.270, .132, .087, .028), (.284, .132, .087, .028),
           (.291, .128, .083, .028), (.305, .121, .078, .032), (.320, .108, .069, .034), (.330, .090, .056, .034),
           (.334, .060, .036, .026)]


def section(z):
    for (z0, *a), (z1, *b) in zip(PROFILE, PROFILE[1:]):
        if z0 <= z <= z1:
            t = (z - z0) / (z1 - z0)
            return [p + (q - p) * t for p, q in zip(a, b)]
    return PROFILE[-1][1:]


def ring(half_w, half_d, r):
    """Points round a rounded rectangle, the same count at every height."""
    points = []
    corners = [(half_w - r, half_d - r, 0), (-half_w + r, half_d - r, 90),
               (-half_w + r, -half_d + r, 180), (half_w - r, -half_d + r, 270)]
    for i, (cx, cy, start) in enumerate(corners):
        for k in range(8):
            a = math.radians(start + k * 90 / 7)
            points.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        nx, ny, _ = corners[(i + 1) % 4]
        a = math.radians(start + 90)
        here = (cx + r * math.cos(a), cy + r * math.sin(a))
        there = (nx + r * math.cos(a), ny + r * math.sin(a))
        along = 36 if i % 2 == 0 else 18
        for k in range(1, along):
            points.append((here[0] + (there[0] - here[0]) * k / along, here[1] + (there[1] - here[1]) * k / along))
    return points


def moulding(x, y, z, half_d):
    """Sunk panels with a raised cross on the broad faces, two flutes on the ends and the mould seam."""
    if abs(y) > half_d - .002:
        inside = min(step(-.104, -.096, x), 1 - step(.096, .104, x), step(.058, .068, z), 1 - step(.236, .246, z))
        cross = min(abs((z - .152) - s * x * .86) / math.hypot(1, .86) for s in (-1, 1))
        depth = .0065 * inside * step(.004, .016, cross)
        return x, y - math.copysign(depth, y)
    if abs(x) > .12 and .04 < z < .265:
        flute = max(0, 1 - ((abs(y) - .032) / .012) ** 2)
        x -= math.copysign(.004 * flute * step(.06, .08, z) * (1 - step(.22, .24, z)), x)
    if abs(y) < .0022:
        x += math.copysign(.0016, x)
    return x, y


heights = sorted(set([p[0] for p in PROFILE] + [round(.042 + i * .0046, 4) for i in range(48)]))
bm = bmesh.new()
rings = []
for z in heights:
    half_w, half_d, r = section(z)
    rings.append([bm.verts.new((*moulding(x, y, z, half_d), z)) for x, y in ring(half_w, half_d, r)])
for low, high in zip(rings, rings[1:]):
    for i in range(len(low)):
        j = (i + 1) % len(low)
        bm.faces.new((low[i], low[j], high[j], high[i]))
bm.faces.new(list(reversed(rings[0])))
bm.faces.new(rings[-1])
mesh_object('Tank', bm)


def tube(name, points, radius, squash=1.0, sides=16):
    """A round bar swept along points in the XZ plane or in space."""
    from mathutils import Vector
    pts = [Vector(p) for p in points]
    bm = bmesh.new()
    loops = []
    for i, p in enumerate(pts):
        tangent = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = Vector((0, 1, 0))
        up = tangent.cross(side).normalized()
        side = up.cross(tangent).normalized()
        loops.append([bm.verts.new(p + up * math.cos(a) * radius + side * math.sin(a) * radius * squash)
                      for a in (k * math.tau / sides for k in range(sides))])
    for low, high in zip(loops, loops[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bm.faces.new(list(reversed(loops[0])))
    bm.faces.new(loops[-1])
    return mesh_object(name, bm)


def arc(a, b, c, n=8):
    return [tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i] for i in range(3))
            for t in (k / n for k in range(n + 1))]


# The grip is one with the shoulder: two splayed posts and a flattened bar.
handle = arc((-.108, 0, .310), (-.104, 0, .368), (-.078, 0, .380)) + arc((-.078, 0, .380), (-.03, 0, .388), (.012, 0, .378))[1:] \
    + arc((.012, 0, .378), (.036, 0, .366), (.035, 0, .322))[1:]
tube('Grip', handle, .0135, 1.55)


def turned(name, profile, at, sides=48, flute=0.0, flutes=24):
    bm = bmesh.new()
    loops = []
    for r, z in profile:
        loop = []
        for k in range(sides):
            a = k * math.tau / sides
            rr = r + (flute if flute and int(a / math.tau * flutes * 2) % 2 == 0 and r > .02 else 0)
            loop.append(bm.verts.new((at[0] + rr * math.cos(a), at[1] + rr * math.sin(a), z)))
        loops.append(loop)
    for low, high in zip(loops, loops[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bm.faces.new(list(reversed(loops[0])))
    bm.faces.new(loops[-1])
    obj = mesh_object(name, bm, False)
    return obj


spout = (.082, 0)
turned('Spout', [(.034, .322), (.033, .336), (.027, .340), (.027, .352), (.030, .353), (.030, .357)], spout)
turned('Cap', [(.030, .357), (.0335, .359), (.0335, .378), (.031, .382), (.020, .383), (.018, .381), (.008, .381), (.006, .385)],
       spout, 96, .0014)
# A moulded tether keeps the cap with the can.
tube('Cap strap', arc((.082, -.033, .360), (.064, -.066, .368), (.03, -.04, .339))
     + [(.026, -.03, .333)], .0032, .7, 8)
turned('Cap tether ring', [(.0315, .3565), (.0345, .358), (.0315, .3605)], spout)

# Box-mapped UVs in can space: u runs across the face, v up the can.
for obj in bpy.context.scene.objects:
    mesh = obj.data
    uv = mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        n = poly.normal
        for i in poly.loop_indices:
            p = mesh.vertices[mesh.loops[i].vertex_index].co
            if abs(n.z) > .75:
                uv.data[i].uv = (p.x / .4 + .5, .86 + p.y / .4 * .4)
            else:
                uv.data[i].uv = ((p.x if abs(n.y) > abs(n.x) else p.y) / .4 + .5, p.z / .4)
    bevel = obj.modifiers.new('Weighted', 'WEIGHTED_NORMAL')
    bevel.keep_sharp = True
    if obj.name in ('Cap', 'Spout'):
        split = obj.modifiers.new('Edges', 'EDGE_SPLIT')
        split.split_angle = math.radians(35)
        for poly in mesh.polygons:
            poly.use_smooth = True
        obj.modifiers.remove(bevel)

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')),
    export_format='GLB', export_apply=True, export_materials='NONE')
