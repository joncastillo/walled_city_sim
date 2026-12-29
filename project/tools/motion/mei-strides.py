"""Bake Mei's walk and run once. Run from project/ with
python tools/motion/mei-strides.py soma.onnx KIMODO_FOLDER
Use the same MotionBricks SOMA v6 model and Kimodo skeleton as the salon.
"""
import hashlib
import json
from pathlib import Path
import runpy
import sys

import numpy as np
import onnxruntime as ort
from scipy.spatial.transform import Rotation

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'keung-motion'))
import generate as g


def stride(body, speed, frame, sprint):
    """Four keys arriving at a left contact, facing +Z."""
    rest, bind = body
    keys = []
    for i in range(-3, 1):
        k = (i + frame) / 30
        d = -i / 3
        lean = .16 if sprint else .065
        j, r = g.pose(body, 0, k * speed, 0, lean=lean, crouch=(.06 if sprint else .035) - .027 * d)
        rot = r @ bind.swapaxes(-1, -2)

        def x(angle):
            return Rotation.from_euler('x', angle).as_matrix()

        def y(angle):
            return Rotation.from_euler('y', angle).as_matrix()

        rot[0] = y(-.08 + d * .022)
        for h in range(1, 11):
            rot[h] = y(.085 - d * .032) @ rot[h]
        rot[16] = rot[10]
        for sign, arm in ((1, 11), (-1, 17)):
            angle = (-.25 - sign * .59 if sprint else -.145 - sign * .32) * (1 - .17 * d)
            bend = (1.35 - .17 * sign if sprint else .39 - .12 * sign) - .12 * d * sign
            upper = [sign * .155, -np.cos(angle), np.sin(angle)]
            lower = [-sign * (.3 if sprint else .08), -np.cos(angle + bend), np.sin(angle + bend)]
            rot[arm] = g.align(rest[arm + 1] - rest[arm], upper)
            rot[arm + 1:arm + 5] = g.align(rest[arm + 2] - rest[arm + 1], lower)
        if sprint:
            a = [.57+.34*d, .18-.22*d, -.01, -.14-.3*d, -1.50+.36*d, -1.06+.25*d]
        else:
            a = [.46+.04*d, .33-.17*d, .25, -.31+.08*d, -.61+.25*d, -.32+.25*d]
        for joint, angle in zip((22, 23, 24, 26, 27, 28), a):
            rot[joint] = x(-angle)
        for jnt in range(1, 30):
            parent = g.PARENT[jnt]
            j[jnt] = j[parent] + rot[parent] @ (rest[jnt] - rest[parent])
        keys.append((j, rot @ bind))
    return [np.array(v) for v in zip(*keys)]


def derive(j, r, bind, sprint):
    """Fit 2 cycles with a mirrored opposite-side pass and a periodic seam."""
    phase = np.linspace(0, 2, len(j))
    at = np.arange(24) / 24
    rots = r @ bind.swapaxes(-1, -2)

    def wave(t):
        a = t[:, None] * (2 * np.pi * np.arange(1, 6))
        return np.c_[np.ones(len(t)), np.sin(a), np.cos(a)]

    x = wave(np.r_[phase, phase + .5])
    # Discount the boundary constraints in favour of the interior steps.
    w = (.18 + .82 * np.minimum(1, np.minimum(phase, 2 - phase) * 4))
    w = np.tile(w, 2)
    transform = wave(at) @ np.linalg.pinv(w[:, None] * x) * w

    def fit(a, b):
        return transform @ np.concatenate((a, b))

    def centre(a, amplitude):
        a = a - a.mean()
        return a * (amplitude / max(1e-5, np.abs(a).max()))

    def angles(bone):
        return Rotation.from_matrix(rots[:, bone]).as_euler('YXZ').T

    def arm(k):
        upper, lower = j[:, k+1] - j[:, k], j[:, k+2] - j[:, k+1]
        bend = np.arccos(np.clip((g.unit(upper) * g.unit(lower)).sum(1), -1, 1))
        return np.arctan2(upper[:, 2], -upper[:, 1]), bend, np.abs(g.unit(upper)[:, 0])

    def foot(k):
        ankle = j[:, k] - j[:, 0]
        toe = j[:, k + 1] - j[:, k]
        return ankle[:, 2], j[:, k, 1], np.arctan2(toe[:, 1], toe[:, 2]) + .37

    hip, _, rock = angles(0)
    _, pitch, bank = angles(3)
    twist = np.arctan2(j[:, 17, 2] - j[:, 11, 2], j[:, 11, 0] - j[:, 17, 0])
    _, gaze, _ = angles(5)
    shift, rise = j[:, 0, :2].T
    swing, bend, spread = [fit(l, r) for l, r in zip(arm(11), arm(17))]
    forward, ankle, roll = [fit(l, r) for l, r in zip(foot(24), foot(28))]
    # Adapt SOMA's adult ranges to Mei's short limbs and forward-facing -Z rig.
    channels = {
        "shift": centre(fit(-shift, shift), .011 if sprint else .019),
        "rise": centre(fit(rise, rise), 1),
        "yaw": centre(fit(hip, -hip), .112 if sprint else .099),
        "roll": centre(fit(-rock, rock), .04 if sprint else .052),
        "turn": centre(fit(twist, -twist), .115 if sprint else .075),
        "lean": centre(fit(-pitch, -pitch), .037 if sprint else .014),
        "bank": centre(fit(-bank, bank), .05 if sprint else .029),
        "gaze": centre(fit(-gaze, -gaze), .016 if sprint else .008),
        "arm": centre(swing, .59 if sprint else .318) - (.21 if sprint else .1),
        "bend": centre(bend, .31 if sprint else .135) + (1.31 if sprint else .36),
        "spread": centre(spread, .069 if sprint else .04) + (.205 if sprint else .139),
        "travel": forward, "heel": ankle, "toe": roll,
    }
    # The heel and toe constraints in the game determine the actual plant, in world space.
    # Save the shape of the arc for the time the foot is in the air.
    off = .314 if sprint else .566
    t = np.linspace(off, 1, len(at))
    def arc(y):
        v = np.interp(t, np.r_[at, 1], np.r_[y, y[0]])
        return v - np.linspace(v[0], v[-1], len(v))

    channels["travel"] = arc(forward) / np.ptp(forward)
    lift = np.maximum(0, arc(ankle))
    channels["heel"] = lift / lift.max()
    channels["toe"] = arc(roll)
    return channels


def bake(session, body):
    # Each end is four passing poses at 30 Hz. Ask the model for two complete cycles.
    result = {}
    for name, speed, frames in [('walk', 1.55, 58), ('run', 3.6, 42)]:
        sprint = name == 'run'
        start = stride(body, speed, 0, sprint)
        end = stride(body, speed, frames - 1, sprint)
        j, r = g.transition(session, *start, *end, frames)
        tracks = derive(j, r, body[1], sprint)
        result[name] = {k: np.round(v, 4).tolist() for k, v in tracks.items()}
    return result


if __name__ == '__main__':
    source, folder = map(Path, sys.argv[1:])
    salon = runpy.run_path(str(HERE / 'salon-walks.py'))
    with source.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != salon['MODEL']:
            raise ValueError('Use MotionBricks SOMA v6 FP32')
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    session = ort.InferenceSession(str(source), options, providers=['CPUExecutionProvider'])
    data = bake(session, salon['skeleton'](folder))
    out = HERE.parents[1] / 'components/characters/mei/strides.json'
    out.write_text(json.dumps(data, separators=(',', ':'), allow_nan=False) + '\n')
