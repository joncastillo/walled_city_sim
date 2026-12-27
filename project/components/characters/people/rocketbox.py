"""Read Microsoft Rocketbox avatars inside Blender. Heads share one texture layout, as do bodies."""
import re
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, geometry
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

# Our joint, the Rocketbox bones that place it, and its parent.
JOINTS = {'hips': (['Pelvis'], None), 'torso': (['Spine'], 'hips'), 'neck': (['Neck'], 'torso'), 'head': (['Head'], 'neck')}
# Index, middle, ring and little finger are 1 to 4, as Rocketbox numbers them. Each has three joints: grip (knuckle),
# tips (middle joint) and ends (last joint). The thumb has thumb0 (at the wrist), thumb1 and thumb2.
FINGERS = (1, 2, 3, 4)
for side in 'LR':
    JOINTS.update({
        'arm' + side: ([side + ' UpperArm'], 'torso'), 'elbow' + side: ([side + ' Forearm'], 'arm' + side),
        'hand' + side: ([side + ' Hand'], 'elbow' + side),
        # The four fingers as one piece. These carry no skin now: the game turns every finger with them, so
        # close() and older poses work as before. They stay where they were, at the mean of the four fingers.
        'grip' + side: ([f'{side} Finger{i}' for i in FINGERS], 'hand' + side),
        'tips' + side: ([f'{side} Finger{i}1' for i in FINGERS], 'grip' + side),
        'ends' + side: ([f'{side} Finger{i}2' for i in FINGERS], 'tips' + side),
        'thumb' + side: ([side + ' Finger01'], 'hand' + side),
        'hip' + side: ([side + ' Thigh'], 'hips'), 'knee' + side: ([side + ' Calf'], 'hip' + side),
        'ankle' + side: ([side + ' Foot'], 'knee' + side)})
# Separate fingers come last, so the joints above keep their order.
for side in 'LR':
    for i in FINGERS:
        JOINTS.update({f'grip{i}{side}': ([f'{side} Finger{i}'], 'hand' + side),
                       f'tips{i}{side}': ([f'{side} Finger{i}1'], f'grip{i}{side}'),
                       f'ends{i}{side}': ([f'{side} Finger{i}2'], f'tips{i}{side}')})
    JOINTS.update({'thumb0' + side: ([side + ' Finger0'], 'hand' + side), 'thumb1' + side: ([side + ' Finger01'], 'thumb0' + side),
                   'thumb2' + side: ([side + ' Finger02'], 'thumb1' + side)})
NAMES = list(JOINTS)
# A bone's skin goes to these joints. \1 is the finger's number and the side is added after.
RULES = [('Pelvis', {'hips': 1}), ('Spine$', {'hips': .4, 'torso': .6}), ('Spine', {'torso': 1}), ('. Clavicle', {'torso': 1}),
         ('Neck', {'neck': 1}), ('. UpperArm', {'arm': 1}), ('. Forearm', {'elbow': 1}), ('. Hand', {'hand': 1}),
         ('. Finger0$', {'thumb0': 1}), ('. Finger01', {'thumb1': 1}), ('. Finger0', {'thumb2': 1}),
         (r'. Finger(\d)$', {r'grip\1': 1}), (r'. Finger(\d)1$', {r'tips\1': 1}), (r'. Finger(\d)', {r'ends\1': 1}),
         ('. Thigh', {'hip': 1}), ('. Calf', {'knee': 1}), ('. Foot|. Toe', {'ankle': 1}), ('', {'head': 1})]


def legacy(joint):
    """The joint that carried this joint's skin when the hand was one piece."""
    part, side = joint[:-1], joint[-1]
    if part == 'thumb0':
        return 'hand' + side
    if part in ('thumb1', 'thumb2'):
        return 'thumb' + side
    if part[:-1] in ('grip', 'tips', 'ends') and part[-1].isdigit():
        return ('grip' if part[:-1] == 'grip' else 'tips') + side
    return joint


class Avatar:
    """World positions in metres, facing -Y, with joint weights, shapes and faces by material."""
    def __init__(self, folder):
        self.folder = Path(folder)
        before = set(bpy.data.objects)
        bpy.ops.import_scene.fbx(filepath=str(next(self.folder.glob('*_facial.fbx'))))
        made = [o for o in bpy.data.objects if o not in before]
        bpy.context.view_layer.update()
        mesh_object = next(o for o in made if o.type == 'MESH')
        rig = next(o for o in made if o.type == 'ARMATURE')
        mesh, world = mesh_object.data, np.array(mesh_object.matrix_world)
        self.turn, shift = world[:3, :3], world[:3, 3]
        self.keys = {}
        for block in mesh.shape_keys.key_blocks:
            raw = np.empty(len(mesh.vertices) * 3)
            block.data.foreach_get('co', raw)
            self.keys[block.name] = raw.reshape(-1, 3) @ self.turn.T + shift
        self.points = self.keys['Basis'].copy()
        self.bones = {b.name.removeprefix('Bip01 '): np.array(rig.matrix_world @ b.head_local) for b in rig.data.bones}
        self.weights = np.zeros((len(self.points), len(NAMES)))
        columns = []
        for group in mesh_object.vertex_groups:
            bone = group.name.removeprefix('Bip01 ')
            found, share = next((found, goal) for found, goal in ((re.match(rule, bone), goal) for rule, goal in RULES) if found)
            share = {found.expand(j): part for j, part in share.items()}
            columns.append([(NAMES.index(j if j in NAMES else j + bone[0]), part) for j, part in share.items()])
        for vertex in mesh.vertices:
            for entry in vertex.groups:
                for column, part in columns[entry.group]:
                    self.weights[vertex.index, column] += entry.weight * part
        layer = mesh.uv_layers.active.data
        slots = [m.name for m in mesh.materials]
        self.uv = np.array([layer[i].uv for i in range(len(layer))])
        self.faces = []
        for p in mesh.polygons:
            kind = next(k for k in ('head', 'body', 'opacity') if k in slots[p.material_index])
            self.faces.append((kind, list(p.vertices), list(p.loop_indices)))
        for o in made:
            bpy.data.objects.remove(o)

    def joint(self, name):
        return np.mean([self.bones[b] for b in JOINTS[name][0]], axis=0)

    def move(self, *names):
        return sum(self.keys[n] - self.keys['Basis'] for n in names)

    def image(self, kind, part='color'):
        path = next(self.folder.glob(f'*_{kind}_{part}.tga'))
        image = bpy.data.images.load(str(path))
        w, h = image.size
        pixels = np.empty(w * h * 4, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        bpy.data.images.remove(image)
        return pixels.reshape(h, w, 4)


def younger(head):
    """Child proportions: large low eyes, round cheeks, small nose, mouth and chin, slim neck."""
    p, bones = head.points, head.bones
    eyes = [bones['REye'], bones['LEye']]
    lip, jaw, nose = bones['MBottomLip'], bones['Head'], bones['MNose']
    brow, face = (eyes[0] + eyes[1]) / 2, sorted({i for kind, f, _ in head.faces if kind == 'head' for i in f})
    unit = brow[2] - lip[2]
    q = p[face].copy()
    front = np.clip((jaw[1] + .01 - q[:, 1]) / .05, 0, 1)

    def bump(value, middle, width):
        return np.exp(-((value - middle) / width) ** 2)

    def ease(value, low, high):
        t = np.clip((value - low) / (high - low), 0, 1)
        return t * t * (3 - 2 * t)

    def resize(about, reach, amount):
        away = q - about
        near = np.exp(-(away ** 2 / (np.array(reach) * unit) ** 2).sum(axis=1))[:, None]
        q[:] += away * near * np.array(amount)

    # Round cheeks sit between nose and mouth, and the jaw narrows below them.
    cheeks = bump(q[:, 2], lip[2] + unit * .42, unit * .42) * front
    q[:, 0] *= 1 + .02 * cheeks
    q[:, 1] -= .05 * unit * cheeks * bump(np.abs(q[:, 0]), unit * .58, unit * .3)
    chin = (1 - ease(q[:, 2], lip[2] - unit * .75, lip[2] + unit * .6)) * np.clip(front * 2.2, 0, 1) * ease(q[:, 2], lip[2] - unit * 1.9, lip[2] - unit * .9)
    q[:, 0] *= 1 - .07 * chin
    below = np.clip(lip[2] - q[:, 2], 0, unit * .72)
    q[:, 2] += below * .2 * np.clip((q[:, 2] - (lip[2] - unit * 1.9)) / (unit * 1.1), 0, 1)
    resize(nose + np.array([0, 0, unit * .05]), (.34, .6, .34), (-.2, -.16, -.14))
    resize(lip + np.array([0, 0, unit * .06]), (.5, .6, .24), (-.14, 0, .1))
    for eye in eyes:
        resize(eye, (.36, .6, .3), (.2, 0, .34))
    # Draw in the temples so the face is an oval, widest at the cheeks.
    q[:, 0] *= 1 - .06 * bump(q[:, 2], brow[2] + unit * .1, unit * .7) * np.clip(front * 2.2, 0, 1)
    # Features sit a little lower, which leaves a higher, rounder brow.
    q[:, 2] -= unit * .07 * front * bump(q[:, 2], brow[2], unit * .6)
    neck = bump(q[:, 2], lip[2] - unit * 1.35, unit * .55) * (1 - front * ease(q[:, 2], lip[2] - unit, lip[2] - unit * .6))
    middle = (bones['Neck'] + jaw) / 2
    q[:, :2] -= (q[:, :2] - middle[:2]) * .13 * neck[:, None]
    grow = ease(q[:, 2], jaw[2] - .05, jaw[2] + .02)
    q += (q - jaw) * (.06 * grow)[:, None]
    p[face] = q


def borrow_features(to, source, amount):
    """Move one face towards another by matching points that share a place in the texture."""
    marks = ('REye', 'LEye', 'MBottomLip', 'MNose')
    a, b = (np.array([x.bones[m] for m in marks]) for x in (to, source))
    scale = np.linalg.norm(a[0] - a[1]) / np.linalg.norm(b[0] - b[1])
    fitted = (source.points - b.mean(axis=0)) * scale + a.mean(axis=0)
    corners, triangles = [], []
    for kind, f, t in source.faces:
        if kind == 'head':
            for i in range(1, len(f) - 1):
                triangles.append([len(corners) + k for k in range(3)])
                corners += [(t[k], f[k]) for k in (0, i, i + 1)]
    flat = [Vector((*source.uv[t], 0)) for t, _ in corners]
    tree = BVHTree.FromPolygons(flat, triangles)
    shifts = {}
    for kind, f, t in to.faces:
        if kind != 'head':
            continue
        for vertex, k in zip(f, t):
            u, v = to.uv[k]
            # The face sits in the upper middle of the texture. Fade before the hairline.
            away = np.hypot((u - .5) / .21, (v - .7) / .2)
            if away > 1 or v < .45:
                continue
            at, _, index, _ = tree.ray_cast(Vector((u, v, 1)), Vector((0, 0, -1)))
            if index is None:
                continue
            three = triangles[index]
            place = geometry.barycentric_transform(at, *[flat[i] for i in three], *[Vector(fitted[corners[i][1]]) for i in three])
            fade = min(1, (1 - away) / .45)
            shifts[vertex] = (np.array(place) - to.points[vertex]) * amount * fade * fade * (3 - 2 * fade)
    tree = KDTree(len(shifts))
    for vertex in shifts:
        tree.insert(to.points[vertex], vertex)
    tree.balance()
    # Eyes, teeth and lip linings follow the skin around them.
    moved = np.zeros_like(to.points)
    for vertex in {i for kind, f, _ in to.faces if kind == 'head' for i in f}:
        if vertex in shifts:
            moved[vertex] = shifts[vertex]
            continue
        near = tree.find_n(to.points[vertex], 8)
        if near[0][2] < .03:
            moved[vertex] = np.mean([shifts[i] for _, i, _ in near], axis=0) * (1 - near[0][2] / .03)
    to.points += moved
