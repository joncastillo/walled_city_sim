"""Short combed hair for a game head, built on that head's own scalp: a few thin layers that lift off the skin, all
with one picture of strands. It is one mesh with one see-through texture, so it costs a web game one draw.

Points are in the game's metres: up is +y, the face looks along -z, the person's left is -x. A style says where the
hairline is, how thick the hair stands, where the parting is and what colour it is."""
import cv2
import numpy as np
from scipy.interpolate import griddata

# A man's short side parting. line is (degrees round from the front, height of the hairline above the eyes in cm).
SHORT_PARTED = {
    'line': [(0, 6.6), (25, 6.8), (40, 6.3), (52, 4.6), (62, 3.3), (68, -0.9), (76, -0.5), (84, 0.9), (96, 1.1),
             (110, 0.4), (120, -1.4), (140, -2.6), (160, -3.6), (180, -3.9)],
    'thick': {'sides': 0.0045, 'top': 0.0135, 'front': 0.006},          # metres
    'parting': -0.028,                                                   # metres left of the middle
    'colour': (20, 16, 14), 'shine': (74, 62, 54), 'grey': 0.015,
}
# An old man's clipped grey: close all over, high at the temples, no parting.
CROPPED_GREY = {
    'line': [(0, 7.0), (25, 7.3), (40, 6.6), (52, 4.4), (62, 2.8), (68, -0.6), (76, -0.3), (84, 0.9), (96, 1.1),
             (110, 0.4), (120, -1.4), (140, -2.6), (160, -3.4), (180, -3.7)],
    'thick': {'sides': 0.002, 'top': 0.0055, 'front': 0.001},
    'parting': -1.0,
    'colour': (86, 82, 78), 'shine': (190, 186, 180), 'grey': 0.2,
}
# The same parted cut going grey; a hairline gone back with no parting; and grey sides round a bare top.
GREYING = {**SHORT_PARTED, 'colour': (38, 34, 32), 'shine': (140, 134, 128), 'grey': 0.12}
RECEDING = {**SHORT_PARTED, 'parting': -1.0, 'thick': {'sides': 0.003, 'top': 0.007, 'front': 0.002},
            'line': [(0, 7.6), (25, 8.2), (40, 7.2), (52, 4.6)] + SHORT_PARTED['line'][4:]}
GREY_SIDES = {**CROPPED_GREY, 'bald': 7.0, 'colour': (78, 74, 70)}       # bald: nothing this far above the eyes, in cm
STYLES = {'parted': SHORT_PARTED, 'cropped-grey': CROPPED_GREY, 'greying': GREYING, 'receding': RECEDING,
          'grey-sides': GREY_SIDES}
REACH = np.radians(128)         # how far down from the crown the picture reaches
LAYERS = (0.10, 0.40, 0.70, 1.0)        # how far each layer stands, as a share of the thickness
CUTS = (0.22, 0.50, 0.66, 0.80)         # how strong a place must be to show on each layer
SIZE = 768


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def flat(points, centre):
    """Where a point falls on the picture: the crown in the middle, so the top of the head has no seam."""
    d = points - centre
    down = np.arccos(np.clip(d[:, 1] / np.maximum(np.linalg.norm(d, axis=1), 1e-9), -1, 1))
    round_ = np.arctan2(d[:, 0], -d[:, 2])
    return 0.5 + 0.5 * (down / REACH)[:, None] * np.stack([np.sin(round_), np.cos(round_)], 1)


def above(points, centre, eye_height, style):
    """Metres above the hairline; negative is bare skin."""
    d = points - centre
    angle = np.abs(np.degrees(np.arctan2(d[:, 0], -d[:, 2])))
    at, height = np.array(style['line'], float).T
    rise = points[:, 1] - (eye_height + np.interp(angle, at, height) / 100)
    if 'bald' in style:
        rise = np.minimum(rise, eye_height + style['bald'] / 100 - points[:, 1])
    # None on the ears, which stand out from the sides below their tops.
    ear = (np.abs(d[:, 0]) > 0.0815) & (points[:, 1] < eye_height + 0.018) & (np.abs(d[:, 2]) < 0.045)
    return np.where(ear, -0.02, rise)


def combed(points, normal, eye_height, style):
    """Which way the hair lies at each point: away from the parting over the top, down and back at the sides."""
    top = smooth((points[:, 1] - eye_height - 0.065) / 0.03)[:, None]
    side = np.sign(points[:, 0] - style['parting'])[:, None]
    over = np.concatenate([side, np.full((len(points), 1), -0.15), np.full((len(points), 1), 0.55)], 1)
    fall = np.tile([0.0, -1.0, 0.55], (len(points), 1))
    way = over * top + fall * (1 - top)
    way -= normal * (way * normal).sum(1, keepdims=True)
    return way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-9)


def picture(uv, height, along, parting, style, seed=7):
    """The strands: colour, and how strong each place is (0 bare, 1 the tallest strand)."""
    random = np.random.default_rng(seed)
    at = (np.arange(SIZE) + 0.5) / SIZE
    grid = np.stack(np.meshgrid(at, at), -1).reshape(-1, 2)

    def spread(values):
        out = griddata(uv, values, grid, method='linear')
        missing = np.isnan(out)
        out[missing] = griddata(uv, values, grid[missing], method='nearest')
        return out.reshape(SIZE, SIZE)

    rise, flow = spread(height), np.stack([spread(along[:, 0]), spread(along[:, 1])], -1)
    split = spread(parting)
    ragged = cv2.GaussianBlur(random.standard_normal((SIZE, SIZE)).astype(np.float32), (0, 0), 1.6)
    rise = rise + ragged * 0.010
    colour = np.zeros((SIZE, SIZE, 3), np.uint8)
    colour[:] = style['colour']
    strength = np.full((SIZE, SIZE), int(255 * 0.45), np.uint8)
    seeds = np.argwhere(rise > -0.002)
    seeds = seeds[random.choice(len(seeds), min(len(seeds), 17000), replace=False)][:, ::-1].astype(np.float32)
    for start in seeds:
        line = [start]
        for _ in range(7):
            x, y = np.clip(line[-1], 0, SIZE - 1).astype(int)
            step = flow[y, x]
            step = step / max(np.linalg.norm(step), 1e-9) + random.normal(0, 0.12, 2)
            line.append(line[-1] + step * 3.2)
        light = random.random() ** 3
        tone = np.array(style['colour']) * (1 - light) + np.array(style['shine']) * light
        if random.random() < style['grey']:
            tone = np.array([150, 144, 138])
        points = np.round(np.array(line) * 4).astype(np.int32)
        cv2.polylines(colour, [points], False, tone.tolist(), 1, cv2.LINE_AA, 2)
        cv2.polylines(strength, [points], False, int(random.uniform(0.5, 1.0) * 255), 1, cv2.LINE_8, 2)
    # Thin towards the hairline, so the higher layers start further in, and open a narrow parting.
    weight = smooth((rise + 0.001) / 0.011) * (1 - 0.55 * np.exp(-(split / 0.0016) ** 2))
    return colour, strength / 255.0 * weight


def build(points, triangles, normal, eye_height, style=SHORT_PARTED):
    """points, triangles and normals of a head; gives the hair's points, normals, uv, triangles and RGBA picture."""
    # The middle of the skull, from its reach: the mesh is much denser on the face than at the back.
    upper = points[points[:, 1] > eye_height, 2]
    centre = np.array([0.0, eye_height + 0.018, (upper.min() + upper.max()) / 2])
    rise = above(points, centre, eye_height, style)
    keep = triangles[(rise[triangles] > -0.01).any(1)]
    used = np.unique(keep)
    renumber = np.zeros(len(points), int)
    renumber[used] = np.arange(len(used))
    faces, p, n, rise = renumber[keep], points[used], normal[used], rise[used]
    uv = flat(p, centre)
    along = flat(p + 0.004 * combed(p, n, eye_height, style), centre) - uv
    top = smooth((p[:, 1] - eye_height - 0.055) / 0.04)
    front = smooth((-p[:, 2] + centre[2] - 0.02) / 0.05) * smooth((p[:, 0] - style['parting']) / 0.02) * top
    thick = style['thick']
    lift = (thick['sides'] + (thick['top'] - thick['sides']) * top + thick['front'] * front) * smooth(rise / 0.02)
    # A groove along the parting.
    split = np.where(top > 0.5, p[:, 0] - style['parting'], 1.0)
    lift *= 1 - 0.55 * np.exp(-(split / 0.006) ** 2)
    colour, strength = picture(uv, rise, along, split, style)
    atlas = np.zeros((SIZE * 2, SIZE * 2, 4), np.uint8)
    all_p, all_n, all_uv, all_faces = [], [], [], []
    for k, (share, cut) in enumerate(zip(LAYERS, CUTS)):
        x, y = k % 2, k // 2
        tile = atlas[y * SIZE:(y + 1) * SIZE, x * SIZE:(x + 1) * SIZE]
        tile[..., :3] = colour
        tile[..., 3] = np.where(strength > cut, 255, 0)
        all_p.append(p + n * (0.0009 + lift * share)[:, None])
        all_n.append(n)
        all_uv.append((uv + [x, y]) / 2)
        all_faces.append(faces + k * len(p))
    return (np.concatenate(all_p), np.concatenate(all_n), np.concatenate(all_uv), np.concatenate(all_faces), atlas)
