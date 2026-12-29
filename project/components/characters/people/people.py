"""Build rigged, talking people from Microsoft Rocketbox avatars (MIT).
Run: blender -b -P people.py -- <folder of avatars> [preview.png]. See README.md."""
import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from hair import strands as grow
from paint import guide, project, sample
from rocketbox import JOINTS, NAMES, Avatar, borrow_features, younger

args = sys.argv[sys.argv.index('--') + 1:]
if '--guide-only' in args and '--guide' not in args:
    raise ValueError('--guide-only needs --guide folder')
if '--guide' in args:
    Path(args[args.index('--guide') + 1]).mkdir(parents=True, exist_ok=True)
home = Path(args[0]).resolve()
# The base cast has a separate Low export. Mum and the street cast use generated tiers.
PHONE = '--phone' in args
if sum(flag in args for flag in ('--mum', '--crowd', '--clinic', '--phone')) > 1:
    raise ValueError('Choose one export group: --mum, --crowd, --clinic or --phone')

# Cloth areas are left, top, right, bottom in the body texture, measured from its top left.
SHIRT, LEGS = [(.3, 0, .7, 1)], [(0, 0, .3, .44), (.7, 0, 1, .44)]
PEOPLE = {
    'keeper': dict(head='Male_Adult_09', body='Male_Adult_08', height=1.66, aged=('Business_Male_07', 'Male_Adult_03'),
                   top=SHIRT + [(0, .44, .3, .727), (.7, .44, 1, .727)], bottom=LEGS),
    'barber': dict(head='Business_Male_02', body='Business_Male_06', height=1.71,
                   top=SHIRT + [(0, .44, .3, .835), (.7, .44, 1, .835)], bottom=LEGS),
    'customer': dict(head='Female_Adult_11', body=None, height=1.57),
    'mei': dict(head='Female_Child_01', body='Female_Child_01', height=1.31, face='Female_Adult_11',
                top=[(.33, 0, .67, 1)], bottom=[(0, .53, .33, 1), (.67, .53, 1, 1)]),
}
SHAPES = {'smile': ('AK_44_MouthSmileLeft', 'AK_45_MouthSmileRight'), 'blink': ('AU_45_Blink',),
          'brows': ('AK_03_BrowInnerUp', 'AK_04_BrowOuterUpLeft', 'AK_05_BrowOuterUpRight')}
SHAPES.update({
    'worry': ('AK_03_BrowInnerUp',),
    'knit': ('AK_01_BrowDownLeft', 'AK_02_BrowDownRight'),
    'cheeks': ('AK_07_CheekSquintLeft', 'AK_08_CheekSquintRight'),
    'frown': ('AK_30_MouthFrownLeft', 'AK_31_MouthFrownRight'),
})
for key in ('01_PP', '02_FF', '04_DD', '05_KK', '06_CH', '07_SS', '08_nn', '10_aa', '11_E', '12_I', '13_O', '14_U'):
    SHAPES[key[3:].lower()] = ('AA_VI_' + key,)

bpy.ops.wm.read_factory_settings(use_empty=True)
avatars = {}


def avatar(name):
    if name not in avatars:
        avatars[name] = Avatar(home / name)
    return avatars[name]


def light(pixels):
    return pixels[:, :, :3] @ np.array([.3, .59, .11], dtype=np.float32)


def blur(value, radius):
    """Three box passes, close to a gaussian."""
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0)] * value.ndim
            pad[axis] = (radius + 1, radius)
            total = np.cumsum(np.pad(value, pad, mode='edge'), axis=axis, dtype=np.float64)
            size = value.shape[axis]
            upper = np.take(total, range(2 * radius + 1, 2 * radius + 1 + size), axis=axis)
            value = ((upper - np.take(total, range(size), axis=axis)) / (2 * radius + 1)).astype(np.float32)
    return value


def grid(pixels):
    h, w = pixels.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    return (x + .5) / w, 1 - (y + .5) / h


def soft(value, low, high):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def cheek(pixels):
    """Average skin beside the mouth."""
    h, w = pixels.shape[:2]
    patch = pixels[int(h * .6):int(h * .64), int(w * .38):int(w * .44), :3]
    return patch.reshape(-1, 3).mean(axis=0)


def aged(pixels, wrinkled, silver):
    """Add another face's lines and grey the hair."""
    x, y = grid(pixels)
    tone = light(pixels)
    detail = light(wrinkled)
    lines = np.clip(detail - blur(detail, 22), -.13, .07)
    face = 1 - soft(np.hypot((x - .5) / .2, (y - .27) / .22), .75, 1)
    # Leave the eyes and brows alone so that features do not double.
    eyes = np.maximum(1 - soft(np.hypot((x - .43) / .05, (y - .275) / .035), .7, 1.2),
                      1 - soft(np.hypot((x - .57) / .05, (y - .275) / .035), .7, 1.2))
    out = pixels.copy()
    out[:, :, :3] = np.clip(out[:, :, :3] * (1 + (lines * face * (1 - eyes * .8) * 1.5)[:, :, None]), 0, 1)
    hair = (1 - soft(blur(tone, 5), .2, .42)) * (y < .5) * soft(np.hypot((x - .5) / .2, (y - .3) / .2), .8, 1.05)
    grey = np.clip(light(silver) * .4 + tone * .8, 0, 1)[:, :, None] * np.array([1, .985, .96])
    out[:, :, :3] = out[:, :, :3] * (1 - hair[:, :, None] * .62) + grey * hair[:, :, None] * .62
    return out


def dark_haired(own, donor):
    """Keep a fair child's own skin. Dye hair, brows and eyes dark and warm the skin."""
    x, y = grid(own)
    tone, out = light(own), own.copy()
    face = np.hypot((x - .5) / .2, (y - .3) / .2)
    # The donor's hairline shows where hair belongs around the face.
    hairy = 1 - soft(blur(light(donor), 4), .2, .4)
    # Bring the hairline down to meet the fringe.
    hairy = np.maximum(hairy, 1 - soft(y + 1.1 * (x - .5) ** 2, .165, .185))
    hairy[y < .1] = 1
    above = (y < .46) * soft(face, .7, .95)
    hair = np.clip(hairy * above, 0, 1)[:, :, None]
    strands = np.clip(tone[:, :, None] ** 1.5 * np.array([.24, .2, .185]), 0, 1)
    skin = np.clip(own[:, :, :3] * np.array([.98, .97, .9]), 0, 1)
    # Blond strands left on the skin side of the hairline fade into the cheek color.
    stray = (np.maximum(soft(face, .56, .74) * (1 - soft(y, .36, .42)), 1 - soft(y, .212, .23)) * (1 - hairy))[:, :, None]
    skin = skin * (1 - stray) + cheek(skin) * stray
    brows = sum(1 - soft(np.hypot((x - at) / .062, (y - .242) / .017), .6, 1) for at in (.43, .57))
    darker = np.clip((blur(tone, 14) - tone) * 5 + .25, 0, 1) * brows
    skin = skin * (1 - darker[:, :, None] * .8)
    # Eyelids and nose come from the donor, matched to this skin.
    other = np.clip(donor[:, :, :3] * (cheek(skin) / cheek(donor)), 0, 1)
    lids = sum(1 - soft(np.hypot((x - at) / .062, (y - .287) / .036), .55, 1) for at in (.43, .57))
    nose = 1 - soft(np.hypot((x - .5) / .05, (y - .335) / .062), .6, 1)
    share = np.clip(np.maximum(lids * .92, nose * .7), 0, 1)[:, :, None]
    skin = skin * (1 - share) + other * share
    out[:, :, :3] = skin * (1 - hair) + strands * hair
    # The tail lies below the slanting edge of the neck.
    tail = (x > .52) & (y > .865 - (x - .5) * .8) & (y > .6)
    tie = tail & (own[:, :, 2] > own[:, :, 1] * .97)
    out[tail, :3] = strands[tail]
    out[tie, :3] = tone[tie][:, None] * np.array([.85, .16, .13])
    # Brown eyes come from the donor, whose eye sits in the same corner of the texture.
    eye = (x > .2) & (x < .36) & (y > .83)
    out[eye] = donor[eye]
    return out


def fringe(size=1024):
    """Wispy bangs: separate tapered locks of fine strands, longer at the sides."""
    x, y = grid(np.zeros((size, size, 4), dtype=np.float32))
    rng = np.random.default_rng(13)
    alpha, shade = np.zeros_like(x), np.zeros_like(x)
    top = .05
    for n in range(430):
        clumped = rng.random() < .72
        at = rng.choice([.362, .39, .42, .455, .49, .515, .55, .585, .615, .64]) + rng.normal(0, .006) if clumped else rng.uniform(.34, .66)
        end = .218 + 2.6 * (at - .5) ** 2 + rng.normal(0, .016)
        sweep = (at - .47) * .1 + rng.normal(0, .008)
        t = np.clip((y - top) / (end - top), 0, 1)
        path = at - sweep + sweep * t ** 1.6 + .004 * np.sin(t * 5 + n)
        thick = (.0019 + .0011 * rng.random()) * (1 - .65 * t ** 2)
        col = np.abs(x - .5) < .2
        hair = np.zeros_like(x)
        hair[col] = np.clip(1 - np.abs(x[col] - path[col]) / thick[col], 0, 1)
        hair *= (y > top) & (y < end)
        hair *= 1 - soft(t, .85, 1) * .35
        tone = .018 + .07 * rng.random()
        shade = np.where(hair > alpha, tone, shade)
        alpha = np.maximum(alpha, np.clip(hair * 1.7, 0, 1))
    # solid at the roots, so the crown does not show skin
    roots = (1 - soft(y + .5 * (x - .5) ** 2 + .05 * (rng.random(size * 2)[np.clip(x * size, 0, size * 2 - 1).astype(int)] - .5), .11, .185)) * (1 - soft(np.abs(x - .5), .13, .155))
    shade = np.where(roots > alpha, .02 + .04 * rng.random(size * 2)[np.clip(x * size * 2, 0, size * 2 - 1).astype(int)], shade)
    alpha = np.maximum(alpha, roots) * soft(y, .05, .1) * (1 - soft(np.abs(x - .5) + .25 * (y - .2).clip(0), .112, .128))
    out = np.empty((size, size, 4), dtype=np.float32)
    lock = rng.random(size // 8)
    across, down = (x * 4) % 1 - .5, (y - .5) * 2
    strand = rng.random(size * 2)[np.clip(x * size, 0, size * 2 - 1).astype(int)]
    width = .46 * (1 - soft(down, .45, 1.02) * .8) * (.8 + .2 * soft(down, 0, .12))
    locks = (1 - soft(np.abs(across + .05 * np.sin(down * 5)), width - .06, width)) * (strand > .2 + .25 * soft(down, .5, 1))
    low = y >= .5
    alpha = np.where(low, locks * (1 - soft(down, .9 + .1 * strand, 1)) * soft(down, .02 + .2 * strand, .1 + .22 * strand), alpha)
    shade = np.where(low, .035 + .06 * strand, shade)
    out[:, :, :3] = shade[:, :, None] * np.array([1, .86, .79])
    out[:, :, 3] = alpha
    return out


def reshape(head, amount=1.0):
    """Draw the stock child's face toward the chosen picture: narrower cheeks and jaw, shorter chin."""
    eyes = (head.bones['REye'] + head.bones['LEye']) / 2
    io = np.linalg.norm(head.bones['REye'] - head.bones['LEye'])
    lip = head.bones['MBottomLip'][2]
    p = head.points
    x, z = p[:, 0] - eyes[0], p[:, 2].copy()
    chin = lip - .45 * io
    # nothing moves below the chin, so the neck still meets the collar
    live = soft(z, chin - .55 * io, chin - .05 * io)
    a, d = np.abs(x), .14 * io
    k = 1 - amount * np.interp(z, [chin, lip, eyes[2] - .5 * io, eyes[2], eyes[2] + .7 * io, eyes[2] + 1.6 * io],
                               [.35, .35, .34, .28, .1, 0])
    x0 = np.interp(z, [chin, lip, eyes[2] - .5 * io, eyes[2]], [.22, .3, .5, .66]) * io
    narrowed = a - (1 - k) * d * np.logaddexp(0, (a - x0) / d) + (1 - k) * d * np.logaddexp(0, -x0 / d)
    p[:, 0] = eyes[0] + np.sign(x) * (a + (narrowed - a) * live)
    # front of the face only
    front = soft(-p[:, 1], -head.joint('head')[1], -head.joint('head')[1] + .05)
    mouth = np.exp(-((z - (lip + .08 * io)) / (.2 * io)) ** 2) * np.exp(-(x / (.55 * io)) ** 4)
    p[:, 0] -= (p[:, 0] - eyes[0]) * .08 * amount * mouth * front
    # the chin comes up, the nose goes down a little
    raise_ = np.interp(z, [chin - .5 * io, chin, lip - .05 * io, lip + .1 * io], [0, 1, .15, 0])
    p[:, 2] += amount * .17 * io * raise_ * front
    nose = np.exp(-((z - (eyes[2] - .68 * io)) / (.24 * io)) ** 2) * np.exp(-(x / (.42 * io)) ** 4)
    p[:, 2] -= amount * .025 * io * nose * front
    p[:, 2] -= amount * .32 * io * soft(z, chin - 1.5 * io, chin - .1 * io)


def long_hair(head, body, place, root):
    """Long loose hair: three shells of fine strands hanging from the crown to below the shoulders."""
    from mathutils.bvhtree import BVHTree
    rng = np.random.default_rng(5)
    tails = loose_tails(head)
    trees = [BVHTree.FromPolygons([tuple(v) for v in head.points], [f for kind, f, _ in head.faces if kind == 'head' and f[0] not in tails]),
             BVHTree.FromPolygons([tuple(v) for v in body.points], [f for kind, f, _ in body.faces if kind == 'body'])]
    skull = head.joint('head') + np.array([0, .01, .06])
    top, chin = head.points[:, 2].max(), head.bones['MBottomLip'][2]
    eye = head.bones['LEye'][2]
    bottom = chin - .24
    rows, cols = 60, 96
    points, faces, uvs = [], [], []
    size = 1024
    x, y = grid(np.zeros((size, size, 4), dtype=np.float32))
    for layer, offset in enumerate((.002, .006, .011)):
        start = len(points)
        radius = np.zeros((rows, cols))
        for j in range(rows):
            t = j / (rows - 1)
            z = top - .004 + (bottom - top) * t ** 1.3
            # the opening for the face: narrow at the parting, widest at the cheeks, closing over the shoulders
            open_ = np.interp(z, [bottom, chin - .05, chin + .03, eye, eye + .032, eye + .058, eye + .08, top], [42, 50, 58, 56, 50, 40, 27, 8])
            open_ = np.radians(open_ + 3 * (layer - 1))
            for i in range(cols):
                th = open_ + (2 * np.pi - 2 * open_) * i / (cols - 1)
                way = np.array([np.sin(th), -np.cos(th), 0])
                eyeline = np.array([skull[0], skull[1], min(z, top - .006)])
                reach = 0
                for n_, tree in enumerate(trees):
                    hit = tree.ray_cast(tuple(eyeline + way * .14), tuple(-way), .14)[0]
                    if hit is not None:
                        reach = max(reach, .14 - np.linalg.norm(np.array(hit) - (eyeline + way * .14)) + .01 * n_)
                reach = min(reach + offset, .112)
                if j:
                    reach = max(reach, radius[j - 1, i] - .0012)
                else:
                    reach *= .5
                radius[j, i] = reach
        for _ in range(8):
            radius[1:-1] = np.maximum(radius[1:-1], (radius[:-2] + radius[2:] + radius[1:-1] * 2) / 4)
            radius[:, 1:-1] = np.maximum(radius[:, 1:-1], (radius[:, :-2] + radius[:, 2:]) / 2)
        for j in range(rows):
            t = j / (rows - 1)
            z = top - .004 + (bottom - top) * t ** 1.3
            open_ = np.radians(np.interp(z, [bottom, chin - .05, chin + .03, eye, eye + .032, eye + .058, eye + .08, top], [42, 50, 58, 56, 50, 40, 27, 8]) + 3 * (layer - 1))
            for i in range(cols):
                th = open_ + (2 * np.pi - 2 * open_) * i / (cols - 1)
                r = radius[j, i] + (.0035 * np.sin(i * .55 + layer * 2 + j * .2) + .002 * np.sin(i * 1.7 + j * .11)) * t ** .7
                points.append((skull[0] + np.sin(th) * r, skull[1] - np.cos(th) * r, z))
                u = i / (cols - 1)
                uvs.append(((layer + .004 + .992 * u) / 3, 1 - t))
        for j in range(rows - 1):
            for i in range(cols - 1):
                a = start + j * cols + i
                faces.append([a, a + 1, a + cols + 1, a + cols])
    # Strand picture: one third of the width for each shell, inner shells fuller.
    fine = rng.random(size)
    lock = rng.random(size)
    wave = x * size + 3.5 * np.sin(y * 9 + x * 40) * y
    column = np.clip(wave, 0, size - 1).astype(int)
    strand = fine[column]
    clump = np.interp(wave / 9, np.arange(size), lock)
    shell = np.minimum((x * 3).astype(int), 2)
    end = .76 + .22 * clump + .16 * (strand - .5)
    alpha = (y < end).astype(np.float32)
    alpha *= 1 - (strand < np.array([.02, .1, .24])[shell]) * soft(y, .12, .35)
    alpha *= 1 - (clump < .3) * soft(y, .55, .8) * (shell > 1)
    across = (x * 3) % 1
    edge = np.minimum(across, 1 - across) / .992
    wisp = rng.random(size)[np.clip((wave * 1.7).astype(int) % size, 0, size - 1)]
    alpha *= 1 - (wisp < .75 * (1 - soft(edge, 0, .09)))
    alpha *= soft(across, 0, .03 + .05 * np.clip(y * 2, 0, 1)) * (1 - soft(across, .92, .995))
    broad = np.interp(wave / 34, np.arange(size), rng.random(size))
    shade = .016 + .07 * strand ** 2 + .045 * broad + .02 * clump + .11 * np.exp(-((y - .15 - .04 * broad) / .045) ** 2) * (.3 + .7 * strand)
    out = np.empty((size, size, 4), dtype=np.float32)
    out[:, :, :3] = shade[:, :, None] * np.array([1, .86, .79])
    out[:, :, 3] = alpha
    look = material('Hair', to_image('meilong', out, size), None, True, .6)
    mesh = bpy.data.meshes.new('meiLong')
    mesh.from_pydata([tuple(v) for v in place(np.array(points))], [], faces)
    layer_ = mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        layer_.data[loop.index].uv = uvs[loop.vertex_index]
    mesh.polygons.foreach_set('use_smooth', [True] * len(faces))
    mesh.materials.append(look)
    obj = bpy.data.objects.new('meiLong', mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    obj.vertex_groups.new(name='mei_head').add(list(range(len(points))), 1, 'REPLACE')
    obj.modifiers.new('Rig', 'ARMATURE').object = root


def flat_forehead(bumps):
    """Remove the first hairstyle's strands from the forehead and temples."""
    x, y = grid(bumps)
    brow = soft(y, .12, .16) * (1 - soft(y, .22, .25)) * (1 - soft(np.abs(x - .5), .2, .24))
    temples = soft(np.hypot((x - .5) / .2, (y - .3) / .2), .52, .68) * (1 - soft(y, .38, .44)) * (1 - soft(np.abs(x - .5), .18, .22))
    calm = np.maximum(brow, temples)[:, :, None]
    out = bumps.copy()
    out[:, :, :3] = out[:, :, :3] * (1 - calm) + np.array([.5, .5, 1]) * calm
    return out


def dyeable(pixels, areas, skin):
    """Turn cloth to light grey for dyeing in the game and match hands to the face."""
    x, y = grid(pixels)
    tone, out = light(pixels), pixels.copy()
    covered = np.zeros(tone.shape, dtype=bool)
    for group in areas:
        mask = np.zeros_like(covered)
        for left, top, right, bottom in group:
            mask |= (x >= left) & (x < right) & (y >= top) & (y < bottom)
        solid = mask & (tone > .02)
        middle, spread = np.median(tone[solid]), tone[solid].std()
        value = np.clip(.82 + (tone - middle) * min(3.5, .1 / max(.01, spread)), .25, 1)
        out[mask, :3] = value[mask][:, None]
        covered |= mask
    red, green, blue = (pixels[:, :, i] for i in range(3))
    bare = ~covered & (red > green * 1.12) & (green > blue * 1.02) & (tone > .3)
    if bare.any():
        out[bare, :3] = np.clip(out[bare, :3] * (skin / pixels[bare, :3].mean(axis=0)), 0, 1)
    # Plain shoes suit any outfit.
    violet = ~covered & (blue > green * 1.15)
    out[violet, :3] = (tone[violet] * 1.5)[:, None].clip(0, 1)
    return out


def enlarge(pixels, size):
    rows, cols = np.mgrid[0:size, 0:size] + .5
    at = np.stack([cols.ravel(), rows.ravel()], axis=1) * np.array([pixels.shape[1], pixels.shape[0]]) / size
    return sample(pixels, at).reshape(size, size, -1).astype(np.float32)


def to_image(name, pixels, size, plain=False):
    image = bpy.data.images.new(name, pixels.shape[1], pixels.shape[0], alpha=True, is_data=plain)
    image.pixels.foreach_set(np.ascontiguousarray(pixels, dtype=np.float32).ravel())
    if pixels.shape[0] != size:
        image.scale(size, size)
    image.pack()
    return image


def material(slot, image, normal=None, alpha=False, rough=.6):
    made = bpy.data.materials.new(slot)
    made.use_nodes = True
    tree = made.node_tree
    shader = tree.nodes['Principled BSDF']
    node = tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    tree.links.new(node.outputs['Color'], shader.inputs['Base Color'])
    if alpha:
        tree.links.new(node.outputs['Alpha'], shader.inputs['Alpha'])
    if normal:
        bumps, turn = tree.nodes.new('ShaderNodeTexImage'), tree.nodes.new('ShaderNodeNormalMap')
        bumps.image = normal
        tree.links.new(bumps.outputs['Color'], turn.inputs['Color'])
        tree.links.new(turn.outputs['Normal'], shader.inputs['Normal'])
    shader.inputs['Roughness'].default_value = rough
    return made


def rounded(points, edges, faces):
    """Add a point on each edge, lifted onto the curve its two corner normals suggest. Old points stay put."""
    a, b, c = points[faces[:, 0]], points[faces[:, 1]], points[faces[:, 2]]
    flat, normals = np.cross(b - a, c - a), np.zeros_like(points)
    for corner in range(3):
        np.add.at(normals, faces[:, corner], flat)
    normals /= np.maximum(np.linalg.norm(normals, axis=1), 1e-12)[:, None]
    start, end = points[edges[:, 0]], points[edges[:, 1]]
    middle, lift = (start + end) / 2, 0
    for side, at in ((edges[:, 0], start), (edges[:, 1], end)):
        lift = lift - ((middle - at) * normals[side]).sum(axis=1)[:, None] * normals[side] / 2
    return np.vstack([points, middle + lift * .8])


def split(faces):
    """Cut every triangle into four. New points follow the old ones in edge order."""
    edges, numbers = np.unique(np.sort(np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1), axis=0, return_inverse=True)
    ab, bc, ca = (numbers.ravel().reshape(3, -1) + faces.max() + 1)
    a, b, c = faces.T
    return edges, np.stack([np.stack(t, axis=1) for t in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))], axis=1).reshape(-1, 3)


def wrapped(name, picture):
    """Lay a painting of the whole unwrapped head over the skin, keeping the mouth and eye pieces."""
    path = Path(__file__).with_name(name + '-skin.webp')
    if not path.exists():
        return picture
    painted = bpy.data.images.load(str(path))
    w, h = painted.size
    pixels = np.empty(w * h * 4, dtype=np.float32)
    painted.pixels.foreach_get(pixels)
    out = enlarge(pixels.reshape(h, w, 4), picture.shape[0])
    # Mei's fitted atlas already contains the front portrait and the eye pieces.
    if name == 'mei':
        return out
    x, y = grid(out)
    own = ((x < .18) & (y > .62)) | ((x < .36) & (y > .8))
    out[own] = picture[own]
    # Krea overdraws creases, so keep half of the calmer skin underneath.
    out[:, :, :3] = (out[:, :, :3] + picture[:, :, :3]) / 2
    return out


def painted_eye(picture, own='eye'):
    """Swap the bright stock eyeball for the painted one."""
    eye = bpy.data.images.load(str(Path(__file__).with_name(own + '.webp')))
    w, h = eye.size
    pixels = np.empty(w * h * 4, dtype=np.float32)
    eye.pixels.foreach_get(pixels)
    size = picture.shape[0]
    left, right, top = int(size * .2), int(size * .36), size - int(size * .83)
    rows, cols = np.mgrid[0:top, 0:right - left] + .5
    at = np.stack([cols.ravel() * w / (right - left), rows.ravel() * h / top], axis=1)
    # Rows count up from the bottom of the atlas, where the eye sits.
    picture[:top, left:right, :3] = sample(pixels.reshape(h, w, 4)[:, :, :3], at).reshape(top, right - left, 3)
    return picture


def build(name, slot, look, source, faces, place, root, shapes):
    used = sorted({i for _, f, _ in faces for i in f})
    place_of = {v: i for i, v in enumerate(used)}
    corners = np.array([[place_of[i] for i in f] for _, f, _ in faces])
    uv = np.array([source.uv[list(t)] for _, _, t in faces])
    weights = source.weights[used]
    levels = []
    for _ in range(1):
        edges, finer = split(corners)
        weights = np.vstack([weights, (weights[edges[:, 0]] + weights[edges[:, 1]]) / 2])
        a, b, c = uv[:, 0], uv[:, 1], uv[:, 2]
        ab, bc, ca = (a + b) / 2, (b + c) / 2, (c + a) / 2
        uv = np.stack([np.stack(t, axis=1) for t in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))], axis=1).reshape(-1, 3, 2)
        levels.append((edges, corners))
        corners = finer

    # Relax only connected skin vertices. Preserve open boundaries at lips,
    # lids and collar and apply the same linear filter to all morph targets.
    if slot == 'Head':
        pairs = np.sort(np.vstack([corners[:, [0, 1]], corners[:, [1, 2]], corners[:, [2, 0]]]), axis=1)
        links, counts = np.unique(pairs, axis=0, return_counts=True)
        src, dest = np.vstack((links, links[:, ::-1])).T
        degree = np.bincount(src)[:, None]
        mix = np.full_like(degree, .17, dtype=float)
        mix[links[counts != 2].ravel()] = 0

    def shape_of(moved):
        points = place(moved)[used]
        for edges, rough in levels:
            points = rounded(points, edges, rough)
        if slot == 'Head':
            average = np.zeros_like(points)
            np.add.at(average, src, points[dest])
            points += (average / degree - points) * mix
        return points

    points = shape_of(source.points)
    face_offset = None
    if name == 'mei' and slot in ('Head', 'Eyes', 'Mouth'):
        # Move the eyes and lids together in metres. Fade before the bridge and temples.
        x, back, y = points.T
        z = -back
        radius = np.abs(x)
        band = (1 - soft(np.abs(y - 1.206), .016, .043)) * (1 - soft(z, -.023, .004))
        socket = band * soft(radius, .001, .011) * (1 - soft(radius, .038, .059))
        face_offset = np.column_stack((-.0027 * np.sign(x), .095 * (y - 1.206), np.full_like(z, -.0007))) * socket[:, None]
        # Round the cheeks below the eyes and shorten the lower face. Carry the teeth with the lips.
        cheek = (1 - soft(np.abs(y - 1.171), .012, .036)) * (1 - soft(z, -.01, .038))
        cheek *= soft(radius, .009, .034) * (1 - soft(radius, .042, .056))
        lower = (1 - soft(y, 1.155, 1.205)) * soft(y, 1.10, 1.128) * (1 - soft(z, -.016, .037))
        nose = (1 - soft(radius, .005, .02)) * (1 - soft(np.abs(y - 1.176), .006, .022)) * (1 - soft(z, -.048, -.025))
        face_offset[:, 0] += .0023 * np.sign(x) * cheek
        face_offset[:, 1] += .0027 * lower + .0006 * nose
        face_offset[:, 2] += .0016 * (nose - cheek)
        face_offset = face_offset[:, [0, 2, 1]]
        face_offset[:, 1] *= -1
        points += face_offset
    mesh = bpy.data.meshes.new(name + slot)
    mesh.from_pydata(points.tolist(), [], corners.tolist())
    layer = mesh.uv_layers.new(name='UVMap')
    layer.data.foreach_set('uv', uv.ravel())
    mesh.polygons.foreach_set('use_smooth', [True] * len(corners))
    mesh.materials.append(look)
    obj = bpy.data.objects.new(name + slot, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    moved = {}
    if shapes:
        for key, targets in SHAPES.items():
            strength = 1 - portraits[name][0] if key == 'blink' else 1
            moved[key] = shape_of(source.points + source.move(*targets) * strength)
            if face_offset is not None:
                moved[key] += face_offset
    moved = {k: m for k, m in moved.items() if np.abs(m - points).max() > .0001}
    if moved:
        obj.shape_key_add(name='Basis')
    for key, shape in moved.items():
        block = obj.shape_key_add(name=key)
        block.data.foreach_set('co', shape.astype(np.float32).ravel())
        block.value = 0
    for column, joint in enumerate(NAMES):
        group = obj.vertex_groups.new(name=root.name + '_' + joint)
        for vertex in np.flatnonzero(weights[:, column] > .004):
            group.add([int(vertex)], float(weights[vertex, column]), 'REPLACE')
    obj.modifiers.new('Rig', 'ARMATURE').object = root


def loose_tails(source):
    """Vertices of long hair pieces, which sit apart in the lower right of the head texture."""
    owner = list(range(len(source.points)))

    def find(i):
        while owner[i] != i:
            owner[i] = owner[owner[i]]
            i = owner[i]
        return i

    places = {}
    faces = [(f, t) for kind, f, t in source.faces if kind == 'head']
    for f, _ in faces:
        for i in f[1:]:
            owner[find(i)] = find(f[0])
    for f, t in faces:
        places.setdefault(find(f[0]), []).append(source.uv[t].mean(axis=0))
    tails = {piece for piece, at in places.items() if np.mean(at, axis=0)[0] > .5 and np.mean(at, axis=0)[1] < .4}
    return {i for i in range(len(owner)) if find(i) in tails}


def slot_of(source, kind, t, who):
    u, v = source.uv[t].mean(axis=0)
    y = 1 - v
    if kind == 'head':
        if .2 < u < .36 and y > .83:
            return 'Eyes'
        return 'Mouth' if u < .22 and y > .58 else 'Head'
    if kind == 'opacity':
        return 'Hair'
    for slot in ('top', 'bottom'):
        if any(a <= u < c and b <= y < d for a, b, c, d in who[slot]):
            return slot.capitalize()
    return 'Limbs'


output = 'people-phone.glb' if PHONE else 'people.glb'
if '--mum' in args:
    output = 'mum.glb'
    PEOPLE = {'mum': dict(head='Female_Adult_03', body='Female_Adult_03', height=1.58,
                          top=[(.3, 0, .7, .27), (.3, .52, .7, 1)],
                          bottom=[(0, .56, .3, 1), (.7, .56, 1, 1)])}

if '--crowd' in args:
    # Spare people for streets and stairs. They share the keeper's and barber's body textures.
    output = 'crowd.glb'
    PEOPLE = {
        'porter': dict(head='Male_Adult_10', body='Male_Adult_08', height=1.68,
                       top=SHIRT + [(0, .44, .3, .727), (.7, .44, 1, .727)], bottom=LEGS),
        'clerk': dict(head='Male_Adult_02', body='Business_Male_06', height=1.74, face='Male_Adult_09', child=False, blend=.7, dye=.3,
                      top=SHIRT + [(0, .44, .3, .835), (.7, .44, 1, .835)], bottom=LEGS),
        'elder': dict(head='Male_Adult_03', body='Male_Adult_08', height=1.6, face='Male_Adult_09', child=False, blend=.7, dye=.7, aged=('Business_Male_07', 'Male_Adult_10'),
                      top=SHIRT + [(0, .44, .3, .727), (.7, .44, 1, .727)], bottom=LEGS),
    }

if '--clinic' in args:
    # The patients and nurse of the 7/F doctors' rooms. Male_Child_01 is from the same Rocketbox release.
    output = 'clinic.glb'
    PEOPLE = {
        # An adult of about twenty-two, in a high-necked sleeved top that reads as a clinic gown.
        'patient': dict(head='Female_Adult_11', body='Female_Adult_01', height=1.58,
                        top=[(.2, 0, .8, .57), (.31, .57, .69, 1)], bottom=[(0, .57, .31, 1), (.69, .57, 1, 1)]),
        'nurse': dict(head='Female_Adult_03', body='Medical_Female_01', height=1.6,
                      top=[(.25, 0, .75, .95)], bottom=[(0, .65, .31, 1), (.69, .65, 1, 1)]),
        # The doctor: an older man in a white coat over dark trousers.
        'surgeon': dict(head='Male_Adult_09', body='Medical_Male_01', height=1.63, aged=('Business_Male_07', 'Male_Adult_10'),
                        top=[(.28, 0, .72, .9), (0, .43, .28, .83), (.72, .43, 1, .83)], bottom=[(0, 0, .28, .43), (.72, 0, 1, .43)]),
        # About six years old. The game also gives the head a child's larger share of the height.
        'boy': dict(head='Male_Child_01', body='Male_Child_01', height=1.15, face='Male_Adult_09', blend=.45,
                    top=[(.33, 0, .67, .82), (0, .43, .31, .82), (.69, .43, 1, .82)],
                    bottom=[(0, 0, .31, .42), (.69, 0, 1, .42)]),
    }
    # Posed and silent: keep only the expressions their rooms use.
    SHAPES = {key: SHAPES[key] for key in ('blink', 'worry', 'knit', 'frown', 'brows', 'aa')}


def socked(pixels):
    """White socks where the patient's model wears shoes."""
    h, w = pixels.shape[:2]
    out = pixels.copy()
    # Rows count up from the bottom of the image, so the top quarter of the picture is the last rows.
    for left, right in ((.17, .31), (.69, .83)):
        area = out[int(h * .76):, int(w * left):int(w * right), :3]
        dark = area.mean(axis=2) < .3
        area[dark] = np.clip(.72 + area[dark] * .6, 0, 1)
    return out


def unprinted(pixels):
    """Take plain cotton from the back panel, clear of the collar."""
    h, w = pixels.shape[:2]
    out = pixels.copy()
    # Rows count up from the bottom. The collar sits between the panels.
    low, high, left, right = int(h * .29), int(h * .47), int(w * .42), int(w * .58)
    back = int(h * .62)
    out[low:high, left:right] = pixels[back:back + high - low, left:right]
    return out


# Resting eyelid closure, lip alignment in guide heights and strand length in metres.
portraits = {
    'keeper': (.20, .008, .012), 'barber': (.115, .003, .017),
    'customer': (.105, .004, .013), 'mei': (-.055, 0, .010),
    'mum': (.105, .002, .018), 'porter': (.115, .003, .016),
    'clerk': (.13, .002, .019), 'elder': (.18, .004, .011),
    'surgeon': (.14, .004, .011), 'patient': (.105, .003, .015), 'nurse': (.12, .002, .016), 'boy': (.07, 0, .008),
}
roots = []
for name, who in PEOPLE.items():
    lid, lip, hair_length = portraits[name]
    head, body = avatar(who['head']), avatar(who['body'] or who['head'])
    picture = head.image('head')
    if 'face' in who:
        donor = avatar(who['face'])
        borrow_features(head, donor, who.get('blend', .85))
        if who.get('child', True):
            younger(head)
            picture = dark_haired(picture, donor.image('head'))
    if 'aged' in who:
        picture = aged(picture, *(avatar(a).image('head') for a in who['aged']))
    # Faces retouched from a front view live beside this file. Make their guides with --guide folder.
    if '--guide' in args:
        guide(head, picture, Path(args[args.index('--guide') + 1]).resolve() / (name + '.png'))
        if '--guide-only' in args:
            continue
    painted = Path(__file__).parent / (name + '-face.webp')
    fitted = name == 'mei' and painted.with_name('mei-skin.webp').exists()
    if painted.exists() or Path(__file__).with_name(name + '-skin.webp').exists():
        # The atlas needs three pixels where the old skin had two to hold the painted pores.
        # The face fills about a third of the atlas, so desktop needs this to hold the painting.
        picture = enlarge(picture, 2048 if PHONE else 3072)
        # The wrapped skin fills the sides and back. The front painting goes over it.
        picture = wrapped(name, picture)
        if painted.exists() and not fitted:
            picture = project(head, picture, painted, name == 'mei', lip=lip, fade_neck=True)
    skin = cheek(picture)
    floor = body.points[:, 2].min()
    scale = who['height'] / (head.points[:, 2].max() - floor)
    centre = body.joint('hips')[1]

    def place(points):
        """Feet at the origin, facing -Z after export, in metres."""
        return np.stack([-points[:, 0], centre - points[:, 1], points[:, 2] - floor], axis=1) * scale

    rig = bpy.data.armatures.new(name)
    root = bpy.data.objects.new(name, rig)
    bpy.context.collection.objects.link(root)
    roots.append(root)
    bpy.context.view_layer.objects.active = root
    bpy.ops.object.mode_set(mode='EDIT')
    for joint, at in [(j, body.joint(j)) for j in NAMES] + [('chin', head.bones['MBottomLip'])]:
        bone = rig.edit_bones.new(name + '_' + joint)
        bone.head = place(at[None])[0]
        bone.tail = bone.head + type(bone.head)((0, 0, .04))
        above = 'head' if joint == 'chin' else JOINTS[joint][1]
        if above:
            bone.parent = rig.edit_bones[name + '_' + above]
    bpy.ops.object.mode_set(mode='OBJECT')

    # Uncle Keung has short hair, so drop the long tail.
    parts, tails = {}, loose_tails(head) if name in ('keeper', 'mei') else set()
    collar = head.joint('neck')[2] - .01
    for kind, f, t in head.faces:
        if kind == 'body':
            continue
        slot = slot_of(head, kind, t, who)
        # Part of Mei's nape shares the mouth's UV range but sits behind the neck joint.
        if name == 'mei' and slot == 'Mouth' and place(head.points[list(f)])[:, 1].mean() < -.04:
            slot = 'Head'
        if kind == 'head' and f[0] in tails:
            continue
        # The doctor's long tail is one piece with his head, so it goes by its own corner of the texture.
        if name == 'surgeon' and kind == 'head' and head.uv[t].mean(axis=0)[0] > .55 and head.uv[t].mean(axis=0)[1] < .32:
            continue
        # Short cuts use the painted scalp and grown strands alone.
        if slot == 'Hair' and name in ('keeper', 'clerk', 'barber', 'porter', 'elder', 'customer', 'surgeon'):
            continue
        if not who['body'] and head.points[f][:, 2].min() < collar:
            continue
        parts.setdefault(slot, []).append((kind, f, t))
    relief = (avatar(who['aged'][0]) if 'aged' in who else head).image('head', 'normal')
    if not fitted:
        picture = painted_eye(picture, 'mei-eye' if name == 'mei' else 'eye')
    # Subtract the resting closure from the blink target to avoid overclosing.
    head.points += lid * head.move(*SHAPES['blink'])
    if name == 'mei':
        relief = flat_forehead(relief)
        reshape(head)
    if name == 'mei' and not fitted:
        gx, gy = grid(picture)
        pale = (gy < .215) & (np.abs(gx - .5) < .2) & (picture[:, :, 1] > picture[:, :, 2] * 1.12) & (picture[:, :, 0] > .45)
        keep = soft(gy + .5 * (gx - .5) ** 2, .13, .17)
        top = (gy < .175) & (np.abs(gx - .5) < .2)
        skin_tone = cheek(picture)
        picture[top, :3] = picture[top, :3] * keep[top][:, None] + np.array([.07, .055, .05]) * (1 - keep[top])[:, None]
        # orange cast round the eyes back to the cheek's own colour, keeping light and shade
        around = sum(1 - soft(np.hypot((gx - at) / .075, (gy - .278) / .05), .5, 1.1) for at in (.43, .57))
        inner = sum(1 - soft(np.hypot((gx - at) / .036, (gy - .287) / .016), .8, 1.1) for at in (.43, .57))
        weight = np.clip(around - inner, 0, 1)[:, :, None] * .75
        rgb = picture[:, :, :3]
        lum = rgb.mean(axis=2, keepdims=True)
        picture[:, :, :3] = rgb * (1 - weight) + np.clip(lum * skin_tone / skin_tone.mean() * 1.03, 0, 1) * weight
        # thin mesh lines left on the temples
        high = picture[:, :, :3].copy()
        for axis in (0, 1):
            high = np.maximum.reduce([np.roll(high, s, axis) for s in range(-4, 5)])
        low = high
        for axis in (0, 1):
            low = np.minimum.reduce([np.roll(low, s, axis) for s in range(-4, 5)])
        side = (soft(np.abs(gx - .5), .092, .11) * (1 - soft(np.abs(gx - .5), .19, .22)) * soft(gy, .2, .23) * (1 - soft(gy, .38, .42)))[:, :, None]
        picture[:, :, :3] = picture[:, :, :3] * (1 - side) + low * side
    # Keep painted pigment out of the tangent normals. The shader adds pores and folds.
    bumps = to_image(name + 'headbumps', relief, 1024 if PHONE else 2048, True)
    face = to_image(name + 'head', picture, picture.shape[0])
    looks = {'Head': material('Head', face, bumps, False, .52), 'Eyes': material('Eyes', face), 'Mouth': material('Mouth', face)}
    if 'Hair' in parts:
        strands = head.image('opacity')
        if 'aged' in who:
            strands[:, :, :3] = strands[:, :, :3] * .6 + .22
        if 'dye' in who:
            strands[:, :, :3] *= who['dye']
        looks['Hair'] = material('Hair', to_image(name + 'hair', strands, 1024), None, True, .6)
    for slot, faces in parts.items():
        build(name, slot, looks[slot], head, faces, place, root, slot != 'Hair')
    if name == 'mei':
        over = [(k, f, t) for k, f, t in parts['Head'] if abs(head.uv[t][:, 0].mean() - .5) < .19 and .74 < head.uv[t][:, 1].mean() < .95]
        skull = head.joint('head') + np.array([0, .01, .06])
        saved = head.points.copy()
        away = head.points - skull
        # Hair stands off the brow more than the crown.
        fall = np.clip((head.joint('head')[2] + .17 - head.points[:, 2]) / .07, 0, 1)
        head.points += away / np.linalg.norm(away, axis=1)[:, None] * (.004 + .005 * fall)[:, None]
        hair = material('Hair', to_image('meifringe', fringe(), 1024), None, True, .6)
        build(name, 'Fringe', hair, head, over, place, root, False)
        head.points = saved
        long_hair(head, body, place, root)
    print('STRANDS', name, grow(name, head, picture, place, root, 500 if name == 'mei' else 1650 if PHONE or '--clinic' in args else 3800, hair_length))
    if who['body']:
        cloth = to_image(name + 'body', dyeable({'boy': unprinted, 'patient': socked}.get(name, lambda p: p)(body.image('body')), [who['top'], who['bottom']], skin), 1024)
        folds = to_image(name + 'folds', body.image('body', 'normal'), 1024, True)
        worn = {}
        for kind, f, t in body.faces:
            if kind == 'body':
                worn.setdefault(slot_of(body, kind, t, who), []).append((kind, f, t))
        for slot, faces in worn.items():
            build(name, slot, material(slot, cloth, folds, False, .85), body, faces, place, root, False)
    print('PERSON', name, 'scale', round(scale, 3), {k: len(v) for k, v in parts.items()},
          {j: place(body.joint(j)[None])[0].round(3).tolist() for j in ('hips', 'torso', 'head', 'armL', 'handL', 'kneeL', 'ankleL')},
          'chin', place(head.bones['MBottomLip'][None])[0].round(3))

if '--guide-only' in args and '--guide' in args:
    sys.exit(0)

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_name(output)), export_format='GLB', export_yup=True,
                          export_morph=True, export_morph_normal=False, export_skins=True, export_animations=False,
                          export_image_format='WEBP', export_image_quality=86 if PHONE else 88)

if len(args) > 1 and not args[1].startswith('--') and not PHONE:
    scene = bpy.context.scene
    for i, root in enumerate(roots):
        root.location.x = (1.5 - i) * .62
        root.location.z = -root.data.bones[root.name + '_chin'].head_local.z
    for at, power, size in [((1.6, 3, 1.2), 110, 1.2), ((-2.4, 2, .2), 40, 2)]:
        bpy.ops.object.light_add(type='AREA', location=at)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = power, size
        lamp.rotation_euler = (-lamp.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.camera_add(location=(0, 4, .02), rotation=(math.pi / 2, 0, math.pi))
    bpy.context.object.data.lens = 60
    scene.camera = bpy.context.object
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.2, .21, .23, 1)
    scene.render.engine, scene.cycles.samples = 'CYCLES', 48
    scene.render.resolution_x, scene.render.resolution_y = 1800, 640
    scene.render.filepath = str(Path(args[1]).resolve())
    bpy.ops.render.render(write_still=True)
