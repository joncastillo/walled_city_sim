"""Build talking heads from MakeHuman CC0 data.
Run: blender -b -P people.py -- <makehuman folder> [preview.png]
The folder holds src/ (MakeHuman repository) and pack/ (system assets). See README.md."""
import math
import sys
from pathlib import Path

import bpy
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:]
home = Path(args[0]).resolve()
data, pack = home / 'src/makehuman/data', home / 'pack'
targets = data / 'targets'

UNITS = 'expression/units/asian/'

# name: sex, {age: weight}, extra shape targets, skin, hair, brows, chin to crown in metres, hair color
PEOPLE = {
    'keeper': ('male', dict(young=.45, old=.55), {'head/head-fat-incr': .35, 'head/head-round': .3,
                UNITS + 'eyebrows-left-inner-up': .6, UNITS + 'eyebrows-right-inner-up': .6, UNITS + 'mouth-corner-puller': .15},
               'middleage_asian_male', 'short04', 'eyebrow008', .213, (.2, .19, .18)),
    'barber': ('male', dict(young=.88, old=.12), {'head/head-oval': .35},
               'young_asian_male', 'short02', 'eyebrow001', .213, (.085, .075, .07)),
    'customer': ('female', dict(young=.62, old=.38), {'head/head-round': .35},
                 'middleage_asian_female', 'ponytail01', 'eyebrow009', .206, (.1, .085, .078)),
    'mei': ('female', dict(child=1), {'head/head-round': .25, 'head/head-age-decr': .35,
             UNITS + 'eyebrows-left-inner-up': .9, UNITS + 'eyebrows-right-inner-up': .9, UNITS + 'mouth-corner-puller': .16},
            'young_asian_female', 'ponytail01', 'eyebrow010', .192, (.075, .064, .06)),
}
TALK = {
    'open': {'mouth-open': .62},
    'wide': {'mouth-part-later': .24, 'mouth-retraction': .4, 'mouth-open': .12},
    'round': {'mouth-pursing': .45, 'mouth-protusion': .35, 'mouth-open': .14},
    'smile': {'mouth-corner-puller': .5, 'eye-left-slit': .25, 'eye-right-slit': .25},
    'blink': {'eye-left-closure': 1, 'eye-right-closure': 1},
    'brows': {'eyebrows-left-up': .7, 'eyebrows-right-up': .7},
}


def read_obj(path):
    points, uvs, faces, group = [], [], [], ''
    for line in path.read_text(errors='ignore').splitlines():
        part = line.split()
        if not part:
            continue
        if part[0] == 'v':
            points.append([float(x) for x in part[1:4]])
        elif part[0] == 'vt':
            uvs.append([float(x) for x in part[1:3]])
        elif part[0] == 'g':
            group = part[1] if len(part) > 1 else ''
        elif part[0] == 'f':
            corners = [c.split('/') for c in part[1:]]
            faces.append((group, [int(c[0]) - 1 for c in corners], [int(c[1]) - 1 for c in corners]))
    return np.array(points), np.array(uvs), faces


def shape(name):
    move = np.zeros_like(base)
    for line in (targets / (name + '.target')).read_text().splitlines():
        part = line.split()
        if len(part) == 4 and not line.startswith('#'):
            move[int(part[0])] = [float(x) for x in part[1:]]
    return move


class Fitted:
    """A proxy mesh that follows the base body."""
    def __init__(self, folder):
        source = next(Path(folder).glob('*.mhclo'))
        self.scale, self.rows, self.obj, reading = {}, [], None, False
        for line in source.read_text(errors='ignore').splitlines():
            part = line.split()
            if not part or part[0].startswith('#'):
                continue
            if part[0] == 'obj_file':
                self.obj = read_obj(source.parent / part[1])
            elif part[0] in ('x_scale', 'y_scale', 'z_scale'):
                self.scale['xyz'.index(part[0][0])] = (int(part[1]), int(part[2]), float(part[3]))
            elif part[0] == 'verts':
                reading = True
            elif reading:
                try:
                    values = [float(x) for x in part]
                except ValueError:
                    # Properties may follow the marker. Weights come after all the rows.
                    reading = not self.rows
                    continue
                if len(values) == 1:
                    self.rows.append((int(values[0]),) * 3 + (1, 0, 0, 0, 0, 0))
                elif len(values) >= 6:
                    self.rows.append(tuple(values[:9]) + (0,) * (9 - len(values[:9])))
        rows = np.array(self.rows)[:len(self.obj[0])]
        self.index, self.weight, self.offset = rows[:, :3].astype(int), rows[:, 3:6], rows[:, 6:9]

    def fit(self, body):
        size = np.ones(3)
        for axis, (a, b, unit) in self.scale.items():
            size[axis] = abs(body[a, axis] - body[b, axis]) / unit
        return (body[self.index] * self.weight[:, :, None]).sum(axis=1) + self.offset * size


def texture(path, size, crop=None, tint=None):
    image = bpy.data.images.load(str(path))
    w, h = image.size
    pixels = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(h, w, 4)
    if crop:
        u0, v0, u1, v1 = crop
        pixels = pixels[int(v0 * h):int(v1 * h), int(u0 * w):int(u1 * w)]
    if tint == 'calm':
        # Keep irises dark brown under warm lamps.
        grey = (pixels[:, :, :3] @ np.array([.3, .59, .11], dtype=np.float32))[:, :, None]
        pixels = np.dstack([(pixels[:, :, :3] * .3 + grey * .7) * np.clip(.62 + grey * .8, .62, 1), pixels[:, :, 3:]])
    elif tint:
        grey = pixels[:, :, :3] @ np.array([.3, .59, .11], dtype=np.float32)
        solid = grey[pixels[:, :, 3] > .5]
        grey = np.clip(.5 + (grey - solid.mean()) * .13 / max(.02, solid.std()), .12, 1)
        pixels = np.dstack([grey[:, :, None] * 2 * np.array(tint, dtype=np.float32), pixels[:, :, 3:]])
    name = path.stem + str(size) + str(tint)
    out = bpy.data.images.new(name, pixels.shape[1], pixels.shape[0], alpha=True)
    out.pixels.foreach_set(pixels.ravel().copy())
    out.scale(size, size)
    out.pack()
    return out


materials = {}


def material(slot, image, alpha=False, rough=.5):
    key = slot + image.name
    if key in materials:
        return materials[key]
    made = materials[key] = bpy.data.materials.new(slot)
    made.use_nodes = True
    tree = made.node_tree
    shader = tree.nodes['Principled BSDF']
    node = tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    tree.links.new(node.outputs['Color'], shader.inputs['Base Color'])
    if alpha:
        tree.links.new(node.outputs['Alpha'], shader.inputs['Alpha'])
    shader.inputs['Roughness'].default_value = rough
    return made


def build(name, slot, points, uvs, faces, look, morphs, parent, crop=None):
    used = sorted({i for _, f, _ in faces for i in f})
    place = {v: i for i, v in enumerate(used)}
    mesh = bpy.data.meshes.new(name + slot)
    mesh.from_pydata([tuple(points[i]) for i in used], [], [[place[i] for i in f] for _, f, _ in faces])
    layer = mesh.uv_layers.new(name='UVMap')
    for polygon, (_, _, t) in zip(mesh.polygons, faces):
        polygon.use_smooth = True
        for loop, k in zip(polygon.loop_indices, t):
            u, v = uvs[k]
            if crop:
                u, v = (u - crop[0]) / (crop[2] - crop[0]), (v - crop[1]) / (crop[3] - crop[1])
            layer.data[loop].uv = (u, v)
    mesh.materials.append(look)
    obj = bpy.data.objects.new(name + slot, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.shape_key_add(name='Basis')
    for key, moved in morphs.items():
        if np.abs(moved[used] - points[used]).max() < .00008:
            continue
        block = obj.shape_key_add(name=key)
        block.data.foreach_set('co', moved[used].astype(np.float32).ravel())
        block.value = 0
    if len(obj.data.shape_keys.key_blocks) == 1:
        obj.shape_key_clear()
    return obj


bpy.ops.wm.read_factory_settings(use_empty=True)
base, base_uv, base_faces = read_obj(data / '3dobjs/base.obj')
groups = {}
for g, f, _ in base_faces:
    groups.setdefault(g, set()).update(f)
body_faces = [f for f in base_faces if f[0] == 'body']
talk = {key: sum(shape(UNITS + t) * w for t, w in parts.items()) for key, parts in TALK.items()}
eyes, teeth, tongue = Fitted(data / 'eyes/low-poly'), Fitted(pack / 'teeth/teeth_base'), Fitted(pack / 'tongue/tongue01')
lashes = Fitted(pack / 'eyelashes/eyelashes01')

roots = []
for name, (sex, ages, extra, skin, hair, brow, height, shade) in PEOPLE.items():
    body = base.copy()
    for age, weight in ages.items():
        body += weight * shape(f'macrodetails/asian-{sex}-{age}')
        body += weight * shape(f'macrodetails/universal-{sex}-{age}-averagemuscle-averageweight')
    for key, weight in extra.items():
        body += weight * shape(key)
    neck = body[sorted(groups['joint-neck'])].mean(axis=0)
    floor = neck[1] - .2
    faces = [f for f in body_faces if min(body[i][1] for i in f[1]) > floor
             and (min(body[i][1] for i in f[1]) > neck[1] + .35 or max(abs(body[i][0]) for i in f[1]) < .56)]
    used = np.array(sorted({i for _, f, _ in faces for i in f}))
    head = body[used]
    crown = head[:, 1].max()
    front = head[(np.abs(head[:, 0]) < .12) & (head[:, 1] > neck[1])]
    # The chin is the furthest forward point in the lowest third of the face.
    low = front[front[:, 1] < neck[1] + (crown - neck[1]) * .42]
    chin = low[low[:, 2].argmax()][1] - .1
    scale = height / (crown - chin)
    middle = (head[head[:, 1] > chin][:, 2].max() + head[head[:, 1] > chin][:, 2].min()) / 2

    def place(points):
        """Chin at the origin, facing -Z after export, in metres."""
        return np.stack([-points[:, 0], points[:, 2] - middle, points[:, 1] - chin], axis=1) * scale

    moves = {key: body + move for key, move in talk.items()}
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    roots.append(root)
    uv = np.array([base_uv[k] for _, _, t in faces for k in t])
    crop = (*np.maximum(0, uv.min(axis=0) - .004), *np.minimum(1, uv.max(axis=0) + .004))
    photo = next((pack / 'skins' / skin).glob('*diffuse*.png'))
    build(name, 'Skin', place(body), base_uv, faces, material('Skin', texture(photo, 1024, crop)),
          {k: place(v) for k, v in moves.items()}, root, crop)

    def wear(slot, fitted, image, alpha, rough, moving=True):
        _, uvs, parts = fitted.obj
        points = place(fitted.fit(body))
        if slot == 'Hair' and hair == 'ponytail01':
            # Keep the swept cap. The game adds moving pigtails or curlers.
            parts = [f for f in parts if max(points[i][1] for i in f[1]) > -.112 * height / .2
                     and max(points[i][2] for i in f[1]) > .012]
        build(name, slot, points, uvs, parts, material(slot, image, alpha, rough),
              {k: place(fitted.fit(v)) for k, v in moves.items()} if moving else {}, root)

    def image(folder, size, tint=None):
        files = (p for p in Path(folder).glob('*.png') if 'normal' not in p.name and '_ao' not in p.name)
        return texture(next(files), size, None, tint)

    wear('Eyes', eyes, texture(data / 'eyes/materials/brown_eye.png', 256, None, 'calm'), False, .1)
    wear('Teeth', teeth, image(pack / 'teeth/teeth_base', 256), False, .3)
    wear('Tongue', tongue, image(pack / 'tongue/tongue01', 128), False, .4)
    wear('Lashes', lashes, image(pack / 'eyelashes/eyelashes01', 256), True, .8)
    wear('Brows', Fitted(pack / 'eyebrows' / brow), image(pack / 'eyebrows' / brow, 256), True, .8)
    wear('Hair', Fitted(pack / 'hair' / hair), image(pack / 'hair' / hair, 1024, shade), True, .55, False)
    if hair == 'ponytail01':
        # A dark scalp closes the gaps left by the trimmed ponytail.
        points = place(body)
        top = points[used][:, 2].max()

        def scalp(i):
            x, y, z = points[i]
            return .035 < z < .84 * top and abs(x) < .4 * top and y < (.03 if z > .6 * top else .02 - (.6 * top - z) * .55)

        patch = [f for f in faces if all(scalp(i) for i in f[1])]
        center = np.array([0, 0, top * .55])
        away = points - center
        points = points + away / np.linalg.norm(away, axis=1)[:, None] * .0035
        dark = bpy.data.images.new('Scalp' + name, 4, 4)
        dark.generated_color = (*[c ** (1 / 2.2) * .5 for c in shade], 1)
        dark.pack()
        build(name, 'Scalp', points, base_uv, patch, material('Scalp', dark, False, .7), {}, root)
    print('PERSON', name, len(used), 'neck to chin', round((chin - neck[1]) * scale, 3), 'scale', round(scale, 4))

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True,
                          export_morph=True, export_morph_normal=False, export_image_format='WEBP', export_image_quality=86)

if len(args) > 1:
    scene = bpy.context.scene
    for i, root in enumerate(roots):
        root.location.x = (i - 1.5) * .34
        root.rotation_euler.z = (-.45, .4, -.3, .35)[i]
        for child in root.children:
            if child.data.shape_keys:
                for key, value in [('open', (.8, 0, 0, .45)[i]), ('round', (0, .9, 0, 0)[i]), ('smile', (0, 0, .9, .6)[i])]:
                    if key in child.data.shape_keys.key_blocks:
                        child.data.shape_keys.key_blocks[key].value = value
    for at, power, size in [((.9, 1.3, 1), 24, .7), ((-1.2, .8, .5), 7, 1)]:
        bpy.ops.object.light_add(type='AREA', location=at)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = power, size
        lamp.rotation_euler = (-lamp.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.camera_add(location=(0, 1.9, .09), rotation=(math.pi / 2, 0, math.pi))
    bpy.context.object.data.lens = 48
    scene.camera = bpy.context.object
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.2, .21, .23, 1)
    scene.render.engine, scene.cycles.samples = 'CYCLES', 64
    scene.render.resolution_x, scene.render.resolution_y = 1800, 640
    scene.render.filepath = str(Path(args[1]).resolve())
    bpy.ops.render.render(write_still=True)
