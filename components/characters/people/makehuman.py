"""Read MakeHuman CC0 meshes, shape targets, proxies and weights inside Blender."""
import json
import re
from pathlib import Path

import bpy
import numpy as np
from mathutils.kdtree import KDTree

# Our joint, the MakeHuman bones that place it, and its parent.
JOINTS = {'hips': (['root'], None), 'torso': (['spine05'], 'hips'), 'neck': (['neck02'], 'torso'), 'head': (['head'], 'neck')}
for side in 'LR':
    JOINTS.update({
        'arm' + side: ([f'upperarm01.{side}'], 'torso'), 'elbow' + side: ([f'lowerarm01.{side}'], 'arm' + side),
        'hand' + side: ([f'wrist.{side}'], 'elbow' + side),
        'grip' + side: ([f'finger{i}-1.{side}' for i in (2, 3, 4, 5)], 'hand' + side),
        'tips' + side: ([f'finger{i}-2.{side}' for i in (2, 3, 4, 5)], 'grip' + side),
        'ends' + side: ([f'finger{i}-3.{side}' for i in (2, 3, 4, 5)], 'tips' + side),
        'thumb' + side: ([f'finger1-2.{side}'], 'hand' + side),
        'hip' + side: ([f'upperleg01.{side}'], 'hips'), 'knee' + side: ([f'lowerleg01.{side}'], 'hip' + side),
        'ankle' + side: ([f'foot.{side}'], 'knee' + side)})
RULES = [('finger1', {'thumb': 1}), (r'finger\d-1', {'grip': 1}), ('finger', {'tips': 1}), ('metacarpal|wrist', {'hand': 1}),
         ('lowerarm', {'elbow': 1}), ('upperarm', {'arm': 1}), ('shoulder', {'arm': .45, 'torso': .55}),
         ('upperleg', {'hip': 1}), ('lowerleg', {'knee': 1}), ('foot|toe', {'ankle': 1}), ('pelvis|root|spine05', {'hips': 1}),
         ('spine04', {'hips': .5, 'torso': .5}), ('spine|breast|clavicle', {'torso': 1}), ('neck01', {'torso': .55, 'neck': .45}),
         ('neck02', {'neck': 1}), ('neck03', {'neck': .5, 'head': .5}), ('', {'head': 1})]
NAMES = list(JOINTS)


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


class Human:
    def __init__(self, data):
        self.data = data
        self.base, self.uv, self.faces = read_obj(data / '3dobjs/base.obj')
        rig = json.loads((data / 'rigs/default.mhskel').read_text())
        self.joints, self.bones = rig['joints'], rig['bones']
        self.weights = np.zeros((len(self.base), len(NAMES)))
        for bone, rows in json.loads((data / 'rigs/default_weights.mhw').read_text())['weights'].items():
            share = next(goal for rule, goal in RULES if re.match(rule or '.*', bone))
            end = bone[-1] if bone[-2:] in ('.L', '.R') else ''
            for joint, part in share.items():
                column = NAMES.index(joint if joint in NAMES else joint + end)
                for vertex, weight in rows:
                    self.weights[vertex, column] += weight * part
        self.dress_helpers()

    def dress_helpers(self):
        """Clothes follow helper points with no weights of their own. Borrow the nearest skin's."""
        skin = sorted({i for group, f, _ in self.faces if group == 'body' for i in f})
        tree = KDTree(len(skin))
        for i in skin:
            tree.insert(self.base[i], i)
        tree.balance()
        for i in set(range(len(self.base))) - set(skin):
            near = tree.find_n(self.base[i], 4)
            share = np.array([1 / (d + .01) for _, _, d in near])
            self.weights[i] = share @ self.weights[[j for _, j, _ in near]] / share.sum()

    def shape(self, name):
        move = np.zeros_like(self.base)
        for line in (self.data / 'targets' / (name + '.target')).read_text().splitlines():
            part = line.split()
            if len(part) == 4 and not line.startswith('#'):
                move[int(part[0])] = [float(x) for x in part[1:]]
        return move

    def joint(self, body, name):
        heads = [body[self.joints[self.bones[bone]['head']]].mean(axis=0) for bone in JOINTS[name][0]]
        return np.mean(heads, axis=0)


class Fitted:
    """A proxy mesh that follows the base body."""
    def __init__(self, folder):
        source = next(Path(folder).glob('*.mhclo'))
        self.scale, rows, self.hidden, mode = {}, [], set(), ''
        for line in source.read_text(errors='ignore').splitlines():
            part = line.split()
            if not part or part[0].startswith('#'):
                continue
            if part[0] == 'obj_file':
                self.points, self.uv, self.faces = read_obj(source.parent / part[1])
            elif part[0] in ('x_scale', 'y_scale', 'z_scale'):
                self.scale['xyz'.index(part[0][0])] = (int(part[1]), int(part[2]), float(part[3]))
            elif part[0] in ('verts', 'delete_verts', 'weights'):
                mode = part[0]
            elif re.match(r'^-?\d', part[0]) and mode == 'verts':
                values = [float(x) for x in part]
                rows.append([values[0]] * 3 + [1, 0, 0, 0, 0, 0] if len(values) == 1 else (values + [0] * 3)[:9])
            elif re.match(r'^\d', part[0]) and mode == 'delete_verts':
                spans = line.replace('-', ' - ').split()
                for i, word in enumerate(spans):
                    if word == '-':
                        self.hidden.update(range(int(spans[i - 1]), int(spans[i + 1]) + 1))
                    else:
                        self.hidden.add(int(word))
        table = np.array(rows)[:len(self.points)]
        self.index, self.share, self.offset = table[:, :3].astype(int), table[:, 3:6], table[:, 6:9]

    def fit(self, body):
        size = np.ones(3)
        for axis, (a, b, unit) in self.scale.items():
            size[axis] = abs(body[a, axis] - body[b, axis]) / unit
        return (body[self.index] * self.share[:, :, None]).sum(axis=1) + self.offset * size

    def weights(self, human):
        return (human.weights[self.index] * np.clip(self.share, 0, None)[:, :, None]).sum(axis=1)


def pixels_of(path, crop=None):
    image = bpy.data.images.load(str(path))
    w, h = image.size
    pixels = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    pixels = pixels.reshape(h, w, 4)
    if crop is not None:
        u0, v0, u1, v1 = crop
        pixels = pixels[int(v0 * h):int(v1 * h), int(u0 * w):int(u1 * w)]
    return pixels


def grey(pixels):
    return pixels[:, :, :3] @ np.array([.3, .59, .11], dtype=np.float32)


def level(pixels, spread, middle=.5):
    """Keep the detail of an image as grey around one brightness."""
    value = grey(pixels)
    solid = value[pixels[:, :, 3] > .5]
    return np.clip(middle + (value - solid.mean()) * spread / max(.02, solid.std()), .05, 1)


def to_image(name, pixels, size, plain=False):
    image = bpy.data.images.new(name, pixels.shape[1], pixels.shape[0], alpha=True, is_data=plain)
    image.pixels.foreach_set(np.ascontiguousarray(pixels, dtype=np.float32).ravel())
    image.scale(size, size)
    image.pack()
    return image
