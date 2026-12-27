# The 7 / F operating room: the examining table with leg rests, the drawn sheet, ovum (placenta) forceps and the nurse's
# cap. No photo shows this room, so all are inferred. The forceps follow the standard ring-handled ovum forceps still
# sold today (see docs-project/research/unlicensed-medicine.md). Each part is built about its own origin
# (x right, y up, z out from the wall).
#   blender -b --factory-startup --python tools-project/blender/b1/theatre.py [-- posed-patient.json]
# The sheet is draped as a sagging height field over the posed patient (theatre-pose.json, in table coordinates).
import os, sys, math, json
import bpy, bmesh
import numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
from common import at

TAU = math.tau
HERE = os.path.dirname(os.path.abspath(__file__))


def smooth(o, angle=50):
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(angle))
    return o


def tube(name, points, radius, mat, closed=False, sides=10):
    """A round bar along the points, with rounded ends. radius may be a list, one for each point."""
    radii = radius if isinstance(radius, list) else [radius] * len(points)
    p = [Vector(v) for v in points]
    n = len(p)
    verts, faces, normal = [], [], None
    for i in range(n):
        ahead = (p[(i + 1) % n] if closed or i < n - 1 else p[i]) - (p[i - 1] if closed or i else p[i])
        ahead.normalize()
        normal = ahead.orthogonal().normalized() if normal is None else (normal - ahead * normal.dot(ahead)).normalized()
        other = ahead.cross(normal)
        verts += [tuple(p[i] + (normal * math.cos(k * TAU / sides) + other * math.sin(k * TAU / sides)) * radii[i]) for k in range(sides)]
    for i in range(n if closed else n - 1):
        for k in range(sides):
            a, b = i * sides, (i + 1) % n * sides
            faces.append((a + k, a + (k + 1) % sides, b + (k + 1) % sides, b + k))
    if not closed:
        faces += [tuple(range(sides))[::-1], tuple((n - 1) * sides + k for k in range(sides))]
    return smooth(common.mesh(name, verts, faces, finish=mat), 70)


def box(name, centre, size, mat, soft=.004, segments=3):
    x, y, z = centre
    w, h, d = (s / 2 for s in size)
    verts = [(x + i * w, y + j * h, z + k * d) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = common.mesh(name, verts, faces, finish=mat)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=soft, segments=segments, profile=.6, affect='EDGES')
    bm.to_mesh(o.data); bm.free()
    return smooth(o, 40)


def join(name, objects):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    return o


def made(build):
    """Run a builder and return the objects it made."""
    before = set(bpy.context.scene.collection.objects)
    build()
    return [o for o in bpy.context.scene.collection.objects if o not in before]


common.reset()
M = dict(
    paint=common.material('gyno-paint', '#c9c4ae', .45),
    steel=common.material('gyno-steel', '#9aa09c', .22, .45),
    hide=common.material('gyno-leather', '#4a2c22', .55),
    linen=common.material('gyno-linen', '#d8d5c8', .95),
    pad=common.material('gyno-rubber', '#1f1e1c', .8),
)
CRUTCH = (.132, 1.245, .69)


def table():
    paint, steel, hide = M['paint'], M['steel'], M['hide']
    for x in (-.25, .25):
        for z in (-.6, .3):
            tube('leg', [(x * 1.12, .03, z * 1.04), (x, .74, z)], .019, paint)
            tube('foot', [(x * 1.12, 0, z * 1.04), (x * 1.12, .05, z * 1.04)], .026, M['pad'])
        tube('stretcher', [(x * 1.08, .22, -.615), (x * 1.08, .22, .31)], .011, paint)
        tube('rail', [(x * 1.12, .735, -.72), (x * 1.12, .735, .4)], .018, paint)
        tube('side-bar', [(x * 1.26, .765, -.3), (x * 1.26, .765, .37)], .007, steel)
        for z in (-.28, .02, .35):
            tube('stand-off', [(x * 1.12, .74, z), (x * 1.26, .765, z)], .006, steel)
    for z in (-.6, .3):
        tube('cross', [(-.27, .22, z), (.27, .22, z)], .011, paint)
        tube('under', [(-.25, .73, z), (.25, .73, z)], .016, paint)
    tube('end', [(-.28, .735, -.72), (.28, .735, -.72)], .018, paint)
    tube('end', [(-.28, .735, .4), (.28, .735, .4)], .018, paint)
    box('board', (0, .752, -.355), (.58, .014, .71), paint)
    box('board', (0, .752, .22), (.58, .014, .35), paint)
    box('back-pad', (0, .793, -.362), (.6, .07, .73), hide, .025)
    box('seat-pad', (0, .793, .222), (.6, .07, .36), hide, .025)
    box('pillow', (0, .845, -.33), (.4, .06, .26), M['linen'], .028)
    # The leg rests: a clamp on each rail, a post, a bent arm and a padded trough under the calf.
    for s in (-1, 1):
        x, y, z = s * CRUTCH[0], CRUTCH[1], CRUTCH[2]
        box('clamp', (s * .31, .765, .37), (.05, .07, .06), steel, .008)
        tube('knob', [(s * .335, .765, .37), (s * .375, .765, .37)], .014, M['pad'])
        tube('post', [(s * .31, .7, .37), (s * .31, .98, .42), (s * .27, 1.06, .52), (x + s * .02, y - .085, z)], .012, steel)
        tube('yoke', [(x, y - .085, z - .045), (x, y - .085, z + .045)], .011, steel)
        verts, faces = [], []
        steps, arc = 7, 12
        for i in range(steps):
            zz = z - .09 + .18 * i / (steps - 1)
            for r in (.066, .082):
                for k in range(arc + 1):
                    a = math.radians(200 + 140 * k / arc)
                    verts.append((x + r * math.cos(a), y + r * math.sin(a), zz))
        row = (arc + 1) * 2
        for i in range(steps - 1):
            for k in range(arc):
                a, b = i * row + k, (i + 1) * row + k
                faces += [(a, a + 1, b + 1, b), (a + arc + 1, b + arc + 1, b + arc + 2, a + arc + 2)]
            for k in (0, arc):
                a, b = i * row + k, (i + 1) * row + k
                faces.append((a, b, b + arc + 1, a + arc + 1))
        for i in (0, steps - 1):
            for k in range(arc):
                a = i * row + k
                faces.append((a, a + arc + 1, a + arc + 2, a + 1))
        o = common.mesh('trough', verts, faces, finish=hide)
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data); bm.free()
        smooth(o, 45)


def forceps(open_=.006, finish=None):
    """Ovum forceps, 30 cm, ring handles at the origin, jaws up +y, flat in the x y plane."""
    steel = finish or M['steel']
    lock = .115
    for s in (-1, 1):
        # Finger ring, then the slender shank crossing at the box lock to the other side's jaw.
        ring = [(s * .024 + .017 * math.cos(k * TAU / 24), .021 * math.sin(k * TAU / 24) + .021, s * .0022) for k in range(24)]
        tube('ring', ring, .0046, steel, True, 8)
        tube('shank', [(s * .022, .041, s * .0022), (s * .012, .075, s * .0022), (0, lock, s * .0022), (-s * open_ * .8, .17, s * .0012),
                       (-s * open_ * 1.3, .225, 0), (-s * open_ * 1.45, .25, 0)], [.0046, .0044, .0056, .0042, .004, .0042], steel)
        # The jaw: a fenestrated oval.
        cx = -s * (open_ * 1.45 + .007)
        jaw = [(cx + .011 * math.sin(k * TAU / 24) * (.8 + .2 * -math.cos(k * TAU / 24)), .276 - .027 * math.cos(k * TAU / 24), 0) for k in range(24)]
        tube('jaw', jaw, .0034, steel, True, 8)
    tube('rivet', [(0, lock, -.006), (0, lock, .006)], .0055, steel)


def cap():
    """A folded white nurse's cap, about the crown of the head; the face is towards -z."""
    linen = common.material('gyno-linen-cap', '#e9e8e0', .9)
    n, rows = 28, []
    # (radius x, radius z, height, how much of the back is cut away)
    for rx, rz, y, z in ((.081, .092, 0, .004), (.086, .097, .03, .002), (.092, .1, .062, -.006)):
        rows.append([(rx * math.sin(a), y - .022 * math.cos(a) * 0 + (.016 if y > .05 else 0) * max(0, -math.cos(a)), z - rz * math.cos(a))
                     for a in (math.radians(-125 + 250 * k / (n - 1)) for k in range(n))])
    verts = [v for row in rows for v in row]
    faces = [(j * n + k, j * n + k + 1, (j + 1) * n + k + 1, (j + 1) * n + k) for j in range(len(rows) - 1) for k in range(n - 1)]
    o = common.mesh('cap', verts, faces, finish=linen)
    mod = o.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness = .003
    smooth(o, 50)
    top = [(.082 * math.sin(a), .036, .004 - .09 * math.cos(a)) for a in (TAU * k / 24 for k in range(24))]
    o = common.mesh('crown', top + [(0, .048, .004)], [(k, (k + 1) % 24, 24) for k in range(24)], finish=linen)
    smooth(o)


def sheet(pose):
    """A sheet lying over the posed patient, from her upper chest to just below the knees. It is worked out as a height
    field that sags under its own weight and rests on her and the table, so it cannot slide off or bare anything."""
    z0, z1 = -.15, .53
    nx, nz = 56, 60
    z = np.linspace(z0, z1, nz + 1)
    # Narrow at the chest, so her arms stay out; wide over the hips and knees.
    half = np.interp(z, [z0, .08, .25, z1], [.2, .25, .4, .42])
    u = np.linspace(-1, 1, nx + 1)
    X = u[None, :] * half[:, None]
    Z = np.repeat(z[:, None], nx + 1, axis=1)
    verts = np.array([v for part in pose for v in part['verts']])
    # The hand on her chest stays on top of the sheet.
    verts = verts[np.linalg.norm(verts - np.array((-.09, 1.05, -.01)), axis=1) > .1]
    floor = np.where(np.abs(X) <= .3, .835, .835 - np.minimum(np.abs(X) - .3, .1) * 1.8)
    rest = floor.copy()
    for j in range(nz + 1):
        near = verts[np.abs(verts[:, 2] - z[j]) < .03]
        for i in range(nx + 1):
            under = near[np.abs(near[:, 0] - X[j, i]) < .028]
            if len(under):
                rest[j, i] = max(rest[j, i], under[:, 1].max() + .014)
    y = rest.copy()
    for _ in range(2500):
        p = np.pad(y, 1, mode='edge')
        y = np.maximum(rest, (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4 - .00022)
    # Soften the points where it rests, and add the creases of a cloth that has been folded away.
    for _ in range(3):
        p = np.pad(y, 1, mode='edge')
        y = np.maximum(y, (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4)
    edge = np.clip((np.abs(u)[None, :] - .55) / .45, 0, 1)
    y += .006 * np.sin(41 * X + 13 * Z) * np.sin(23 * Z - 9 * X) + .012 * edge * np.sin(48 * Z + 5 * X)
    points = [(float(X[j, i]), float(y[j, i]), float(Z[j, i])) for j in range(nz + 1) for i in range(nx + 1)]
    faces = [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)]
    cloth = common.mesh('gyno-sheet', points, faces, [[(points[v][0], points[v][2]) for v in f] for f in faces], M['linen'])
    thick = cloth.modifiers.new('thick', 'SOLIDIFY')
    thick.thickness, thick.offset = .005, 0
    smooth(cloth, 80)
    return cloth


pose_file = os.path.join(HERE, 'theatre-pose.json')
join('gyno-table', made(table))
pose = json.load(open(pose_file))
sheet(pose)
join('ovum-forceps', made(forceps))


def tray():
    # Two more instruments laid side by side on the trolley's tray.
    for x, turn, closed in ((-.13, 1.45, .002), (-.05, 1.62, .004)):
        o = join('laid', made(lambda: forceps(closed)))
        o.rotation_euler = (math.pi / 2, 0, turn - math.pi / 2)
        o.location = at((x, .868, .14 if turn < 1.55 else .13))


join('tray-forceps', made(tray))
join('nurse-cap', made(cap))
common.export('theatre', textured=True)
