"""Generate Uncle Keung's walks and postures with NVIDIA MotionBricks SOMA (CPU ONNX Runtime).
Runs on a queue worker: python generate.py soma.onnx skel.json route.json out.json. Skeleton conventions follow
tools/motion/salon-walks.py.
Positions in out.json are in the shop's floor frame: x, z metres; heading 0 faces +Z.
"""
import hashlib
import json
import sys

import numpy as np
from scipy.spatial.transform import Rotation

PARENT = [-1, 0, 1, 2, 3, 4, 5, 6, 6, 6, 3, 10, 11, 12, 13, 13, 3, 16, 17, 18, 19, 19, 0, 22, 23, 24, 0, 26, 27, 28]


def skeleton(path):
    """The 30 joint SOMA rest pose and bind rotations the model was trained on (from a Kimodo checkout)."""
    with open(path, encoding='utf-8') as source:
        data = json.load(source)
    return np.array(data['rest']), np.array(data['bind'])


def align(a, b):
    a, b = a / np.linalg.norm(a), np.asarray(b, float) / np.linalg.norm(b)
    axis = np.cross(a, b)
    n = np.linalg.norm(axis)
    if n < 1e-8:
        return np.eye(3)
    return Rotation.from_rotvec(axis / n * np.arctan2(n, a @ b)).as_matrix()


def pose(body, x, z, heading, lean=.06, crouch=0.0, head=0.0, turn=0.0):
    """Global joint positions and bind rotations of a standing pose facing (sin h, 0, cos h). lean bends forward."""
    rest, bind = body
    bend = np.arccos(np.clip(1 - crouch / .86, -1, 1))
    rot = [np.eye(3)] * 30
    for j in range(1, 30):
        base = rot[PARENT[j]]
        if j in (1, 2, 3):
            base = base @ Rotation.from_euler('yx', [turn / 3, lean / 3]).as_matrix()
        if j == 4:
            base = base @ Rotation.from_euler('x', head - lean * .5).as_matrix()
        if j in (22, 26):
            base = Rotation.from_euler('x', -bend).as_matrix()
        if j in (23, 27):
            base = Rotation.from_euler('x', bend).as_matrix()
        if j in (24, 28):
            base = np.eye(3)
        rot[j] = base
    # The arms hang: upper arm, forearm and hand point down the sides.
    for s, first in ((1, 10), (-1, 16)):
        chest = rot[3]
        upper = align(rest[first + 2] - rest[first + 1], [s * .13, -.99, .03])
        fore = align(rest[first + 3] - rest[first + 2], [s * .07, -.98, .18])
        rot[first + 1] = chest @ upper
        for j in (first + 2, first + 3, first + 4, first + 5):
            rot[j] = chest @ fore
    yaw = Rotation.from_euler('y', heading).as_matrix()
    rot = np.array([yaw @ r for r in rot])
    joints = np.zeros((30, 3))
    joints[0] = [x, rest[0, 1] - rest[:, 1].min() - crouch, z]
    for j in range(1, 30):
        # Each offset is carried by the rotation of its parent joint.
        joints[j] = joints[PARENT[j]] + rot[PARENT[j]] @ (rest[j] - rest[PARENT[j]])
    return joints, rot @ bind


def heading_of(joints):
    across = joints[..., 26, :] - joints[..., 22, :]  # right hip minus left hip
    return np.arctan2(across[..., 2], -across[..., 0])


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True).clip(1e-8)


def transition(model, start_j, start_r, end_j, end_r, frames):
    """start and end are four frames each. Returns about `frames` poses from the last start frame to the last end frame."""
    origin = start_j[3, 0] * [1, 0, 1]
    basis = Rotation.from_euler('y', heading_of(start_j)[3] - np.pi / 2).as_matrix()
    joints = np.concatenate([start_j, end_j])
    points = (joints - origin) @ basis
    matrices = basis.T @ np.concatenate([start_r, end_r])
    angles = heading_of(points)
    root = points[:, 0]
    nxt = [1, 2, 3, 3, 5, 6, 7, 7]
    step = (root[nxt] - root) * 30
    step[3], step[7] = step[2], step[6]
    turn = angles[nxt] - angles
    turn = np.arctan2(np.sin(turn), np.cos(turn))
    turn[3], turn[7] = turn[2], turn[6]
    local = points[:, 1:] - root[:, None, :] * [1, 0, 1]
    inputs = dict(global_root_values=np.c_[root, np.cos(angles), np.sin(angles)],
                  local_root_values=np.c_[30 * turn, step[:, 0], step[:, 2], root[:, 1]],
                  local_poses=np.c_[local.reshape(8, -1), matrices[:, :, :, :2].swapaxes(-1, -2).reshape(8, -1)])
    inputs = {k: v[None].astype('f') for k, v in inputs.items()}
    inputs.update({'has_' + k: np.ones((1, 8), np.int32) for k in list(inputs)})
    tokens = int(np.clip(round((frames + 6) / 4), 6, 16))
    inputs['allowed_pred_num_tokens'] = np.eye(11, dtype=np.int32)[tokens - 6:tokens - 5]
    raw, count = model.run(['pred_global_motions', 'pred_num_tokens'], inputs)
    data = raw[0, 3:4 * int(count.item()) - 3]
    joint = data[:, 5:92].reshape(len(data), 29, 3) + data[:, None, :3] * [1, 0, 1]
    joint = np.concatenate([data[:, None, :3], joint], axis=1) @ basis.T + origin
    xy = data[:, 92:272].reshape(-1, 30, 2, 3)
    x = unit(xy[:, :, 0])
    z = unit(np.cross(x, xy[:, :, 1]))
    rot = basis @ np.stack([x, np.cross(z, x), z], axis=-1)
    # Ease the miss at both ends onto the supplied poses, as the MotionBricks runtime does.
    b = np.linspace(0, 1, len(data))
    b = b * b * (3 - 2 * b)
    joint += (1 - b)[:, None, None] * (start_j[3] - joint[0]) + b[:, None, None] * (end_j[3] - joint[-1])
    for idx, tr, weight in [(0, start_r[3], 1 - b), (-1, end_r[3], b)]:
        delta = Rotation.from_matrix(tr @ rot[idx].swapaxes(-1, -2)).as_rotvec()
        rot = Rotation.from_rotvec((weight[:, None, None] * delta).reshape(-1, 3)).as_matrix().reshape(rot.shape) @ rot
    return joint, rot


def target(body, key):
    """Four frames of a key pose. A passing key moves through it at key['speed']."""
    x, z, h = key['at']
    speed = key.get('speed', 0)
    joints, rots = [], []
    for k in range(4):
        back = (3 - k) / 30 * speed
        j, r = pose(body, x - np.sin(h) * back, z - np.cos(h) * back, h, **key.get('body', {}))
        joints.append(j)
        rots.append(r)
    return np.array(joints), np.array(rots)


def run(model, body, spec):
    out = {}
    for name, clip in spec.items():
        start = dict(at=clip['from'], body=clip.get('body', {}))
        j0, r0 = target(body, start)
        track_j, track_r = [j0], [r0]
        for key in clip['keys']:
            tj, tr = target(body, key)
            sj = np.concatenate(track_j)[-4:]
            sr = np.concatenate(track_r)[-4:]
            j, r = transition(model, sj, sr, tj, tr, round(key['seconds'] * 30))
            track_j.append(j[1:])
            track_r.append(r[1:])
        j = np.concatenate(track_j)[3:]
        r = np.concatenate(track_r)[3:]
        assert np.isfinite(j).all() and np.isfinite(r).all()
        quat = Rotation.from_matrix((r @ body[1].swapaxes(-1, -2)).reshape(-1, 3, 3)).as_quat().reshape(len(j), 30, 4)
        out[name] = dict(joints=np.round(j, 4).tolist(), quats=np.round(quat, 5).tolist())
        print(name, len(j), 'frames', 'end', np.round(j[-1, 0], 3), flush=True)
    return out


def open_model(path, threads=None):
    import onnxruntime as ort
    digest = hashlib.sha256()
    with open(path, 'rb') as f:
        while chunk := f.read(1 << 22):
            digest.update(chunk)
    if digest.hexdigest() != '856419dc72aeb14e591eebf4dd0ea05734a2506ddb00bcd39dd6dac2ad60f4fb':
        raise ValueError('Use the MotionBricks SOMA v6 FP32 model')
    options = ort.SessionOptions()
    if threads is not None:
        if threads < 1:
            raise ValueError('Use at least one CPU thread')
        options.intra_op_num_threads = threads
        options.inter_op_num_threads = 1
        options.add_session_config_entry('session.intra_op.allow_spinning', '0')
    return ort.InferenceSession(path, sess_options=options, providers=['CPUExecutionProvider'])


if __name__ == '__main__':
    body = skeleton(sys.argv[2])
    spec = json.load(open(sys.argv[3], encoding='utf-8'))
    model = open_model(sys.argv[1])
    json.dump(run(model, body, spec), open(sys.argv[4], 'w'), separators=(',', ':'))
