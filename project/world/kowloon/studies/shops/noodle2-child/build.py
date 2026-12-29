"""Build the noodle_shop_2 toddler: an own head (head.py), bob, padded zip jacket and plum trousers.
Run: blender -b -P build.py -- <rocketbox folder>. The body, hands and skeleton proportions come from Female_Child_01 (MIT).
Writes child.glb here."""
import ast
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
PEOPLE_DIR = HERE.parents[4] / 'components' / 'characters' / 'people'
sys.path.insert(0, str(PEOPLE_DIR))
sys.path.insert(0, str(HERE))
from rocketbox import JOINTS, NAMES, Avatar
from paint import sample

# Reuse the shared builder's painting helpers without running its cast export.
shared = {'sample': sample, 'np': np, 'bpy': bpy, 'math': math, 'Path': Path, '__file__': str(PEOPLE_DIR / 'people.py')}
tree = ast.parse((PEOPLE_DIR / 'people.py').read_text())
exec(compile(ast.Module([n for n in tree.body if isinstance(n, ast.FunctionDef)], []), 'people.py', 'exec'), shared)
light, blur, grid, soft, cheek, dark_haired, painted_eye, split, rounded, to_image, material, enlarge, loose_tails = (
    shared[n] for n in 'light blur grid soft cheek dark_haired painted_eye split rounded to_image material enlarge loose_tails'.split())

home = Path(sys.argv[sys.argv.index('--') + 1])
bpy.ops.wm.read_factory_settings(use_empty=True)
head = Avatar(home / 'Female_Child_01')
body = head
rng = np.random.default_rng(7)
# The head is my own mesh (head.py). Female_Child_01 below gives only the body, hands and skeleton proportions.
import head as face
CLAY = '--clay' in sys.argv
SKIN = face.SKIN

# ---- toddler proportions ----
J = {n: head.joint(n) for n in NAMES}
new = {'hips': (0, 0, .415), 'torso': (0, .001, .485), 'neck': (0, .05, .738), 'head': (0, .036, .778)}
for side, s in (('L', 1), ('R', -1)):
    new['hip' + side] = (s * .062, 0, .405)
    new['knee' + side] = (s * .068, .012, .228)
    new['ankle' + side] = (s * .074, .026, .05)
    new['arm' + side] = (s * .103, .042, .705)
    arm = J['elbow' + side] - J['arm' + side]
    new['elbow' + side] = np.array(new['arm' + side]) + arm * (.135 / np.linalg.norm(arm))
    fore = J['hand' + side] - J['elbow' + side]
    new['hand' + side] = new['elbow' + side] + fore * (.115 / np.linalg.norm(fore))
    for part in ('grip', 'tips', 'ends', 'thumb'):
        new[part + side] = new['hand' + side] + (J[part + side] - J['hand' + side]) * .72
new = {k: np.array(v, dtype=float) for k, v in new.items()}
HEAD = 1.07
scales = {'hips': np.diag([.9, .98, .72]), 'torso': np.diag([.84, .96, .78]), 'neck': np.diag([.95, .95, .6]), 'head': np.eye(3) * HEAD}


def along(a, b, length, thick):
    d = J[b] - J[a]
    d = d / np.linalg.norm(d)
    return np.eye(3) * thick + (length - thick) * np.outer(d, d)


for side in 'LR':
    for a, b, thick in (('arm', 'elbow', .88), ('elbow', 'hand', .9), ('hip', 'knee', .9), ('knee', 'ankle', .86)):
        ratio = np.linalg.norm(new[b + side] - new[a + side]) / np.linalg.norm(J[b + side] - J[a + side])
        scales[a + side] = along(a + side, b + side, ratio, thick)
    for part in ('hand', 'grip', 'tips', 'ends', 'thumb'):
        scales[part + side] = np.eye(3) * .74
    scales['ankle' + side] = np.diag([.8, .72, .72])


def reshape(points, weights):
    w = weights / np.maximum(weights.sum(axis=1), 1e-9)[:, None]
    out = np.zeros_like(points)
    for i, n in enumerate(NAMES):
        out += w[:, i:i + 1] * (new[n] + (points - J[n]) @ scales[n].T)
    return out


def final(points):
    """Feet at the origin, facing -Z after export."""
    return points * np.array([-1, -1, 1])


new['chin'] = np.array([0, -.056, face.MOUTH - .004 - face.DROP])
rig = bpy.data.armatures.new('child')
root = bpy.data.objects.new('child', rig)
bpy.context.collection.objects.link(root)
bpy.context.view_layer.objects.active = root
bpy.ops.object.mode_set(mode='EDIT')
for joint in NAMES + ['chin']:
    bone = rig.edit_bones.new('child_' + joint)
    bone.head = final(new[joint][None])[0]
    bone.tail = bone.head + Vector((0, 0, .03))
    above = 'head' if joint == 'chin' else JOINTS[joint][1]
    if above:
        bone.parent = rig.edit_bones['child_' + above]
bpy.ops.object.mode_set(mode='OBJECT')


def make(name, points, faces, weights, look, uvs=None, keys=None):
    """points in final space; faces any polygons; uvs per face corner; weights (n, joints)."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(), [], [list(map(int, f)) for f in faces])
    if uvs is not None:
        layer = mesh.uv_layers.new(name='UVMap')
        layer.data.foreach_set('uv', np.concatenate([np.asarray(u, dtype=np.float32) for u in uvs]).ravel())
    mesh.polygons.foreach_set('use_smooth', [True] * len(faces))
    mesh.materials.append(look)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    if keys:
        obj.shape_key_add(name='Basis')
        for key, shape in keys.items():
            block = obj.shape_key_add(name=key)
            block.data.foreach_set('co', shape.astype(np.float32).ravel())
            block.value = 0
    for column, joint in enumerate(NAMES):
        used = np.flatnonzero(weights[:, column] > .004)
        if len(used):
            group = obj.vertex_groups.new(name='child_' + joint)
            for v in used:
                group.add([int(v)], float(weights[v, column]), 'REPLACE')
    obj.modifiers.new('Rig', 'ARMATURE').object = root
    return obj


def rigid(n, joint):
    w = np.zeros((n, len(NAMES)))
    w[:, NAMES.index(joint)] = 1
    return w


def bump(value, middle, width):
    return np.exp(-((value - middle) / width) ** 2)


# ---- head mesh: my own grid on my own sculpt ----
def make_grid(name, grid, look, keys=None, weights=None):
    n, m = grid.shape[:2]
    index = np.arange(n * m).reshape(n, m)
    faces = np.stack([index[:-1, :-1], index[1:, :-1], index[1:, 1:], index[:-1, 1:]], axis=2).reshape(-1, 4)
    # Columns run clockwise seen from above, so turn each face outwards.
    faces = faces[:, ::-1]
    u = np.broadcast_to(np.arange(n)[:, None] / (n - 1), (n, m))
    v = np.broadcast_to(np.arange(m)[None, :] / (m - 1), (n, m))
    uv = np.stack([u, v], axis=2).reshape(-1, 2)
    make(name, grid.reshape(-1, 3), faces, weights, look, list(uv[faces]), keys)


raw = face.surface(1.45 if CLAY else 1.0)
flat = raw.reshape(-1, 3)
opened, closed = face.open_eyes(flat)
head_weight = face.soft(flat[:, 2], .765, .805)
head_weights = np.zeros((len(flat), len(NAMES)))
head_weights[:, NAMES.index('head')] = head_weight
head_weights[:, NAMES.index('neck')] = 1 - head_weight
keys = None
if not CLAY:
    keys = face.shapes(opened, closed)
down = np.array([0, 0, face.DROP])
opened, closed = face.narrow(opened) - down, face.narrow(closed) - down
if keys:
    keys = {name: face.narrow(shape) - down for name, shape in keys.items()}
# Krea pass registered to this sculpt's neck-to-crown grid.
skin_map = bpy.data.images.load(str(HERE / 'childhead.webp'))
skin_map.name = 'childhead'
face_look = material('Head', skin_map, None, False, .6)
make_grid('childHead', opened.reshape(raw.shape), face_look, keys, head_weights)
eye_look = material('Eyeball', to_image('childeye', face.eye_picture(), 512), None, False, .15)
for side, name in ((1, 'childEyeA'), (-1, 'childEyeB')):
    points, faces, uvs = face.eyeball(side)
    make(name, points - down, faces, rigid(len(points), 'head'), eye_look, uvs)
skull_points = opened
index = np.arange(len(flat)).reshape(raw.shape[:2])
skull_faces = np.stack([index[:-1, :-1], index[1:, :-1], index[1:, 1:], index[:-1, 1:]], axis=2).reshape(-1, 4)
skin = SKIN

# ---- hair: a full bob with a ragged fringe ----
skull = BVHTree.FromPolygons([tuple(p) for p in skull_points], [list(map(int, f)) for f in skull_faces])
eyes_at = face.EYE * np.array([0, 1, 1]) - down
top = skull_points[:, 2].max()
# Final space faces +Y. The hair axis runs through the middle of the skull.
upper = skull_points[skull_points[:, 2] > eyes_at[2]]
axis_y = (upper[:, 1].min() + upper[:, 1].max()) / 2
N, M = 128, 34


def radius_at(a, z):
    d = Vector((math.sin(a), math.cos(a), 0))
    origin = Vector((0, axis_y, z))
    hit = skull.ray_cast(origin + d * .4, -d)[0]
    return ((hit - origin).xy.length if hit and (hit - origin).dot(d) > 0 else 0)


def edge_height(a):
    """Lowest point of the cut at azimuth a (0 is the face)."""
    off = abs(math.atan2(math.sin(a), math.cos(a))) * 180 / math.pi
    fringe = eyes_at[2] + .019 + .004 * math.sin(a * 23) + .003 * math.sin(a * 57 + 1)
    side = eyes_at[2] - .055
    back = eyes_at[2] - .05
    if off < 40:
        return fringe
    if off < 58:
        t = (off - 40) / 18
        t = t * t * (3 - 2 * t)
        return fringe + (side - fringe) * t
    if off < 110:
        return side
    return side + (back - side) * min(1, (off - 110) / 50)


def bob(name, extra, seed, lift=0.0):
    """One layer of the cut. A lifted layer ends higher, in short uneven locks over the longer hair."""
    apex = top + .010 + extra
    # Locks: the hair hangs in separate clumps, each with its own fullness and length.
    r_locks = np.random.default_rng(43)  # shared, so the layers lie on one another
    around = np.arange(N) / N * 26
    full = np.interp(around, np.arange(27), np.append(k := r_locks.random(26), k[0]))
    long = np.interp(around, np.arange(27), np.append(m := r_locks.random(26), m[0]))
    radii = np.zeros((N, M))
    heights = np.zeros((N, M))
    for i in range(N):
        a = i / N * math.tau
        low = edge_height(a) + .009 * (long[i] - .5) * (1 if math.cos(a) < .7 else .5)
        if math.cos(a) < .6:
            low += lift * (.5 + long[i])
        best = 0
        for j in range(M):
            t = j / (M - 1)
            z = apex - (apex - low) * t ** 1.45
            front = max(0, math.cos(a))
            thick = .0135 - .006 * front * min(1, t * 1.4) - .006 * max(0, (t - .55) / .45) + extra
            high = max(0, z - (apex - .062)) / .062
            if high:
                # A round crown: an arc from the widest skull up to the apex.
                r = (radius_at(a, apex - .062) + thick) * math.sqrt(max(0, 1 - high ** 2))
                r = max(r, radius_at(a, z - .004) + .004)
            else:
                here = radius_at(a, z - .006)
                best = max(best, here)
                # Below the widest skull the hair follows the head in toward the temple and jaw.
                r = max(here, best - .020 * min(1, (apex - .062 - z) / .05)) + thick
            radii[i, j] = r if j else 0
            heights[i, j] = z
    # The stock ponytail leaves a gap at the back of the skull, so the back is never narrower than the sides.
    for i in range(N):
        if math.cos(i / N * math.tau) < -.2:
            radii[i] = np.maximum(radii[i], (radii[N * 9 // 32] + radii[N * 23 // 32]) / 2 * .97)
    for _ in range(5):
        radii = (radii * 2 + np.roll(radii, 1, 0) + np.roll(radii, -1, 0)) / 4
    # Smoothing must not sink the hair into the ears or temples.
    for i in range(N):
        for j in range(1, M):
            here = max(radius_at((i + d) / N * math.tau, heights[i, j] + up) for d in (-1, 0, 1) for up in (-.004, .002))
            radii[i, j] = max(radii[i, j], here + .0035 + extra)
    points, faces, uvs = [], [], []
    for i in range(N):
        a = i / N * math.tau
        for j in range(M):
            t = j / (M - 1)
            turn_in = 1 - .09 * max(0, (t - .86) / .14) ** 2 * (1 - max(0, math.cos(a)))
            r = radii[i, j] * turn_in * (1 + (.016 * math.sin(a * 23 + 3) + .011 * math.sin(a * 61 + 6 + 3 * t)) * t) * (1 + .07 * (full[i] - .5) * min(1, t * 1.6))
            points.append((r * math.sin(a), axis_y + r * math.cos(a), heights[i, j]))
    for i in range(N):
        n = (i + 1) % N
        for j in range(M - 1):
            faces.append([i * M + j, i * M + j + 1, n * M + j + 1, n * M + j])
            u0, u1, v0, v1 = i / N, (i + 1) / N, 1 - j / (M - 1), 1 - (j + 1) / (M - 1)
            uvs.append([(u0, v0), (u0, v1), (u1, v1), (u1, v0)])
    size = 1024
    px, py = grid(np.zeros((size, size, 4), dtype=np.float32))
    py = 1 - py  # 0 at the cut ends, 1 at the crown
    g = np.random.default_rng(seed)
    lanes = (px + .004 * np.sin(py * 9 + px * 40)) % 1
    fine = np.interp(lanes * 380, np.arange(381), np.append(f := g.random(380), f[0]))
    clump = np.interp(lanes * 90, np.arange(91), np.append(c := g.random(90), c[0]))
    shade = .014 + .075 * fine ** 3 + .07 * clump ** 3 + .085 * bump(py, .7 + .05 * (clump - .5), .055) * (.4 + fine)
    tips = np.interp(lanes * 210, np.arange(211), np.append(e := g.random(210), e[0]))
    end = .012 + .05 * fine + .03 * clump + .05 * tips ** 2
    # Over the brow (u near 0 or 1) the fringe breaks into uneven points.
    brow = 1 - soft(np.minimum(px, 1 - px), .08, .13)
    wide = np.interp(lanes * 26, np.arange(27), np.append(w := g.random(26), w[0]))
    parting = bump((px + .5) % 1 - .5, .028, .016) + .6 * bump((px + .5) % 1 - .5, -.047, .009)
    end = end + brow * (.022 * wide + .10 * tips ** 2 + .05 * fine + .10 * parting)
    alpha = soft(py, end * .25, end + .075)
    if extra:
        alpha = alpha * (fine * .6 + clump * .6 > .72)
    image = np.empty((size, size, 4), dtype=np.float32)
    image[:, :, :3] = np.clip(shade[:, :, None] * np.array([1.08, .93, .85]), 0, 1)
    image[:, :, 3] = alpha
    look = material(name, to_image(name, image, size), None, True, .62)
    make(name, np.array(points), faces, rigid(len(points), 'head'), look, uvs)


bob('childHair', 0.0, 3)
bob('childStrands', .0004, 11)
bob('childLayer', .0006, 23, .016)

# ---- body ----
tris = []
for kind, f, t in body.faces:
    if kind == 'body':
        for k in range(1, len(f) - 1):
            tris.append(((f[0], f[k], f[k + 1]), (t[0], t[k], t[k + 1])))
used = sorted({i for f, _ in tris for i in f})
at = {v: i for i, v in enumerate(used)}
corners = np.array([[at[i] for i in f] for f, _ in tris])
uv = np.array([body.uv[list(t)] for _, t in tris])
weights = body.weights[used]
points = final(reshape(body.points[used], weights))
for _ in range(1):
    edges, finer = split(corners)
    points = rounded(points, edges, corners)
    weights = np.vstack([weights, (weights[edges[:, 0]] + weights[edges[:, 1]]) / 2])
    a, b, c = uv[:, 0], uv[:, 1], uv[:, 2]
    ab, bc, ca = (a + b) / 2, (b + c) / 2, (c + a) / 2
    uv = np.stack([np.stack(t, axis=1) for t in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))], axis=1).reshape(-1, 3, 2)
    corners = finer

share = lambda prefixes: sum(weights[:, i] for i, n in enumerate(NAMES) if n[:-1] in prefixes or n in prefixes)
hand = share({'hand', 'grip', 'tips', 'ends', 'thumb'})
arms = share({'arm', 'elbow'}) + hand
legs = share({'hip', 'knee', 'ankle'})
# Weld seams of the texture layout for smoothing and offsets.
_, weld = np.unique(np.round(points, 4), axis=0, return_inverse=True)
weld = weld.ravel()
pairs = np.sort(np.vstack([weld[corners][:, [0, 1]], weld[corners][:, [1, 2]], weld[corners][:, [2, 0]]]), axis=1)
pairs = np.unique(pairs, axis=0)
src, dst = np.vstack([pairs, pairs[:, ::-1]]).T
count = weld.max() + 1
welded = np.zeros((count, 3))
welded[weld] = points
degree = np.maximum(np.bincount(src, minlength=count), 1)[:, None]


def relax(p, rounds, mix):
    for _ in range(rounds):
        total = np.zeros_like(p)
        np.add.at(total, src, p[dst])
        p = p + (total / degree - p) * mix
    return p


def normals_of(p):
    a, b, c = (p[weld[corners][:, k]] for k in range(3))
    flat = np.cross(b - a, c - a)
    n = np.zeros_like(p)
    for k in range(3):
        np.add.at(n, weld[corners][:, k], flat)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]


# Cloth bends over a wider band than skin, so shoulders and elbows do not pinch.
soft_weights = np.zeros((count, weights.shape[1]))
soft_weights[weld] = weights
for _ in range(45):
    total = np.zeros_like(soft_weights)
    np.add.at(total, src, soft_weights[dst])
    soft_weights += (total / degree - soft_weights) * .6


upper = soft((points[:, 2] - .50) / 1.0, 0, .08)[:, None]
soft_weights = soft_weights[weld] * upper + weights * (1 - upper)


def piece(name, faces, p, look, uvs, own=None):
    ids = np.unique(corners[faces])
    at = -np.ones(len(points), dtype=int)
    at[ids] = np.arange(len(ids))
    make(name, p[weld[ids]], at[corners[faces]], (weights if own is None else own)[ids], look, uvs)


centre = corners.reshape(-1, 3)
cz = points[corners][:, :, 2].mean(axis=1)
face_hand = hand[corners].mean(axis=1) > .5
face_arm = arms[corners].mean(axis=1) > .5
HEM, NECK = .405, .736
jacket = ~face_hand & (((points[corners][:, :, 2].max(axis=1) > HEM) & (cz < NECK + .012)) | face_arm)
trousers = ~face_hand & ~face_arm & (cz <= HEM + .015) & (cz > .062)
shoes = cz <= .062

# Padded jacket: smoothed, pushed out, hem and cuffs gathered, shallow folds.
smooth = relax(welded, 14, .55)
n = normals_of(smooth)
z = smooth[:, 2]
arm_w = np.zeros(count)
arm_w[weld] = arms
hand_w = np.zeros(count)
hand_w[weld] = hand
torso_w = 1 - np.clip(arm_w, 0, 1)
puff = .021 + .008 * torso_w + .006 * torso_w * bump(z, HEM + .055, .028) * bump(z, .50, .07)
puff -= .008 * torso_w * bump(z, HEM + .012, .018)
elbow_w, fore = np.zeros(count), np.zeros(count)
for side, s in (('L', -1), ('R', 1)):
    a, b = final(new['elbow' + side][None])[0], final(new['hand' + side][None])[0]
    d = (b - a) / np.linalg.norm(b - a)
    t = (smooth - a) @ d / np.linalg.norm(b - a)
    mine = (smooth[:, 0] * s > 0) & (arm_w > .5)
    fore = np.where(mine, np.clip(t, 0, 2), fore)
puff = np.where(arm_w > .5, .015 + .003 * np.sin(fore * 22) * bump(fore, .1, .35), puff)
puff = np.where(fore > .74, .006, puff)
fold = .0022 * np.sin(z * 140 + smooth[:, 0] * 60 + 3 * np.sin(smooth[:, 1] * 40)) * bump(z, .50, .1)
cloth = smooth + n * (puff + fold)[:, None]
# Flatten the hem onto a clean line.
low = (cloth[:, 2] < HEM + .008) & (torso_w > .4)
cloth[low, 2] = HEM

pants = relax(welded, 6, .5)
pn = normals_of(pants)
pants = pants + pn * (.004 - .004 * bump(welded[:, 2], HEM, .025) + .002 * np.sin(welded[:, 2] * 110 + welded[:, 0] * 90) * bump(welded[:, 2], .09, .07))[:, None]

# ---- cloth paint ----
S = 1024
RED, YELLOW, CREAM = np.array([.60, .10, .07]), np.array([.66, .50, .11]), np.array([.85, .82, .73])


def weave(base, seed, amount=.09):
    g = np.random.default_rng(seed)
    a = blur(g.random((S, S)).astype(np.float32), 2) - .5
    b = blur(g.random((S, S)).astype(np.float32), 18) - .5
    return np.clip(base * (1 + (a * amount * 3 + b * amount * 9)[:, :, None]), 0, 1)


def cyl(p, origin, axis, forward):
    axis = axis / np.linalg.norm(axis)
    forward = forward - axis * (forward @ axis)
    forward /= np.linalg.norm(forward)
    side = np.cross(axis, forward)
    d = p - origin
    return np.arctan2(d @ side, d @ forward) / math.tau + .5, d @ axis


def unwrap(faces, u, v):
    out = []
    for f in corners[faces]:
        uu = u[f].copy()
        if uu.max() - uu.min() > .5:
            uu[uu < .5] += 1
        out.append(np.stack([uu, np.clip(v[f], .004, .996)], axis=1))
    return out


full = cloth[weld]
# Torso: u .5 is the front, v runs from hem to neck.
tu, th = cyl(full, np.array([0, -.012, HEM]), np.array([0, 0, 1.]), np.array([0, 1., 0]))
tv = th / (NECK + .03 - HEM)
u, v = grid(np.zeros((S, S, 4), dtype=np.float32))
v = 1 - v  # measured upwards, as the texture coordinates are
image = np.empty((S, S, 4), dtype=np.float32)
image[:, :, 3] = 1
off = np.abs(u - .5)
# The child's left half is red above a slant from the throat to the side; the right front stays yellow higher.
yoke = np.where(u > .5, .76 - 1.5 * np.clip(u - .52, 0, 1), .82 - 1.6 * np.clip(.40 - u, 0, 1))
colour = np.where((v < yoke)[:, :, None], YELLOW, RED)
# Red panel down each side and a red wedge below the yoke.
colour = np.where(((np.abs(off - .21 - .10 * (v - .4)) < .036) & (v > .1))[:, :, None], RED, colour)
colour = np.where(((off > .30) & (v > .1))[:, :, None], np.where((v > .55)[:, :, None], RED, YELLOW), colour)
colour = weave(colour.astype(np.float32), 5)
# Hem band with ribbing.
band = v < .12
colour[band] *= (.88 + .14 * (np.sin(u[band] * 700) > 0))[:, None]
for line in (.035, .12):
    colour[np.abs(v - line) < .005] *= .55
# Zip, slightly open at the top, with its tab and teeth.
zipper = (off < .009 + .006 * soft(v, .8, 1)) & (v < .93)
colour[zipper] = CREAM * .92
teeth = (off < .0028) & (v < .93)
colour[teeth] = np.where((np.sin(v[teeth] * 900) > 0)[:, None], CREAM * .45, CREAM * .8)
colour[(np.abs(off - .013 - .006 * soft(v, .8, 1)) < .0025) & (v < .93)] *= .5
colour[(off < .012) & (np.abs(v - .76) < .03)] = np.array([.62, .62, .6])
# Welt pockets slanting to the sides.
for s in (-1, 1):
    pocket = (np.abs((u - .5) * s - (.12 - .14 * (v - .33))) < .004) & (v > .21) & (v < .45)
    colour[pocket] *= .3
    colour[np.roll(pocket, 7 * s, axis=1)] = np.clip(colour[np.roll(pocket, 7 * s, axis=1)] * 1.35, 0, 1)
badge = np.zeros(u.shape, bool)
colour[badge] = np.array([.13, .15, .12])
image[:, :, :3] = colour
jacket_torso = jacket & ~face_arm
piece('childJacket', jacket_torso, cloth, material('Jacket', to_image('childjacket', image, S), None, False, .9), unwrap(jacket_torso, tu, tv), soft_weights)

# Sleeves: u .5 faces out and up, v runs from shoulder to wrist.
image = np.empty((S, S, 4), dtype=np.float32)
image[:, :, 3] = 1
colour = weave(np.broadcast_to(RED, (S, S, 3)).astype(np.float32), 9)
for centre_u in (.47, .50, .53):
    colour[np.abs(u - centre_u) < .0065] = CREAM
cuff = v > .86
colour[cuff] = (RED * .8) * (.8 + .3 * (np.sin(u[cuff] * 260) > 0))[:, None]
colour[np.abs(v - .86) < .005] *= .5
image[:, :, :3] = colour
sleeve_look = material('Sleeve', to_image('childsleeve', image, S), None, False, .9)
for side, s in (('L', -1), ('R', 1)):
    a, b = final(new['arm' + side][None])[0], final(new['hand' + side][None])[0]
    su, sh = cyl(full, a, b - a, np.array([s * .45, .75, .5]))
    mine = jacket & face_arm & (full[corners][:, :, 0].mean(axis=1) * s > 0)
    piece('childSleeve' + side, mine, cloth, sleeve_look, unwrap(mine, su, np.clip(sh / np.linalg.norm(b - a), 0, 1)), soft_weights)

# Plum trousers, dark canvas shoes and the hands.
image = np.ones((S, S, 4), dtype=np.float32)
image[:, :, :3] = weave(np.broadcast_to(np.array([.35, .10, .19]), (S, S, 3)).astype(np.float32), 21, .12)
flat = [np.stack([points[f][:, 0] * 4 + points[f][:, 1] * 4, points[f][:, 2] * 2], axis=1) for f in corners[trousers]]
piece('childTrousers', trousers, pants, material('Trousers', to_image('childtrousers', image, 512), None, False, .92), flat)
image = np.ones((S, S, 4), dtype=np.float32)
image[:, :, :3] = weave(np.broadcast_to(np.array([.16, .11, .09]), (S, S, 3)).astype(np.float32), 31, .12)
shoe = relax(welded, 4, .5)
shoe = shoe + normals_of(shoe) * .004
shoe[:, 2] = np.maximum(shoe[:, 2], 0)
piece('childShoes', shoes, shoe, material('Shoes', to_image('childshoes', image, 256), None, False, .6),
      [np.stack([points[f][:, 0] * 6, points[f][:, 1] * 6], axis=1) for f in corners[shoes]])
picture_body = body.image('body')
tone = light(picture_body)
red, green, blue = (picture_body[:, :, i] for i in range(3))
bare = (red > green * 1.12) & (green > blue * 1.02) & (tone > .3)
hand_uv = uv[face_hand].reshape(-1, 2)
h, w = picture_body.shape[:2]
own = picture_body[(np.clip(hand_uv[:, 1], 0, .999) * h).astype(int), (np.clip(hand_uv[:, 0], 0, .999) * w).astype(int), :3]
picture_body[:, :, :3] = np.clip(picture_body[:, :, :3] * (skin * .97 / np.median(own, axis=0)), 0, 1)
piece('childHands', face_hand, welded, material('Hands', to_image('childhands', picture_body, 512), None, False, .7), list(uv[face_hand]))

# ---- collar and folded hood ----
neck_ring = skull_points[(skull_points[:, 2] > NECK + .004) & (skull_points[:, 2] < NECK + .03)]
collar_y = float(final(new['neck'][None])[0][1]) + .006
image = np.ones((S, S, 4), dtype=np.float32)
image[:, :, :3] = weave(np.broadcast_to(RED, (S, S, 3)).astype(np.float32), 41)
image[(np.abs(v - .2) < .045) & (np.abs(u - .5) > .33), :3] = CREAM * .85
red_look = material('Collar', to_image('childcollar', image, 512), None, False, .9)


def grid_mesh(name, rows, cols, point, weight, closed=True):
    points, faces, uvs = [], [], []
    span = cols if closed else cols - 1
    for i in range(cols):
        for j in range(rows):
            points.append(point(i / span, j / (rows - 1)))
    for i in range(span):
        k = (i + 1) % cols
        for j in range(rows - 1):
            faces.append([i * rows + j, k * rows + j, k * rows + j + 1, i * rows + j + 1])
            uvs.append([(i / span, j / (rows - 1)), ((i + 1) / span, j / (rows - 1)), ((i + 1) / span, (j + 1) / (rows - 1)), (i / span, (j + 1) / (rows - 1))])
    make(name, np.array(points), faces, weight(len(points)), red_look, uvs)


def both(n):
    w = np.zeros((n, len(NAMES)))
    w[:, NAMES.index('torso')], w[:, NAMES.index('neck')] = .75, .25
    return w


def collar(s, t):
    """A thick rolled collar round the back and sides of the neck, open at the throat."""
    a = .42 + s * (math.tau - .84)
    front = (math.cos(a) + 1) / 2
    ends = min(1, min(s, 1 - s) * 5)
    turn = t * math.tau
    thick = (.017 - .006 * front) * (.12 + .88 * ends)
    r = .053 + .007 * (1 - front) + thick * math.cos(turn)
    z = NECK + .044 - .016 * front ** 1.5 + thick * 1.2 * math.sin(turn)
    return (r * 1.12 * math.sin(a), collar_y + r * math.cos(a) * 1.04, float(z))


grid_mesh('childCollar', 17, 61, collar, both, False)


def hood(s, t):
    """The hood lying folded on the upper back: a soft full pouch hanging from the collar."""
    a = (s - .5) * math.pi * 1.5
    lift = math.sin(math.pi * min(1, t * 1.05))
    wide = max(0, math.cos(a * .78))
    r = .060 + (.062 * lift + .010 * t) * wide + .004 * math.sin(a * 9 + t * 7) * lift
    y = collar_y - math.cos(a) * r * 1.1
    z = NECK + .042 - .14 * t * wide ** 1.3 - .012 * t + .014 * lift * wide + .006 * math.sin(a * 6) * lift
    return (r * 1.15 * math.sin(a), y, float(z))


grid_mesh('childHood', 18, 37, hood, both, False)

if '--clay' in sys.argv:
    # The grey sculpt at the photograph's angle, to compare before painting, plus front and profile.
    out = Path(sys.argv[sys.argv.index('--clay') + 1])
    for obj in bpy.data.objects:
        obj.hide_render = obj.type == 'MESH' and obj.name not in ('childHead', 'childEyeA', 'childEyeB', 'childHair', 'childCollar', 'childJacket')
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    shading = scene.display.shading
    shading.light, shading.color_type, shading.single_color = 'STUDIO', 'SINGLE', (.62, .62, .62)
    shading.show_cavity = True
    scene.render.resolution_x = scene.render.resolution_y = 700
    camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    camera.data.type, camera.data.ortho_scale = 'ORTHO', .29
    scene.collection.objects.link(camera)
    scene.camera = camera
    aim = Vector((0, .03, eyes_at[2] + .012))
    for name, turn, pitch, hair in (('photo', 18, 10, True), ('front', 0, 0, False), ('side', 90, 0, False), ('photo_bare', 18, 10, False)):
        for obj in bpy.data.objects:
            if obj.name == 'childHair':
                obj.hide_render = not hair
        a, p = math.radians(turn), math.radians(pitch)
        d = Vector((-math.sin(a) * math.cos(p), math.cos(a) * math.cos(p), math.sin(p)))
        camera.location = aim + d
        camera.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(out / (name + '.png'))
        bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'master.blend'), compress=True)
    sys.exit(0)

if '--rest' in sys.argv:
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.color_type = 'TEXTURE'
    scene.render.resolution_x = scene.render.resolution_y = 900
    camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    camera.data.type, camera.data.ortho_scale = 'ORTHO', .75
    scene.collection.objects.link(camera)
    scene.camera = camera
    for name, turn in (('rest', 0), ('rest_back', 180), ('rest_side', 70), ('face', 0), ('face_tq', 28)):
        a = math.radians(turn)
        d = Vector((-math.sin(a), math.cos(a), .12)).normalized()
        camera.location = Vector((0, 0, .6)) + d * 2
        if name.startswith('face'):
            camera.data.ortho_scale = .2
            camera.location = Vector((0, 0, .85)) + d * 2
            scene.display.shading.light = 'FLAT'
        camera.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(Path(sys.argv[sys.argv.index('--rest') + 1]) / (name + '.png'))
        bpy.ops.render.render(write_still=True)
    sys.exit(0)

bpy.ops.export_scene.gltf(filepath=str(HERE / 'child.glb'), export_format='GLB', export_yup=True,
                          export_morph=True, export_morph_normal=True, export_skins=True, export_animations=False,
                          export_try_sparse_sk=True, export_image_format='WEBP', export_image_quality=86)
print('CHILD top', float(skull_points[:, 2].max()), 'eyes', eyes_at.round(3).tolist(), 'hands', int(face_hand.sum()), 'jacket', int(jacket.sum()))
