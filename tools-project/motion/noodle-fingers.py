"""Separate fingers for the noodle workshop's three people, whose own .glb files have one-piece hands.
The files are not touched: this writes noodle-fingers.json beside the day, and noodle-fingers.ts splits the hands
with it when they load.

Run: blender -b -P tools-project/motion/noodle-fingers.py -- <folder of Rocketbox avatars>

Both hands were cut from a Rocketbox avatar and keep its texture coordinates, so each hand point is found again by
them and takes that avatar's own finger weights (as components/characters/people/fingers.py does). The finger joints
are the avatar's, carried over by the fit that takes each hand's avatar points onto the file's."""
import json
import struct
import sys
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'components/characters/people'))
from rocketbox import JOINTS, NAMES, Avatar

home = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
SHOPS = ROOT / 'world/kowloon/studies/shops'
FILES = {'helper': ('noodle2/helper-woman.glb', 'Female_Adult_03', 'helperCloth'),
         'child': ('noodle2-child/child.glb', 'Female_Child_01', 'childHands'),
         'maker': ('noodle2/maker.glb', 'Male_Adult_08', 'porterLimbs')}
NEW = [f'{part}{n}' for n in (1, 2, 3, 4) for part in ('grip', 'tips', 'ends')] + ['thumb0', 'thumb1', 'thumb2']
KINDS = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
SIZES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
bpy.ops.wm.read_factory_settings(use_empty=True)


def add(who, file, source, meshname):
    data = (SHOPS / file).read_bytes()
    size = struct.unpack('<I', data[12:16])[0]
    book, body = json.loads(data[20:20 + size]), data[28 + size:]

    def read(n):
        a = book['accessors'][n]
        view = book['bufferViews'][a['bufferView']]
        start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
        wide = SIZES[a['type']]
        return np.frombuffer(body, KINDS[a['componentType']], a['count'] * wide, start).reshape(a['count'], wide).astype(float)

    nodes = book['nodes']
    node = next(n for n in nodes if n.get('name') == meshname)
    # The hands are the biggest piece of the mesh that holds them.
    part = max(book['meshes'][node['mesh']]['primitives'], key=lambda p: book['accessors'][p['attributes']['POSITION']]['count'])
    at, uv = read(part['attributes']['POSITION']), read(part['attributes']['TEXCOORD_0'])
    joints = [nodes[i]['name'].split('_', 1)[1] for i in book['skins'][node['skin']]['joints']]
    index, weight = read(part['attributes']['JOINTS_0']).astype(int), read(part['attributes']['WEIGHTS_0'])
    weight /= weight.sum(axis=1)[:, None]

    av = Avatar(home / source)
    # The texture coordinates of each avatar point, one row for each corner that uses it.
    corner_uv, corner_point = [], []
    for kind, points, loops in av.faces:
        if kind != 'body':
            continue
        for p, loop in zip(points, loops):
            corner_uv.append((av.uv[loop][0], 1 - av.uv[loop][1]))
            corner_point.append(p)
    corner_uv, corner_point = np.array(corner_uv), np.array(corner_point)
    new_columns = {side: [NAMES.index(j + side) for j in NEW] for side in 'LR'}
    out = {'joints': {}, 'points': []}
    for side in 'LR':
        mine = [i for i, j in enumerate(joints) if j[:-1] in ('hand', 'grip', 'tips', 'thumb') and j[-1] == side]
        share = np.where(np.isin(index, mine), weight, 0).sum(axis=1)
        hand = np.flatnonzero(share > .001)
        owns = av.weights[:, new_columns[side] + [NAMES.index('hand' + side)]].sum(axis=1)
        usable = owns[corner_point] > .2
        found = np.full(len(at), -1)
        for i in hand:
            d = np.abs(corner_uv[usable] - uv[i]).sum(axis=1)
            k = d.argmin()
            if d[k] < 2e-4:
                found[i] = corner_point[usable][k]
        # The fit from the avatar's hand to this one, over the points that follow the hand alone.
        solid = hand[(found[hand] >= 0) & (share[hand] > .99)]
        theirs = np.c_[av.points[found[solid]], np.ones(len(solid))]
        keep = np.ones(len(solid), bool)
        for _ in range(4):
            fit = np.linalg.lstsq(theirs[keep], at[solid][keep], rcond=None)[0]
            off = np.linalg.norm(theirs @ fit - at[solid], axis=1)
            keep = off < max(.0015, np.percentile(off, 80))
        print('NOODLE', who, side, 'hand points', len(hand), 'found', int((found[hand] >= 0).sum()),
              'fit median %.2f mm, worst %.1f mm' % (np.median(off) * 1000, off.max() * 1000))
        assert np.median(off) < .001
        for joint in NEW:
            p = np.r_[av.joint(joint + side), 1] @ fit
            out['joints'][joint + side] = [round(float(x), 5) for x in p]
        # A point the builder added lies inside an avatar face's patch of the texture: blend that face's corners.
        tri, tri_uv = [], []
        for kind, points, loops in av.faces:
            if kind != 'body' or not all(owns[p] > .2 for p in points):
                continue
            for k in range(1, len(points) - 1):
                tri.append((points[0], points[k], points[k + 1]))
                tri_uv.append([(av.uv[l][0], 1 - av.uv[l][1]) for l in (loops[0], loops[k], loops[k + 1])])
        tri, tri_uv = np.array(tri), np.array(tri_uv)
        a_, e1, e2 = tri_uv[:, 0], tri_uv[:, 1] - tri_uv[:, 0], tri_uv[:, 2] - tri_uv[:, 0]
        det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
        det[np.abs(det) < 1e-12] = 1e-12
        known, missed = hand[found[hand] >= 0], 0
        for i in hand:
            if found[i] >= 0:
                w = av.weights[found[i]]
            else:
                q = uv[i] - a_
                s = (q[:, 0] * e2[:, 1] - q[:, 1] * e2[:, 0]) / det
                t = (e1[:, 0] * q[:, 1] - e1[:, 1] * q[:, 0]) / det
                out_by = np.maximum(np.maximum(-s, -t), s + t - 1)
                k = out_by.argmin()
                if out_by[k] > .25:
                    # Off the patch altogether (a point the builder moved along the texture): as its nearest point.
                    missed += 1
                    w = av.weights[found[known[np.linalg.norm(at[known] - at[i], axis=1).argmin()]]]
                else:
                    share_ = np.clip([1 - s[k] - t[k], s[k], t[k]], 0, 1)
                    w = (av.weights[tri[k]] * (share_ / share_.sum())[:, None]).sum(axis=0)
            total = w.sum()
            fingers = w[new_columns[side]]
            if fingers.sum() < .004 or total <= 0:
                continue
            # What the avatar gives the fingers, out of what this point gives the hand here.
            take = fingers / total * share[i]
            top = np.argsort(-take)[:4]
            row = [round(float(x) * 1e4) for x in at[i]]
            for k in top:
                if take[k] > .004:
                    row += [NEW.index(NEW[k]) + (len(NEW) if side == 'R' else 0), round(float(take[k]) * 1000)]
            if len(row) > 3:
                out['points'].append(row)
        print('NOODLE', who, side, 'points taken from their nearest point', missed)
    out['names'] = [j + side for side in 'LR' for j in NEW]
    print('NOODLE', who, len(out['points']), 'points go to fingers')
    return out


made = {who: add(who, *spec) for who, spec in FILES.items()}
(SHOPS / 'noodle-fingers.json').write_text(json.dumps(made, separators=(',', ':')) + '\n')
