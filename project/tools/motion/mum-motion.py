"""Bake what Mei's mother does with her body, with NVIDIA MotionBricks SOMA on the CPU.
Reading moves start and end in the reading pose, so the game can play them in any order with still reading between.
'rise' is how she gets up from the chair; the game plays it backwards to sit.
Keys are given where the body changes, and each stretch carries on from the last four frames played.
Run python tools/motion/mum-motion.py soma.onnx skel.json from the project root.
"""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
import onnxruntime as ort
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'keung-motion'))
from generate import PARENT, align, skeleton, transition  # noqa: E402

# SOMA faces +Z with its right hand on -X. The game's figures face -Z with the right hand on +X.
TO_GAME = np.diag([-1.0, 1.0, -1.0])


def pose(body, lean=.1, turn=0.0, roll=0.0, nod=.35, look=0.0, tilt=0.0, up=0.0, left=None, right=None):
    """A pose on the chair (up 0) or standing (up 1). lean and nod bend forward; left and right place a wrist as
    [out to that side, up from the chest joint, forward], and default to holding a book."""
    rest, bind = body
    thigh = np.linalg.norm(rest[23] - rest[22])
    shin = np.linalg.norm(rest[24] - rest[23])
    foot = rest[24, 1] - rest[:, 1].min()
    hips_z = up * thigh * .9
    hips = np.array([0, foot + shin + .03 + up * (thigh - .05), hips_z])
    rot = [np.eye(3)] * 30
    joints = np.zeros((30, 3))
    joints[0] = hips

    def carry(j):
        joints[j] = joints[PARENT[j]] + rot[PARENT[j]] @ (rest[j] - rest[PARENT[j]])

    for j in (1, 2, 3):
        rot[j] = Rotation.from_euler('yxz', [turn / 3, lean / 3, roll / 3]).as_matrix() @ rot[j - 1]
        carry(j)
    head = Rotation.from_euler('yxz', [look, nod, tilt]).as_matrix()
    for j, share in zip((4, 5, 6, 7, 8, 9), (.4, .75, 1, 1, 1, 1)):
        rot[j] = rot[3] @ Rotation.from_rotvec(share * Rotation.from_matrix(head).as_rotvec()).as_matrix()
        carry(j)
    for side, first, wrist in ((1, 10, left), (-1, 16, right)):
        rot[first] = rot[3]
        carry(first)
        carry(first + 1)
        shoulder = joints[first + 1]
        out, high, ahead = wrist if wrist is not None else (.12, -.05, .3)
        goal = joints[3] + rot[3] @ np.array([side * out, high, ahead])
        a = np.linalg.norm(rest[first + 2] - rest[first + 1])
        b = np.linalg.norm(rest[first + 3] - rest[first + 2])
        way = goal - shoulder
        far = np.clip(np.linalg.norm(way), abs(a - b) + .02, (a + b) * .995)
        way /= np.linalg.norm(way)
        along = (a * a + far * far - b * b) / (2 * far)
        pole = rot[3] @ np.array([side * .5, -1.0, -.35])
        pole -= way * (pole @ way)
        pole /= np.linalg.norm(pole)
        elbow = shoulder + way * along + pole * np.sqrt(max(0, a * a - along * along))
        end = shoulder + way * far
        rot[first + 1] = align(rest[first + 2] - rest[first + 1], elbow - shoulder)
        rot[first + 2] = align(rest[first + 3] - rest[first + 2], end - elbow)
        for j in (first + 3, first + 4, first + 5):
            rot[j] = rot[first + 2]
        for j in (first + 2, first + 3, first + 4, first + 5):
            carry(j)
    for first, x in ((22, rest[22, 0]), (26, rest[26, 0])):
        rot[first] = np.eye(3)
        carry(first)
        # Feet stay where they are on the floor; the knee goes forward.
        ankle = np.array([x, foot, thigh * .95])
        hip = joints[first]
        way = ankle - hip
        far = np.clip(np.linalg.norm(way), abs(thigh - shin) + .02, (thigh + shin) * .998)
        way /= np.linalg.norm(way)
        along = (thigh ** 2 + far ** 2 - shin ** 2) / (2 * far)
        pole = np.array([0, .2, 1.0])
        pole -= way * (pole @ way)
        pole /= np.linalg.norm(pole)
        knee = hip + way * along + pole * np.sqrt(max(0, thigh ** 2 - along ** 2))
        rot[first] = align(rest[first + 1] - rest[first], knee - hip)
        rot[first + 1] = align(rest[first + 2] - rest[first + 1], ankle - knee)
        rot[first + 2] = rot[first + 3] = np.eye(3)
        for j in (first + 1, first + 2, first + 3):
            carry(j)
    return joints, np.array(rot) @ bind


def still(body, key):
    j, r = pose(body, **key)
    return np.array([j] * 4), np.array([r] * 4)


def play(model, body, keys, start=None):
    """keys: (seconds, pose) pairs after the start pose. Returns joints and pose rotations at 30 Hz."""
    first = start if start is not None else {}
    joints, rots = [still(body, first)[0]], [still(body, first)[1]]
    for seconds, key in keys:
        tj, tr = still(body, key)
        frames = round(seconds * 30)
        j, r = transition(model, np.concatenate(joints)[-4:], np.concatenate(rots)[-4:], tj, tr, frames)
        # The model runs to lengths of its own; take the time the key asks for.
        at = np.linspace(0, len(j) - 1, frames + 1)
        low = np.minimum(len(j) - 2, at.astype(int))
        part = (at - low)[:, None, None]
        j = j[low] * (1 - part) + j[low + 1] * part
        r = r[low] + (r[low + 1] - r[low]) * part[..., None]
        u, _, vt = np.linalg.svd(r)
        joints.append(j[1:])
        rots.append((u @ vt)[1:])
    j, r = np.concatenate(joints)[3:], np.concatenate(rots)[3:]
    assert np.isfinite(j).all() and np.isfinite(r).all()
    return j, r @ body[1].swapaxes(-1, -2)


def channels(joints, rots):
    """Game axes: the torso's turns, the head's turns on the torso, and each wrist from the chest, facing with it."""
    chest = rots[:, 3]
    torso = Rotation.from_matrix(TO_GAME @ chest @ TO_GAME.T).as_euler('YXZ')
    head = Rotation.from_matrix(TO_GAME @ (chest.swapaxes(-1, -2) @ rots[:, 6]) @ TO_GAME.T).as_euler('YXZ')
    yaw = Rotation.from_euler('y', torso[:, :1]).as_matrix()
    hands = []
    for wrist in (13, 19):
        offset = (joints[:, wrist] - joints[:, 3]) @ TO_GAME.T
        hands.append(np.einsum('nij,ni->nj', yaw, offset))
    # x, y, z turns of the torso and the head, then the left and right wrist.
    return np.c_[torso[:, [1, 0, 2]], head[:, [1, 0, 2]], hands[0], hands[1]]


READ = {}
# Seconds and the pose arrived at. Reading is the empty pose. Her right hand goes across to the left of her neck,
# so the head lies over to the right.
NECK_HAND = dict(right=(-.04, .2, .08), tilt=.2, nod=-.05, lean=-.06, look=.1)
MOVES = {
    # Eyes reach the foot of the page; she leans in a little as the leaf goes over, then settles.
    'page': [(.5, dict(nod=.42, look=.12, lean=.13)), (.6, dict(nod=.45, look=.1, lean=.17, left=(.1, -.02, .34), turn=.05)),
             (.7, dict(nod=.42, look=-.02, lean=.15, left=(-.04, .0, .32), turn=-.06)),
             (.6, dict(nod=.38, look=-.1, lean=.12)), (.6, READ)],
    # Her neck is stiff: the chin lifts, the hand comes up and works the side of it, and goes back to the book.
    'neck': [(.55, dict(nod=.1, lean=.05)), (.8, dict(NECK_HAND)), (.5, dict(NECK_HAND, tilt=.3, nod=.05, right=(-.05, .17, .09))),
             (.5, dict(NECK_HAND, tilt=.12, nod=-.2, right=(-.03, .22, .08))),
             (.5, dict(NECK_HAND, tilt=.26, nod=-.1, right=(-.05, .18, .09))), (.5, dict(nod=-.12, tilt=.05, lean=.02, right=(.08, .02, .24))),
             (.6, dict(nod=.2)), (.5, READ)],
    # Something outside catches her ear: the head goes first, the shoulders follow, and she comes back.
    'window': [(.45, dict(look=.5, nod=.15)), (.55, dict(look=.75, turn=.3, nod=.05)), (.7, dict(look=.82, turn=.34, nod=.02, tilt=.06)),
               (.7, dict(look=.6, turn=.3, nod=.08)), (.5, dict(look=.1, turn=.12, nod=.3)), (.6, READ)],
    # Eases her back with the book let down to her lap: chin up, shoulders back, one side and then the other.
    'stretch': [(.6, dict(lean=.02, nod=.25, left=(.13, -.14, .28), right=(.13, -.14, .28))),
                (.9, dict(lean=-.2, nod=-.3, left=(.19, -.16, .2), right=(.19, -.16, .2))),
                (.6, dict(lean=-.22, nod=-.28, roll=.11, tilt=.12, left=(.19, -.16, .2), right=(.19, -.16, .2))),
                (.7, dict(lean=-.2, nod=-.26, roll=-.11, tilt=-.14, left=(.19, -.16, .2), right=(.19, -.16, .2))),
                (.6, dict(lean=.05, nod=.1, left=(.13, -.14, .28), right=(.13, -.14, .28))), (.7, READ)],
    # A strand has fallen across her eye: two fingers carry it back behind the ear.
    'hair': [(.4, dict(nod=.28, tilt=.08)), (.7, dict(right=(.09, .3, .09), nod=.2, tilt=.14, look=.14)),
             (.6, dict(right=(.11, .27, -.01), nod=.18, tilt=.16, look=.18)), (.45, dict(right=(.1, .21, -.02), nod=.22, tilt=.1, look=.1)),
             (.6, dict(right=(.16, .03, .2), nod=.33)), (.5, READ)],
}


def smooth(frames, sigma):
    """Take out the small jitters and leave both ends at rest."""
    frames = gaussian_filter1d(frames, sigma, axis=0, mode='nearest')
    return frames


def move(model, body, keys):
    frames = smooth(channels(*play(model, body, keys)), 2.2)
    # Everything is an offset from reading, and returns to nothing, leaving and arriving without a jerk.
    frames = frames - frames[0]
    n = len(frames)
    t = np.clip((np.arange(n) - (n - 16)) / 15, 0, 1)[:, None]
    frames = frames * (1 - t * t * (3 - 2 * t))
    t = np.clip(np.arange(n) / 12, 0, 1)[:, None]
    frames = frames * (t * t * (3 - 2 * t))
    return np.round(frames, 4).tolist()


def rise(model, body):
    """How far up, how far the hips have gone forward, and how far she bends, from the chair to standing."""
    keys = [(.55, dict(lean=.55, nod=.2, left=(.13, -.12, .28), right=(.13, -.12, .28))),
            (.55, dict(up=.45, lean=.62, nod=.1, left=(.14, -.16, .26), right=(.14, -.16, .26))),
            (.6, dict(up=.95, lean=.18, nod=.2, left=(.14, -.14, .26), right=(.14, -.14, .26))),
            (.45, dict(up=1, lean=.04, nod=.2, left=(.14, -.14, .26), right=(.14, -.14, .26)))]
    joints, rots = play(model, body, keys)
    hips = smooth((joints[:, 0] - joints[0, 0]) @ TO_GAME.T, 2)
    hips -= hips[0]
    lean = -Rotation.from_matrix(TO_GAME @ rots[:, 3] @ TO_GAME.T).as_euler('YXZ')[:, 1]
    lean = smooth(lean, 2)
    height, forward = np.clip(hips[:, 1] / hips[-1, 1], 0, 1.02), np.clip(-hips[:, 2] / -hips[-1, 2], -.1, 1.02)
    height[-1] = forward[-1] = 1
    return np.round(np.c_[height, forward, lean - lean[0]], 4).tolist()


if __name__ == '__main__':
    path = Path(sys.argv[1])
    if hashlib.file_digest(path.open('rb'), 'sha256').hexdigest() != '856419dc72aeb14e591eebf4dd0ea05734a2506ddb00bcd39dd6dac2ad60f4fb':
        raise ValueError('Use the MotionBricks SOMA v6 FP32 model')
    body = skeleton(sys.argv[2])
    model = ort.InferenceSession(str(path), providers=['CPUExecutionProvider'])
    moves = {name: move(model, body, keys) for name, keys in MOVES.items()}
    moves['rise'] = rise(model, body)
    for name, frames in moves.items():
        print(name, len(frames), 'frames; least', np.min(frames, axis=0).round(2), '\n    most', np.max(frames, axis=0).round(2))
    Path('components/characters/people/mum-idle.json').write_text(json.dumps(moves, separators=(',', ':')) + '\n')
