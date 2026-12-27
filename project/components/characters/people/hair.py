"""Grow short single strands from the painted hair on a scalp. The game sways their tips."""
import bpy
import numpy as np


def strands(name, head, picture, place, root, count, length=.012):
    rng = np.random.default_rng(7 if name == 'keeper' else sum(map(ord, name)))
    faces = [(f, t) for kind, f, t in head.faces if kind == 'head' and len(f) == 3]
    corners = np.array([f for f, _ in faces])
    uvs = np.array([head.uv[list(t)] for _, t in faces])
    a, b, c = (head.points[corners[:, i]] for i in range(3))
    cross = np.cross(b - a, c - a)
    area = np.linalg.norm(cross, axis=1) / 2
    # Point every normal away from the middle of the skull.
    skull = head.joint('head') + np.array([0, .01, .06])
    normals = cross / np.maximum(area * 2, 1e-12)[:, None]
    normals *= np.sign((((a + b + c) / 3 - skull) * normals).sum(axis=1))[:, None]
    pick = rng.choice(len(faces), count * 4, p=area / area.sum())
    r1, r2 = np.sqrt(rng.random(len(pick))), rng.random(len(pick))
    mix = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], axis=1)
    at = (head.points[corners[pick]] * mix[:, :, None]).sum(axis=1)
    uv = (uvs[pick] * mix[:, :, None]).sum(axis=1)
    h, w = picture.shape[:2]
    color = picture[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3]
    x, y = uv[:, 0], 1 - uv[:, 1]
    # Hair is the drab, darker paint around the face, in the upper half of the head map.
    around = np.hypot((x - .5) / .2, (y - .3) / .2) > .95
    keep = np.flatnonzero((y < .48) & around & (color[:, 0] - color[:, 2] < .1) & (color @ [.3, .59, .11] < .5))[:count]
    points, fan, root_uv, sway = [], [], [], []
    segments = 4
    for n, i in enumerate(keep):
        out = normals[pick[i]]
        # Comb back and down, lying along the scalp.
        comb = np.array([np.sign(at[i, 0] - skull[0]) * .25, .7, -.7]) + rng.normal(0, .22, 3)
        along = comb - out * (comb @ out)
        along /= max(np.linalg.norm(along), 1e-6)
        side = np.cross(out, along)
        # A few longer loose strands break up the silhouette.
        loose = rng.random() < .045
        reach = length * rng.uniform(.6, 1.35) * (1.4 if loose else 1)
        lift = reach * (rng.uniform(.45, .72) if loose else rng.uniform(.12, .42))
        base = len(points)
        for k in range(segments + 1):
            t = k / segments
            middle = at[i] + along * reach * t + out * (lift * np.sin(t * 1.9) + .0006)
            half = side * .00024 * (1 - .85 * t)
            points += [middle - half, middle + half]
            root_uv += [uv[i], uv[i]]
            sway += [(t, rng.random() if k == 0 else sway[base][1])] * 2
        for k in range(segments):
            j = base + k * 2
            fan.append([j, j + 1, j + 3, j + 2])
    mesh = bpy.data.meshes.new(name + 'Strands')
    mesh.from_pydata([tuple(v) for v in place(np.array(points))], [], fan)
    first = mesh.uv_layers.new(name='UVMap')
    second = mesh.uv_layers.new(name='Sway')
    for loop in mesh.loops:
        first.data[loop.index].uv = root_uv[loop.vertex_index]
        second.data[loop.index].uv = sway[loop.vertex_index]
    look = bpy.data.materials.new('Strands')
    look.use_nodes = True
    node = look.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = bpy.data.images[name + 'head']
    look.node_tree.links.new(node.outputs['Color'], look.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    look.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .55
    mesh.materials.append(look)
    obj = bpy.data.objects.new(name + 'Strands', mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    obj.vertex_groups.new(name=name + '_head').add(list(range(len(points))), 1, 'REPLACE')
    obj.modifiers.new('Rig', 'ARMATURE').object = root
    return len(keep)
