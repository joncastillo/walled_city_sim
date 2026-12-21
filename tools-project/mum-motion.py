"""Bake the small things Mei's mother does while she reads, with NVIDIA MotionBricks SOMA on the CPU.
Each move starts and ends in the reading pose, so the game can play them in any order with still reading between.
Run python tools-project/mum-motion.py .local/soma.onnx from the project root.
"""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
import onnxruntime as ort
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation

# Indices into the 30 SOMA joints used as targets: shoulder, upper arm, elbow, wrist and two hand joints a side.
LEFT, RIGHT = slice(10, 16), slice(16, 22)


def pose(lean=0.0, turn=0.0, nod=0.0, left=None, right=None):
    """Metres, facing +X, right hand on +Z. left and right place a wrist; the elbow is put between."""
    spine = [[0, y, 0] for y in (.95, 1.05, 1.16, 1.31, 1.45, 1.5, 1.56)]
    joints = spine + [[.08, 1.57, 0], [.1, 1.65, -.03], [.1, 1.65, .03]]
    for side, wrist in ((-1, left), (1, right)):
        shoulder = np.array([0, 1.4, side * .19])
        # Hands held up and forward, as round a book.
        end = np.array(wrist if wrist is not None else [.3, 1.14, side * .12])
        elbow = (shoulder + end) / 2 + [-.08, -.12, side * .08]
        along = (end - elbow) / np.linalg.norm(end - elbow)
        joints.extend([[0, 1.4, side * .06], shoulder, elbow, end, end + along * .05, end + along * .14])
    for side in (-1, 1):
        joints.extend([[0, .94, side * .1], [.025, .52, side * .11], [0, .09, side * .12], [.16, .02, side * .12]])
    xyz = np.array(joints, dtype=float)
    rotations = np.tile(Rotation.from_euler('y', 90, degrees=True).as_matrix(), (30, 1, 1))
    for first, last, pivot, pitch, yaw in [(1, 22, 0, lean, turn), (4, 10, 4, nod, turn * .5)]:
        delta = Rotation.from_euler('zy', [-pitch, yaw]).as_matrix()
        xyz[first:last] = (xyz[first:last] - xyz[pivot]) @ delta.T + xyz[pivot]
        rotations[first:last] = delta @ rotations[first:last]
    return np.r_[xyz[1:].flatten(), rotations[:, :, :2].transpose(0, 2, 1).flatten()]


REST = {}
# name: the pose reached, held for a beat, then released back to reading.
MOVES = {
    # The right hand takes the page's edge and carries it over.
    'page': dict(lean=.08, nod=.1, right=[.36, 1.17, -.1]),
    # Sits back from the book, lifts her face and rubs the side of her neck.
    'neck': dict(lean=-.12, nod=-.22, turn=-.08, right=[.06, 1.46, .13]),
    # Looks round to the window.
    'window': dict(turn=.55, nod=-.08),
    # Eases her back: shoulders roll, chin up.
    'stretch': dict(lean=-.2, nod=-.18, left=[.14, 1.0, -.3], right=[.14, 1.0, .3]),
    # Brushes a strand of hair back behind her ear.
    'hair': dict(nod=.08, turn=.1, right=[.08, 1.6, .15]),
}


def segment(model, start, end, tokens=3):
    fields = dict(global_root_values=[0, .95, 0, 1, 0], local_root_values=[0, 0, 0, .95])
    inputs = {k: np.tile(v, (1, 8, 1)).astype('f') for k, v in fields.items()}
    inputs['local_poses'] = np.array([[pose(**start)] * 4 + [pose(**end)] * 4], dtype='f')
    for key in list(inputs):
        inputs['has_' + key] = np.ones((1, 8), np.int32)
    inputs['allowed_pred_num_tokens'] = np.eye(11, dtype=np.int32)[tokens:tokens + 1]
    raw, count = model.run(['pred_global_motions', 'pred_num_tokens'], inputs)
    return raw[0, 3:4 * int(count.item()) - 3, 5:92].reshape(-1, 29, 3)


def channels(xyz):
    """Game axes: the body faces -Z with its right hand on +X. Joint n of pose() is row n - 1."""
    torso, head = xyz[:, 3] - xyz[:, 0], xyz[:, 5] - xyz[:, 3]
    across = xyz[:, 16] - xyz[:, 10]
    eyes = xyz[:, 8] - xyz[:, 7]
    lean = np.arctan2(torso[:, 0], torso[:, 1])
    nod = np.arctan2(head[:, 0], head[:, 1]) - lean
    turn = np.arctan2(across[:, 0], across[:, 2])
    look = np.arctan2(eyes[:, 0], eyes[:, 2]) - turn
    hands = []
    for wrist in (12, 18):
        # Where the wrist is against the chest, turned back with the shoulders.
        offset = xyz[:, wrist] - xyz[:, 3]
        c, s = np.cos(-turn), np.sin(-turn)
        x, y, z = offset[:, 0] * c + offset[:, 2] * s, offset[:, 1], -offset[:, 0] * s + offset[:, 2] * c
        hands += [z, y, -x]
    return np.array([lean, turn, nod, look, *hands]).T


def move(model, target):
    there, back = segment(model, REST, target), segment(model, target, REST)
    going, returning = channels(there), channels(back)
    # The model does not end exactly where the return starts, so the held beat eases from one to the other.
    ease = np.linspace(0, 1, 16)[:, None]
    hold = going[-1] + (returning[0] - going[-1]) * (ease * ease * (3 - 2 * ease))
    frames = np.concatenate([going, hold, returning])
    # Played at three quarters of the model's pace, then filtered to take the small jitters out.
    at = np.linspace(0, len(frames) - 1, int(len(frames) * 1.35))
    frames = np.array([np.interp(at, np.arange(len(frames)), channel) for channel in frames.T]).T
    frames = gaussian_filter1d(frames, 3.5, axis=0, mode='nearest')
    # Everything is an offset from reading, and returns to nothing.
    t = np.linspace(0, 1, len(frames))[:, None]
    frames -= frames[0] + (frames[-1] - frames[0]) * (t * t * (3 - 2 * t))
    if not np.isfinite(frames).all():
        raise ValueError('Invalid motion')
    return np.round(frames, 4).tolist()


path = Path(sys.argv[1])
if hashlib.file_digest(path.open('rb'), 'sha256').hexdigest() != '856419dc72aeb14e591eebf4dd0ea05734a2506ddb00bcd39dd6dac2ad60f4fb':
    raise ValueError('Use the MotionBricks SOMA v6 FP32 model')
model = ort.InferenceSession(str(path), providers=['CPUExecutionProvider'])
moves = {name: move(model, target) for name, target in MOVES.items()}
for name, frames in moves.items():
    peak = np.abs(frames).max(axis=0)
    print(name, len(frames), 'frames; lean turn nod look', peak[:4].round(2), 'right hand', peak[7:].round(2))
Path('components/characters/people/mum-idle.json').write_text(json.dumps(moves) + '\n')
