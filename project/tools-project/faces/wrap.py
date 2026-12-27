"""Fit the shared template head to a head shape made from a photo.

python wrap.py template-folder shape.glb portrait-cut.png face_landmarker.task out-folder
The template folder comes from template_data.py. Writes fitted.npy (every template vertex) and wrap.json."""
import json
import sys
from pathlib import Path

import mediapipe as mp
import numpy as np
import scipy.sparse as sp
import trimesh
from PIL import Image
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree

folder, shape_path, portrait, task, out = sys.argv[1:6]
folder, out = Path(folder), Path(out)
OUTLINE = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152,
           148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]


def face_points(path):
    """The 468 MediaPipe face points of a picture, in pixels."""
    rgb = np.ascontiguousarray(np.asarray(Image.open(path).convert('RGB')))
    options = mp.tasks.vision.FaceLandmarkerOptions(base_options=mp.tasks.BaseOptions(model_asset_path=task), num_faces=1)
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as finder:
        found = finder.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
    if not found.face_landmarks:
        raise SystemExit(f'No face found in {path}')
    return np.array([[p.x * rgb.shape[1], p.y * rgb.shape[0]] for p in found.face_landmarks[0]])


def front_depth(points, lo, hi, n=1024):
    """Nearest y for every (x, z) cell, seen from the front."""
    grid = np.full((n, n), np.inf)
    ix = np.round((points[:, 0] - lo[0]) / (hi[0] - lo[0]) * (n - 1)).astype(int)
    iz = np.round((points[:, 2] - lo[2]) / (hi[2] - lo[2]) * (n - 1)).astype(int)
    ok = (ix >= 0) & (ix < n) & (iz >= 0) & (iz < n)
    np.minimum.at(grid, (iz[ok], ix[ok]), points[ok, 1])
    return grid


def lift(xz, grid, lo, hi):
    """Put front-view points onto the surface. Returns xyz and which points hit."""
    n = len(grid)
    ix = np.round((xz[:, 0] - lo[0]) / (hi[0] - lo[0]) * (n - 1)).astype(int)
    iz = np.round((xz[:, 1] - lo[2]) / (hi[2] - lo[2]) * (n - 1)).astype(int)
    y = np.full(len(xz), np.inf)
    for dz in (-1, 0, 1):
        for dx in (-1, 0, 1):
            a, b = np.clip(iz + dz, 0, n - 1), np.clip(ix + dx, 0, n - 1)
            y = np.minimum(y, grid[a, b])
    return np.column_stack([xz[:, 0], y, xz[:, 1]]), np.isfinite(y)


def similarity(a, b):
    """Scale, turn and shift that carry points a onto points b."""
    ca, cb = a.mean(0), b.mean(0)
    u, s, vt = np.linalg.svd((b - cb).T @ (a - ca) / len(a))
    d = np.diag([1, 1, np.sign(np.linalg.det(u @ vt))])
    r = u @ d @ vt
    scale = (s * np.diag(d)).sum() / ((a - ca) ** 2).sum(1).mean()
    return scale, r, cb - scale * r @ ca


def outer_radius(points, centre, directions, angle=2.5):
    """How far the surface reaches from the centre along each direction."""
    rel = points - centre
    length = np.linalg.norm(rel, axis=1)
    unit = rel / length[:, None]
    limit = np.cos(np.radians(angle))
    return np.array([length[unit @ d > limit].max(initial=0) for d in directions])


# The template: rest shape, skin triangles and named vertex groups.
data = np.load(folder / 'template.npz')
rest, tris, edges = data['rest'], data['tris'], data['edges']
groups = {k: np.array(v) for k, v in json.load(open(folder / 'groups.json')).items()}
view = json.load(open(folder / 'view.json'))
count = len(rest)
is_skin = np.zeros(count, bool)
is_skin[groups['body']] = True
is_skin[groups['HelperGeometry']] = False
is_skin[groups['JointCubes']] = False
skin_tris = tris[is_skin[tris].all(1)]
neck = rest[groups['joint-neck']].mean(0)
head_joint = rest[groups['joint-head']].mean(0)
in_head = rest[:, 2] > neck[2] - .08
skin_mesh = trimesh.Trimesh(rest, skin_tris, process=False)
head_tris = skin_tris[in_head[skin_tris].all(1)]
samples_t = trimesh.Trimesh(rest, head_tris, process=False).sample(600000)

# The photo head, turned to Blender axes (z up, face toward -y). Keep its largest piece.
raw = trimesh.load(shape_path, force='mesh', process=False)
labels = trimesh.graph.connected_component_labels(raw.face_adjacency, node_count=len(raw.faces))
biggest = np.bincount(labels).argmax()
target = trimesh.Trimesh(raw.vertices[:, [0, 2, 1]] * [1, -1, 1], raw.faces[labels == biggest], process=False)
target.remove_unreferenced_vertices()
print('shape pieces', len(np.bincount(labels)), 'kept faces', len(target.faces), 'of', len(raw.faces))
samples_s, face_s = target.sample(1500000, return_index=True)
normals_s = target.face_normals[face_s]

# Face points on the template's front picture and on the portrait, lifted onto each surface.
size, pixels = view['size'], view['pixels']
p_t = face_points(folder / 'template-front.png')[:468]
xz_t = np.column_stack([view['x'] + (p_t[:, 0] / pixels - .5) * size, view['z'] - (p_t[:, 1] / pixels - .5) * size])
lo_t, hi_t = samples_t.min(0), samples_t.max(0)
marks_t, hit_t = lift(xz_t, front_depth(samples_t, lo_t, hi_t), lo_t, hi_t)

p_s = face_points(portrait)
pupils, p_s = p_s[[468, 473]], p_s[:468]
subject = np.asarray(Image.open(portrait).convert('RGB')).min(2) < 245
rows = np.nonzero(subject.sum(1) > 5)[0]
top, bottom = rows[0], rows[-1]
lo_s, hi_s = target.vertices.min(0), target.vertices.max(0)
per_row = (hi_s[2] - lo_s[2]) / (bottom - top)
# Width is matched across the ears, in the upper part of both, with its own scale.
upper = subject[top:top + int((bottom - top) * .6)]
cols = np.nonzero(upper.sum(0) > 5)[0]
high = target.vertices[target.vertices[:, 2] > hi_s[2] - (hi_s[2] - lo_s[2]) * .6]
mid_x = (high[:, 0].min() + high[:, 0].max()) / 2
per_col = (high[:, 0].max() - high[:, 0].min()) / (cols[-1] - cols[0])
print('portrait rows', int(top), int(bottom), 'ear columns', int(cols[0]), int(cols[-1]), 'width against height scale', round(float(per_col / per_row), 3))
xz_s = np.column_stack([mid_x + (p_s[:, 0] - (cols[0] + cols[-1]) / 2) * per_col, hi_s[2] - (p_s[:, 1] - top) * per_row])
depth_s = front_depth(samples_s, lo_s, hi_s)
marks_s, hit_s = lift(xz_s, depth_s, lo_s, hi_s)
pupils = lift(np.column_stack([mid_x + (pupils[:, 0] - (cols[0] + cols[-1]) / 2) * per_col, hi_s[2] - (pupils[:, 1] - top) * per_row]), depth_s, lo_s, hi_s)[0]

# Bring the photo head into the template's place and size.
both = hit_t & hit_s
# Points on the outline of the face can land on the cheek in one head and on the ear in the other.
both[OUTLINE] = False
for _ in range(3):
    scale, turn, shift = similarity(marks_s[both], marks_t[both])
    place = lambda p: scale * p @ turn.T + shift
    miss = np.linalg.norm(place(marks_s) - marks_t, axis=1)
    both &= miss < max(.006, 3 * np.median(miss[both]))
samples_s, marks_s, pupils, normals_s = place(samples_s), place(marks_s), place(pupils), normals_s @ turn.T
print('face points used', int(both.sum()), 'scale', round(float(scale), 4))

# Skull matches: the same directions from the middle of the head reach both surfaces.
centre = rest[groups['ears']].mean(0)
k = np.arange(500) + .5
polar, around = np.arccos(1 - 2 * k / 500), np.pi * (1 + 5 ** .5) * k
directions = np.column_stack([np.cos(around) * np.sin(polar), np.sin(around) * np.sin(polar), np.cos(polar)])
dx, dy, dz = directions.T
skull = ((dz > .55) | ((dy > .3) & (dz > -.45))) & ~((np.abs(dx) > .8) & (np.abs(dz) < .5))
directions = directions[skull]
reach_t, reach_s = outer_radius(samples_t, centre, directions), outer_radius(samples_s, centre, directions)
good = (reach_t > 0) & (reach_s > 0)
skull_t, skull_s = centre + directions[good] * reach_t[good, None], centre + directions[good] * reach_s[good, None]

# A smooth bend that carries every matched template point to its photo-head point.
source = np.vstack([marks_t[both], skull_t])
goal = np.vstack([marks_s[both], skull_s])
bend = RBFInterpolator(source, goal - source, kernel='thin_plate_spline', smoothing=1e-5)
shaped = rest.copy()
shaped[in_head] += bend(rest[in_head])

# Verts hidden inside the head (mouth bag, nostrils, sockets) are not pulled to the surface.
rel = rest - centre
length = np.linalg.norm(rel, axis=1)
tree_t = cKDTree(samples_t)
inner = np.zeros(count, bool)
head_skin = np.nonzero(in_head & is_skin)[0]
unit = rel[head_skin] / length[head_skin, None]
for start in range(0, len(head_skin), 400):
    part = head_skin[start:start + 400]
    reach = outer_radius(samples_t[::6], centre, unit[start:start + 400], angle=3)
    inner[part] = length[part] < reach * .9
inner[groups['ears']] = False
free = np.zeros(count, bool)
free[head_skin] = True
free &= ~inner

# Pull the skin onto the photo head a little at a time, keeping the pull smooth across the mesh.
skin_edges = edges[is_skin[edges].all(1)]
link = sp.coo_matrix((np.ones(len(skin_edges) * 2), (np.r_[skin_edges[:, 0], skin_edges[:, 1]], np.r_[skin_edges[:, 1], skin_edges[:, 0]])), (count, count)).tocsr()
link = link + sp.identity(count)
spread = sp.diags(1 / np.asarray(link.sum(1)).ravel()) @ link
tree_s = cKDTree(samples_s)
# Thin parts tear when every point is pulled on its own, so each ear moves as one piece.
where = {int(v): i for i, v in enumerate(head_skin)}
ear_sides = [np.array([v for v in groups['ears'] if (rest[v, 0] > 0) == left and int(v) in where]) for left in (True, False)]
# The neck starts further from the photo head than the face does, so it may reach further.
chin_level = rest[groups['lips'], 2].min() - .045
further = np.where(rest[head_skin, 2] < chin_level, 1.3, 1.)
steps = 30
gap_before = float(np.median(tree_s.query(shaped[free])[0]))
for step in range(steps):
    t = step / (steps - 1)
    reach_limit, rounds = .012 - .008 * t, int(round(40 - 37 * t))
    normal = trimesh.Trimesh(shaped, skin_tris, process=False).vertex_normals
    distance, nearest = tree_s.query(shaped[head_skin])
    agree = (normals_s[nearest] * normal[head_skin]).sum(1) > .4
    use = (distance < reach_limit * further) & agree & free[head_skin]
    pull, trust = np.zeros((count, 3)), np.zeros(count)
    pull[head_skin[use]] = samples_s[nearest[use]] - shaped[head_skin[use]]
    trust[head_skin[use]] = 1
    for ear in ear_sides:
        at = np.array([where[int(v)] for v in ear])
        if use[at].sum() > 30:
            s, r, move = similarity(shaped[ear[use[at]]], samples_s[nearest[at[use[at]]]])
            pull[ear] = s * shaped[ear] @ r.T + move - shaped[ear]
            trust[ear] = 1
    for _ in range(rounds):
        pull, trust = spread @ pull, spread @ trust
    pull = np.where(trust[:, None] > .02, pull / np.maximum(trust, 1e-6)[:, None], 0)
    shaped[head_skin] += .7 * pull[head_skin]
gap_after = float(np.median(tree_s.query(shaped[free])[0]))

# Close the lips. The photo head's mouth is one crease, so the underside of the upper lip and the top of
# the lower lip meet halfway wherever a gap is left between them.
normal = trimesh.Trimesh(shaped, skin_tris, process=False).vertex_normals
lips = groups['lips']
front = shaped[lips, 1] < shaped[lips, 1].min() + .014
under, over = lips[front & (normal[lips, 2] < -.35)], lips[front & (normal[lips, 2] > .35)]
closing = np.zeros((count, 3))
if len(under) and len(over):
    _, mate = cKDTree(shaped[over][:, :2]).query(shaped[under][:, :2])
    gap = shaped[under, 2] - shaped[over[mate], 2]
    closing[under[gap > 0], 2] = -gap[gap > 0] / 2 - .0004
    _, mate = cKDTree(shaped[under][:, :2]).query(shaped[over][:, :2])
    gap = shaped[under[mate], 2] - shaped[over, 2]
    closing[over[gap > 0], 2] = gap[gap > 0] / 2 + .0004
    fixed = closing[:, 2] != 0
    in_lips = np.zeros(count)
    in_lips[lips] = 1
    eased = closing.copy()
    for _ in range(3):
        eased = (spread @ eased) * in_lips[:, None]
        eased[fixed] = closing[fixed]
    shaped += eased
    print('lips closed at', int(fixed.sum()), 'points, widest gap', round(float(np.abs(closing[:, 2]).max() * 2000), 2), 'mm')

# Helper parts follow the skin near them. Eyes, teeth and tongue keep their own shape.
bent = rest.copy()
bent[in_head] += bend(rest[in_head])
others = np.nonzero(in_head & ~is_skin)[0]
tree_skin = cKDTree(rest[head_skin])
distance, near = tree_skin.query(rest[others], k=6)
weight = 1 / np.maximum(distance, 1e-4)
shaped[others] = bent[others] + ((shaped - bent)[head_skin][near] * weight[:, :, None]).sum(1) / weight.sum(1)[:, None]
for name in ('helper-l-eye', 'helper-r-eye', 'helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue'):
    # Each part only moves. The photo head was already brought to the template's size, and eyes and teeth
    # are close to one size in everyone. Turning a part shows the back of an eyeball or pushes gums through the lip.
    part = groups[name]
    move = shaped[part].mean(0) - rest[part].mean(0)
    print(f'  {name} moved {np.round(move * 1000, 1).tolist()} mm')
    shaped[part] = rest[part] + move
    if 'eye' not in name:
        # The stock teeth are broad for most fitted faces. A little smaller and further back, they stay
        # inside the cheeks and lips when the jaw opens.
        middle = shaped[part].mean(0)
        shaped[part] = middle + (shaped[part] - middle) * .92 + [0, .004, 0]

# Seat each eyeball behind its lids: its front touches the photo head's eye surface at the pupil,
# and any lid skin left inside the ball is pushed out to wrap it.
for name in ('helper-l-eye', 'helper-r-eye'):
    part = groups[name]
    ball = shaped[part].mean(0)
    radius = np.median(np.linalg.norm(rest[part] - rest[part].mean(0), axis=1))
    pupil = min(pupils, key=lambda p: abs(p[0] - ball[0]))
    seat = np.array([pupil[0], pupil[1] + radius, pupil[2]])
    shaped[part] += seat - ball
    reach = np.linalg.norm(shaped[head_skin] - seat, axis=1)
    inside = head_skin[reach < radius + .0006]
    shaped[inside] = seat + (shaped[inside] - seat) / reach[reach < radius + .0006][:, None] * (radius + .0006)
    print(f'  {name}: seated {np.round((seat - ball) * 1000, 1).tolist()} mm from where the skin carried it, radius {radius * 1000:.1f} mm, {len(inside)} lid points pushed out')
# Teeth stay behind the lips.
lip_front = shaped[lips, 1].min()
teeth = np.concatenate([groups['helper-upper-teeth'], groups['helper-lower-teeth']])
too_far = lip_front + .005 - shaped[teeth, 1].min()
if too_far > 0:
    shaped[teeth, 1] += too_far
    print(f'  teeth moved back {too_far * 1000:.1f} mm')

# Gums and tongue stay well under the skin, or they show through the cheek when the face moves. Any point of
# them that comes close to the outer skin is drawn in toward the middle of the head. Lips are thinner, so
# the teeth may come closer to them.
outer = np.nonzero(free)[0]
outer_tree = cKDTree(shaped[outer])
is_lip = np.zeros(count, bool)
is_lip[lips] = True
mouth_parts = np.concatenate([groups['helper-upper-teeth'], groups['helper-lower-teeth'], groups['helper-tongue']])
for _ in range(4):
    gap, near = outer_tree.query(shaped[mouth_parts])
    room = np.where(is_lip[outer[near]], .002, .007)
    close = gap < room
    inward = centre - shaped[mouth_parts[close]]
    shaped[mouth_parts[close]] += inward / np.linalg.norm(inward, axis=1, keepdims=True) * (room - gap)[close, None]
print('  mouth parts drawn in at', int(close.sum()), 'points on the last pass')

# Fade back to the template through the neck so the body joins on.
fade = np.clip((rest[:, 2] - (neck[2] + .02)) / .05, 0, 1)
fade = fade * fade * (3 - 2 * fade)
fade = (fade * fade * (3 - 2 * fade))[:, None]
fitted = rest + fade * (shaped - rest)
out.mkdir(parents=True, exist_ok=True)
np.save(out / 'fitted.npy', fitted)
# Hidden skin that should be dark: inside the nostrils and mouth, not the neck under the jaw.
chin_z = fitted[lips, 2].min() - .04
np.savez_compressed(out / 'shape.npz', points=samples_s.astype(np.float32), normals=normals_s.astype(np.float32))
np.save(out / 'marks.npy', np.where(hit_s[:, None], marks_s, np.nan))
np.save(out / 'inner.npy', inner & (fitted[:, 2] > chin_z) & (fitted[:, 1] < centre[1] - .03))
report = dict(face_points=int(both.sum()), skull_points=int(good.sum()), scale=float(scale),
              gap_before_mm=round(gap_before * 1000, 2), gap_after_mm=round(gap_after * 1000, 2), free_verts=int(free.sum()))
# How a fitted point maps to a portrait pixel: undo the placing, then scale across and down.
report['portrait'] = dict(scale=float(scale), turn=turn.tolist(), shift=shift.tolist(), mid_x=float(mid_x), mid_col=float((cols[0] + cols[-1]) / 2),
                          per_col=float(per_col), top_row=float(top), top_z=float(hi_s[2]), per_row=float(per_row), width=int(subject.shape[1]))
json.dump(report, open(out / 'wrap.json', 'w'), indent=1)
# Pictures of the face points, to check by eye that both sets sit on the same features.
for name, path, points in (('template', folder / 'template-front.png', p_t), ('portrait', portrait, p_s)):
    picture = Image.open(path).convert('RGB')
    for x, y in points:
        picture.paste((0, 255, 0), (int(x) - 2, int(y) - 2, int(x) + 2, int(y) + 2))
    picture.save(out / f'marks-{name}.jpg')
trimesh.Trimesh(samples_s[::40], process=False).export(out / 'shape-points.ply')
print(report)
for name in ('body', 'ears', 'lips', 'helper-l-eye', 'helper-upper-teeth', 'helper-tongue', 'helper-l-eyelashes-1', 'JointCubes'):
    part = groups[name][in_head[groups[name]]]
    print(f'  moved {name}: largest {np.linalg.norm(fitted[part] - rest[part], axis=1).max() * 1000:.1f} mm, bend alone {np.linalg.norm(bent[part] - rest[part], axis=1).max() * 1000:.1f} mm')
