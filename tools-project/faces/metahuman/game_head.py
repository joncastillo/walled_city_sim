"""Make a light game head from a fitted MetaHuman, on the bones of one cast person.
python game_head.py head.dna Maps-folder people.glb person out.glb
Maps-folder is the one with Head_Basecolor_painted.png (paint_head.py).

It takes the DNA file's own lower-detail meshes (same texture layout as the full head), bakes a blink and an open
mouth from the face rig into the two shapes the game drives (blink and aa), drops the face bones, stands the head on
the cast person's eyes and tucks the neck into their collar."""
import json
import os
import sys
import cv2
import numpy as np
from PIL import Image
import dna
import glb
import hair

OPEN = 0.45                     # how far the jaw opens at the game's full 'aa'; 1 is a shout
NECK = 0.12                     # metres under the eyes: below this only the neck is kept
CUT = 1.37                      # metres: nothing below this; the shirt hides the neck well above it


def mesh_of(rig, name):
    index = rig['mesh_names'].index(name)
    return index, rig['meshes'][index]


def middle(points):
    return (points.min(0) + points.max(0)) / 2


def corners(mesh):
    """Split points where the texture does: (point, uv) pairs, and triangles over them."""
    seen, triangles = {}, []
    for points, uvs in mesh['faces']:
        ring = [seen.setdefault((int(p), int(t)), len(seen)) for p, t in zip(points, uvs)]
        triangles += [(ring[0], ring[k], ring[k + 1]) for k in range(1, len(ring) - 1)]
    pairs = np.array(list(seen))
    return pairs[:, 0], mesh['uvs'][pairs[:, 1]], np.array(triangles)


def normals(points, triangles):
    a, b, c = (points[triangles[:, k]] for k in range(3))
    face = np.cross(b - a, c - a)
    out = np.zeros_like(points)
    for k in range(3):
        np.add.at(out, triangles[:, k], face)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


def collar(points, cast):
    """Move the neck's lower end onto the cast person's neck, so it sits in the collar as theirs does."""
    low = cast[cast[:, 1] < 1.47]
    axis = np.array([0.0, np.median(low[:, 2])])
    turn = lambda p: np.arctan2(p[:, 0] - axis[0], p[:, 2] - axis[1])
    reach = lambda p: np.hypot(p[:, 0] - axis[0], p[:, 2] - axis[1])
    near = cast[cast[:, 1] < 1.49]
    angles, radii = turn(near), reach(near)
    share = np.clip((1.468 - points[:, 1]) / 0.028, 0, 1)
    share = share * share * (3 - 2 * share)
    out = points.copy()
    for i in np.nonzero(share)[0]:
        apart = (np.angle(np.exp(1j * (angles - turn(points[i:i + 1])[0]))) * 0.05) ** 2 + (near[:, 1] - points[i, 1]) ** 2
        best = np.argsort(apart)[:6]
        weight = 1 / (apart[best] + 1e-6)
        radius = (radii[best] * weight).sum() / weight.sum()
        now = reach(points[i:i + 1])[0]
        scale = 1 + share[i] * (radius / now - 1)
        out[i, 0] = axis[0] + (points[i, 0] - axis[0]) * scale
        out[i, 2] = axis[1] + (points[i, 2] - axis[1]) * scale
    return out


def picture(folder, name, size, channels=3):
    image = Image.open(os.path.join(folder, name + '.png')).convert('RGBA' if channels == 4 else 'RGB')
    return np.array(image.resize((size, size), Image.Resampling.LANCZOS))


def even(skin, strength=0.85):
    """Flatten broad patches of light and colour, such as a portrait's highlights, and keep pores, moles and hair."""
    small = cv2.cvtColor(cv2.resize(skin, (512, 512), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2LAB).astype(np.float32)
    usual = np.median(small[128:384, 128:384].reshape(-1, 3), 0)
    # Only skin-like pixels say what the broad tone is: not brows, lips, nostrils or the eyes' corners.
    weight = (np.linalg.norm((small - usual) * [0.6, 2.0, 2.0], axis=2) < 40).astype(np.float32)
    broad = cv2.GaussianBlur(small * weight[..., None], (0, 0), 14)
    broad /= np.maximum(cv2.GaussianBlur(weight, (0, 0), 14), 1e-3)[..., None]
    shift = cv2.resize((usual - broad) * strength, skin.shape[1::-1], interpolation=cv2.INTER_CUBIC)
    lab = cv2.cvtColor(skin, cv2.COLOR_RGB2LAB).astype(np.float32) + shift
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)


def no_straps(skin):
    """The stock body paints grey vest straps at the foot of the head's picture: put skin there."""
    top = int(skin.shape[0] * 0.85)
    low = skin[top:]
    grey = (cv2.cvtColor(low, cv2.COLOR_RGB2HSV)[..., 1] < 70).astype(np.uint8)
    grey = cv2.dilate(grey, np.ones((9, 9), np.uint8))
    out = skin.copy()
    out[top:] = cv2.inpaint(low, grey, 6, cv2.INPAINT_TELEA)
    return out


def main(dna_path, maps, cast_path, who, out_path, style='parted'):
    rig = dna.load(dna_path)
    doc, blob = glb.read(cast_path)
    by_name = {n.get('name'): i for i, n in enumerate(doc['nodes'])}

    def cast_part(name, key):
        prim = doc['meshes'][doc['nodes'][by_name[who + name]]['mesh']]['primitives'][0]
        return glb.values(doc, blob, prim['attributes'][key])

    head_points = cast_part('Head', 'POSITION').astype(np.float64)
    head_joints, head_weights = cast_part('Head', 'JOINTS_0'), cast_part('Head', 'WEIGHTS_0')
    eyes = cast_part('Eyes', 'POSITION').astype(np.float64)
    their_eyes = (middle(eyes[eyes[:, 0] < 0]) + middle(eyes[eyes[:, 0] > 0])) / 2
    our_eyes = (middle(mesh_of(rig, 'eyeLeft_lod1_mesh')[1]['positions'])
                + middle(mesh_of(rig, 'eyeRight_lod1_mesh')[1]['positions'])) / 2
    facing = np.array([-1.0, 1.0, -1.0])                        # the DNA head looks along +Z, the cast along -Z

    def stand(points):
        return (points - our_eyes) * 0.01 * facing + their_eyes

    moves = {'blink': dna.pose(rig, {'eyeBlinkL': 1.0, 'eyeBlinkR': 1.0}), 'aa': dna.pose(rig, {'jawOpen': OPEN})}
    out = glb.Writer()

    # The cast person's bones and skin, without their meshes.
    root = by_name[who]
    order, at = [root], 0
    while at < len(order):
        order += [c for c in doc['nodes'][order[at]].get('children', []) if 'mesh' not in doc['nodes'][c]]
        at += 1
    moved = {old: i for i, old in enumerate(order)}
    for old in order:
        node = json.loads(json.dumps(doc['nodes'][old]))
        if 'children' in node:
            node['children'] = [moved[c] for c in node['children'] if c in moved]
        out.doc['nodes'].append(node)
    skin = doc['skins'][doc['nodes'][by_name[who + 'Head']]['skin']]
    binds = out.add(glb.values(doc, blob, skin['inverseBindMatrices']), 5126, 'MAT4')
    out.doc['skins'].append({'joints': [moved[j] for j in skin['joints']], 'inverseBindMatrices': binds})

    def material(name, colour, extra=None, rough=0.7):
        entry = {'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': colour}, 'metallicFactor': 0,
                                                         'roughnessFactor': rough}, **(extra or {})}
        out.doc['materials'].append(entry)
        return len(out.doc['materials']) - 1

    skin_colour = out.picture(who + 'head', even(no_straps(picture(maps, 'Head_Basecolor_painted', 2048))), 90)
    relief = picture(maps, 'Head_Normal', 1024).copy()
    relief[..., 1] = 255 - relief[..., 1]                        # Unreal points the green channel the other way
    # The stock man's creases read far deeper in the game than in the portrait: keep under half of them.
    relief = np.round(128 + (relief.astype(np.float32) - 128) * [0.4, 0.4, 1.0]).clip(0, 255).astype(np.uint8)
    skin_look = material('Head', skin_colour, {'normalTexture': {'index': out.picture(who + 'relief', relief, 85)}})
    eye_look = material('Eyes', out.picture(who + 'eyes', picture(maps, 'Eyes_Color', 512), 90),
                        {'extras': {'iris': [0.5, 0.5, 0.15, 0.15]}}, 0.2)
    mouth_look = material('Mouth', out.picture(who + 'teeth', picture(maps, 'Teeth_Color', 512), 85))
    lash_look = material('Lashes', out.picture(who + 'lashes', picture(maps, 'Eyelashes_Color', 512, 4), 90),
                         {'alphaMode': 'MASK', 'alphaCutoff': 0.3, 'doubleSided': True})

    def join(sources, shapes):
        """Several of the rig's meshes as one: points, uv and triangles by corner, the point of each corner, shapes."""
        points, uvs, triangles, expand, deltas = [], [], [], [], {s: [] for s in shapes}
        total, count = 0, 0
        for source in sources:
            index, mesh = mesh_of(rig, source)
            which, uv, tris = corners(mesh)
            # Teeth and gums sit a little back, so that they do not come through a thin chin.
            points.append(stand(mesh['positions']) + ([0.0, 0.0, 0.006] if source.startswith('teeth') else [0.0, 0.0, 0.0]))
            uvs.append(uv)
            triangles.append(tris + count)
            expand.append(which + total)
            for s in shapes:
                deltas[s].append(moves[s][index] * 0.01 * facing)
            total += len(mesh['positions'])
            count += len(which)
        return (np.concatenate(points), np.concatenate(uvs), np.concatenate(triangles), np.concatenate(expand),
                {s: np.concatenate(d) for s, d in deltas.items()})

    def part(name, sources, look, shapes):
        points, uvs, triangles, expand, deltas = join(sources, shapes)
        point_triangles = expand[triangles]
        rest = collar(points, head_points) if name == 'Head' else points
        # Keep only what is above the collar.
        corner = rest[point_triangles]
        keep = (corner[..., 1] > CUT).all(1)
        # Below the jaw keep the neck only: shoulder skin would poke out through the clothes.
        axis_z = np.median(head_points[head_points[:, 1] < 1.47, 2])
        chin = (corner[..., 2] < axis_z) & (np.abs(corner[..., 0]) < 0.06) & (corner[..., 1] > 1.41)    # -z is the front
        keep &= ((corner[..., 1] > their_eyes[1] - NECK) | chin | (np.hypot(corner[..., 0], corner[..., 2] - axis_z) < 0.068)).all(1)
        point_triangles, triangles = point_triangles[keep], triangles[keep]
        used = np.unique(triangles)
        renumber = np.zeros(len(expand), int)
        renumber[used] = np.arange(len(used))
        triangles, pick = renumber[triangles], expand[used]
        # Wind the faces so that they point outwards.
        n = normals(rest, point_triangles)
        if name == 'Head' and ((rest - middle(rest)) * n).sum() < 0:
            triangles, point_triangles = triangles[:, ::-1], point_triangles[:, ::-1]
            n = -n
        uv = uvs[used].copy()
        uv[:, 1] = 1 - uv[:, 1]
        nearest = np.array([np.argmin(((head_points - p) ** 2).sum(1)) for p in rest[pick]])
        attributes = {'POSITION': out.add(rest[pick], 5126, 'VEC3', True), 'NORMAL': out.add(n[pick], 5126, 'VEC3'),
                      'TEXCOORD_0': out.add(uv, 5126, 'VEC2'), 'JOINTS_0': out.add(head_joints[nearest], 5121, 'VEC4'),
                      'WEIGHTS_0': out.add(head_weights[nearest], 5126, 'VEC4')}
        prim = {'attributes': attributes, 'indices': out.add(triangles.reshape(-1, 1), 5123, 'SCALAR'), 'material': look}
        mesh = {'primitives': [prim]}
        if shapes:
            prim['targets'] = []
            for s in shapes:
                tilt = normals(rest + deltas[s], point_triangles) - normals(rest, point_triangles)
                prim['targets'].append({'POSITION': out.add(deltas[s][pick], 5126, 'VEC3', True),
                                        'NORMAL': out.add(tilt[pick], 5126, 'VEC3')})
            mesh['extras'] = {'targetNames': list(shapes)}
        place(name, mesh)
        print('PART', who + name, len(pick), 'vertices', len(triangles), 'triangles', list(shapes))
        return rest, point_triangles, n

    def place(name, mesh):
        out.doc['meshes'].append(mesh)
        out.doc['nodes'].append({'name': who + name, 'mesh': len(out.doc['meshes']) - 1, 'skin': 0})
        out.doc['nodes'][0].setdefault('children', []).append(len(out.doc['nodes']) - 1)

    def crop(points, triangles, normal):
        points, normal, uv, triangles, atlas = hair.build(points, triangles, normal, their_eyes[1], hair.STYLES[style])
        nearest = np.array([np.argmin(((head_points - p) ** 2).sum(1)) for p in points])
        attributes = {'POSITION': out.add(points, 5126, 'VEC3', True), 'NORMAL': out.add(normal, 5126, 'VEC3'),
                      'TEXCOORD_0': out.add(uv, 5126, 'VEC2'), 'JOINTS_0': out.add(head_joints[nearest], 5121, 'VEC4'),
                      'WEIGHTS_0': out.add(head_weights[nearest], 5126, 'VEC4')}
        look = material('Crop', out.picture(who + 'hair', atlas, 88), {'alphaMode': 'MASK', 'alphaCutoff': 0.5,
                                                                       'doubleSided': True}, 0.55)
        prim = {'attributes': attributes, 'indices': out.add(triangles.reshape(-1, 1), 5123, 'SCALAR'), 'material': look}
        place('Hair', {'primitives': [prim]})
        print('PART', who + 'Hair', len(points), 'vertices', len(triangles), 'triangles')

    crop(*part('Head', ['head_lod2_mesh'], skin_look, ['blink', 'aa']))
    part('Eyes', ['eyeLeft_lod3_mesh', 'eyeRight_lod3_mesh'], eye_look, [])
    part('Mouth', ['teeth_lod3_mesh'], mouth_look, ['aa'])
    part('Lashes', ['eyelashes_lod1_mesh'], lash_look, ['blink'])
    out.save(out_path)
    print('WROTE', out_path, os.path.getsize(out_path), 'bytes')


if __name__ == '__main__':
    main(*sys.argv[1:])
