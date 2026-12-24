"""Paint the carcass pictures from the finished meshes. Called by pork.py."""
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from pork_anatomy import HUNG, SPLIT, fbm, noise, oval, split_fields, split_relief, step

OUT = Path(__file__).parent / 'textures'


def rgb(hexa):
    return np.array([int(hexa[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def lay(image, mask, colour, amount=1.0):
    weight = np.clip(mask * amount, 0, 1)[..., None]
    image += (rgb(colour) - image) * weight


def save(name, pixels, width, height, quality=82):
    """pixels: rows from the top, shrunk to width x height, as RGB or RGBA from 0 to 1."""
    h, w, c = pixels.shape
    fy, fx = h // height, w // width
    small = pixels[:height * fy, :width * fx].reshape(height, fy, width, fx, c).mean((1, 3))
    full = np.ones((height, width, 4), np.float32)
    full[..., :c] = np.clip(small, 0, 1)
    image = bpy.data.images.new(name, width, height, alpha=True)
    image.pixels.foreach_set(full[::-1].ravel())
    OUT.mkdir(exist_ok=True)
    image.filepath_raw = str(OUT / (name + '.webp'))
    image.file_format = 'WEBP'
    image.save(quality=quality)


def grid(area, width, height):
    x0, x1, y0, y1 = area
    return np.meshgrid(x0 + (np.arange(width) + .5) / width * (x1 - x0), y1 - (np.arange(height) + .5) / height * (y1 - y0))


def top_heights(body, width=384, height=216):
    """Height of the mesh seen from above, and where there is mesh at all."""
    tree = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    x, y = grid(SPLIT, width, height)
    h = np.zeros(x.shape, np.float32)
    for (j, i), _ in np.ndenumerate(x):
        hit = tree.ray_cast(Vector((x[j, i], y[j, i], 1)), Vector((0, 0, -1)))[0]
        h[j, i] = hit.z if hit else -1
    return h


def blur(a, radius):
    for axis in (0, 1):
        pad = [(radius + 1, radius) if k == axis else (0, 0) for k in range(2)]
        total = np.cumsum(np.pad(a, pad, mode='edge'), axis=axis, dtype=np.float64)
        size = 2 * radius + 1
        a = (np.take(total, range(size, total.shape[axis]), axis) - np.take(total, range(0, total.shape[axis] - size), axis)) / size
    return a.astype(np.float32)


def enlarge(a, width, height):
    u = np.linspace(0, a.shape[1] - 1, width)
    v = np.linspace(0, a.shape[0] - 1, height)
    rows = np.array([np.interp(u, np.arange(a.shape[1]), row) for row in a])
    return np.array([np.interp(v, np.arange(a.shape[0]), col) for col in rows.T], np.float32).T


def normals(height, step_x, step_y):
    dy, dx = np.gradient(height, step_y, step_x)
    n = np.dstack((-dx, dy, np.ones_like(height)))
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * .5 + .5


def split_picture(body, seed, width=2048, height=1024):
    """Colour, normal, roughness and floor seep for one split pig."""
    x, y = grid(SPLIT, width, height)
    mesh = top_heights(body)
    solid = enlarge((mesh > -.5).astype(np.float32), width, height)
    relief, f = split_relief(x, y, seed)
    wx = x + fbm(x, y, .04, seed + 20) * .018
    wy = y + fbm(x, y, .04, seed + 21) * .018
    mottle, grain = fbm(wx, wy, .06, seed + 22), fbm(x, y, .009, seed + 23, 3)
    colour = np.empty((height, width, 3), np.float32)
    colour[:] = rgb('#d9a48f')
    # Scalded skin on the legs and round the edges: pale, pink where the blood pooled.
    lay(colour, step(0, .7, fbm(x, y, .12, seed + 24)), '#e3bba2')
    lay(colour, step(.25, .7, fbm(x, y, .05, seed + 25)), '#c98474', .6)
    core = f['core']
    flesh = colour.copy()
    flesh[:] = rgb('#a9433b')
    lay(flesh, step(-.1, .5, mottle), '#8a2a2a')
    lay(flesh, step(.05, .55, -mottle), '#c66a58')
    # Fibres, and the white seams of fat and sinew between the muscles.
    fibre = noise(wx * .1, wy, .0035, seed + 26)
    lay(flesh, step(.1, .8, fibre), '#d58b7a', .5)
    lay(flesh, step(.2, .8, -fibre), '#6e1d20', .45)
    seam = 1 - step(0, .09, np.abs(fbm(wx, wy, .075, seed + 27, 3)))
    lay(flesh, seam, '#e9cdb0', .75)
    fat = step(.12, .42, fbm(wx, wy, .055, seed + 28))
    lay(flesh, fat, '#e8cf9e', .85)
    for mask, tone in ((f['hams'], '#8f2c2b'), (f['shoulders'], '#97332f'), (f['loin'], '#7d2124')):
        lay(flesh, mask * (1 - step(.3, .7, fbm(wx, wy, .025, seed + 29))), tone, .85)
    for mask in (f['hams'], f['shoulders']):
        lay(flesh, mask * (1 - mask) * 4 * step(-.25, .35, fbm(wx, wy, .04, seed + 39)), '#dcb596', .7)
    for s in (-1, 1):
        # Ham fibres fan from the hip joint, with the cut thigh bone at their root.
        fan = np.arctan2(wy - s * .085, wx + .4) * 38 + fbm(wx, wy, .05, seed + 45) * 3
        lay(flesh, f['hams'] * step(.35, .95, np.sin(fan)) * (np.sign(y) == s), '#c4685a', .45)
    # One thigh bone shows where the cleaver passed through the left ham.
    lay(flesh, oval(wx, wy, -.305, .074, .017, .011, .6), '#dcc0a4', .8)
    # Ribs show pale through a film of membrane, with dark meat between them.
    lay(flesh, f['ribs'] * (1 - step(0, .35, f['rib'])), '#6d1c1f', .7)
    lay(flesh, step(.05, .5, f['rib']), '#cc9c84', .85)
    lay(flesh, step(.55, .95, f['rib']) * step(-.4, .2, fbm(x, y, .028, seed + 38)), '#e3cbaa', .8)
    lay(flesh, f['ribs'] * step(-.05, .35, fbm(wx, wy, .022, seed + 30)), '#a9463c', .65)
    # The split backbone: ivory blocks, red marrow and a dark line of cord.
    lay(flesh, f['spine'], '#d5b497', .92)
    lay(flesh, f['spine'] * (1 - step(.05, .5, f['joints'])), '#8a3430', .75)
    lay(flesh, f['spine'] * step(.45, .8, f['joints']) * step(.2, .6, grain), '#a8584a', .8)
    lay(flesh, (1 - step(.0022, .0042, np.abs(y + fbm(x, y, .05, seed) * .004))) * f['spine'], '#6d302c', .32)
    # The head is split: jaw and teeth, the brain pan and the long nose cavity.
    lay(flesh, f['head'] * step(-.1, .3, fbm(wx, wy, .03, seed + 31)), '#d79c8a', .8)
    lay(flesh, f['jaw'], '#e6d5b4', .95)
    lay(flesh, f['jaw'] * step(.55, .75, np.abs((x / .014 + noise(x, y, .02, seed + 46) * .3) % 1 - .5) * 2), '#efe3c6', .7)
    lay(flesh, oval(x, y, .515, 0, .056, .043) * (1 - f['brain']), '#e3ccab')
    lay(flesh, f['brain'], '#c99388')
    lay(flesh, f['brain'] * (1 - step(0, .25, np.abs(fbm(x, y, .014, seed + 32, 2)))), '#8d4c48', .8)
    lay(flesh, f['nose'], '#4a1512')
    # A thick white rim of back fat shows where the belly is laid open.
    rim = step(.04, .3, core) * (1 - step(.55, .92, core))
    lay(flesh, rim, '#ecd9b4')
    lay(flesh, rim * step(0, .4, grain), '#d9a070', .6)
    weight = step(.1, .5, core)[..., None]
    colour += (flesh - colour) * weight
    # Rubbed-in seasoning, clots, and short cleaver cuts.
    lay(colour, step(.12, .55, fbm(wx, wy, .09, seed + 33)) * core, '#b5802c', .5)
    lay(colour, step(.42, .6, fbm(wx, wy, .045, seed + 34)) * core, '#4a0d10', .8)
    rng = np.random.default_rng(seed)
    for _ in range(22):
        cx, cy, turn = rng.uniform(-.4, .42), rng.uniform(-.17, .17), rng.uniform(-.5, .5)
        u = (x - cx) * np.cos(turn) + (y - cy) * np.sin(turn)
        v = (y - cy) * np.cos(turn) - (x - cx) * np.sin(turn)
        cut = oval(u, v, 0, 0, rng.uniform(.012, .034), .0022, .5)
        lay(colour, cut, '#5c1413', .6)
        lay(colour, oval(u, v - .0032, 0, 0, .02, .0016, .6), '#dd9a88', .45)
    # Trotter tips and the grime of the floor on the skin.
    edge = blur(solid, 9)
    lay(colour, (1 - step(.45, .75, edge)) * (1 - core), '#a9705c', .75)
    lay(colour, step(.2, .6, fbm(x, y, .03, seed + 35)) * (1 - core), '#8d6248', .3)
    colour *= (1 + grain * .09)[..., None]
    # Shade gathers in the hollows of the finished mesh and in the pressed relief.
    wide = enlarge(np.maximum(mesh, 0), width, height) + relief * .5
    cavity = np.clip((blur(wide, 24) - wide) / .02, 0, 1)
    lay(colour, cavity * core, '#2e0b0a', .55)
    rough = .3 + .2 * step(.1, .5, fat * core + rim) + .25 * (1 - step(.1, .5, core)) + fbm(x, y, .03, seed + 36) * .1
    rough += .1 * f['rib']
    bump = relief * core + fbm(x, y, .005, seed + 37, 2) * .00025
    bump -= .0012 * seam * core
    normal = normals(bump, (SPLIT[1] - SPLIT[0]) / width, (SPLIT[3] - SPLIT[2]) / height)
    return colour, normal, np.dstack((rough, rough, rough)), seep_picture(solid, seed)


def seep_picture(solid, seed, width=512, height=256):
    """The wet, reddened film round a carcass on the floor, dark where the meat touches it."""
    small = solid[::4, ::4].astype(np.float32)
    x, y = grid(SPLIT, width, height)
    near = blur(blur(small, 6), 6)
    far = blur(blur(small, 16), 16)
    pool = step(.06, .2, far + fbm(x, y, .11, seed + 60) * .22)
    border = step(0, .05, np.minimum.reduce([x - SPLIT[0], SPLIT[1] - x, y - SPLIT[2], SPLIT[3] - y]))
    shade = np.clip(near * 1.5, 0, 1)
    colour = np.empty((height, width, 3), np.float32)
    colour[:] = rgb('#2a100c')
    lay(colour, step(.1, .5, fbm(x, y, .05, seed + 61)), '#4d130f')
    lay(colour, step(.1, .5, shade), '#0c0605')
    alpha = np.maximum(pool * (.42 + .2 * fbm(x, y, .06, seed + 62)), shade * .85) * border
    drops = step(.62, .75, noise(x, y, .016, seed + 63)) * step(.02, .08, far) * border
    return np.dstack((colour, np.clip(np.maximum(alpha, drops * .75), 0, 1)))


def split_textures(bodies, seeds):
    made = [split_picture(body, seed) for body, seed in zip(bodies, seeds)]
    colour, normal, rough, seep = (np.concatenate([m[k] for m in made]) for k in range(4))
    save('prop-pork-split-color', colour, 2048, 2048)
    save('prop-pork-split-normal', normal, 1024, 1024, 88)
    save('prop-pork-split-rough', rough, 512, 512)
    save('prop-pork-seep-color', seep, 512, 512)


def hung_picture(front, seed, width=512, height=1408):
    """One face of the whole hanging pig. The front is slit from the groin to the throat."""
    x, z = grid(HUNG, width, height)
    wx, wz = x + fbm(x, z, .05, seed) * .014, z + fbm(x, z, .05, seed + 1) * .014
    colour = np.empty((height, width, 3), np.float32)
    colour[:] = rgb('#e2bfa4')
    lay(colour, step(-.1, .5, fbm(wx, wz, .1, seed + 2)), '#eed6b8')
    lay(colour, step(.15, .65, fbm(wx, wz, .06, seed + 3)), '#d29484', .7)
    lay(colour, step(.2, .55, fbm(wx, wz, .02, seed + 4, 3)), '#c8a27e', .45)
    # Creases at the hocks, knees and neck, and the pores left by the bristles.
    for side in (-1, 1):
        for cx, cz in ((.078, -.17), (.074, -.19), (.11, -.985), (.106, -1.008)):
            lay(colour, oval(wx, wz + (wx - side * cx) * side * .3, side * cx, cz, .026, .0028, .6), '#a9705e', .6)
    lay(colour, step(.62, .85, noise(x, z, .0032, seed + 5)), '#9d715c', .35)
    # Trotters, snout and ears flush dark with blood.
    lay(colour, step(-.09, -.02, z), '#b9725f', .8)
    lay(colour, step(1.13, 1.25, -z), '#b4584c', .75)
    wet = step(.3, .6, fbm(x, z * .12, .012, seed + 6)) * step(.7, 1.2, -z)
    lay(colour, wet, '#7c1d18', .55)
    rough = .48 + fbm(x, z, .03, seed + 7) * .12
    bump = fbm(x, z, .02, seed + 8) * .0012 + noise(x, z, .004, seed + 9) * .0003
    if front:
        length = np.clip((z + .92) / .6, 0, 1)
        half = .008 + .05 * np.sin(length * np.pi) ** .6 + fbm(x, z, .03, seed + 10) * .006
        inside = (1 - step(-.006, .006, np.abs(x) - half)) * step(-.93, -.9, z) * (1 - step(-.34, -.31, z))
        flesh = colour.copy()
        flesh[:] = rgb('#8c2826')
        lay(flesh, step(0, .5, fbm(wx, wz, .03, seed + 11)), '#b04a3e')
        phase = ((z + np.abs(x) * .45) / .031) % 1
        phase = (phase + .16 * noise(x, z, .03, seed + 15)) % 1
        rib = np.clip(1 - np.abs(phase - .5) / .24, 0, 1) * (.55 + .45 * step(-.4, .3, noise(x, z, .05, seed + 16))) * step(.012, .022, np.abs(x)) * step(-.78, -.74, z) * (1 - step(-.5, -.47, z))
        lay(flesh, step(.1, .6, rib), '#d3a88d', .85)
        spine = 1 - step(.008, .012, np.abs(x))
        lay(flesh, spine, '#cfab8e', .85)
        lay(flesh, spine * (1 - step(.05, .55, np.abs((z / .026 + noise(x, z, .02, seed + 17) * .25) % 1 - .5) * 2)), '#8a3430', .7)
        lay(flesh, step(.45, .62, fbm(wx, wz, .025, seed + 12)) * (1 - spine), '#4d0f10', .8)
        fat = inside * step(-.016, -.004, np.abs(x) - half)
        colour += (flesh - colour) * inside[..., None]
        lay(colour, fat, '#f0dcb8')
        # Shadow deep in the cavity, under each lip.
        lay(colour, inside * step(-.03, -.008, np.abs(x) - half) * (1 - fat), '#3a0a09', .6)
        rough = rough * (1 - inside) + .26 * inside
        bump += inside * (.004 * rib - .006) + fat * .004
        for side in (-1, 1):
            for k in range(6):
                lay(colour, oval(x, z, side * (half.mean() + .045 - k * .0015), -.44 - k * .085, .006, .007, .5), '#b07064')
    else:
        # A violet inspection chop rolled on the back, half rubbed off.
        ring = np.abs(np.hypot((x - .03) / .042, (z + .55) / .03) - 1)
        chop = (1 - step(.08, .16, ring)) + oval(x, z, .03, -.55, .025, .012) * step(0, .4, noise(x, z, .006, seed + 13))
        lay(colour, chop * step(-.35, .2, fbm(x, z, .03, seed + 14)), '#5a3f78', .7)
        lay(colour, 1 - step(.003, .012, np.abs(x + fbm(x, z, .08, seed) * .006)), '#a96c5c', .45 * step(-1.0, -.9, z))
    normal = normals(bump, (HUNG[1] - HUNG[0]) / width, (HUNG[3] - HUNG[2]) / height)
    return colour, normal, np.dstack((rough, rough, rough))


def hung_textures(seed):
    front, back = hung_picture(True, seed), hung_picture(False, seed + 100)
    colour, normal, rough = (np.concatenate((front[k], back[k]), axis=1) for k in range(3))
    save('prop-pork-hung-color', colour, 1024, 1408)
    save('prop-pork-hung-normal', normal, 512, 704, 88)
    save('prop-pork-hung-rough', rough, 256, 352)
