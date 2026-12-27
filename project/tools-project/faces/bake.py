"""Paint the fitted head's skin picture from several views.

python bake.py template-folder fit-folder out.png size [--body skin.png] view [view ...]
A view is one of:
  portrait:picture.png  the front portrait wrap.py used
  photo:picture.png     any other picture of the face, up to about 60 degrees to a side; it is placed by its
                        face points, so its size, framing and angle are free
  turn:picture.png      a repaint of a paint.py view, where turn is the camera's angle in degrees around the
                        head (0 front, 90 the head's left side, 180 back, -90 right side)
Earlier views keep the skin they painted; later views fill what is left.
--body is the body's own skin picture in the same layout. Its tone is matched to the head and written beside
out.png as out-body.png, and the head fades into it down the neck so no join shows."""
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from PIL import Image
from scipy import ndimage
from scipy.signal import fftconvolve
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

folder, fit, out_path, size = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], int(sys.argv[4])
rest_args = sys.argv[5:]
body_path = rest_args.pop(rest_args.index('--body') + 1) if '--body' in rest_args else None
landmarker = rest_args.pop(rest_args.index('--landmarker') + 1) if '--landmarker' in rest_args else fit.parent.parent / 'face_landmarker.task'
views = [v.split(':', 1) for v in rest_args if v not in ('--body', '--landmarker')]
data = np.load(folder / 'template.npz')
tris, tri_uv, tri_face = data['tris'], data['tri_uv'], data['tri_face']
groups = json.load(open(folder / 'groups.json'))
look = json.load(open(folder / 'view.json'))
fitted = np.load(fit / 'fitted.npy')
wrap = json.load(open(fit / 'wrap.json'))

# The face and scalp are one patch of the skin picture: the patch that holds the tip of the nose.
skin = np.zeros(len(fitted), bool)
skin[groups['body']] = True
skin[groups['HelperGeometry']] = False
skin[groups['JointCubes']] = False
skin_tris = np.nonzero(skin[tris].all(1))[0]
corner = np.round(tri_uv[skin_tris].reshape(-1, 2) * 1e5).astype(np.int64)
_, corner = np.unique(corner, axis=0, return_inverse=True)
corner = corner.reshape(-1, 3)
n = corner.max() + 1
joined = coo_matrix((np.ones(len(corner) * 2), (np.r_[corner[:, 0], corner[:, 1]], np.r_[corner[:, 1], corner[:, 2]])), (n, n))
patch = connected_components(joined, directed=False)[1][corner[:, 0]]
head_rows = fitted[:, 2] > fitted[groups['joint-head']].mean(0)[2]
in_patch = np.zeros(len(fitted), bool)
in_patch[tris[skin_tris]] = True
nose = np.argmin(np.where(head_rows & in_patch, fitted[:, 1], np.inf))
head_tris = skin_tris[patch == patch[np.nonzero((tris[skin_tris] == nose).any(1))[0][0]]]
uv = tri_uv[head_tris]
lo, hi = uv.reshape(-1, 2).min(0), uv.reshape(-1, 2).max(0)
window = dict(u0=float(lo[0]), v0=float(lo[1]), u1=float(hi[0]), v1=float(hi[1]), faces=sorted(set(tri_face[head_tris].tolist())))

# Which triangle covers each pixel of the picture, and where in it.
pixel = (uv - lo) / (hi - lo) * size
pixel[:, :, 1] = size - pixel[:, :, 1]
owner = np.full((size, size), -1)
weights = np.zeros((size, size, 3), np.float32)
for i, (a, b, c) in enumerate(pixel):
    x0, x1 = int(max(0, np.floor(min(a[0], b[0], c[0])) - 1)), int(min(size, np.ceil(max(a[0], b[0], c[0])) + 2))
    y0, y1 = int(max(0, np.floor(min(a[1], b[1], c[1])) - 1)), int(min(size, np.ceil(max(a[1], b[1], c[1])) + 2))
    area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if x1 <= x0 or y1 <= y0 or abs(area) < 1e-9:
        continue
    ys, xs = np.mgrid[y0:y1, x0:x1] + .5
    w1 = ((xs - a[0]) * (c[1] - a[1]) - (ys - a[1]) * (c[0] - a[0])) / area
    w2 = ((b[0] - a[0]) * (ys - a[1]) - (b[1] - a[1]) * (xs - a[0])) / area
    w0 = 1 - w1 - w2
    inside = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02)
    owner[y0:y1, x0:x1][inside] = i
    weights[y0:y1, x0:x1][inside] = np.stack([w0, w1, w2], -1)[inside]
drawn = owner >= 0
corners = tris[head_tris][owner[drawn]]
bary = weights[drawn][:, :, None]
mesh = trimesh.Trimesh(fitted, tris[skin_tris], process=False)
place = (fitted[corners] * bary).sum(1)
normal = (mesh.vertex_normals[corners] * bary).sum(1)
normal /= np.linalg.norm(normal, axis=1, keepdims=True)
neck_z = fitted[groups['joint-neck']].mean(0)[2]
upper = tris[skin_tris][(fitted[tris[skin_tris]][:, :, 2] > neck_z - .12).all(1)]
samples = trimesh.Trimesh(fitted, upper, process=False).sample(1500000)
centre = np.array([look['x'], 0, look['z']])
ear_front = fitted[groups['ears'], 1].min()
head_height = float(fitted[in_patch & head_rows][:, 2].max() - fitted[nose][2]) * 2


def outline_fit(painted, drawn_mask, head_pixels):
    """The image model may shift or resize the head it repaints. Try sizes and positions of the drawn head
    (from its top down to the chin) over the painted picture and keep the best overlap.
    Returns the scale, a painted pixel, the drawn pixel it matches, and the painted subject's mask."""
    back = painted[[2, 2, -3], [2, -3, 2]].mean(0)
    painted_mask = ndimage.binary_fill_holes(ndimage.binary_opening(np.abs(painted - back).max(2) > 28, iterations=2))
    rows, cols = np.nonzero(drawn_mask)
    top, bottom = rows.min(), min(rows.max(), int(rows.min() + head_pixels))
    left, right = cols[rows < bottom].min(), cols[rows < bottom].max()
    head = drawn_mask[top:bottom, left:right + 1].astype(float)
    best = (-np.inf, 1., 0, 0)
    for small, scales in ((4, np.arange(.7, 1.45, .03)), (2, None)):
        if scales is None:
            scales = best[1] + np.arange(-.03, .031, .01)
        target = ndimage.zoom(painted_mask.astype(float), 1 / small, order=1)
        for scale in scales:
            # Inside the head counts for, a band just outside its top and sides counts against.
            shape = np.pad(ndimage.zoom(head, scale / small, order=1) > .5, ((6, 0), (6, 6)))
            score = shape * 1. - (ndimage.binary_dilation(shape, iterations=5) & ~shape)
            if score.shape[0] > target.shape[0] or score.shape[1] > target.shape[1]:
                continue
            match = fftconvolve(target, score[::-1, ::-1], mode='valid')
            y, x = np.unravel_index(match.argmax(), match.shape)
            if match.max() / shape.sum() > best[0]:
                best = (match.max() / shape.sum(), float(scale), (y + 6) * small, (x + 6) * small)
    agreement, scale, y, x = best
    return scale, np.array([x, y], float), np.array([left, top], float), painted_mask, agreement


def camera(kind, picture):
    """For one view: pixel of each skin point, its depth toward the camera and the view direction."""
    height, width = picture.shape[:2]
    if kind == 'portrait':
        p = wrap['portrait']
        def project(points):
            raw = (points - p['shift']) @ np.array(p['turn']) / p['scale']
            at = np.column_stack([(raw[:, 0] - p['mid_x']) / p['per_col'] + p['mid_col'], p['top_row'] + (p['top_z'] - raw[:, 2]) / p['per_row']])
            # The portrait may be a sharper copy of the one the fit used.
            return at * (width / p.get('width', 1024)), points[:, 1]
        return project, np.array([0, -1, 0.])
    if kind == 'photo':
        # The picture's face points are matched to the same points on the head, which gives the camera.
        import mediapipe as mp
        from mediapipe.tasks import python as mp_python
        from mediapipe.tasks.python import vision
        from scipy.spatial import cKDTree
        finder = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=mp_python.BaseOptions(model_asset_path=str(landmarker)), num_faces=1))
        found = finder.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(np.uint8(np.clip(picture, 0, 255)))))
        if not found.face_landmarks:
            raise SystemExit('no face found in a photo view')
        points_2d = np.array([[p.x * width, p.y * height] for p in found.face_landmarks[0]])[:468]
        marks = np.load(fit / 'marks.npy')
        valid = np.isfinite(marks).all(1)
        marks = np.nan_to_num(marks)
        mark_normal = normal[::20][cKDTree(place[::20]).query(marks)[1]]
        with_one = np.column_stack([marks, np.ones(len(marks))])
        use = valid.copy()
        for _ in range(5):
            lens = np.linalg.lstsq(with_one[use], points_2d[use], rcond=None)[0].T
            toward = np.cross(lens[0, :3], lens[1, :3])
            toward /= np.linalg.norm(toward)
            if toward @ (marks[1] - marks[valid].mean(0)) < 0:
                toward = -toward
            miss = np.linalg.norm(with_one @ lens.T - points_2d, axis=1)
            # Face points on the far side of the head are guesses, so only those facing the camera count.
            use = valid & (mark_normal @ toward > .25) & (miss < max(3 * np.median(miss[use]), width * .006))
        print(f'photo view: {int(use.sum())} face points, off by {np.median(miss[use]):.1f} px of {width}, seen from {np.degrees(np.arctan2(toward[0], -toward[1])):.0f} degrees round and {np.degrees(np.arcsin(toward[2])):.0f} up')
        def project(points):
            return np.column_stack([points, np.ones(len(points))]) @ lens.T, -(points @ toward)
        return project, toward
    angle = np.radians(float(kind))
    toward = np.array([np.sin(angle), -np.cos(angle), 0])
    right = np.array([np.cos(angle), np.sin(angle), 0])
    per_metre = width / look['size']
    def project(points):
        rel = points - centre
        return np.column_stack([width / 2 + rel @ right * per_metre, height / 2 - rel[:, 2] * per_metre]), -(rel @ toward)
    return project, toward


total = np.zeros((len(place), 3))
share = np.zeros(len(place))
by_portrait = np.zeros(len(place))
for kind, path in views:
    picture = np.asarray(Image.open(path).convert('RGB'), float)
    if kind in ('portrait', 'photo'):
        # Shine in the photo would be painted on for good, and the game lights the skin itself.
        # Bright spots are pulled down to the skin's own level and take back its colour.
        high, wide = picture.shape[:2]
        patch = picture[int(high * .3):int(high * .6), int(wide * .35):int(wide * .65)].reshape(-1, 3)
        light = picture.max(2)
        knee = np.percentile(patch.max(1), 65)
        over = np.clip(light - knee, 0, None)
        calmer = np.where(light > knee, knee + over * .3, light)
        skin_colour = np.median(patch[np.abs(patch.max(1) - knee) < 12], axis=0)
        mix = (over / (over + 25))[..., None] * (light > knee)[..., None]
        picture = (picture * (calmer / np.maximum(light, 1))[..., None]) * (1 - mix) + skin_colour / skin_colour.max() * calmer[..., None] * mix
    height, width = picture.shape[:2]
    project, toward = camera(kind, picture)
    # Nearest surface along each line of sight, to leave out skin hidden behind an ear or the nose.
    at, depth = project(samples)
    cell = np.round(at).astype(int)
    ok = (cell[:, 0] >= 0) & (cell[:, 0] < width) & (cell[:, 1] >= 0) & (cell[:, 1] < height)
    nearest = np.full((height, width), np.inf)
    np.minimum.at(nearest, (cell[ok, 1], cell[ok, 0]), depth[ok])
    nearest = ndimage.minimum_filter(nearest, 3)
    at, depth = project(place)
    cell = np.round(at).astype(int)
    ok = (cell[:, 0] >= 1) & (cell[:, 0] < width - 1) & (cell[:, 1] >= 1) & (cell[:, 1] < height - 1)
    seen = np.zeros(len(place), bool)
    seen[ok] = depth[ok] < nearest[cell[ok, 1], cell[ok, 0]] + .004
    if kind not in ('portrait', 'photo'):
        drawn_mask = ndimage.binary_closing(np.isfinite(nearest), iterations=2)
        scale, anchor_painted, anchor_drawn, painted_mask, agreement = outline_fit(picture, drawn_mask, head_height * width / look['size'])
        at = (at - anchor_drawn) * scale + anchor_painted
        print(f'view {kind}: painted head is {scale:.2f} times the drawn one, moved {np.round(anchor_painted - anchor_drawn).tolist()} px, outline agreement {agreement:.2f}')
        cell = np.round(at).astype(int)
        ok = (cell[:, 0] >= 1) & (cell[:, 0] < width - 1) & (cell[:, 1] >= 1) & (cell[:, 1] < height - 1)
        seen &= ok
    else:
        back = picture[[2, 2], [2, -3]].mean(0)
        # Grey brow hairs can match the backdrop, so holes inside the head are filled.
        painted_mask = ndimage.binary_fill_holes(ndimage.binary_opening(np.abs(picture - back).max(2) > 28, iterations=2))
    if kind in ('portrait', 'photo'):
        # Broad light and shadow in a photo (a dark hollow under the cheekbone, a bright forehead) would be
        # painted on for good. They are evened out; brows, stubble, moles and pores are too small or too dark
        # to count as shading, so they stay.
        light = picture.mean(2)
        level = np.median(light[painted_mask & (light > 60)])
        plain = painted_mask & (light > .55 * level) & (light < 1.6 * level)
        # A three-quarter picture shows the cheek hollow side-lit, as a narrow stripe. It only paints the
        # cheek, temple and jaw, where there are no features to lose, so it is evened a second time, finely.
        # Skin is always redder than it is blue. Pale grey or bluish smears (a repaint flaw over a brow, a
        # white glint) are given the skin's own colour at their own lightness.
        warmth = picture[:, :, 0] - picture[:, :, 2]
        usual = np.median(warmth[plain])
        flaw = painted_mask & (warmth < .45 * usual) & (light > .8 * level)
        grey = ndimage.gaussian_filter(flaw.astype(float), 2)[:, :, None]
        # They take the colour of the good skin around them.
        good = (plain & ~ndimage.binary_dilation(flaw, iterations=4)).astype(float)
        around = width * .012
        near_good = np.maximum(ndimage.gaussian_filter(good, around), 1e-4)[:, :, None]
        nearby = np.dstack([ndimage.gaussian_filter(picture[:, :, band] * good, around) for band in range(3)]) / near_good
        picture[:] = picture * (1 - grey) + np.where(near_good > .02, nearby, np.median(picture[plain], 0)) * grey
        passes = [(.05, .75)] if kind == 'portrait' else [(.028, .9), (.012, .8)]
        for of_width, strength in passes:
            wide = width * of_width
            known_light = ndimage.gaussian_filter(plain.astype(float), wide)
            # Each colour is evened on its own, because shadow on skin is also redder than lit skin.
            for band in range(3):
                tint = np.log(np.maximum(picture[:, :, band], 1))
                aim = np.median(tint[plain])
                broad = np.where(known_light > .05, ndimage.gaussian_filter(tint * plain, wide) / np.maximum(known_light, 1e-6), aim)
                picture[:, :, band] *= np.clip(np.exp(strength * (aim - broad)), .65, 1.6)
    # Skin near the painted outline may carry backdrop colour, so it does not count.
    inner = ndimage.binary_erosion(painted_mask, iterations=max(3, width // 170))
    seen[ok] &= inner[cell[ok, 1], cell[ok, 0]]
    colour = np.zeros((len(place), 3))
    colour[ok] = ndimage.map_coordinates(picture.transpose(2, 0, 1), [np.repeat(np.arange(3), ok.sum()), np.tile(at[ok, 1], 3), np.tile(at[ok, 0], 3)], order=1).reshape(3, -1).T
    # A view paints the skin that faces it. Its edge is softened in the skin picture so no hard line shows.
    # The portrait reaches far round the cheeks, because only it has the features in the right places.
    # Small holes in what a view sees are closed first, or another view would paint blotches into them.
    # Skin seen at a shallow angle is stretched in a picture, so each view only paints what faces it well
    # and three-quarter views paint the cheeks, temples and jaw between the portrait and the side views.
    start, span = (.32, .3) if kind in ('portrait', 'photo') else (.05, .25)
    sight = np.zeros((size, size), bool)
    sight[drawn] = seen
    sight = ndimage.binary_opening(ndimage.binary_closing(sight | ~drawn, iterations=size // 256), iterations=size // 512)
    facing = np.clip((normal @ toward - start) / span, 0, 1) * sight[drawn]
    if kind == 'photo':
        # A photo's ear rarely sits exactly on the head's ear, so photos paint the face in front of it.
        facing *= np.clip((ear_front + .004 - place[:, 1]) / .012, 0, 1)
    elif kind != 'portrait' and 60 <= abs(float(kind)) < 135:
        # Side pictures never line up with the face exactly, so they only paint from the ear back.
        facing *= np.clip((place[:, 1] - (ear_front - .03)) / .02, 0, 1)
    if kind not in ('portrait', 'photo'):
        # Side and back pictures show the neck with tendons and shade drawn on, each a little differently.
        # They stop above it; the neck is filled from the skin around it and joins the body evenly.
        facing *= np.clip((place[:, 2] - (neck_z + .07)) / .03, 0, 1)
    layer = np.zeros((size, size))
    layer[drawn] = facing * facing * (3 - 2 * facing)
    cover = np.minimum(layer, ndimage.gaussian_filter(layer, size // 200))[drawn]
    # Later views take the tone of what is already painted where both see the same skin.
    # The match is local: near each join the new view is shifted to the tone already there, and the shift
    # carries on smoothly behind the join, so no step in colour is left along it.
    both_see = (cover > .1) & (share > .1)
    if both_see.sum() > 500:
        ratio, weight = np.zeros((size, size, 3)), np.zeros((size, size))
        ratio[drawn] = np.where(both_see[:, None], np.log(np.maximum(total / np.maximum(share, 1e-6)[:, None], 1) / np.maximum(colour, 1)), 0)
        weight[drawn] = both_see
        wide = size // 50
        ratio = ndimage.gaussian_filter(ratio, (wide, wide, 0)) / np.maximum(ndimage.gaussian_filter(weight, wide), 1e-6)[:, :, None]
        have = ndimage.gaussian_filter(weight, wide) > .02
        far, near_have = ndimage.distance_transform_edt(~have, return_indices=True)
        # Far from any join the view takes one overall shift, so opposite sides of the head end up alike.
        overall = np.log((total[both_see].sum(0) / share[both_see].sum()) / colour[both_see].mean(0))
        local = np.exp(-far / (size / 14))[:, :, None]
        ratio = ndimage.gaussian_filter(ratio[near_have[0], near_have[1]] * local + overall * (1 - local), (wide, wide, 0))
        colour *= np.exp(np.clip(ratio[drawn], -.4, .4))
    # Earlier views keep what they painted: the face comes from the portrait alone, so features never double.
    cover *= 1 - share
    total += colour * cover[:, None]
    share += cover
    if kind == 'portrait':
        by_portrait = share.copy()

# Fill skin no view saw from the skin around it.
image, cover = np.zeros((size, size, 3)), np.zeros((size, size))
image[drawn], cover[drawn] = total, share
known = cover > .05
result = np.where(known[:, :, None], image / np.maximum(cover, 1e-6)[:, :, None], 0)
# The fill is a wide soft average, tried at growing widths, so it has no blocks or hard edges.
step = max(1, size // 1024)
small_known = known[::step, ::step]
small = result[::step, ::step] * small_known[:, :, None]
filled, todo = small.copy(), ~small_known
for width in (4, 12, 40, 120):
    spread_colour = ndimage.gaussian_filter(small, (width, width, 0))
    spread_known = ndimage.gaussian_filter(small_known.astype(float), width)
    ready = todo & (spread_known > .03)
    filled[ready] = spread_colour[ready] / spread_known[ready, None]
    todo &= ~ready
nearest_known = ndimage.distance_transform_edt(todo, return_distances=False, return_indices=True)
filled = filled[nearest_known[0], nearest_known[1]]
soft_known = ndimage.gaussian_filter(small_known.astype(float), 3)[:, :, None]
filled = ndimage.gaussian_filter(filled, (6, 6, 0)) * (1 - soft_known) + filled * soft_known
filled = np.asarray(Image.fromarray(np.uint8(np.clip(filled, 0, 255))).resize((size, size), Image.BICUBIC), float)
edge = ndimage.gaussian_filter(known.astype(float), size // 300)[:, :, None]
result = np.where(known[:, :, None], result * edge + filled * (1 - edge), filled)
# Fine relief: how far the photo head's surface stands above or below the fitted mesh, for creases and
# hollows the mesh is too coarse to hold. Mid grey is level; black to white spans 6 mm.
shape_file = fit / 'shape.npz'
if shape_file.exists():
    from scipy.spatial import cKDTree
    detail = np.load(shape_file)
    step = max(1, size // 2048)
    small = np.zeros((size // step, size // step))
    pick = np.zeros((size, size), bool)
    pick[::step, ::step] = True
    chosen = pick[drawn]
    distance, nearest = cKDTree(detail['points']).query(place[chosen], workers=-1)
    height = ((detail['points'][nearest] - place[chosen]) * normal[chosen]).sum(1)
    # Where the mesh was moved off the photo head on purpose the gap is not relief, so it fades out.
    # Only the front of the face was seen when the photo head was made; its sides are guesses, so they get none.
    height = np.clip(height, -.003, .003) * np.clip((.006 - distance) / .003, 0, 1) * ((detail['normals'][nearest] * normal[chosen]).sum(1) > .5) * np.clip((-normal[chosen][:, 1] - .35) / .35, 0, 1)
    rows, cols = np.nonzero(pick & drawn)
    small[rows // step, cols // step] = height
    small = ndimage.gaussian_filter(small, 2)
    relief = np.clip(small / .006 + .5, 0, 1)
    Image.fromarray(np.uint16(relief * 65535)).resize((size, size), Image.BICUBIC).save(str(Path(out_path).with_suffix('')) + '-relief.png')
    print('relief spans', np.round(np.percentile(height, [1, 99]) * 1000, 2).tolist(), 'mm')

# Skin hidden inside the nostrils and mouth is dark.
inside = np.zeros((size, size))
inside[drawn] = (np.load(fit / 'inner.npy')[corners] * weights[drawn]).sum(1) * (1 - by_portrait)
result *= 1 - .8 * ndimage.gaussian_filter(inside, 2)[:, :, None]
if body_path:
    body = Image.open(body_path).convert('RGB')
    box = (window['u0'] * body.width, (1 - window['v1']) * body.height, window['u1'] * body.width, (1 - window['v0']) * body.height)
    under = np.asarray(body.resize((size, size), Image.LANCZOS, box=box), float)
    height_map = np.zeros((size, size))
    height_map[drawn] = place[:, 2]
    low = drawn & (height_map < neck_z + .06) & known
    # The body takes the tone of the face the portrait painted, which is the truest skin in the picture.
    face = np.zeros((size, size), bool)
    face[drawn] = by_portrait > .9
    # Halfway between the face and the painted neck, so neither the face nor the join stands out.
    tone = np.median(result[face], axis=0) / np.median(under[face], axis=0) if face.sum() > 500 else result[low].mean(0) / under[low].mean(0)
    if low.sum() > 500:
        tone = np.sqrt(tone * np.median(result[low], axis=0) / np.median(under[low], axis=0))
    fade = np.clip((neck_z + .075 - height_map) / .06, 0, 1) * drawn
    # The head picture also meets the body picture along its lower edge, wherever that runs.
    to_edge = ndimage.distance_transform_edt(drawn)
    fade = np.maximum(fade, np.clip(1 - to_edge / (size / 40), 0, 1) * (height_map < neck_z + .14) * drawn)
    # Behind the ears and below them, the neck is the body's own skin, so the nape has no joins or stubble.
    depth_map = np.zeros((size, size))
    depth_map[drawn] = place[:, 1]
    ear_low = fitted[groups['ears'], 2].min()
    fade = np.maximum(fade, np.clip((ear_low - height_map) / .025, 0, 1) * np.clip((depth_map - (ear_front - .01)) / .02, 0, 1) * drawn)
    fade = (fade * fade * (3 - 2 * fade))[:, :, None]
    result = result * (1 - fade) + under * tone * fade
    Image.fromarray(np.uint8(np.clip(np.asarray(body, float) * tone, 0, 255))).save(str(Path(out_path).with_suffix('')) + '-body.png')
    print('body tone times', tone.round(3).tolist())
Image.fromarray(np.uint8(np.clip(result, 0, 255))).save(out_path)
json.dump(window, open(Path(out_path).with_suffix('.json'), 'w'))
print('painted', out_path, 'skin seen', round(float(known[drawn].mean()), 3), 'window', [round(window[k], 3) for k in ('u0', 'v0', 'u1', 'v1')], 'faces', len(window['faces']))
