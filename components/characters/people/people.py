"""Build rigged, talking people from MakeHuman CC0 data.
Run: blender -b -P people.py -- <makehuman folder> [preview.png]
The folder holds src/ (MakeHuman repository) and pack/ (system assets). See README.md."""
import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from makehuman import JOINTS, NAMES, Fitted, Human, grey, level, pixels_of, to_image

args = sys.argv[sys.argv.index('--') + 1:]
home = Path(args[0]).resolve()
pack = home / 'pack'
UNITS = 'expression/units/asian/'
SOFT = {UNITS + 'eyebrows-left-inner-up': .6, UNITS + 'eyebrows-right-inner-up': .6, UNITS + 'mouth-corner-puller': .15}

# Height is in metres with shoes.
PEOPLE = {
    'keeper': dict(sex='male', ages=dict(young=.45, old=.55), height=1.66, skin='middleage_asian_male',
                   hair='short04', brows='eyebrow008', shade=(.2, .19, .18), suit='male_casualsuit03', shoes='shoes01',
                   shape={'head/head-fat-incr': .35, 'head/head-round': .3, **SOFT}),
    'barber': dict(sex='male', ages=dict(young=.88, old=.12), height=1.71, skin='young_asian_male',
                   hair='short02', brows='eyebrow001', shade=(.085, .075, .07), suit='male_casualsuit03', shoes='shoes03',
                   shape={'head/head-oval': .35}),
    'customer': dict(sex='female', ages=dict(young=.62, old=.38), height=1.57, skin='middleage_asian_female',
                     hair='ponytail01', brows='eyebrow009', shade=(.1, .085, .078), suit=None, shoes=None,
                     shape={'head/head-round': .35}),
    'mei': dict(sex='female', ages=dict(child=1), height=1.31, skin='young_asian_female',
                hair='ponytail01', brows='eyebrow010', shade=(.075, .064, .06), suit='male_casualsuit04', shoes='shoes04',
                shape={'head/head-round': .25, 'head/head-age-decr': .35, **SOFT}),
}
TALK = {
    'open': {'mouth-open': .62},
    'wide': {'mouth-part-later': .1, 'mouth-retraction': .4, 'mouth-open': .12},
    'round': {'mouth-pursing': .45, 'mouth-protusion': .35, 'mouth-open': .14},
    'smile': {'mouth-corner-puller': .5, 'eye-left-slit': .25, 'eye-right-slit': .25},
    'blink': {'eye-left-closure': 1, 'eye-right-closure': 1},
    'brows': {'eyebrows-left-up': .7, 'eyebrows-right-up': .7},
}
bpy.ops.wm.read_factory_settings(use_empty=True)
human = Human(home / 'src/makehuman/data')
talk = {key: sum(human.shape(UNITS + t) * w for t, w in parts.items()) for key, parts in TALK.items()}
body_faces = [f for f in human.faces if f[0] == 'body']
materials = {}


def material(slot, image, alpha=False, rough=.5, normal=None):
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
    if normal:
        bumps, turn = tree.nodes.new('ShaderNodeTexImage'), tree.nodes.new('ShaderNodeNormalMap')
        bumps.image = normal
        tree.links.new(bumps.outputs['Color'], turn.inputs['Color'])
        tree.links.new(turn.outputs['Normal'], shader.inputs['Normal'])
    shader.inputs['Roughness'].default_value = rough
    return made


def build(name, points, uvs, faces, looks, morphs, parent, weights=None):
    """Faces are (slot, corners, texture corners). Looks map slots to (material, crop)."""
    used = sorted({i for _, f, _ in faces for i in f})
    place_of = {v: i for i, v in enumerate(used)}
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(points[i]) for i in used], [], [[place_of[i] for i in f] for _, f, _ in faces])
    layer, slots = mesh.uv_layers.new(name='UVMap'), list(looks)
    for polygon, (slot, _, t) in zip(mesh.polygons, faces):
        polygon.use_smooth, polygon.material_index = True, slots.index(slot)
        crop = looks[slot][1]
        for loop, k in zip(polygon.loop_indices, t):
            u, v = uvs[k]
            layer.data[loop].uv = ((u - crop[0]) / (crop[2] - crop[0]), (v - crop[1]) / (crop[3] - crop[1]))
    for look, _ in looks.values():
        mesh.materials.append(look)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    moved = {k: m for k, m in morphs.items() if np.abs(m[used] - points[used]).max() > .00008}
    if moved:
        obj.shape_key_add(name='Basis')
    for key, shape in moved.items():
        block = obj.shape_key_add(name=key)
        block.data.foreach_set('co', shape[used].astype(np.float32).ravel())
        block.value = 0
    if weights is not None:
        for column, joint in enumerate(NAMES):
            group = obj.vertex_groups.new(name=parent.name + '_' + joint)
            for i, vertex in enumerate(used):
                if weights[vertex, column] > .004:
                    group.add([i], float(weights[vertex, column]), 'REPLACE')
        obj.modifiers.new('Rig', 'ARMATURE').object = parent
    return obj


FULL = (0, 0, 1, 1)


def bounds(faces, uvs):
    uv = np.array([uvs[k] for _, _, t in faces for k in t])
    return (*np.maximum(0, uv.min(axis=0) - .004), *np.minimum(1, uv.max(axis=0) + .004))


def picture(folder, size, tint=None):
    path = next(p for p in Path(folder).glob('*.png') if 'normal' not in p.name and '_ao' not in p.name)
    pixels = pixels_of(path)
    if tint is not None:
        tone = level(pixels, .13) * 2
        pixels = np.dstack([tone[:, :, None] * np.array(tint), pixels[:, :, 3]])
    return to_image(path.stem + str(size) + str(tint), pixels, size)


def cloth(folder):
    """Fold shading as light grey, so the game can dye each garment."""
    shade = pixels_of(next(folder.glob('*_ao.png')))
    tone = np.clip(grey(shade) ** 1.15, .12, 1)
    weave = level(pixels_of(next(folder.glob('*_diffuse.png'))), .06, .86)
    solid = np.ones_like(tone)
    top = to_image(folder.name + 'top', np.dstack([tone] * 3 + [solid]), 1024)
    if weave.shape != tone.shape:
        weave = np.ones_like(tone)
    bottom = to_image(folder.name + 'bottom', np.dstack([tone * weave] * 3 + [solid]), 1024)
    folds = to_image(folder.name + 'folds', pixels_of(next(folder.glob('*_normal.png'))), 512, True)
    return material('Top' + folder.name, top, False, .9, folds), material('Bottom' + folder.name, bottom, False, .92, folds)


def garments(suit, points, weights, bare):
    """Split a suit into top and bottom by connected piece. Cut cloth that covers bare joints."""
    owner = list(range(len(points)))

    def find(i):
        while owner[i] != i:
            owner[i] = owner[owner[i]]
            i = owner[i]
        return i

    for _, f, _ in suit.faces:
        for i in f[1:]:
            owner[find(i)] = find(f[0])
    pieces = {}
    for i in range(len(points)):
        pieces.setdefault(find(i), []).append(i)
    legs = [NAMES.index(n) for n in ('hipL', 'hipR', 'kneeL', 'kneeR')]
    lower = {root for root, part in pieces.items() if weights[part][:, legs].sum() > .3 * len(part)}
    out = []
    for _, f, t in suit.faces:
        if weights[f][:, bare].sum(axis=1).min() > .5:
            continue
        out.append(('Bottom' if find(f[0]) in lower else 'Top', f, t))
    return out


eyes, teeth = Fitted(human.data / 'eyes/low-poly'), Fitted(pack / 'teeth/teeth_base')
tongue, lashes = Fitted(pack / 'tongue/tongue01'), Fitted(pack / 'eyelashes/eyelashes01')
iris = pixels_of(human.data / 'eyes/materials/brown_eye.png')
tone = grey(iris)[:, :, None]
# Keep irises dark brown under warm lamps.
iris = to_image('iris', np.dstack([(iris[:, :, :3] * .3 + tone * .7) * np.clip(.62 + tone * .8, .62, 1), iris[:, :, 3]]), 256)
roots = []
for name, who in PEOPLE.items():
    body = human.base.copy()
    for age, weight in who['ages'].items():
        body += weight * human.shape(f"macrodetails/asian-{who['sex']}-{age}")
        body += weight * human.shape(f"macrodetails/universal-{who['sex']}-{age}-averagemuscle-averageweight")
    for key, weight in who['shape'].items():
        body += weight * human.shape(key)
    skin_points = body[sorted({i for _, f, _ in body_faces for i in f})]
    shoes = Fitted(pack / 'clothes' / who['shoes']) if who['shoes'] else None
    floor = shoes.fit(body)[:, 1].min() if shoes else skin_points[:, 1].min()
    scale = who['height'] / (skin_points[:, 1].max() - floor)
    middle = human.joint(body, 'hips')[2]

    def place(points):
        """Feet at the origin, facing -Z after export, in metres."""
        return np.stack([-points[:, 0], points[:, 2] - middle, points[:, 1] - floor], axis=1) * scale

    head_at, neck = human.joint(body, 'head'), human.joint(body, 'neck')
    front = skin_points[(np.abs(skin_points[:, 0]) < .12) & (skin_points[:, 1] > neck[1])]
    low = front[front[:, 1] < neck[1] + (skin_points[:, 1].max() - neck[1]) * .42]
    chin = low[low[:, 2].argmax()] - [0, .1, 0]

    rig = bpy.data.armatures.new(name)
    root = bpy.data.objects.new(name, rig)
    bpy.context.collection.objects.link(root)
    roots.append(root)
    bpy.context.view_layer.objects.active = root
    bpy.ops.object.mode_set(mode='EDIT')
    for joint, at in [(j, human.joint(body, j)) for j in NAMES] + [('chin', chin)]:
        bone = rig.edit_bones.new(name + '_' + joint)
        bone.head = place(at[None])[0]
        bone.tail = bone.head + type(bone.head)((0, 0, .04))
        above = 'head' if joint == 'chin' else JOINTS[joint][1]
        if above:
            bone.parent = rig.edit_bones[name + '_' + above]
    bpy.ops.object.mode_set(mode='OBJECT')

    suit = Fitted(pack / 'clothes' / who['suit']) if who['suit'] else None
    # The men roll their sleeves. Mei wears knee-length shorts.
    short = ('knee', 'ankle') if name == 'mei' else ('elbow', 'hand', 'grip', 'tips', 'ends', 'thumb')
    bare = [NAMES.index(n) for n in NAMES if n[:-1] in short]
    hidden = (suit.hidden if suit else set()) | (shoes.hidden if shoes else set())
    open_skin = human.weights[:, bare].sum(axis=1)
    collar = neck[1] + .1
    faces = []
    for _, f, t in body_faces:
        shod = shoes and all(i in shoes.hidden for i in f)
        if all(i in hidden for i in f) and (shod or open_skin[f].max() < .02):
            continue
        top = min(body[i][1] for i in f)
        if not suit and (top < neck[1] - .2 or (top < neck[1] + .35 and max(abs(body[i][0]) for i in f) > .56)):
            continue
        faces.append(('Skin' if top > collar else 'Limbs', f, t))
    moves = {key: body + move for key, move in talk.items()}
    photo = next((pack / 'skins' / who['skin']).glob('*diffuse*.png'))
    looks = {}
    for slot, size in (('Skin', 1024), ('Limbs', 512)):
        crop = bounds([f for f in faces if f[0] == slot], human.uv)
        looks[slot] = (material(slot, to_image(name + slot, pixels_of(photo, crop), size)), crop)
    build(name + 'Body', place(body), human.uv, faces, looks, {k: place(v) for k, v in moves.items()}, root, human.weights)

    def wear(slot, fitted, look, moving=True, skinned=False, faces=None):
        build(name + slot, place(fitted.fit(body)), fitted.uv, faces or [(slot, f, t) for _, f, t in fitted.faces],
              {slot: (look, FULL)} if not isinstance(look, dict) else look,
              {k: place(fitted.fit(v)) for k, v in moves.items()} if moving else {}, root,
              fitted.weights(human) if skinned else None)

    wear('Eyes', eyes, material('Eyes', iris, False, .1))
    wear('Teeth', teeth, material('Teeth', picture(pack / 'teeth/teeth_base', 256), False, .3))
    wear('Tongue', tongue, material('Tongue', picture(pack / 'tongue/tongue01', 128), False, .4))
    wear('Lashes', lashes, material('Lashes', picture(pack / 'eyelashes/eyelashes01', 256), True, .8))
    brows, hair = pack / 'eyebrows' / who['brows'], pack / 'hair' / who['hair']
    wear('Brows', Fitted(brows), material('Brows', picture(brows, 256), True, .8))
    cut = Fitted(hair)
    strands = [('Hair', f, t) for _, f, t in cut.faces]
    points, at = place(body), place(chin[None])[0]
    if who['hair'] == 'ponytail01':
        # Keep the swept cap. The game adds moving pigtails or curlers.
        hung = place(cut.fit(body)) - at
        back = (points[:, 1].min(), 0)
        skull = (place(skin_points) - at)[(place(skin_points) - at)[:, 2] > .05]
        middle_y, top = (skull[:, 1].max() + skull[:, 1].min()) / 2, skull[:, 2].max()
        hung[:, 1] -= middle_y
        strands = [s for s in strands if max(hung[i][1] for i in s[1]) > -.56 * top and max(hung[i][2] for i in s[1]) > .06 * top]
        # A dark scalp closes the gaps left by the trimmed ponytail.
        local = points - at - [0, middle_y, 0]

        def scalp(i):
            x, y, z = local[i] / top
            return .17 < z < .84 and abs(x) < .4 and y < (.15 if z > .6 else .1 - (.6 - z) * .55)

        patch = [('Scalp', f, t) for _, f, t in body_faces if all(scalp(i) for i in f)]
        away = local - [0, 0, top * .55]
        shell = points + away / np.linalg.norm(away, axis=1)[:, None] * .0035
        dark = np.ones((4, 4, 4), dtype=np.float32)
        dark[:, :, :3] = [c ** (1 / 2.2) * .5 for c in who['shade']]
        build(name + 'Scalp', shell, human.uv, patch, {'Scalp': (material('Scalp', to_image('scalp' + name, dark, 4), False, .7), FULL)},
              {}, root)
    wear('Hair', cut, material('Hair', picture(hair, 1024, who['shade']), True, .55), False, False, strands)
    if suit:
        top, bottom = cloth(pack / 'clothes' / who['suit'])
        parts = garments(suit, suit.points, suit.weights(human), bare)
        wear('Suit', suit, {'Top': (top, FULL), 'Bottom': (bottom, FULL)}, False, True, parts)
        wear('Shoes', shoes, material('Shoes', picture(pack / 'clothes' / who['shoes'], 512), False, .5), False, True)
    print('PERSON', name, len(faces), 'scale', round(scale, 4), {j: [round(float(v), 3) for v in place(human.joint(body, j)[None])[0]]
          for j in ('hips', 'torso', 'head', 'armL', 'elbowL', 'handL', 'hipL', 'kneeL', 'ankleL')}, 'chin', at.round(3))

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True,
                          export_morph=True, export_morph_normal=False, export_skins=True, export_animations=False,
                          export_image_format='WEBP', export_image_quality=84)

if len(args) > 1:
    scene = bpy.context.scene
    for i, root in enumerate(roots):
        root.location.x = (1.5 - i) * .95
        root.rotation_euler.z = (-.3, .3, -.2, .3)[i]
    for at, power, size in [((1.6, 3, 2.6), 170, 1.4), ((-2.4, 2, 1.4), 45, 2)]:
        bpy.ops.object.light_add(type='AREA', location=at)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = power, size
        aim = lamp.location.copy()
        aim.z -= .9
        lamp.rotation_euler = (-aim).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.camera_add(location=(0, 5.2, .95), rotation=(math.pi / 2, 0, math.pi))
    bpy.context.object.data.lens = 46
    scene.camera = bpy.context.object
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.2, .21, .23, 1)
    scene.render.engine, scene.cycles.samples = 'CYCLES', 64
    scene.render.resolution_x, scene.render.resolution_y = 1500, 860
    scene.render.filepath = str(Path(args[1]).resolve())
    bpy.ops.render.render(write_still=True)
