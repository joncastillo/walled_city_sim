"""Walk the salon barber between his work places with NVIDIA MotionBricks SOMA on the CPU.
Run python tools/motion/salon-walks.py soma.onnx KIMODO_FOLDER routes.json walks.json
Or python tools/motion/salon-walks.py --cpu RESULT_FOLDER routes.json walks.json to preview checked joint data.
The Kimodo checkout only supplies the SOMA rest pose (NumPy, SciPy, PyTorch and ONNX Runtime are needed).
Each frame is [a, b, yaw, bob, left a, left b, left lift, right a, right b, right lift] in salon metres,
then the model's upper body (see upper): four arm directions and five trunk angles.
Support feet are locked to the floor here, so the game only has to interpolate and solve the legs.
"""
import ast
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation

PARENT = [-1, 0, 1, 2, 3, 4, 5, 6, 6, 6, 3, 10, 11, 12, 13, 13, 3, 16, 17, 18, 19, 19, 0, 22, 23, 24, 0, 26, 27, 28]
MODEL = '856419dc72aeb14e591eebf4dd0ea05734a2506ddb00bcd39dd6dac2ad60f4fb'
SPEED = .62  # metres a second, an unhurried indoor walk
HALF = .11   # half the distance between the ankles


def skeleton(kimodo):
    """The 30 joint SOMA rest pose and bind rotations the model was trained on, from a Kimodo checkout."""
    import torch
    assets = kimodo / 'kimodo/assets/skeletons'
    code = ast.parse((kimodo / 'kimodo/skeleton/definitions.py').read_text(encoding='utf8'))

    def names(size):
        cls = next(c for c in code.body if getattr(c, 'name', '') == f'SOMASkeleton{size}')
        pairs = next(a.value for a in cls.body if isinstance(a, ast.Assign) and a.targets[0].id == 'bone_order_names_with_parents')
        return [name for name, _ in ast.literal_eval(pairs)]
    rest = torch.load(assets / 'somaskel30/joints.p').squeeze().numpy()
    bind = torch.load(assets / 'somaskel77/standard_t_pose_global_offsets_rots.p').numpy()
    return rest, bind[[names(77).index(n) for n in names(30)]]


def stand(body, at, heading):
    """30 SOMA joints and their global rotations, standing at (a, b) and facing (sin h, 0, cos h)."""
    rest, bind = body
    yaw = Rotation.from_euler('y', heading).as_matrix()
    rotations = np.repeat(yaw[None], 30, axis=0)
    joints = np.zeros_like(rest)
    joints[0] = [at[0], rest[0, 1] - rest[:, 1].min(), at[1]]
    for j in range(1, 30):
        parent = PARENT[j]
        offset = rest[j] - rest[parent]
        # Arms hang: upper arm, forearm and hand point down the sides.
        if j in (12, 13, 14, 15, 18, 19, 20, 21):
            side = 1 if j < 16 else -1
            if j in (12, 13, 18, 19):
                want = np.array([side * .12, -.99, .06 if j in (12, 18) else .16])
                unit, want = offset / np.linalg.norm(offset), want / np.linalg.norm(want)
                axis = np.cross(unit, want)
                turn = Rotation.from_rotvec(axis / np.linalg.norm(axis) * np.arctan2(np.linalg.norm(axis), unit @ want))
                rotations[parent] = yaw @ turn.as_matrix()
            else:
                rotations[parent] = rotations[PARENT[parent]]
        joints[j] = joints[parent] + rotations[parent] @ offset
    return joints, rotations @ bind


def heading_of(points):
    across = points[:, 26] - points[:, 22]
    return np.arctan2(across[:, 2], -across[:, 0])


def segment(model, joints, matrices, frames):
    """joints: 4 played poses then 4 targets. Returns the in between frames in the same space."""
    origin = joints[3, 0] * [1, 0, 1]
    basis = Rotation.from_euler('y', heading_of(joints)[3] - np.pi / 2).as_matrix()
    points = (joints - origin) @ basis
    turned = basis.T @ matrices
    angles = heading_of(points)
    root = points[:, 0]
    nxt = [1, 2, 3, 3, 5, 6, 7, 7]
    step = (root[nxt] - root) * 30
    turn = angles[nxt] - angles
    local = points[:, 1:] - root[:, None, :] * [1, 0, 1]
    inputs = dict(global_root_values=np.c_[root, np.cos(angles), np.sin(angles)],
                  local_root_values=np.c_[30 * np.arctan2(np.sin(turn), np.cos(turn)), step[:, 0], step[:, 2], root[:, 1]],
                  local_poses=np.c_[local.reshape(8, -1), turned[:, :, :, :2].swapaxes(-1, -2).reshape(8, -1)])
    inputs = {k: v[None].astype('f') for k, v in inputs.items()}
    inputs.update({'has_' + k: np.ones((1, 8), np.int32) for k in list(inputs)})
    tokens = int(np.clip(round((frames + 6) / 4), 6, 16))
    inputs['allowed_pred_num_tokens'] = np.eye(11, dtype=np.int32)[tokens - 6:tokens - 5]
    raw, count = model.run(['pred_global_motions', 'pred_num_tokens'], inputs)
    data = raw[0, 3:4 * int(count.item()) - 3]
    out = data[:, 5:92].reshape(len(data), 29, 3) + data[:, None, :3] * [1, 0, 1]
    out = np.concatenate([data[:, None, :3], out], axis=1) @ basis.T + origin
    x = data[:, 92:272].reshape(-1, 30, 2, 3)
    unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True).clip(1e-8)
    first = unit(x[:, :, 0])
    third = unit(np.cross(first, x[:, :, 1]))
    rotation = basis @ np.stack([first, np.cross(third, first), third], axis=-1)
    return out, rotation


def walk(model, body, start, end, via):
    """start, end: (at, face). Returns joint positions from one stance to the other."""
    head = lambda d: float(np.arctan2(d[0], d[1]))
    stops = [np.array(start[0])] + [np.array(p) for p in via] + [np.array(end[0])]
    pose, rot = stand(body, start[0], head(start[1]))
    joints, rotations = [np.repeat(pose[None], 4, 0)], [np.repeat(rot[None], 4, 0)]
    for i in range(1, len(stops)):
        along = stops[i] - stops[i - 1]
        length = np.linalg.norm(along)
        last = i == len(stops) - 1
        h = head(end[1]) if last else head((stops[i + 1] - stops[i - 1]))
        targets = []
        for k in range(4):
            # A waypoint is passed at walking pace; only the end is a stop.
            drift = 0 if last else (k - 1.5) / 30 * SPEED
            direction = np.array([np.sin(h), np.cos(h)])
            targets.append(stand(body, stops[i] + direction * drift, h))
        before = heading_of(joints[-1][-1:])[0]
        swing = abs(np.arctan2(np.sin(h - before), np.cos(h - before)))
        frames = length / SPEED * 30 + swing * 9 + 8
        j, r = segment(model, np.concatenate([joints[-1][-4:], np.stack([t[0] for t in targets])]),
                       np.concatenate([rotations[-1][-4:], np.stack([t[1] for t in targets])]), frames)
        # Ease any miss at the far end in over the second half.
        t = np.clip(np.linspace(-1, 1, len(j)), 0, 1)[:, None, None]
        j = j + t * t * (3 - 2 * t) * (targets[-1][0][0] - j[-1, 0]) * [1, 0, 1]
        joints.append(j)
        rotations.append(r)
    return np.concatenate(joints)


def runs(flags, value):
    f, n = 0, len(flags)
    while f < n:
        if flags[f] == value:
            first = f
            while f + 1 < n and flags[f + 1] == value:
                f += 1
            yield first, f
        f += 1


def footsteps(ankles):
    """A shoe that is nearly still is carrying weight. Swings are kept long enough to read as steps."""
    contact = []
    for track in ankles:
        speed = np.linalg.norm(np.gradient(track[:, [0, 2]], axis=0), axis=1) * 30
        down = speed < .45
        for first, last in list(runs(down, True)):
            if last - first < 3 and first > 0 and last < len(down) - 1:
                down[first:last + 1] = False
        for first, last in list(runs(down, False)):
            short = 13 - (last - first + 1)
            if short > 0:
                down[max(1, first - (short + 1) // 2):min(len(down) - 1, last + 1 + short // 2)] = False
        contact.append(down)
    return contact


def plant(track, contact, start, end):
    n = len(track)
    runs, f = [], 0
    while f < n:
        if contact[f]:
            first = f
            while f + 1 < n and contact[f + 1]:
                f += 1
            runs.append([first, f, track[(first + f) // 2, [0, 2]].copy()])
        f += 1
    if not runs or runs[0][0] > 0:
        runs.insert(0, [0, 3, None])
    if runs[-1][1] < n - 1:
        runs.append([n - 4, n - 1, None])
    if len(runs) < 2:  # a foot that never lifted still has to move from one stance to the other
        runs = [[0, 3, None], [n - 4, n - 1, None]]
    runs[0][2], runs[-1][2] = np.array(start), np.array(end)
    out = np.zeros((n, 3))
    for first, last, at in runs:
        out[first:last + 1, :2] = at
    for a, b in zip(runs, runs[1:]):
        gap = b[0] - a[1]
        lift = min(.034, .16 * np.linalg.norm(b[2] - a[2]))
        for f in range(a[1] + 1, b[0]):
            t = (f - a[1]) / gap
            # The shoe is off the floor before it travels and has stopped before it lands.
            u = np.clip((t - .05) / .9, 0, 1)
            out[f, :2] = a[2] + (b[2] - a[2]) * u * u * (3 - 2 * u)
            out[f, 2] = lift * np.sin(np.pi * t) ** 1.5
    return out


def upper(joints, yaw):
    """The model's upper body in the game's space (facing -z), 17 numbers a frame: unit directions of the left
    upper arm and forearm and the right upper arm and forearm, then trunk lean, trunk roll, chest twist, hip
    twist and hip roll in radians."""
    c, s = np.cos(yaw), np.sin(yaw)

    def toward(a, b):
        v = joints[:, b] - joints[:, a]
        v = v / np.linalg.norm(v, axis=1, keepdims=True).clip(1e-8)
        return np.stack([c * v[:, 0] - s * v[:, 2], v[:, 1], s * v[:, 0] + c * v[:, 2]], axis=1)
    arms = np.concatenate([toward(11, 12), toward(12, 13), toward(17, 18), toward(18, 19)], axis=1)
    # The model's indoor stroll barely swings. Give the arms a little more, and more of it in front.
    for at, middle in ((2, .07), (8, .07), (5, -.2), (11, -.2)):
        arms[:, at] = (arms[:, at] - middle) * 1.45 + middle - .05
    spine, chest, hips = toward(0, 4), toward(11, 17), toward(22, 26)
    trunk = np.stack([np.arctan2(spine[:, 2], spine[:, 1]), np.arctan2(-spine[:, 0], spine[:, 1]),
                      np.arctan2(-chest[:, 2], chest[:, 0]), np.arctan2(-hips[:, 2], hips[:, 0]),
                      np.arctan2(hips[:, 1], np.hypot(hips[:, 0], hips[:, 2]))], axis=1)
    return gaussian_filter1d(np.concatenate([arms, trunk], axis=1), 1, axis=0, mode='nearest')


def stances(stations, name):
    a, b = name.split('-')
    return [(np.array(stations[k]['at'], float), np.array(stations[k]['face'], float) / np.linalg.norm(stations[k]['face'])) for k in (a, b)]


def bake(model, body, stations, name, via, tuck=False):
    start, end = stances(stations, name)
    return bake_joints(walk(model, body, start, end, via), start, end, name, tuck)


def bake_joints(joints, start, end, name, tuck):
    n = len(joints)
    root = gaussian_filter1d(joints[:, 0], 2, axis=0, mode='nearest')
    heading = gaussian_filter1d(np.unwrap(heading_of(joints)), 2.5, mode='nearest')
    ankles = [gaussian_filter1d(joints[:, j], 1, axis=0, mode='nearest') for j in (24, 28)]
    feet = []
    contact = footsteps(ankles)
    for i, side in enumerate((-1, 1)):  # the game's left is -x when facing -z
        stance = lambda p: p[0] + side * HALF * np.array([-p[1][1], p[1][0]])
        feet.append(plant(ankles[i], contact[i], stance(start), stance(end)))
    # The body starts and ends exactly on the stations.
    ramp = lambda t: (lambda c: c * c * (3 - 2 * c))(np.clip(t, 0, 1))
    head = lambda d: np.arctan2(d[0], d[1])
    frames = np.arange(n)
    into, out = ramp(1 - frames / 14), ramp(1 - (n - 1 - frames) / 14)
    for axis, value in ((0, 0), (2, 1)):
        root[:, axis] += into * (start[0][value] - root[0, axis]) + out * (end[0][value] - root[-1, axis])
    for weight, at, station in ((into, 0, start), (out, -1, end)):
        miss = head(station[1]) - heading[at]
        heading = heading + weight * np.arctan2(np.sin(miss), np.cos(miss))
    bob = root[:, 1] - np.median(root[:, 1])
    bob *= ramp(frames / 10) * ramp((n - 1 - frames) / 10)
    # The game's people face -z at yaw zero.
    yaw = heading + np.pi
    table = np.c_[root[:, 0], root[:, 2], yaw, np.clip(bob, -.03, .02), feet[0], feet[1], upper(joints, yaw)]
    if tuck:  # through a narrow gap the arms swing close along the body, not out from it
        for at, out in ((10, -1), (13, -1), (16, 1), (19, 1)):
            table[:, at] = out * np.minimum(out * table[:, at], -.04 if at in (13, 19) else .02)
    if not np.isfinite(table).all():
        raise ValueError('Invalid motion ' + name)
    return np.round(table, 3).tolist()


def checked_walks(folder, plan):
    """Use the salon's 27 playback values, not the generic 23 used for scoring."""
    found = {}
    for file in folder.glob('*.json'):
        check = json.loads(file.read_text(encoding='utf-8'))
        if not isinstance(check, dict) or not check.get('name', '').startswith('salon-') or 'source' not in check:
            continue
        name = check['name'][6:]
        if name not in plan['routes']:
            continue
        source = check['source']
        if len(source) != 64 or any(c not in '0123456789abcdef' for c in source):
            raise ValueError('Invalid motion ID for ' + name)
        if name in found:
            raise ValueError('Use one checked result per route for ' + name)
        take = json.loads((folder / (source + '.json')).read_text(encoding='utf-8'))
        joints = np.array(take['clip']['joints'], float)
        if (take['name'] != check['name'] or not np.isclose(take['total'], check['total'], rtol=0, atol=1e-8)
                or joints.shape != (len(check['table']), 30, 3) or not np.isfinite(joints).all()):
            raise ValueError('Motion and check disagree for ' + name)
        start, end = stances(plan['stations'], name)
        for station, pose in ((start, take['spec']['from']), (end, take['spec']['keys'][-1]['at'])):
            at, face = station
            if not np.allclose(pose, [*at, np.arctan2(*face)], rtol=0, atol=1e-7):
                raise ValueError('Station changed for ' + name)
        found[name] = bake_joints(joints, start, end, name, plan['routes'][name].get('tuck', False))
    if not found:
        raise ValueError('No checked salon walks in ' + str(folder))
    return {name: found[name] for name in plan['routes'] if name in found}


def generate(path, kimodo, plan):
    import onnxruntime as ort

    body = skeleton(kimodo)
    with path.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != MODEL:
            raise ValueError('Use the MotionBricks SOMA v6 FP32 model')
    options = ort.SessionOptions()
    options.enable_cpu_mem_arena = False
    model = ort.InferenceSession(str(path), options, providers=['CPUExecutionProvider'])
    walks = {}
    for name, route in plan['routes'].items():
        walks[name] = bake(model, body, plan['stations'], name, route['via'], route.get('tuck', False))
        print(name, len(walks[name]), 'frames', flush=True)
    return walks


if __name__ == '__main__':
    path, source, routes, out = map(Path, sys.argv[1:5])
    plan = json.loads(routes.read_text(encoding='utf-8'))
    walks = checked_walks(source, plan) if sys.argv[1] == '--cpu' else generate(path, source, plan)
    out.write_text(json.dumps(walks, separators=(',', ':')) + '\n')
