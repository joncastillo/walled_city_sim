"""Scene-local helper in noodle_shop_2: a child of about 1.2 m seen from behind, with a fictional face and no speech.
ribbed collar, cuffs and hem, dark trousers with thin stripes, sandals. Head, body and rig start from Rocketbox
Female_Adult_03 (MIT); the hair, garments, lower legs, feet and sandals are built here.
Run: blender -b -P helper-woman.py -- <folder of Rocketbox avatars>. Writes helper-woman.glb beside this file."""
import math, sys
from pathlib import Path
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
PEOPLE_PY = HERE.parents[4] / 'components/characters/people/people.py'
# The shared builder's functions, without running its cast export.
code = PEOPLE_PY.read_text(encoding='utf-8')
B = {'__file__': str(PEOPLE_PY), '__name__': 'people'}
exec(compile(code[:code.index("output = 'people-phone.glb'")], str(PEOPLE_PY), 'exec'), B)
JOINTS, NAMES, SHAPES = B['JOINTS'], B['NAMES'], B['SHAPES']
# Resting eyelid closure, lip alignment and strand length, as the shared builder keeps them.
B['portraits'] = {'helper': (.13, .002, .019)}

av = B['avatar']('Female_Adult_03')
floor = av.points[:, 2].min()
# Everything is built in the avatar's own metres and reshaped into a child at the end.
S = 1.0
centre = av.joint('hips')[1]


def place(points):
    return np.stack([-points[:, 0], centre - points[:, 1], points[:, 2] - floor], axis=1) * S


def at(joint):
    """A joint in source metres with the front towards +Y."""
    p = av.joint(joint)
    return Vector((-p[0], centre - p[1], p[2] - floor))


rig = bpy.data.armatures.new('helper')
root = bpy.data.objects.new('helper', rig)
bpy.context.collection.objects.link(root)
bpy.context.view_layer.objects.active = root
bpy.ops.object.mode_set(mode='EDIT')
for joint, p in [(j, av.joint(j)) for j in NAMES] + [('chin', av.bones['MBottomLip'])]:
    bone = rig.edit_bones.new('helper_' + joint)
    bone.head = place(p[None])[0]
    bone.tail = bone.head + Vector((0, 0, .04))
    above = 'head' if joint == 'chin' else JOINTS[joint][1]
    if above:
        bone.parent = rig.edit_bones['helper_' + above]
bpy.ops.object.mode_set(mode='OBJECT')

# ---- textures
rng = np.random.default_rng(31)


def noise(n, cell):
    small = rng.random((n // cell + 1, n // cell + 1))
    y = np.linspace(0, n // cell - .001, n)
    i = y.astype(int)
    f = y - i
    a = small[i] * (1 - f)[:, None] + small[i + 1] * f[:, None]
    return a[:, i] * (1 - f) + a[:, i + 1] * f


def cloth(name, colour, rib=0, grain=.05, size=512, stripe=None):
    n = size
    y, x = np.mgrid[0:n, 0:n] / n
    value = 1 + grain * ((noise(n, 4) - .5) * 1.4 + (noise(n, 32) - .5) + (noise(n, 2) - .5))
    if rib:
        value *= 1 - .22 * np.clip(np.sin(x * rib * 2 * math.pi), 0, 1) ** 2
    out = np.ones((n, n, 4), np.float32)
    out[:, :, :3] = np.array(colour) / 255 * value[:, :, None]
    if stripe:
        line, count, share = stripe
        on = ((y * count) % 1) < share
        mix = (.75 + .25 * noise(n, 3))[:, :, None]
        out[on, :3] = (out[:, :, :3] * (1 - mix) + np.array(line) / 255 * mix * value[:, :, None])[on]
    return B['to_image'](name, np.clip(out, 0, 1), n)


def mat(slot, image, rough=.85, alpha=False, normal=None):
    return B['material'](slot, image, normal, alpha, rough)


tan = mat('Sweater', cloth('helpertan', (184, 142, 82), grain=.13))
cream = mat('Rib', cloth('helperrib', (216, 204, 176), rib=48, grain=.07))
rust = mat('Band', cloth('helperrust', (128, 74, 52), rib=40, grain=.1))
# Thin pale stripes on near black blue: four to each repeat of the texture.
striped = mat('Trousers', cloth('helpertrousers', (30, 33, 44), grain=.12, stripe=((112, 116, 128), 4, .2)))

# ---- the stock head is used only for its upper chest, which lies under the sweater
who = dict(top=[], bottom=[])
def neckline(y_front):
    return 1.452 - .2 * max(-.02, min(.09, y_front - .03))


under = []
for kind, f, t in av.faces:
    if kind != 'head':
        continue
    p = place(av.points[f]) / S
    if p[:, 2].max() < neckline(p[:, 1].mean()) - .004:
        under.append((kind, f, t))
skin = np.array([.80, .615, .49], np.float32)

# ---- garment: the close fitting body mesh, with the upper chest of the head mesh, pushed out into cloth
body_faces = [(k, f, t) for k, f, t in av.faces if k == 'body']
B['build']('helper', 'Cloth', tan, av, body_faces, place, root, False)
B['build']('helper', 'Chest', tan, av, under, place, root, False)
cloth_obj, chest = bpy.data.objects['helperCloth'], bpy.data.objects['helperChest']
bpy.ops.object.select_all(action='DESELECT')
chest.select_set(True)
cloth_obj.select_set(True)
bpy.context.view_layer.objects.active = cloth_obj
bpy.ops.object.join()
me = cloth_obj.data
bm = bmesh.new()
bm.from_mesh(me)
bm.transform(__import__('mathutils').Matrix.Scale(1 / S, 4))
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0015)
deform = bm.verts.layers.deform.verify()
groups = [g.name.split('_', 1)[1] for g in cloth_obj.vertex_groups]


def weight(v, *names):
    return sum(w for g, w in v[deform].items() if groups[g] in names)


ARM = ('armL', 'armR', 'elbowL', 'elbowR', 'handL', 'handR', 'gripL', 'gripR', 'tipsL', 'tipsR', 'endsL', 'endsR', 'thumbL', 'thumbR')
HAND = ('handL', 'handR', 'gripL', 'gripR', 'tipsL', 'tipsR', 'endsL', 'endsR', 'thumbL', 'thumbR')
HEM, BAND_LOW, WAIST, BAND_TOP = .228, .925, .975, 1.035


def cut(co, no, keep):
    faces = [f for f in bm.faces if keep(f)]
    geom = faces + list({e for f in faces for e in f.edges}) + list({v for f in faces for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no)


def arm_face(f):
    return sum(weight(v, *ARM) for v in f.verts) / len(f.verts) > .5


for z in (HEM, BAND_LOW, WAIST, BAND_TOP):
    cut((0, 0, z), (0, 0, 1), lambda f: not arm_face(f))
wrist = {}
for side in 'LR':
    hand, elbow = at('hand' + side), at('elbow' + side)
    axis = (hand - elbow).normalized()
    wrist[side] = (hand, elbow, axis)
    for back in (.05, .06):
        cut(hand - axis * back, axis, lambda f: arm_face(f) and f.calc_center_median().x * hand.x > 0 and (f.calc_center_median() - hand).length < .2)
# Below the trouser hem the feet are built afresh.
bmesh.ops.delete(bm, geom=[f for f in bm.faces if not arm_face(f) and f.calc_center_median().z < HEM], context='FACES')

# The trunk of the stock mesh is only measured: a clean garment is lofted round it further down.
def mean_arm(f):
    return sum(weight(v, *ARM) for v in f.verts) / len(f.verts)


trunk_faces = [f for f in bm.faces if mean_arm(f) < .8]
bm.verts.index_update()
measure = BVHTree.FromPolygons([tuple(v.co) for v in bm.verts], [[v.index for v in f.verts] for f in trunk_faces])
samples = [(v.co.copy(), {groups[i]: w for i, w in v[deform].items()}) for v in bm.verts if weight(v, *ARM) < .8]
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > .8 and mean_arm(f) < (.62 if f.calc_center_median().z > 1.33 else .3)], context='FACES')

SLOTS = ['Sweater', 'Rib', 'Band', 'Trousers', 'Limbs']


def kind_of(f):
    c = f.calc_center_median()
    if arm_face(f):
        hand, elbow, axis = wrist['L' if c.x * wrist['L'][0].x > 0 else 'R']
        along = (c - hand).dot(axis)
        if (c - hand).length < .22 and along > -.049:
            return 'Limbs'
        if (c - hand).length < .22 and along > -.06:
            return 'Rib'
        return 'Sweater'
    if c.z > BAND_TOP:
        return 'Sweater'
    if c.z > WAIST:
        return 'Rib'
    if c.z > BAND_LOW:
        return 'Band'
    return 'Trousers'


texels = av.image('body')
x, y = B['grid'](texels)
red, green, blue = (texels[:, :, i] for i in range(3))
tone = B['light'](texels)
bare = (red > green * 1.12) & (green > blue * 1.02) & (tone > .3) & ((y > .72) | (x < .3))
texels[bare, :3] = np.clip(texels[bare, :3] * (skin / texels[bare, :3].mean(axis=0)), 0, 1)
worn = (blue > green * 1.02) | (tone < .12)
texels[worn, :3] = skin
limbs = mat('Limbs', B['to_image']('helperlimbs', texels, 1024), .66)
kinds = {f: kind_of(f) for f in bm.faces}
# The stock arms leave only the hands; the sleeves are lofted round the arm bones further down.
bmesh.ops.delete(bm, geom=[f for f, k in kinds.items() if arm_face(f) and k != 'Limbs'], context='FACES')
kinds = {f: k for f, k in kinds.items() if f.is_valid}
bm.normal_update()
normals = {v: v.normal.copy() for v in bm.verts}


def smooth(x, a, b):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


leg_axis = {}
for side in 'LR':
    leg_axis[side] = [at('ankle' + side), at('knee' + side), at('hip' + side)]


def leg_centre(side, z):
    a, k, h = leg_axis[side]
    lo, hi = (a, k) if z < k.z else (k, h)
    t = (z - lo.z) / (hi.z - lo.z)
    return lo.lerp(hi, t)


for v in bm.verts:
    mine = {kinds[f] for f in v.link_faces}
    if not mine or mine == {'Limbs'}:
        continue
    n, co = normals[v], v.co.copy()
    z = co.z
    arm = weight(v, *ARM)
    if arm > .5:
        push = .006 if 'Rib' in mine else .012
        v.co = co + n * push
    elif z > BAND_TOP - .001:
        # Loose sweater, blousing a little over its band, with soft folds.
        fold = .0045 * math.sin(z * 95 + co.x * 30) * smooth(z, 1.05, 1.1) * (1 - smooth(z, 1.18, 1.26))
        push = .013 + .012 * (1 - smooth(z, BAND_TOP, 1.16)) * smooth(z, BAND_TOP, 1.06) + fold
        v.co = co + n * (push if 'Rib' not in mine else .014)
    elif z > BAND_LOW - .001:
        v.co = co + n * (.012 if z > WAIST - .001 else .009)
    else:
        v.co = co + n * .008
        # Straight cut legs that hang from the thigh to a calf length hem.
        if z < .76 and abs(co.x) > .012:
            side = 'L' if co.x * leg_axis['L'][0].x > 0 else 'R'
            c = leg_centre(side, z)
            d = Vector((v.co.x - c.x, v.co.y - c.y, 0))
            r = d.length
            want = .058 + .03 * smooth(z, .25, .75)
            want *= 1 + .05 * math.sin(math.atan2(d.y, d.x) * 5 + z * 23) * (1 - smooth(z, .55, .7))
            if r > 1e-5:
                k = 1 - smooth(z, .62, .76)
                new = d * ((r + (max(r, want) - r) * k) / r)
                v.co.x, v.co.y = c.x + new.x, c.y + new.y

# Each cloth gets its own coordinates: around the limb or trunk, and along it in metres.
uv = bm.loops.layers.uv.verify()
for f, kind in kinds.items():
    f.material_index = SLOTS.index(kind)
    f.smooth = True
    if kind == 'Limbs':
        continue
    c = f.calc_center_median()
    us = []
    for loop in f.loops:
        p = loop.vert.co
        if arm_face(f):
            hand, elbow, axis = wrist['L' if c.x * wrist['L'][0].x > 0 else 'R']
            rel = p - hand
            along = rel.dot(axis)
            side = axis.orthogonal().normalized()
            other = axis.cross(side)
            us.append((math.atan2(rel.dot(other), rel.dot(side)) / (2 * math.pi), along))
        elif kind == 'Trousers' and p.z < .8:
            cc = leg_centre('L' if c.x * leg_axis['L'][0].x > 0 else 'R', p.z)
            us.append((math.atan2(p.x - cc.x, p.y - cc.y) / (2 * math.pi), p.z))
        else:
            us.append((math.atan2(p.x, p.y - .0) / (2 * math.pi), p.z))
    base = us[0][0]
    for loop, (u, along) in zip(f.loops, us):
        u += round(base - u)
        if kind == 'Trousers':
            loop[uv].uv = (u, along / .112)
        elif kind == 'Sweater':
            loop[uv].uv = (u * 2, along / .25)
        else:
            loop[uv].uv = (u, along / .06)

bm.transform(__import__('mathutils').Matrix.Scale(S, 4))
bm.to_mesh(me)
bm.free()
index = [p.material_index for p in me.polygons]
me.materials.clear()
for m in (tan, cream, rust, striped, limbs):
    me.materials.append(m)
me.polygons.foreach_set('material_index', index)
me.update()


# ---- pieces built here, all in source metres
def mesh(name, verts, faces, uvs, material, weights):
    """weights(p) gives {joint: share} for each point."""
    made = bpy.data.meshes.new(name)
    made.from_pydata([tuple(Vector(v) * S) for v in verts], [], faces)
    layer = made.uv_layers.new(name='UVMap')
    for poly in made.polygons:
        for li in poly.loop_indices:
            layer.data[li].uv = uvs[made.loops[li].vertex_index]
        poly.use_smooth = True
    made.materials.append(material)
    obj = bpy.data.objects.new(name, made)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    groups = {}
    for i, p in enumerate(verts):
        for joint, share in weights(Vector(p)).items():
            if share > .004:
                (groups.get(joint) or groups.setdefault(joint, obj.vertex_groups.new(name='helper_' + joint))).add([i], share, 'REPLACE')
    obj.modifiers.new('Rig', 'ARMATURE').object = root
    return obj


def loft(name, rings, material, weights, closed=True, caps=True, vscale=1):
    n = len(rings[0])
    verts, uvs, faces = [], [], []
    for k, ring in enumerate(rings):
        for i in range(n + 1):
            verts.append(ring[i % n])
            uvs.append((i / n, k / (len(rings) - 1) * vscale))
    for k in range(len(rings) - 1):
        for i in range(n):
            a = k * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    if caps:
        for k in (0, len(rings) - 1):
            ids = [k * (n + 1) + i for i in range(n)]
            faces.append(tuple(ids if k else ids[::-1]))
    return mesh(name, verts, faces, uvs, material, weights)


# ---- her own head, sampled from helper-head.py
H = {'__name__': 'head'}
exec(compile((HERE / 'helper-head.py').read_text(encoding='utf-8'), str(HERE / 'helper-head.py'), 'exec'), H)


def grid_mesh(name, NA, NT, materials, eyes=True, detail=False):
    """Columns round the head, rows from the neck to the crown, finer across the face."""
    u = np.linspace(0, 1, NA + 1)
    a = np.interp(u, [0, .2, .5, .8, 1], [-math.pi, -1.05, 0, 1.05, math.pi])
    t = np.interp(np.linspace(0, 1, NT + 1), [0, .12, .2, .32, .82, 1], [0, .2, .3, .47, .79, 1])
    A, T = np.meshgrid(a, t)
    p = H['head_point'](A, T)
    moved = H['morphs'](p, A, T)
    if detail:
        rows = (T * 2047).astype(int)
        cols = (((A / (2 * math.pi)) + .5) * 2048).astype(int) % 2048
        normal = np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1))
        normal /= np.maximum(np.linalg.norm(normal, axis=-1, keepdims=True), 1e-12)
        p = p + normal * HEIGHT[rows, cols][..., None]
    index = np.arange(p.size // 3).reshape(T.shape)
    faces = []
    for k in range(NT):
        for i in range(NA):
            quad = [index[k, i], index[k + 1, i], index[k + 1, i + 1], index[k, i + 1]]
            mid = p[k:k + 2, i:i + 2].reshape(-1, 3).mean(0)
            e = (abs(mid[0]) - H['EYE_X']) / H['EYE_W']
            if eyes and mid[1] > 0 and abs(e) < 1:
                top, low = H['eye_edge'](e)
                if low < mid[2] < top:
                    continue
            faces.append(quad)
    flat_points = p.reshape(-1, 3)
    uvs = [((A.flat[i] / (2 * math.pi)) + .5, T.flat[i]) for i in range(A.size)]

    def weights(q):
        z = q.z
        if z < 1.475:
            return {'torso': max(0, (1.475 - z) / .05), 'neck': 1 - max(0, (1.475 - z) / .05)}
        return {'neck': 1}

    obj = mesh(name, [tuple(v) for v in flat_points], faces, uvs, materials, lambda q: {})
    rows = T.ravel()
    groups = {j: obj.vertex_groups.new(name='helper_' + j) for j in ('torso', 'neck', 'head')}
    for i, q in enumerate(flat_points):
        share = float(H['step'](rows[i], .14, .3))
        if share > .004:
            groups['head'].add([i], share, 'REPLACE')
        if share < .996:
            chest = max(0, min(1, (1.475 - q[2]) / .05))
            groups['neck'].add([i], (1 - share) * (1 - chest), 'REPLACE')
            if chest > .004:
                groups['torso'].add([i], (1 - share) * chest, 'REPLACE')
    obj.shape_key_add(name='Basis')
    for key, shape in moved.items():
        block = obj.shape_key_add(name=key)
        block.data.foreach_set('co', (shape.reshape(-1, 3) * S).astype(np.float32).ravel())
        block.value = 0
    return obj


colour, HEIGHT = H['paint'](2048, skin, np.random.default_rng(57))
rgba = np.dstack([colour, np.ones(colour.shape[:2])]).astype(np.float32)
face_image = B['to_image']('helperface', rgba, 2048)
bump = H['normal_map'](HEIGHT, 2048)
bump_image = B['to_image']('helperfacebumps', np.dstack([bump, np.ones(bump.shape[:2])]).astype(np.float32), 1024, True)
head_look = mat('Head', face_image, .52, normal=bump_image)
head = grid_mesh('helperHead', 180, 190, head_look)
# Eyes: a ball each with its iris painted facing forward.
n = 256
yy, xx = (np.mgrid[0:n, 0:n] + .5) / n
rad = np.hypot(xx - .5, yy - .5) * 2
spoke = np.random.default_rng(9).random(360)[((np.arctan2(yy - .5, xx - .5) / (2 * math.pi) + .5) * 359).astype(int)]
eye = np.ones((n, n, 4), np.float32)
eye[:, :, :3] = np.array([.74, .70, .67]) - .12 * np.clip(rad - .6, 0, 1)[..., None]
eye[rad < .50] = (.10, .055, .035, 1)
iris = (rad < .47) & (rad > .19)
eye[iris, :3] = np.array([.23, .12, .07]) * (.7 + .6 * spoke[iris])[:, None]
eye[rad < .19, :3] = (.02, .015, .012)
eye_look = mat('Iris', B['to_image']('helperiris', eye, n), .12)
centre_y = H['ball_centre_y']()
for side in (-1, 1):
    N, M = 32, 24
    verts, uvs, faces = [], [], []
    for k in range(M + 1):
        lat = math.pi * k / M
        for i in range(N + 1):
            lon = 2 * math.pi * i / N
            q = Vector((math.sin(lat) * math.cos(lon), math.cos(lat), math.sin(lat) * math.sin(lon)))
            verts.append(Vector((side * H['EYE_X'], centre_y, H['EYE_Z'])) + q * H['BALL'])
            # The front half is mapped flat, the iris a little under half the ball across.
            reach = math.sin(lat) * 1.05 if lat < math.pi / 2 else 1.05
            uvs.append((.5 + .5 * reach * math.cos(lon), .5 + .5 * reach * math.sin(lon)))
    for k in range(M):
        for i in range(N):
            c = k * (N + 1) + i
            faces.append((c, c + 1, c + N + 2, c + N + 1))
    mesh('helperEye%d' % (side > 0), verts, faces, uvs, eye_look, lambda q: {'head': 1})

# Ears: a rim, the hollow inside it and a lobe.
# ---- the trunk of the clothes: rings measured round the body, eased, then pushed out to cloth
from mathutils.kdtree import KDTree
near = KDTree(len(samples))
for i, (co, _) in enumerate(samples):
    near.insert(co, i)
near.balance()


def body_weights(p):
    total = {}
    for _, i, dist in near.find_n(p, 8):
        for joint, w in samples[i][1].items():
            total[joint] = total.get(joint, 0) + w / (dist + .01)
    top = sorted(total.items(), key=lambda s: -s[1])[:4]
    whole = sum(w for _, w in top)
    return {joint: w / whole for joint, w in top}


N = 96
ZS = np.array([.78, .815, .85, .89, .925, .95, .975, 1.005, 1.035, 1.06, 1.085, 1.11, 1.135, 1.16, 1.185, 1.21, 1.235, 1.26, 1.285, 1.31, 1.335, 1.36, 1.38, 1.40])
axis_y = lambda z: float(np.interp(z, [.8, 1.1, 1.3, 1.46], [0, -.008, -.025, -.055]))
angles = [i / N * 2 * math.pi for i in range(N)]
R = np.zeros((len(ZS), N))
for k, z in enumerate(ZS):
    for i, a in enumerate(angles):
        d = Vector((math.sin(a), math.cos(a), 0))
        start = Vector((0, axis_y(z), z)) + d * .4
        hit = measure.ray_cast(start, -d, .4)
        R[k, i] = .4 - hit[3] if hit[0] is not None else np.nan
    bad = np.isnan(R[k])
    R[k, bad] = np.interp(np.flatnonzero(bad), np.flatnonzero(~bad), R[k, ~bad], period=N)
for _ in range(10):
    R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4


def ring(z, k, push):
    out = []
    for i, a in enumerate(angles):
        # Soft folds where the sweater gathers above its band.
        fold = .004 * math.sin(z * 120 + a * 7) * math.exp(-((z - 1.09) / .05) ** 2) if push > .012 else 0
        r = R[k, i] + push + fold
        x, y = math.sin(a) * r, axis_y(z) + math.cos(a) * r
        if y > .075 and z > 1.05:
            y = .075 + (y - .075) * .4
        out.append(Vector((x, y, z)))
    return out


def band(name, lo, hi, push, material, vscale, urepeat=1):
    ks = [k for k, z in enumerate(ZS) if lo - 1e-6 <= z <= hi + 1e-6]
    rings = [ring(float(ZS[k]), k, push(float(ZS[k]))) for k in ks]
    if name == 'helperSweater':
        base = rings[-1]
        for s in (.3, .6, .85, 1):
            out = []
            for i, a in enumerate(angles):
                end = Vector((math.sin(a) * .058, -.055 + math.cos(a) * .058, 1.46 - .024 * max(0, math.cos(a)) ** 1.5))
                p = base[i].lerp(end, s)
                p.z += .014 * math.sin(math.pi * s)
                out.append(p)
            rings.append(out)
    verts, uvs, faces = [], [], []
    for row in rings:
        for i in range(N + 1):
            verts.append(row[i % N])
            uvs.append((i / N * urepeat, row[i % N].z / vscale))
    for k in range(len(rings) - 1):
        for i in range(N):
            c = k * (N + 1) + i
            faces.append((c, c + N + 1, c + N + 2, c + 1))
    return mesh(name, verts, faces, uvs, material, body_weights)


band('helperHips', .78, .925, lambda z: .011, striped, .112)
band('helperWaist', .925, .975, lambda z: .012, rust, .06)
band('helperHem', .975, 1.035, lambda z: .015, cream, .06)
sweater = band('helperSweater', 1.035, 1.40, lambda z: .018 + .009 * math.exp(-((z - 1.07) / .045) ** 2), tan, .25, 2)

# Sleeves: clean tubes along each arm, their heads buried in the shoulder of the trunk.
def sleeve(side):
    s, e, h = at('arm' + side), at('elbow' + side), at('hand' + side)
    arm, fore = 'arm' + side, 'elbow' + side
    head = s + Vector((-s.x * .22, 0, -.012))
    wrist_end = h.lerp(e, .045 / (h - e).length)
    # centre, radius, joint shares
    spine = [(head, .038, {'torso': 1}), (s.lerp(head, .45) + Vector((0, 0, -.014)), .044, {'torso': .65, arm: .35}), (s.lerp(e, .08) + Vector((0, 0, -.012)), .048, {'torso': .2, arm: .8}),
             (s.lerp(e, .3), .05, {arm: 1}), (s.lerp(e, .6), .044, {arm: 1}), (s.lerp(e, .85), .042, {arm: .8, fore: .2}), (e, .042, {arm: .5, fore: .5}),
             (e.lerp(h, .15), .041, {arm: .2, fore: .8}), (e.lerp(h, .4), .039, {fore: 1}), (e.lerp(h, .65), .036, {fore: 1}), (wrist_end, .034, {fore: 1})]

    def tube(name, rows, material, vscale):
        n = 24
        verts, uvs, faces, shares = [], [], [], {}
        length = 0
        for k, (c, r, w) in enumerate(rows):
            axis = (rows[min(k + 1, len(rows) - 1)][0] - rows[max(k - 1, 0)][0]).normalized()
            u = axis.cross(Vector((0, 1, 0))).normalized()
            v = axis.cross(u)
            length += 0 if k == 0 else (c - rows[k - 1][0]).length
            for i in range(n + 1):
                a = i / n * 2 * math.pi
                wrinkle = 1 + .05 * math.sin(3 * a + k * 2.1) * (k not in (0, len(rows) - 1))
                p = c + (u * math.cos(a) + v * math.sin(a)) * r * wrinkle
                verts.append(p)
                uvs.append((i / n, length / vscale))
                shares[tuple(round(x, 6) for x in p)] = w
        for k in range(len(rows) - 1):
            for i in range(n):
                c0 = k * (n + 1) + i
                faces.append((c0, c0 + 1, c0 + n + 2, c0 + n + 1))
        return mesh(name, verts, faces, uvs, material, lambda p: shares[tuple(round(x, 6) for x in p)])

    tube('helperSleeve' + side, spine, tan, .25)
    tube('helperCuff' + side, [(wrist_end.lerp(e, .03), .031, {fore: 1}), (wrist_end, .0325, {fore: 1}), (h.lerp(e, .006 / (h - e).length), .028, {fore: .7, 'hand' + side: .3})], cream, .06)


for side in 'LR':
    sleeve(side)

def one_sweater():
    """Trunk and sleeves become one skin, so the shoulders run smoothly into the arms."""
    parts = [bpy.data.objects[n] for n in ('helperSweater', 'helperSleeveL', 'helperSleeveR')]
    known = []
    for o in parts:
        names = [g.name for g in o.vertex_groups]
        known += [(v.co.copy(), {names[g.group]: g.weight for g in v.groups}) for v in o.data.vertices]
    tree = KDTree(len(known))
    for i, (co, _) in enumerate(known):
        tree.insert(co, i)
    tree.balance()
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = parts[0]
    obj.modifiers.clear()
    b = bmesh.new()
    b.from_mesh(obj.data)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0005)
    bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=0)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(obj.data)
    b.free()
    obj.data.remesh_voxel_size = .006
    bpy.ops.object.voxel_remesh()
    b = bmesh.new()
    b.from_mesh(obj.data)
    for _ in range(12):
        bmesh.ops.smooth_vert(b, verts=b.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for _ in range(30):
        bmesh.ops.smooth_vert(b, verts=[v for v in b.verts if v.co.z > 1.29 and abs(v.co.x) > .09], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    b.normal_update()
    # Open the hem, the neck and both wrists again.
    ends = []
    for side in 'LR':
        e, h = at('elbow' + side), at('hand' + side)
        ends.append((h.lerp(e, .045 / (h - e).length), (h - e).normalized()))
    gone = []
    for f in b.faces:
        c = f.calc_center_median()
        if c.z < 1.047 and f.normal.z < -.5 and abs(c.x) < .2:
            gone.append(f)
        elif c.z > 1.45 - .022 * max(0, (c.y + .055) / max(1e-4, math.hypot(c.x, c.y + .055))) ** 1.5 and math.hypot(c.x, c.y + .055) < .07:
            gone.append(f)
        elif any((c - p).length < .05 and (c - p).dot(d) > -.012 and f.normal.dot(d) > .5 for p, d in ends):
            gone.append(f)
    bmesh.ops.delete(b, geom=gone, context='FACES')
    b.to_mesh(obj.data)
    b.free()
    cut_down = obj.modifiers.new('d', 'DECIMATE')
    cut_down.ratio = .25
    bpy.ops.object.modifier_apply(modifier=cut_down.name)
    data = obj.data
    layer = data.uv_layers.active or data.uv_layers.new(name='UVMap')
    for poly in data.polygons:
        side = abs(poly.normal.x) > abs(poly.normal.y)
        for li in poly.loop_indices:
            p = data.vertices[data.loops[li].vertex_index].co
            layer.data[li].uv = ((p.y if side else p.x) / .3, p.z / .3)
        poly.use_smooth = True
    data.materials.clear()
    data.materials.append(tan)
    obj.vertex_groups.clear()
    groups = {}
    for v in data.vertices:
        total = {}
        for _, i, dist in tree.find_n(v.co, 8):
            for name, w in known[i][1].items():
                total[name] = total.get(name, 0) + w / (dist + .006)
        top = sorted(total.items(), key=lambda s: -s[1])[:4]
        whole = sum(w for _, w in top)
        for name, w in top:
            (groups.get(name) or groups.setdefault(name, obj.vertex_groups.new(name=name))).add([v.index], w / whole, 'REPLACE')
    obj.modifiers.new('Rig', 'ARMATURE').object = root
    print('SWEATER', len(data.vertices))
    return obj


sweater = one_sweater()

# One ribbed crew collar: a single band from the skin of the neck down over the cut edge of the sweater.
neck_tree = BVHTree.FromPolygons([tuple(v.co) for v in head.data.vertices], [list(p.vertices) for p in head.data.polygons])
cloth_tree = BVHTree.FromPolygons([tuple(v.co) for v in sweater.data.vertices], [list(p.vertices) for p in sweater.data.polygons])
rings = [[], [], [], []]
for i in range(72):
    a = i / 72 * 2 * math.pi
    d = Vector((math.sin(a), math.cos(a), 0))
    z = 1.464 - .022 * max(0, math.cos(a)) ** 1.5
    axis = Vector((0, float(np.interp(z, [1.425, 1.47, 1.51], [-.066, -.054, -.042])), z))
    hit = neck_tree.ray_cast(axis + d * .12, -d, .12)
    r = .12 - hit[3] if hit[0] is not None else .056
    rings[0].append(axis + d * (r - .004) + Vector((0, 0, -.006)))
    rings[1].append(axis + d * (r + .0025) + Vector((0, 0, .008)))
    rings[2].append(axis + d * (r + .01) + Vector((0, 0, .006)))
    near_point, normal, _, _ = cloth_tree.find_nearest(axis + d * (r + .027) + Vector((0, 0, -.018)))
    rings[3].append(near_point + normal * .004)
loft('helperCollar', rings, cream, lambda p: {'torso': .75, 'neck': .25}, caps=False, vscale=.6)


def flat(name, rgb, grain=.08, size=128, rough=.7, slot=None):
    return mat(slot or name, cloth('helper' + name, rgb, grain=grain, size=size), rough)


shade = [int(c * 255 * .97) for c in skin]
legskin = flat('leg', shade, rough=.62, slot='Skin')
cork = flat('cork', (150, 116, 82), .14)
sole = flat('sole', (86, 66, 52), .2)
strap = flat('strap', (150, 62, 60), .12, rough=.5)


def oval(centre, w, h, n=16, axis='z'):
    out = []
    for i in range(n):
        a = i / n * 2 * math.pi
        u, v = math.cos(a) * w, math.sin(a) * h
        out.append(centre + (Vector((u, v, 0)) if axis == 'z' else Vector((-u, 0, v))))
    return out


for side in 'LR':
    ankle, knee = at('ankle' + side), at('knee' + side)
    out = 1 if ankle.x > 0 else -1
    lean = lambda p, side=side: {'ankle' + side: 1} if p.z < .085 else {'knee' + side: min(1, (p.z - .085) / .06), 'ankle' + side: 1 - min(1, (p.z - .085) / .06)}
    foot = lambda p, side=side: {'ankle' + side: 1}
    rings = []
    for z, w, d, back in ((.072, .031, .036, 0), (.092, .029, .033, 0), (.115, .028, .033, -.002), (.15, .033, .038, -.006), (.2, .042, .049, -.012), (.27, .05, .056, -.014)):
        t = (z - ankle.z) / (knee.z - ankle.z)
        c = ankle.lerp(knee, t)
        rings.append(oval(Vector((c.x, c.y + back, z)), w, d))
    loft('helperShin' + side, rings, legskin, lean)
    x = ankle.x + out * .002
    rings = []
    for y, w, low, high in ((-.05, .016, .036, .062), (-.04, .029, .03, .083), (-.012, .034, .029, .102), (.022, .036, .029, .092), (.06, .041, .029, .068), (.098, .046, .029, .056), (.122, .045, .029, .048)):
        rings.append(oval(Vector((x, ankle.y + y, (low + high) / 2)), w, (high - low) / 2, axis='y'))
    loft('helperFoot' + side, rings, legskin, foot)
    for k, (dx, length, r) in enumerate(((-.028, .045, .0135), (-.006, .042, .0095), (.012, .037, .0088), (.027, .031, .0082), (.04, .025, .0076))):
        rings = [oval(Vector((x + out * dx, ankle.y + .115 + length * t, .0385 - .002 * t)), r * s, r * s * .85, 8, 'y') for t, s in ((0, 1), (.5, 1.02), (.82, .9), (1, .45))]
        loft('helperToe%s%d' % (side, k), rings, legskin, foot)
    # A thick soled sandal with a thong between the first toes.
    outline = [(-.066, .02), (-.05, .038), (-.01, .042), (.04, .045), (.1, .055), (.15, .052), (.175, .035), (.185, .012)]
    for name, lo, hi, grow, material in (('Sole', .0, .013, .002, sole), ('Bed', .013, .03, 0, cork)):
        rings = []
        for y, w in outline:
            w += grow
            rings.append([Vector((x + w, ankle.y + y, lo)), Vector((x + w, ankle.y + y, hi - .003)), Vector((x + w - .006, ankle.y + y, hi)),
                          Vector((x - w + .006, ankle.y + y, hi)), Vector((x - w, ankle.y + y, hi - .003)), Vector((x - w, ankle.y + y, lo))])
        loft('helper' + name + side, rings, material, foot)
    post = Vector((x - out * .014, ankle.y + .138, .05))
    for k, end in enumerate((Vector((x + .046, ankle.y + .04, .032)), Vector((x - .046, ankle.y + .04, .032)))):
        arch = Vector(((post.x + end.x) / 2 + (end.x - x) * .12, (post.y + end.y) / 2, .08))
        path = [post.lerp(arch, t).lerp(arch.lerp(end, t), t) for t in (0, .2, .4, .6, .8, 1)]
        rings = [[p + Vector((0, .008, 0)), p + Vector((0, 0, .0035)), p + Vector((0, -.008, 0)), p + Vector((0, 0, -.0035))] for p in path]
        loft('helperStrap%s%d' % (side, k), rings, strap, foot)
    rings = [oval(Vector((post.x, post.y, z)), .004, .004, 6) for z in (.028, .052)]
    loft('helperPost' + side, rings, strap, foot)



ear_look = legskin
for side in (-1, 1):
    N, M = 24, 10
    verts, uvs, faces = [], [], []
    for k in range(M + 1):
        r = k / M
        for i in range(N):
            a = 2 * math.pi * i / N
            h, w = .029 * math.sin(a), .0165 * math.cos(a) * (1 - .25 * max(0, -math.sin(a)))
            out = .0045 * math.exp(-((r - .86) / .13) ** 2) * (1 - .6 * max(0, -math.sin(a))) - .004 * math.exp(-((r - .35) / .25) ** 2) + .004 * r * max(0, -math.cos(a))
            out = out if k < M else -.004
            verts.append(Vector((side * (.069 + .006 * r * (math.cos(a) < .3) + out), -.056 + w * r + h * r * -.22, 1.590 + h * r)))
            uvs.append((i / N, r))
    for k in range(M):
        for i in range(N):
            c, d = k * N + i, k * N + (i + 1) % N
            faces.append((c, d, d + N, c + N) if side > 0 else (c, c + N, d + N, d))
    mesh('helperEar%d' % (side > 0), verts, faces, uvs, ear_look, lambda q: {'head': 1})

skull = BVHTree.FromPolygons([tuple(v.co / S) for v in head.data.vertices], [list(p.vertices) for p in head.data.polygons])


# ---- short black bob: a full shell round the skull, level with the jaw, with a short fringe
def strands(name, tips):
    n = 1024
    y, x = np.mgrid[0:n, 0:n] / n
    fine = rng.random(n)
    clump = np.interp(x * 90, np.arange(92), rng.random(92))
    col = fine[((x + .006 * np.sin(y * 9 + x * 40)) * n).astype(int) % n]
    value = .5 + .75 * col * col + .7 * (clump - .5) + .45 * np.exp(-((y - .72) / .09) ** 2) * col
    out = np.ones((n, n, 4), np.float32)
    out[:, :, :3] = np.clip(np.array([30, 23, 20]) / 255 * value[:, :, None], 0, 1)
    if tips:
        # Rows count up from the foot of the picture: v runs from 0 at the crown to 1 at the tips.
        ends = .955 + .045 * (.6 * col + .4 * clump)
        out[:, :, 3] = (y < ends).astype(np.float32)
    return B['to_image'](name, out, n)


hair = mat('Hair', strands('helperbob', True), .62, True)
under_hair = mat('HairInner', strands('helperbobunder', False), .8)
C = Vector((0, -.05, 1.61))


def drop(a):
    """Lowest height of the cut at azimuth a, zero towards the face."""
    deg = abs(math.degrees(math.atan2(math.sin(a), math.cos(a))))
    stops = ((0, 1.632), (30, 1.630), (46, 1.624), (60, 1.556), (72, 1.524), (100, 1.516), (140, 1.514), (180, 1.522))
    return float(np.interp(deg, [s[0] for s in stops], [s[1] for s in stops]))


def radius_at(a, z):
    d = Vector((math.sin(a), math.cos(a), 0))
    hit = skull.ray_cast(Vector((0, C.y, z)), d, .3)
    return (hit[0] - Vector((0, C.y, z))).length if hit[0] is not None else .06


def bob(name, shrink, material, jag, N=96, K=26):
    verts, uvs, faces = [], [], []
    columns = []
    for i in range(N + 1):
        a = i / N * 2 * math.pi
        back = (1 - math.cos(a)) / 2
        full = .014 + .01 * back - shrink
        low = drop(a) + jag * (rng.random() - .5)
        widest = max(radius_at(a, C.z + dz) for dz in (-.02, 0, .02)) + full
        path = []
        for j in range(40):
            el = math.pi / 2 * (1 - j / 39)
            d = Vector((math.sin(a) * math.cos(el), math.cos(a) * math.cos(el), math.sin(el)))
            hit = skull.ray_cast(C, d, .4)
            r = (hit[0] - C).length if hit[0] is not None else .1
            r = r + .019 - shrink + (full - .019 + shrink) * math.cos(el)
            # Round the side of the head out into the full width of the cut.
            r += max(0, widest - r) * max(0, math.cos(el)) ** 4
            p = C + d * r
            if p.z < low:
                break
            path.append(p)
        if low < C.z:
            for j in range(1, 17):
                t = j / 16
                z = C.z + (low - C.z) * t
                r = widest * (1 + .06 * math.sin(t * 2.6)) - .031 * t ** 3
                # Never inside the skin or the ears.
                r = max(r, radius_at(a, z) + .008 - shrink * .5)
                path.append(Vector((math.sin(a) * r, C.y + math.cos(a) * r, z)))
        steps = [0]
        for p, q in zip(path, path[1:]):
            steps.append(steps[-1] + (q - p).length)
        columns.append((path, steps))
        for k in range(K + 1):
            s = steps[-1] * k / K
            m = max(0, min(len(path) - 2, int(np.searchsorted(steps, s, 'right')) - 1))
            t = 0 if steps[m + 1] == steps[m] else (s - steps[m]) / (steps[m + 1] - steps[m])
            p = path[m].lerp(path[m + 1], t)
            # Soft locks lift and part the surface.
            lock = .0038 * math.sin(a * 23 + k * .35) * (k / K) + .0018 * math.sin(a * 51 + 1.7)
            p = p + Vector((math.sin(a), math.cos(a), 0)) * lock * min(1, k / 6)
            verts.append(p)
            uvs.append((i / N * 3, k / K))
    for i in range(N):
        for k in range(K):
            a = i * (K + 1) + k
            faces.append((a, a + 1, a + K + 2, a + K + 1))
    mesh(name, verts, faces, uvs, material, lambda p: {'head': 1})
    return columns


columns = bob('helperBob', 0, hair, .012)
bob('helperBobUnder', .006, under_hair, .004)


# Layers of loose locks over the cut: they break the smooth surface and leave a soft, uneven outline.
def lock_picture():
    n = 256
    y, x = np.mgrid[0:n, 0:n] / n
    lanes = 26
    col = np.minimum((x * lanes).astype(int), lanes - 1)
    ends = rng.uniform(.55, 1.0, lanes)[col]
    tone = rng.uniform(.6, 1.5, lanes)[col]
    out = np.ones((n, n, 4), np.float32)
    out[:, :, :3] = np.clip(np.array([33, 25, 21]) / 255 * tone[:, :, None], 0, 1)
    thin = np.abs((x * lanes) % 1 - .5) < .46 * np.clip((ends - y) / .35, 0, 1) ** .6
    out[:, :, 3] = thin & (np.abs(x - .5) < .5 * np.clip((1.05 - y) / .4, 0, 1) ** .4)
    return B['to_image']('helperlock', out, n)


def along(column, t):
    path, steps = column
    s = steps[-1] * min(t, 1)
    m = max(0, min(len(path) - 2, int(np.searchsorted(steps, s, 'right')) - 1))
    f = 0 if steps[m + 1] == steps[m] else (s - steps[m]) / (steps[m + 1] - steps[m])
    p = path[m].lerp(path[m + 1], f)
    if t > 1:
        p = p + (path[-1] - path[-2]).normalized() * steps[-1] * (t - 1)
    return p


lock_look = mat('HairLock', lock_picture(), .55, True)
verts, uvs, faces = [], [], []
N, J = len(columns) - 1, 9
for n in range(520):
    a0 = (n * .618034 % 1) * 2 * math.pi
    start = rng.uniform(.04, .66)
    end = min(1.015, start + rng.uniform(.34, .6))
    if math.cos(a0) > .6:
        end = min(end, 1.0)
    drift, lift, width = rng.normal(0, .11), rng.uniform(.0015, .0065), rng.uniform(.006, .012)
    base = len(verts)
    for j in range(J):
        f = j / (J - 1)
        t = start + (end - start) * f
        a = (a0 + drift * f * f) % (2 * math.pi)
        x = a / (2 * math.pi) * N
        i = int(x) % N
        p = along(columns[i], t).lerp(along(columns[i + 1], t), x - int(x))
        out = p - C
        out.z = max(0, out.z)
        out.normalize()
        p = p + out * (.0012 + lift * f ** 1.6)
        side = Vector((math.cos(a), -math.sin(a), 0)) * width * (1 - .55 * f) * min(1, .35 + 3 * f) / 2
        verts += [p - side, p + side]
        uvs += [(0, f), (1, f)]
    for j in range(J - 1):
        c = base + j * 2
        faces.append((c, c + 1, c + 3, c + 2))
mesh('helperLocks', verts, faces, uvs, lock_look, lambda p: {'head': 1})

# ---- reshape into a child of about 1.22 m: short legs, narrow shoulders, short arms, a larger head for the body
LEG, TRUNK, WIDE, DEEP, ARMS, HEAD = .661, .687, .74, .76, .76, .876


def trunk(p):
    z = p[:, 2]
    return np.stack([p[:, 0] * WIDE, p[:, 1] * DEEP, np.where(z < .923, z * LEG, .923 * LEG + (z - .923) * TRUNK)], 1)


PIVOT = np.array([0, -.055, 1.454])
SHOULDER = {side: np.array(at('arm' + side)) for side in 'LR'}
LIMB = ('arm', 'elbow', 'hand', 'grip', 'tips', 'ends', 'thumb')


def child(p, arm, hand=None):
    """p in the avatar's metres, arm the share of each point that follows an arm."""
    t = np.clip((p[:, 2] - 1.42) / .06, 0, 1)
    head = (t * t * (3 - 2 * t))[:, None]
    body = trunk(p) * (1 - head) + (trunk(PIVOT[None]) + (p - PIVOT) * HEAD) * head
    left = (p[:, 0] * SHOULDER['L'][0] > 0)[:, None]
    shoulder = np.where(left, SHOULDER['L'], SHOULDER['R'])
    limb = trunk(shoulder) + (p - shoulder) * ARMS
    out = body + (limb - body) * arm[:, None]
    # A shorter neck: everything above the collar sits lower.
    k = np.clip((p[:, 2] - 1.45) / .07, 0, 1) * (1 - arm)
    out[:, 2] -= .026 * k * k * (3 - 2 * k)
    if hand is not None:
        # Child sized hands, drawn in towards the wrist.
        wrist = np.where(left, np.array(at('handL')), np.array(at('handR')))
        wrist = trunk(shoulder) + (wrist - shoulder) * ARMS
        out += (wrist - out) * (.36 * hand[:, None])
    return out


def reshape_mesh(obj):
    names = [g.name.split('_', 1)[1] for g in obj.vertex_groups]
    data = obj.data
    arm = np.array([min(1, sum(g.weight for g in v.groups if names[g.group].rstrip('LR') in LIMB)) for v in data.vertices])
    hand = np.array([min(1, sum(g.weight for g in v.groups if names[g.group].rstrip('LR') in LIMB[2:])) for v in data.vertices])
    blocks = [b.data for b in data.shape_keys.key_blocks] if data.shape_keys else []
    for block in [data.vertices, *blocks]:
        co = np.empty(len(data.vertices) * 3, np.float32)
        block.foreach_get('co', co)
        block.foreach_set('co', child(co.reshape(-1, 3).astype(float), arm, hand).astype(np.float32).ravel())
    data.update()


for obj in [o for o in bpy.data.objects if o.type == 'MESH']:
    reshape_mesh(obj)
bpy.context.view_layer.objects.active = root
bpy.ops.object.mode_set(mode='EDIT')
for bone in rig.edit_bones:
    limb = bone.name.split('_', 1)[1].rstrip('LR') in LIMB
    bone.head = Vector(child(np.array([bone.head]), np.array([float(limb)]))[0])
    bone.tail = bone.head + Vector((0, 0, .03))
bpy.ops.object.mode_set(mode='OBJECT')

bpy.ops.export_scene.gltf(filepath=str(HERE / 'helper-woman.glb'), export_format='GLB', export_yup=True,
                          export_morph=True, export_morph_normal=False, export_skins=True, export_animations=False,
                          export_image_format='WEBP', export_image_quality=88)
# The high resolution master carries the pores as real relief; it stays out of the game file.
for o in list(bpy.data.objects):
    o.select_set(False)
master = grid_mesh('helperHeadMaster', 720, 760, head_look, detail=True)
reshape_mesh(master)
master_dir = Path(sys.argv[sys.argv.index('--') + 2]) if len(sys.argv) > sys.argv.index('--') + 2 else None
if master_dir:
    master_dir.mkdir(parents=True, exist_ok=True)
    bpy.data.libraries.write(str(master_dir / 'helper-head-master.blend'), {master})
    print('MASTER', len(master.data.vertices))
    scene = bpy.context.scene
    for o in bpy.data.objects:
        o.hide_render = not (o == master or o.name.startswith('helperEye') or o.name.startswith('helperEar'))
    grey = bpy.data.materials.new('grey')
    grey.diffuse_color = (.6, .6, .6, 1)
    camera = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.lens = 160
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'SINGLE'
    scene.display.shading.single_color = (.62, .62, .62)
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = scene.render.resolution_y = 700
    look_at = Vector(child(np.array([[0, -.04, 1.60]]), np.zeros(1))[0])
    for name, turn in (('front', 0), ('tq', 45), ('profile', 90), ('back', 180)):
        d = Vector((math.sin(math.radians(turn)), math.cos(math.radians(turn)), 0))
        camera.location = look_at + d * 1.25
        camera.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(master_dir / ('grey-' + name + '.png'))
        bpy.ops.render.render(write_still=True)
bpy.data.objects.remove(master)
top = max(v.co.z for o in bpy.data.objects if o.type == 'MESH' for v in o.data.vertices)
chin = child(np.array([[0, .04, 1.511]]), np.zeros(1))[0, 2]
print('HELPER height', round(float(top), 3), 'head', round(float(top - chin), 3), 'heads', round(float(top / (top - chin)), 2))
