"""Give the people in the present .glb files separate fingers without exporting them again.
A fresh export would lose later work on faces, hair and textures, so this only adds joints and moves skin weights:
every other byte of each file (pictures, face shapes, points, normals, the joints already there) stays as it was.

Run: blender -b -P fingers.py -- <folder of Rocketbox avatars> [--check]
Only each body's <Avatar>/<Avatar>_facial.fbx is read. --check reports and writes nothing. Running twice is safe.

Each hand vertex is found again in its Rocketbox avatar (the builder keeps old points where they were and puts one
new point on each edge), and takes that avatar's own finger weights. The joints grip, tips, ends and thumb stay in
place with no skin: the game turns the fingers with them. See rocketbox.py for the joint names."""
import json
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.kdtree import KDTree

sys.path.insert(0, str(Path(__file__).parent))
from rocketbox import JOINTS, NAMES, Avatar, legacy

args = sys.argv[sys.argv.index('--') + 1:]
home, CHECK = Path(args[0]).resolve(), '--check' in args
here = Path(__file__).parent
# The avatar each person's body, and so each hand, came from (people.py).
BODIES = {
    'keeper': 'Male_Adult_08', 'barber': 'Business_Male_06', 'customer': 'Female_Adult_11', 'mei': 'Female_Child_01',
    'mum': 'Female_Adult_03', 'porter': 'Male_Adult_08', 'clerk': 'Business_Male_06', 'elder': 'Male_Adult_08',
    'patient': 'Female_Adult_01', 'nurse': 'Medical_Female_01', 'surgeon': 'Medical_Male_01', 'boy': 'Male_Child_01',
}
FILES = ('people.glb', 'people-phone.glb', 'crowd.glb', 'clinic.glb', 'mum.glb')
NEW = [j for j in NAMES if legacy(j) != j]
# Avatar space (Z up, facing -Y) to the file's (Y up), before scale and shift.
AXES = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], dtype=float)
KINDS = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}
SIZES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

bpy.ops.wm.read_factory_settings(use_empty=True)
avatars = {}


def avatar(name):
    if name not in avatars:
        avatars[name] = Avatar(home / name)
    return avatars[name]


def span(book, number):
    """Where an accessor's numbers lie in the binary part, and their layout."""
    a = book['accessors'][number]
    view = book['bufferViews'][a['bufferView']]
    if view.get('byteStride'):
        raise ValueError('interleaved data is not handled')
    kind = np.dtype('<' + KINDS[a['componentType']])
    start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    return start, kind, (a['count'], SIZES[a['type']])


def numbers(book, body, number):
    start, kind, shape = span(book, number)
    return np.frombuffer(body, kind, shape[0] * shape[1], start).reshape(shape).copy()


def add_people(path):
    data = path.read_bytes()
    size = struct.unpack('<I', data[12:16])[0]
    book, body = json.loads(data[20:20 + size]), bytearray(data[28 + size:])
    nodes, changed = book['nodes'], False
    parent = {child: i for i, node in enumerate(nodes) for child in node.get('children', [])}

    def world(i):
        node = nodes[i]
        if any(k in node for k in ('rotation', 'scale', 'matrix')):
            raise ValueError(node['name'] + ' is turned or scaled')
        at = np.array(node.get('translation', (0, 0, 0)), dtype=float)
        return at + world(parent[i]) if i in parent else at

    for skin_number, skin in enumerate(book['skins']):
        name = skin['name']
        joints = {nodes[i]['name'][len(name) + 1:]: i for i in skin['joints']}
        if name not in BODIES:
            print('FINGERS', path.name, name, 'is not one of the people: left alone')
            continue
        if NEW[0] in joints:
            print('FINGERS', path.name, name, 'already has fingers')
            continue
        source = avatar(BODIES[name])
        # Find the scale and shift the builder used from the joints the file already has.
        shared = [j for j in NAMES if j in joints]
        theirs = np.array([source.joint(j) for j in shared]) @ AXES.T
        ours = np.array([world(joints[j]) for j in shared])
        a, b = theirs - theirs.mean(axis=0), ours - ours.mean(axis=0)
        scale = (a * b).sum() / (a * a).sum()
        shift = ours.mean(axis=0) - scale * theirs.mean(axis=0)

        def place(points):
            return points @ AXES.T * scale + shift

        miss = np.abs(place(np.array([source.joint(j) for j in shared])) - ours).max()
        if miss > 2e-5:
            raise ValueError(f'{name}: joints do not fit {BODIES[name]} ({miss:.6f} m)')

        # New joints hang from the present ones. A joint has no turn of its own, so its place is a plain difference.
        at = {j: world(i) for j, i in joints.items()}
        order = list(skin['joints'])
        for joint in NEW:
            at[joint] = place(source.joint(joint)[None])[0]
            above = JOINTS[joint][1]
            nodes.append({'name': f'{name}_{joint}', 'translation': [float(x) for x in at[joint] - at[above]]})
            joints[joint] = len(nodes) - 1
            nodes[joints[above]].setdefault('children', []).append(joints[joint])
            order.append(joints[joint])
        slot = {j: order.index(i) for j, i in joints.items()}

        # The inverse bind matrices: the old ones as they are, then one plain shift for each new joint.
        binds = numbers(book, body, skin['inverseBindMatrices'])
        fresh = np.tile(np.eye(4, dtype='<f4').ravel(), (len(NEW), 1))
        fresh[:, 12:15] = [-at[j] for j in NEW]
        binds = np.vstack([binds, fresh]).astype('<f4')
        body += b'\0' * (-len(body) % 4)
        book['bufferViews'].append({'buffer': 0, 'byteOffset': len(body), 'byteLength': binds.nbytes})
        book['accessors'].append({'bufferView': len(book['bufferViews']) - 1, 'componentType': 5126, 'count': len(binds), 'type': 'MAT4'})
        body += binds.tobytes()

        placed = place(source.points)
        tree = KDTree(len(placed))
        for i, p in enumerate(placed):
            tree.insert(p, i)
        tree.balance()
        columns = {j: NAMES.index(j) for j in NAMES}
        new_columns = [columns[j] for j in NEW]
        report = []
        for node in nodes:
            if node.get('skin') != skin_number or not node['name'].endswith(('Limbs', 'Top', 'Bottom')):
                continue
            for part in book['meshes'][node['mesh']]['primitives']:
                points = numbers(book, body, part['attributes']['POSITION'])
                corners = numbers(book, body, part['indices']).reshape(-1, 3)
                # The exporter repeats a point wherever the texture is cut. Join the copies.
                _, first, same = np.unique(points, axis=0, return_index=True, return_inverse=True)
                same = same.ravel()
                found = np.full(len(first), -1)
                for k, i in enumerate(first):
                    _, index, far = tree.find(points[i])
                    if far < 2e-5:
                        found[k] = index
                # A point the builder added on an edge touches exactly two old points: the ends of its edge.
                near = [set() for _ in first]
                for a, b, c in same[corners]:
                    for x, y in ((a, b), (b, c), (c, a)):
                        if found[y] >= 0:
                            near[x].add(found[y])
                        if found[x] >= 0:
                            near[y].add(found[x])
                weights, lost = np.zeros((len(first), len(NAMES))), 0
                for k in range(len(first)):
                    if found[k] >= 0:
                        weights[k] = source.weights[found[k]]
                    elif len(near[k]) == 2:
                        weights[k] = source.weights[list(near[k])].mean(axis=0)
                    else:
                        lost += 1
                        weights[k, 0] = -1
                weights = weights[same]
                wanted = (weights[:, new_columns].sum(axis=1) > .004) & (weights[:, 0] >= 0)

                # Fold the new weights back into the old joints: they must give what the file holds now.
                where, kind, shape = span(book, part['attributes']['JOINTS_0'])
                held_joint = numbers(book, body, part['attributes']['JOINTS_0'])
                held_start, held_kind, _ = span(book, part['attributes']['WEIGHTS_0'])
                held = numbers(book, body, part['attributes']['WEIGHTS_0']).astype(float)
                if held_kind.kind != 'f':
                    held /= np.iinfo(held_kind).max
                old_names = [nodes[i]['name'][len(name) + 1:] for i in skin['joints']]
                before = np.zeros((len(points), len(old_names)))
                for k in range(4):
                    np.add.at(before, (np.arange(len(points)), held_joint[:, k]), held[:, k])
                folded = np.zeros_like(before)
                for j in NAMES:
                    folded[:, old_names.index(legacy(j))] += np.where(weights[:, columns[j]] > .004, weights[:, columns[j]], 0)
                folded /= np.maximum(folded.sum(axis=1), 1e-9)[:, None]
                drift = np.abs(folded - before)[wanted].max() if wanted.any() else 0
                # A point that could not be found again only matters if it is on a hand.
                on_hand = before[:, [i for i, j in enumerate(old_names) if j[:-1] in ('hand', 'grip', 'tips', 'thumb')]].sum(axis=1)
                unsure = int(((weights[:, 0] < 0) & (on_hand > .004)).sum())

                out = np.where(weights > .004, weights, 0)[wanted]
                top = np.argsort(-out, axis=1)[:, :4]
                share = np.take_along_axis(out, top, axis=1)
                share /= share.sum(axis=1)[:, None]
                to_slot = np.array([slot[j] for j in NAMES])
                index = np.where(share > 0, to_slot[top], 0)
                if held_kind.kind != 'f':
                    raise ValueError('packed weights are not handled')
                held_joint[wanted] = index
                held32 = numbers(book, body, part['attributes']['WEIGHTS_0'])
                held32[wanted] = share
                body[where:where + held_joint.nbytes] = held_joint.astype(kind).tobytes()
                body[held_start:held_start + held32.nbytes] = held32.astype(held_kind).tobytes()
                report.append(f"{node['name']} {int(wanted.sum())} of {len(points)} points moved to fingers, "
                              f"{unsure} hand points not found, old weights differ by at most {drift:.4f}")
                if drift > .02 or unsure:
                    raise ValueError(f"{node['name']}: the avatar's weights do not match the file ({drift:.4f})")
        skin['joints'] = order
        skin['inverseBindMatrices'] = len(book['accessors']) - 1
        changed = True
        print('FINGERS', path.name, name, 'from', BODIES[name], f'scale {scale:.4f} joints fit to {miss * 1000:.4f} mm,',
              len(NEW), 'joints added;', '; '.join(report) or 'no body')
    if changed and not CHECK:
        body += b'\0' * (-len(body) % 4)
        book['buffers'][0]['byteLength'] = len(body)
        text = json.dumps(book, separators=(',', ':')).encode()
        text += b' ' * (-len(text) % 4)
        path.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(body)) + struct.pack('<I4s', len(text), b'JSON')
                         + text + struct.pack('<I4s', len(body), b'BIN\0') + body)
        print('FINGERS wrote', path.name)


for file in FILES:
    add_people(here / file)
