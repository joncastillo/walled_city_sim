"""Repaint a face from one front view: render a guide, retouch it, then project it back onto the texture."""
import bpy
import numpy as np

SIZE = 1024


def frame(head):
    """Center and scale of the flat front view. Pixels per metre."""
    eyes = (head.bones['REye'] + head.bones['LEye']) / 2
    unit = eyes[2] - head.bones['MBottomLip'][2]
    return np.array([eyes[0], eyes[2] - unit * .35]), SIZE / (unit * 4.4)


def flat(head):
    center, scale = frame(head)
    view = np.empty((len(head.points), 3))
    view[:, 0] = (head.points[:, 0] - center[0]) * scale + SIZE / 2
    view[:, 1] = (head.points[:, 2] - center[1]) * scale + SIZE / 2
    view[:, 2] = head.points[:, 1]
    return view


def triangles(head):
    for kind, f, t in head.faces:
        if kind == 'head':
            for i in range(1, len(f) - 1):
                yield (f[0], f[i], f[i + 1]), (t[0], t[i], t[i + 1])


def fill(corners, values, shape):
    """Pixels inside one triangle and the values blended across it."""
    low = np.maximum(np.floor(corners.min(axis=0)).astype(int), 0)
    high = np.minimum(np.ceil(corners.max(axis=0)).astype(int) + 1, [shape[1], shape[0]])
    if (high <= low).any():
        return None
    x, y = np.meshgrid(np.arange(low[0], high[0]) + .5, np.arange(low[1], high[1]) + .5)
    (ax, ay), (bx, by), (cx, cy) = corners
    area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if abs(area) < 1e-9:
        return None
    v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area
    w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area
    inside = (v >= -.02) & (w >= -.02) & (v + w <= 1.02)
    blend = values[0] + v[inside][:, None] * (values[1] - values[0]) + w[inside][:, None] * (values[2] - values[0])
    return (y[inside] - .5).astype(int), (x[inside] - .5).astype(int), blend


def sample(image, at):
    h, w = image.shape[:2]
    x, y = np.clip(at[:, 0] - .5, 0, w - 1.001), np.clip(at[:, 1] - .5, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    fx, fy = (x - i)[:, None], (y - j)[:, None]
    return ((image[j, i] * (1 - fx) + image[j, i + 1] * fx) * (1 - fy) + (image[j + 1, i] * (1 - fx) + image[j + 1, i + 1] * fx) * fy)


def facing(head):
    """How squarely each vertex faces the viewer."""
    normals = np.zeros_like(head.points)
    for f, _ in triangles(head):
        a, b, c = head.points[list(f)]
        normals[list(f)] += np.cross(b - a, c - a)
    return np.abs(normals[:, 1]) / np.maximum(np.linalg.norm(normals, axis=1), 1e-9)


def depth(head, view, color=None):
    near, seen = np.full((SIZE, SIZE), 9.), np.full((SIZE, SIZE, 3), .55)
    front_on = facing(head)
    for f, t in triangles(head):
        corners = view[list(f)]
        values = np.hstack([corners[:, 2:], head.uv[list(t)], front_on[list(f)][:, None]])
        hit = fill(corners[:, :2], values, near.shape)
        if hit is None:
            continue
        rows, cols, blend = hit
        front = blend[:, 0] < near[rows, cols]
        rows, cols, blend = rows[front], cols[front], blend[front]
        near[rows, cols] = blend[:, 0]
        if color is not None:
            size = np.array([color.shape[1], color.shape[0]])
            seen[rows, cols] = sample(color, blend[:, 1:3] * size) * (.72 + .28 * blend[:, 3:])
    return near, seen


def guide(head, picture, path):
    _, seen = depth(head, flat(head), picture[:, :, :3])
    image = bpy.data.images.new('guide', SIZE, SIZE)
    image.pixels.foreach_set(np.dstack([seen, np.ones((SIZE, SIZE))]).astype(np.float32).ravel())
    image.filepath_raw, image.file_format = str(path), 'PNG'
    image.save()


def project(head, picture, path, child=False, keeper=False, fade_neck=False):
    """Lay the painted front view over the skin, fading where the face turns to the side."""
    image = bpy.data.images.load(str(path))
    w, h = image.size
    paint = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(paint)
    paint = paint.reshape(h, w, 4)[:, :, :3]
    view, out = flat(head), picture.copy()
    # Ears and neck take the painted skin tone, and irises turn dark.
    tall, wide = picture.shape[:2]
    own = picture[int(tall * .6):int(tall * .64), int(wide * .38):int(wide * .44), :3].reshape(-1, 3).mean(axis=0)
    fresh = paint[int(h * .41):int(h * .47), int(w * .33):int(w * .4)].reshape(-1, 3).mean(axis=0)
    tone = np.clip((picture[:, :, :3].mean(axis=2) - .16) / .14, 0, 1)[:, :, None]
    corner = np.zeros((tall, wide), dtype=bool)
    corner[:int(tall * .17), int(wide * .2):int(wide * .36)] = True
    tone[corner] = 0
    out[:, :, :3] *= 1 + (fresh / own - 1) * tone
    iris = np.zeros((tall, wide), dtype=bool)
    iris[:int(tall * .17), int(wide * .2):int(wide * .36)] = True
    iris &= picture[:, :, 0] > picture[:, :, 2] * 1.3
    if child:
        out[iris, :3] *= .42
    # Children's brows are fine, but they must still read from across a room.
    py, px = np.mgrid[0:h, 0:w]
    grey = paint.mean(axis=2)
    for at in (.385, .605) if child else ():
        near = np.clip(1.6 - np.hypot((px / w - at) / .075, (1 - py / h - .345) / .022) * 1.1, 0, 1)
        paint *= (1 - .75 * near * np.clip((np.median(grey[near > .3]) * 1.06 - grey) * 7, 0, 1))[:, :, None]
    away = np.clip((np.abs(paint - paint[4, 4]).max(axis=2) - .04) / .04, 0, 1)
    # Pull the edge in so no backdrop grey reaches the skin.
    for _ in range(4):
        away = np.minimum.reduce([away, np.roll(away, 2, 0), np.roll(away, -2, 0), np.roll(away, 2, 1), np.roll(away, -2, 1)])
    solid = away[:, :, None]
    near, _ = depth(head, view)
    size = np.array([picture.shape[1], picture.shape[0]])
    front_on = facing(head)
    for f, t in triangles(head):
        uv = head.uv[list(t)]
        middle = uv.mean(axis=0)
        # Skip the eyeballs, teeth and tongue, which have their own corner of the texture.
        if (middle[0] < .18 and middle[1] < .38) or (middle[0] < .36 and middle[1] < .2) or (not child and not fade_neck and middle[1] < .4 and middle[0] > .5) or (child and (abs(middle[0] - .5) > .26 or not .45 < middle[1] < .95)):
            continue
        hit = fill(uv * size, np.hstack([view[list(f)], front_on[list(f)][:, None]]), picture.shape)
        if hit is None:
            continue
        rows, cols, blend = hit
        cell = np.clip(blend[:, :2].astype(int), 0, SIZE - 1)
        visible = blend[:, 2] < near[cell[:, 1], cell[:, 0]] + .006
        share = np.clip((blend[:, 3] - (.3 if child else .12)) / (.4 if child else .3), 0, 1)
        offset = (blend[:, :2] - SIZE / 2) / SIZE
        # Keep the painted forehead, cheeks and chin; leave hair, ears and neck alone.
        if child:
            share = share * np.clip((.5 - np.hypot(offset[:, 0] / .62, (offset[:, 1] + .02) / .58)) / .12, 0, 1) * visible
        else:
            # Adults take the whole painted head, ears and neck included, wherever it is not backdrop.
            share = share * sample(solid, blend[:, :2] * np.array([w, h]) / SIZE)[:, 0] * visible
        if fade_neck:
            # Fade the portrait below the chin on both sides of the neck.
            share *= np.clip((offset[:, 1] + .39) / .12, 0, 1)
        share = (share * share * (3 - 2 * share))[:, None]
        coords = blend[:, :2] * np.array([w, h]) / SIZE
        if keeper:
            # The painted lip line falls below the mesh opening. Lift its centre
            # and taper the correction to zero at the corners and chin.
            radius = np.hypot(offset[:, 0] / .102, (offset[:, 1] + .13) / .052)
            coords[:, 1] -= h * .008 * np.clip(1 - radius ** 2, 0, 1) ** 2
        tint = sample(paint, coords)
        out[rows, cols, :3] = out[rows, cols, :3] * (1 - share) + tint * share
    return out
