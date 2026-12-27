"""The noodle workshop's body takes: one 48 s loop for each of the maker, the helper and the child, generated with
NVIDIA MotionBricks SOMA on the CPU and baked with the frame layout of tools-project/keung-motion/bake.py.
python tools-project/motion/noodle-takes.py soma.onnx skel.json world/kowloon/studies/shops/noodle-takes.json
Keys are [seconds into the loop, x, z, heading, body]; heading 0 faces +Z in the workshop's own metres.
The hands' work on things is solved in the game (noodle-day.ts); these takes give the body under it.
"""
import importlib.util
import json
import sys
from math import atan2
from pathlib import Path

import numpy as np
import onnxruntime as ort
from scipy.spatial.transform import Rotation, Slerp

HERE = Path(__file__).resolve().parent


def module(name):
    spec = importlib.util.spec_from_file_location(name, HERE.parent / 'keung-motion' / f'{name}.py')
    made = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(made)
    return made


generate, bake = module('generate'), module('bake')

LOOP = 48.0
PIECE = 1.5  # the model in-betweens at most about two seconds at a time


def facing(at, to):
    return atan2(to[0] - at[0], to[1] - at[1])


def B(lean=.06, turn=0.0, head=0.0, crouch=0.0):
    return dict(lean=lean, turn=turn, head=head, crouch=crouch)


# The maker stands at the wrapping table; he turns on the spot to the helper behind him and to the child in front.
M = (.26, -2.0)
OUT = (.15, -1.7)  # a step out past the end of the table, to the child
IN = (.1, -1.5)  # half a step closer, to reach the top of its head
WORK = facing(M, (.72, -2.1))
HELPER = facing(M, (.02, -2.72))
CHILD = facing(M, (.0, -.95))
STOCK = facing(M, (.66, -1.9))
PILE = facing(M, (.45, -2.5))  # he turns to it rather than wringing at the waist
def by(dx, dz):
    """Weight over to one foot: a few centimetres off the station, the shoes staying where they are."""
    return (M[0] + dx, M[1] + dz)


maker = [
    (0.0, M, WORK, B(.2, -.15, .25)), (1.0, by(.025, .03), WORK, B(.34, -.4, .3, .02)), (2.3, by(.01, -.03), WORK, B(.24, 0, .3)),
    (4.4, M, WORK, B(.3, .05, .35)), (5.8, by(.02, .035), WORK, B(.27, 0, .35)), (7.2, by(.035, -.02), WORK, B(.3, -.05, .35)), (8.6, M, PILE, B(.3, 0, .2, .02)),
    (9.8, by(-.015, .03), WORK, B(.12, 0, .2)), (11.0, by(-.03, .02), WORK, B(.08, -.2, .2)), (12.0, M, WORK, B(.0, -.35, 0)),
    (13.0, by(.025, .03), WORK, B(.34, -.4, .3, .02)), (14.3, by(.01, -.03), WORK, B(.24, 0, .3)), (16.2, M, WORK, B(.3, .05, .35)),
    (18.0, by(.02, .035), WORK, B(.26, -.05, .3)), (19.2, by(.01, -.02), PILE, B(.28, 0, .2, .02)), (20.2, M, PILE, B(.2, 0, .1)),
    (21.3, M, PILE, B(.08, 0, 0)), (22.2, M, HELPER, B(.2, 0, .2)),  # the parcel is down before he turns
    (23.3, M, HELPER, B(.2, .3, .15, .02)),
    (24.3, M, STOCK, B(.28, .2, .25, .02)), (25.2, M, PILE, B(.24, 0, .2, .02)), (26.2, M, HELPER, B(.18, 0, .2)),
    (27.0, by(-.02, -.02), HELPER, B(.04, 0, -.05)),
    (28.4, M, WORK, B(.2, 0, .3)), (30.0, by(.03, .02), WORK, B(.22, .1, .35)), (31.2, by(-.01, .01), WORK, B(.08, .1, .1)), (32.2, M, WORK, B(.2, .25, .3)),
    (33.2, M, CHILD, B(.14, 0, .2)), (34.8, OUT, CHILD, B(.42, 0, .12, .2)), (36.2, OUT, CHILD, B(.4, .05, .1, .2)), (37.3, IN, CHILD, B(.42, .1, .08, .2)), (38.7, IN, CHILD, B(.4, .1, .08, .2)),
    (39.6, M, CHILD, B(.08, 0, 0)), (41.0, M, WORK, B(.08, 0, .1)), (42.4, by(-.025, 0), WORK, B(-.12, .05, -.2)),
    (43.6, by(-.015, .02), WORK, B(-.06, -.1, -.05)), (44.6, by(.0, .01), WORK, B(.22, 0, .25)), (45.6, by(.02, -.025), WORK, B(.14, -.1, .25)),
    (46.4, M, WORK, B(.22, -.15, .25)), (LOOP, M, WORK, B(.2, -.15, .25)),
]

# The helper works at the trough, carries fresh nests over and takes the finished parcels back.
T_, D = (-1.02, -3.55), (-.21, -2.50)  # D shows the helper past the maker from the front
VIA = (-.55, -3.0)  # between the carton stack and the yellow cabinet
TROUGH = facing(T_, (-1.42, -3.55))
GIVE = facing(D, M)
PEEK = facing(VIA, (.06, -1.14))
helper = [
    (0.0, T_, TROUGH, B(.32, 0, .25)), (2.0, T_, TROUGH, B(.46, .2, .35, .02)), (4.0, T_, TROUGH, B(.18, -.2, .1)),
    (6.0, T_, TROUGH, B(.46, -.15, .35, .02)), (8.0, T_, TROUGH, B(.2, .25, .2)), (10.0, T_, TROUGH, B(.04, .3, -.1)),
    (12.0, T_, TROUGH, B(.42, .1, .3)), (14.0, T_, TROUGH, B(.42, -.1, .3)), (15.6, T_, TROUGH, B(.1, 0, .1)),
    (16.8, T_, facing(T_, VIA), B(.06)), (18.4, VIA, facing(T_, D), B(.06)), (19.6, D, facing(VIA, D), B(.06)), (20.8, D, GIVE, B(.06, 0, -.05)),
    (22.0, D, GIVE, B(.12, 0, .1)), (24.0, D, GIVE, B(.1, 0, 0)), (26.0, D, GIVE, B(.12, 0, .1)),
    (27.0, D, GIVE, B(.04, 0, -.1)), (28.2, D, facing(D, VIA), B(.06)), (29.6, VIA, facing(D, T_), B(.06)), (31.0, T_, facing(VIA, T_), B(.06)),
    (32.4, T_, TROUGH, B(.1)), (33.8, T_, TROUGH, B(.36, -.3, .3, .03)), (35.6, T_, facing(T_, VIA), B(.1, 0, .1)),
    # Steps out past the cartons, where the lane can see them, to watch the child.
    (37.0, VIA, PEEK, B(.1, 0, .1)), (38.2, (-.53, -2.98), PEEK, B(.16, -.1, .15)), (39.4, VIA, PEEK, B(.06, .1, .05)),
    (40.6, (-.575, -3.0), PEEK, B(.08, 0, .15)), (42.0, VIA, PEEK, B(.14, .1, .2)), (43.4, (-.53, -2.99), PEEK, B(.06, -.05, .1)),
    (44.5, VIA, PEEK, B(.08, 0, .1)), (46.2, T_, TROUGH, B(.3, .1, .3)), (LOOP, T_, TROUGH, B(.22, 0, .25)),
]

# The child stays by her parents' work: hands up on the table's left rim, down on her heels over a rubber ball, round
# to the lane when someone passes, up to the maker to tug his sleeve, then kneading the scrap of dough he gives her.
C, NEAR = (-.06, -.93), (.06, -1.14)
EDGE = (.08, -1.12)  # hands reach the rim from here
CLEAR = (-.17, -.9)  # a step back from the trough, so the squat clears it
TUG = (.15, -1.6)  # at his right side
LOOK = (-.1, -1.02)
RIM = facing(EDGE, (.6, -1.4))  # square enough to the rim for both hands
FLOOR = facing(CLEAR, (-.41, -.8))  # the ball
LANE = facing(LOOK, (-.45, .6))
child = [
    (0.0, EDGE, RIM, B(.1, 0, -.1)), (1.6, (.085, -1.135), RIM, B(.14, 0, -.12)), (3.6, EDGE, RIM, B(.08, 0, -.1)),
    (4.8, CLEAR, FLOOR, B(.3, 0, .35)), (6.6, (-.175, -.885), FLOOR, B(.34, .1, .35)), (8.3, CLEAR, FLOOR, B(.2, 0, .2)),
    (9.3, C, facing(C, (.5, -1.4)), B(.02, 0, -.1)), (10.6, EDGE, RIM, B(.1, 0, -.15)), (12.8, (.075, -1.11), RIM, B(.12, 0, -.15)),
    (14.2, (.04, -1.09), facing(EDGE, (.5, -1.9)), B(.02, 0, -.05)), (16.0, (.05, -1.12), facing(EDGE, (.5, -1.9)), B(.04, .1, -.1)),
    (17.4, EDGE, RIM, B(.12, -.1, -.2)), (19.4, (.085, -1.135), RIM, B(.1, 0, -.15)),
    (20.6, (.0, -1.16), facing((.0, -1.16), D), B(.02, 0, -.1)), (22.6, (-.01, -1.2), facing((.0, -1.16), D), B(.08, .1, -.15)),
    (24.4, (.02, -1.17), facing((.0, -1.16), M), B(.02, 0, -.05)), (26.4, (.0, -1.18), facing((.0, -1.16), M), B(.04, 0, -.1)),
    # Someone passes in the lane.
    (27.8, LOOK, LANE, B(.02, -.2, 0)), (29.0, (-.115, -1.01), LANE, B(.06, 0, 0)), (29.4, LOOK, facing(LOOK, (.5, .3)), B(.04, .25, 0)),
    (31.0, TUG, facing(TUG, (.22, -2.0)), B(.04, 0, -.25)), (31.8, (.145, -1.59), facing(TUG, (.22, -2.0)), B(-.02, 0, -.3)),
    (32.7, TUG, facing(TUG, (.22, -2.0)), B(.02, 0, -.3)),
    (34.2, NEAR, facing(NEAR, OUT), B(.02, 0, -.3)), (36.0, NEAR, facing(NEAR, OUT), B(.06, 0, -.25)),
    (37.6, (.05, -1.135), facing(NEAR, OUT), B(.04, 0, -.1)), (39.6, (.07, -1.15), facing(NEAR, (-.3, -.9)), B(.1, 0, .2)),
    (41.4, NEAR, facing(NEAR, (-.5, -.4)), B(.08, 0, .2)), (43.0, (.04, -1.13), facing(NEAR, (-.2, -.6)), B(.1, .1, .15)),
    (44.4, EDGE, RIM, B(.14, 0, .1)), (45.6, (.085, -1.11), RIM, B(.1, 0, .05)), (46.8, EDGE, RIM, B(.06, 0, 0)),
    (LOOP, EDGE, RIM, B(.1, 0, -.1)),
]


def mix(a, b, s):
    turn = atan2(np.sin(b[2] - a[2]), np.cos(b[2] - a[2]))
    at = tuple(np.array(a[1]) * (1 - s) + np.array(b[1]) * s)
    return (a[0] + (b[0] - a[0]) * s, at, a[2] + turn * s, {k: a[3][k] + (b[3][k] - a[3][k]) * s for k in a[3]})


def resample(joints, rot, frames):
    """The model picks its own length to within a few frames; stretch the piece to exactly `frames` intervals."""
    x, to = np.linspace(0, 1, len(joints)), np.linspace(0, 1, frames + 1)
    out_j = np.stack([np.interp(to, x, c) for c in joints.reshape(len(joints), -1).T], 1).reshape(frames + 1, 30, 3)
    out_r = np.stack([Slerp(x, Rotation.from_matrix(rot[:, j]))(to).as_matrix() for j in range(30)], 1)
    return out_j, out_r


def take(model, body, keys):
    pieces = [keys[0]]
    for a, b in zip(keys, keys[1:]):
        n = max(1, int(np.ceil((b[0] - a[0]) / PIECE - 1e-6)))
        pieces += [mix(a, b, (i + 1) / n) for i in range(n)]

    def target(i):
        t, at, h, pose = pieces[i]
        speed = 0
        if 0 < i < len(pieces) - 1:  # keep walking through a key in the middle of a walk
            before, after = np.array(at) - pieces[i - 1][1], np.array(pieces[i + 1][1]) - at
            if np.linalg.norm(before) > .05 and np.linalg.norm(after) > .05:
                speed = np.linalg.norm(after) / (pieces[i + 1][0] - t)
        key = dict(at=[at[0], at[1], h], body=pose, speed=speed)
        return generate.target(body, key)
    j0, r0 = target(0)
    track_j, track_r = [j0[3:]], [r0[3:]]
    last_j, last_r = j0, r0
    for i in range(1, len(pieces)):
        frames = round(pieces[i][0] * 30) - round(pieces[i - 1][0] * 30)
        j, r = generate.transition(model, last_j, last_r, *target(i), frames)
        j, r = resample(j, r, frames)
        track_j.append(j[1:])
        track_r.append(r[1:])
        last_j, last_r = np.concatenate([last_j, j[1:]])[-4:], np.concatenate([last_r, r[1:]])[-4:]
    joints, rot = np.concatenate(track_j), np.concatenate(track_r)
    quat = Rotation.from_matrix((rot @ body[1].swapaxes(-1, -2)).reshape(-1, 3, 3)).as_quat().reshape(len(joints), 30, 4)
    return dict(joints=joints.tolist(), quats=quat.tolist())


if __name__ == '__main__':
    body = generate.skeleton(sys.argv[2])
    options = ort.SessionOptions()
    options.enable_cpu_mem_arena = False
    model = ort.InferenceSession(sys.argv[1], options, providers=['CPUExecutionProvider'])
    out = {}
    for name, keys in (('maker', maker), ('helper', helper), ('child', child)):
        ends = [keys[0][1][0], keys[0][1][1], keys[0][2]]
        out[name] = bake.bake(take(model, body, keys), {'from': ends, 'keys': [{'at': ends}]})
        t = np.array(out[name])
        slide = max(np.linalg.norm(np.diff(t[:, c:c + 2], axis=0), axis=1)[(t[1:, c + 2] == 0) & (t[:-1, c + 2] == 0)].max(initial=0) for c in (9, 13))
        print(name, len(t), 'frames; planted slide %.4f m; hips step %.3f m' % (slide, np.linalg.norm(np.diff(t[:, :2], axis=0), axis=1).max()))
    Path(sys.argv[3]).write_text(json.dumps(out, separators=(',', ':')) + '\n')
