"""Whole body clips from key poses with NVIDIA MotionBricks SOMA on the CPU.
Run python tools-project/motion/gestures.py soma.onnx KIMODO_FOLDER|skel.json PLAN.json OUT.json

KIMODO_FOLDER may also be a .json file holding the SOMA "rest" pose and "bind" rotations.

With "flow" in a plan the body passes through its keys without stopping: the targets are joined by a curve that
only comes to rest where a pose is held, and the model's own movement is laid on it (the feet stay planted).
A step may then carry a fifth item, [[seconds into the hold, {changes to the pose}], ...], for shifts while
it is held. "lead" shifts the hips, chest and head earlier by that many frames, so the head arrives before the
body. "life" adds breathing and slow weight shifts that meet themselves where the loop closes.

A plan is written in the game character's own space: feet at zero, facing -Z, the left hand on -X, metres.
It gives the rig's measurements, whether contact must be exact ("contact": true), named poses and a loop of steps [pose, seconds to get there, seconds held, name].
The model makes every move between poses. A step may end with a list of keys [[seconds into the hold, changes]]:
small changes laid over the step's pose (a weight shift, a glance, a tilt), which the body moves through while the
step's timing stays as it was. Optional "accents" lay small eased movements on top of the model's, each
[beat, seconds into it, seconds long, {"hips" | "L" | "R": [x, y, z] metres, "nod" | "turn" | "tilt" | "lean": radians}]:
a weight shift, a settle, a lift before a bow. "lead" turns the head that many seconds ahead of the body. With
"planted": true (keyed plans) the ankles are written exactly where the poses put them, with none of the model's
drift. The output holds 30 frames a second of
[hips x y z, chest quaternion x y z w, head quaternion in the chest x y z w, left hand x y z, right hand x y z,
 left ankle x y z, right ankle x y z] and where each step starts, so the game can lay contacts on top.
"""
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation, Slerp

here = Path(__file__).parent
spec = importlib.util.spec_from_file_location('walks', here / 'salon-walks.py')
walks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(walks)
PARENT = walks.PARENT
FLIP = np.diag([-1.0, 1.0, -1.0])  # game space to model space: half a turn about up


def unit(v):
    return v / max(1e-9, np.linalg.norm(v))


def frame(along, toward):
    x = unit(along)
    z = unit(toward - x * (toward @ x))
    return np.stack([x, np.cross(z, x), z], axis=1)


def two_bone(start, target, a, b, pole):
    """The middle joint and end of a limb reaching for target, bent towards pole."""
    way = target - start
    far = np.clip(np.linalg.norm(way), abs(a - b) + .02, (a + b) * .995)
    way = unit(way)
    along = (a * a - b * b + far * far) / (2 * far)
    out = unit(pole - way * (pole @ way))
    return start + way * along + out * np.sqrt(max(0, a * a - along * along)), start + way * far


class Poser:
    def __init__(self, body, rig):
        self.rest, self.bind = body
        rest = self.rest
        self.floor = rest[:, 1].min()
        self.scale = (rest[0, 1] - self.floor) / rig['hipHeight']
        self.rig = rig

    def pose(self, key):
        rest, s = self.rest, self.scale
        lean, turn = key.get('lean', 0), key.get('turn', 0)
        nod, look, tilt = key.get('nod', 0), key.get('look', 0), key.get('tilt', 0)
        rot = [np.eye(3) for _ in range(30)]
        pos = np.zeros((30, 3))
        r = lambda pitch, yaw, roll=0: Rotation.from_euler('YXZ', [yaw, pitch, roll]).as_matrix()
        rot[0] = r(lean * .3, turn * .25, tilt * .3)
        rot[1] = r(lean * .55, turn * .45, tilt * .4)
        rot[2] = r(lean * .8, turn * .7, tilt * .5)
        rot[3] = r(lean, turn, tilt * .6)
        rot[4] = rot[3] @ r(nod * .2 - lean * .15, look * .2)
        rot[5] = rot[3] @ r(nod * .45 - lean * .3, look * .5, tilt * .2)
        rot[6] = rot[3] @ r(nod - lean * .5, look, tilt * .4)
        for j in (7, 8, 9):
            rot[j] = rot[6]
        for j in (10, 16):
            rot[j] = rot[3]
        heading = key.get('heading', 0)
        about = r(0, heading)
        rot[:10] = [about @ m for m in rot[:10]]
        rot[10] = rot[16] = rot[3]
        hips = np.array(key['hips'], float)
        pos[0] = FLIP @ hips * s
        place = lambda j: pos.__setitem__(j, pos[PARENT[j]] + rot[PARENT[j]] @ (rest[j] - rest[PARENT[j]]))
        for j in list(range(1, 12)) + [16, 17]:
            place(j)
        # Arms: the hand targets are palms, so the wrist stops a little short of them.
        for arm, side, name in ((11, 1, 'L'), (17, -1, 'R')):
            target = FLIP @ np.array(key[name], float) * s
            upper, fore = np.linalg.norm(rest[arm + 1] - rest[arm]), np.linalg.norm(rest[arm + 2] - rest[arm + 1])
            pole = about @ FLIP @ np.array(key.get('pole' + name, [(-.5 if name == 'L' else .5), -1, .35]), float)
            elbow, wrist = two_bone(pos[arm], target, upper, fore + .07 * s, pole)
            wrist = elbow + unit(wrist - elbow) * fore
            rest_dir, back = np.array([side, 0, 0.0]), np.array([0, 0, -1.0])
            bend = unit(elbow - pos[arm] - (wrist - pos[arm]) * ((elbow - pos[arm]) @ (wrist - pos[arm])) / max(1e-9, (wrist - pos[arm]) @ (wrist - pos[arm])))
            rest_frame = frame(rest_dir, back)
            rot[arm] = frame(elbow - pos[arm], bend) @ rest_frame.T
            rot[arm + 1] = frame(wrist - elbow, bend) @ rest_frame.T
            for j in (arm + 2, arm + 3, arm + 4):
                rot[j] = rot[arm + 1]
            for j in (arm + 1, arm + 2, arm + 3, arm + 4):
                place(j)
        # Legs: ankles stay where they are put, knees forward and out.
        for leg, side, name in ((22, 1, 'footL'), (26, -1, 'footR')):
            place(leg)
            a, b = np.linalg.norm(rest[leg + 1] - rest[leg]), np.linalg.norm(rest[leg + 2] - rest[leg + 1])
            target = FLIP @ np.array(key[name], float) * s
            yaw = key.get('yaw' + name[-1], heading)
            pole = r(0, yaw) @ np.array([side * key.get('splay', .2), 0, 1.0])
            knee, ankle = two_bone(pos[leg], target, a, b, pole)
            down, ahead = np.array([0, -1.0, 0]), np.array([0, 0, 1.0])
            rest_frame = frame(down, ahead)
            bent = unit(knee - (pos[leg] + ankle) / 2 + pole * 1e-3)
            rot[leg] = frame(knee - pos[leg], bent) @ rest_frame.T
            rot[leg + 1] = frame(ankle - knee, bent) @ rest_frame.T
            rot[leg + 2] = r(0, side * .1 + yaw)
            rot[leg + 3] = rot[leg + 2]
            for j in (leg + 1, leg + 2, leg + 3):
                place(j)
        return pos, np.stack(rot) @ self.bind

    def table(self, joints, matrices):
        """Model frames back to the game's space and measurements."""
        s, unbind = self.scale, np.linalg.inv(self.bind)
        world = matrices @ unbind
        chest = FLIP @ world[:, 3] @ FLIP
        head = np.swapaxes(world[:, 3], 1, 2) @ world[:, 6]
        head = FLIP @ head @ FLIP
        point = lambda j: joints[:, j] @ FLIP / s
        hips = point(0)
        # A palm is past the wrist, along the forearm.
        palm = lambda elbow, hand: point(hand) + (point(hand) - point(elbow)) / np.linalg.norm(point(hand) - point(elbow), axis=1)[:, None] * .07
        quats = lambda m: Rotation.from_matrix(m).as_quat()
        q1, q2 = quats(chest), quats(head)
        for q in (q1, q2):
            for i in range(1, len(q)):
                if q[i] @ q[i - 1] < 0:
                    q[i] *= -1
        return np.c_[hips, q1, q2, palm(12, 13), palm(18, 19), point(24), point(28)]


def move(model, poser, joints, matrices, target, seconds, least=8):
    """Append frames from the last four played to the target pose, taking about seconds."""
    pos, rot = target
    frames = max(least, int(round(seconds * 30)))
    j, r = walks.segment(model, np.concatenate([joints[-4:], np.repeat(pos[None], 4, 0)]),
                         np.concatenate([matrices[-4:], np.repeat(rot[None], 4, 0)]), frames)
    # The model picks its own length within its tokens; stretch it to the asked time.
    old, new = np.linspace(0, 1, len(j)), np.linspace(0, 1, frames + 1)[1:]
    j = np.stack([np.interp(new, old, column) for column in j.reshape(len(j), -1).T], axis=1).reshape(frames, 30, 3)
    r = np.stack([Slerp(old, Rotation.from_matrix(r[:, k] @ np.linalg.inv(poser.bind[k])))(new).as_matrix() @ poser.bind[k]
                  for k in range(30)], axis=1)
    # Ease what it misses at the far end in over the second half.
    w = np.clip((np.arange(frames) + 1) / frames * 2 - 1, 0, 1)
    w = w * w * (3 - 2 * w)
    j = j + w[:, None, None] * (pos - j[-1])
    for k in range(30):
        miss = Rotation.from_matrix(rot[k] @ r[-1, k].T).as_rotvec()
        r[:, k] = Rotation.from_rotvec(w[:, None] * miss).as_matrix() @ r[:, k]
    return j, r


def settle_keys(table, marks, goals, keep, firm, planted=False):
    """settle() for a plan with keys. The model drifts between its targets. Keep its way of moving but land hips, palms and ankles
    on each mark's pose, so hands stay on tables and tools. A stretch between marks in a hold keeps a share
    ("sway", .2) of the model's own. With "firm" the chest and head are held to the pose too, for bows the
    model would cut short. marks: [(frame, goal name, travelling)], in order; the loop runs into itself."""
    cols = list(range(23)) if firm else [0, 1, 2, *range(11, 23)]
    cols += list(range(23, table.shape[1]))
    model = table[:, cols]
    out, at, before = table.copy(), 0, goals[marks[-1][1]][cols]
    for end, name, travelling in marks:
        goal, n = goals[name][cols], end - at
        if n <= 0:
            continue
        s = np.arange(1, n + 1) / n
        ease = (s * s * (3 - 2 * s))[:, None]
        start, finish = model[at - 1], model[end - 1]
        if travelling:
            out[at:end, cols] = model[at:end] + (1 - ease) * (before - start) + ease * (goal - finish)
        else:
            sway = model[at:end] - (start + s[:, None] * (finish - start))
            out[at:end, cols] = before + ease * (goal - before) + keep * sway
        if planted:
            feet = [cols.index(c) for c in range(17, 23)]
            out[at:end, 17:23] = before[feet] + ease * (goal[feet] - before[feet])
        at, before = end, goal
    return out


def ramp(t):
    c = np.clip(t, 0, 1)
    return c * c * (3 - 2 * c)


def lock(out, beats, counts, goals):
    """Feet go only where the poses put them: still while they bear weight, over in an arc when they move."""
    at = 0
    for i, ((travel, hold), beat) in enumerate(zip(counts, beats)):
        goal, before = goals[beat['pose']], goals[beats[i - 1]['pose']]
        t = np.arange(1, travel + 1) / max(1, travel)
        for foot, yaw in ((17, 24), (20, 25)):
            a, b = before[foot:foot + 3], goal[foot:foot + 3]
            far = np.linalg.norm(b - a)
            if far < .02:
                out[at:at + travel + hold, foot:foot + 3] = b
            else:
                # Up before along when stepping up, along before down when stepping down.
                rise = b[1] - a[1]
                high = ramp((t - .1) / (.55 if rise > .1 else .8))
                along = ramp((t - (.35 if rise > .1 else .1)) / (.55 if abs(rise) > .1 else .8))
                if rise < -.1:
                    high, along = ramp((t - .4) / .55), ramp((t - .1) / .55)
                out[at:at + travel, foot] = a[0] + (b[0] - a[0]) * along
                out[at:at + travel, foot + 2] = a[2] + (b[2] - a[2]) * along
                out[at:at + travel, foot + 1] = a[1] + rise * high + min(.07, .3 * far) * np.sin(np.pi * np.clip((t - .1) / .8, 0, 1))
                out[at + travel:at + travel + hold, foot:foot + 3] = b
            if out.shape[1] > 23:
                out[at:at + travel, yaw] = before[yaw] + (goal[yaw] - before[yaw]) * ramp((t - .1) / .8)
                out[at + travel:at + travel + hold, yaw] = goal[yaw]
        at += travel + hold
    return out


def settle(table, beats, counts, goals, keep, firm):
    """The model drifts between its targets. Keep its way of moving but land hips, palms and ankles
    on the pose, so hands stay on tables and tools. A hold keeps a share ("sway", .2) of the model's own.
    With "firm" the chest and head are held to the pose too, for bows the model would cut short."""
    cols = list(range(23)) if firm else [0, 1, 2, *range(11, 23)]
    cols += list(range(23, table.shape[1]))
    model = table[:, cols]
    out, at = table.copy(), 0
    for i, ((travel, hold), beat) in enumerate(zip(counts, beats)):
        goal, before = goals[beat['pose']][cols], goals[beats[i - 1]['pose']][cols]
        s = np.arange(1, travel + 1) / max(1, travel)
        s = (s * s * (3 - 2 * s))[:, None]
        out[at:at + travel, cols] = model[at:at + travel] + (1 - s) * (before - model[at - 1]) + s * (goal - model[at + travel - 1])
        at += travel
        if hold:
            sway = model[at:at + hold] - model[at:at + hold].mean(0)
            out[at:at + hold, cols] = goal + keep * sway
            at += hold
    # Feet stay exactly where the poses put them: they only travel when a pose moves them.
    at = 0
    for i, ((travel, hold), beat) in enumerate(zip(counts, beats)):
        goal, before = goals[beat['pose']][17:23], goals[beats[i - 1]['pose']][17:23]
        s = np.arange(1, travel + 1) / max(1, travel)
        s = (s * s * (3 - 2 * s))[:, None]
        out[at:at + travel, 17:23] = before + s * (goal - before)
        out[at + travel:at + travel + hold, 17:23] = goal
        at += travel + hold
    return out


def flow(plan, poser, table, beats, counts, goals):
    """The model's way of moving laid on a smooth curve through the keys."""
    total = len(table)
    feet = slice(17, 23)
    keep = np.r_[[.45] * 3, [.55] * 8, [plan.get('arcs', .3)] * 6, [0] * 6]
    knots, at, spans = [], 0, []
    for (travel, hold), beat, step in zip(counts, beats, plan['loop']):
        goal = goals[beat['pose']]
        knots.append((at + travel - 1, goal))
        spans.append((at, travel, hold))
        for seconds, change in (step[4] if len(step) > 4 else []):
            frame = at + travel + int(round(seconds * 30))
            if frame >= at + travel + hold - 1:
                raise ValueError('A key lies outside its hold: ' + beat['name'])
            key = {**plan['base'], **plan['poses'][beat['pose']], **change}
            pos, rot = poser.pose(key)
            knots.append((frame, poser.table(pos[None], rot[None])[0]))
        if hold > 1:
            knots.append((at + travel + hold - 1, goal))
        at += travel + hold
    times = np.array([t for t, _ in knots])
    values = np.stack([v for _, v in knots])
    for a in (3, 7):  # the same way round, or a quaternion would turn the long way
        for i in range(1, len(values)):
            if values[i, a:a + 4] @ values[i - 1, a:a + 4] < 0:
                values[i, a:a + 4] *= -1
    around = np.r_[times - total, times, times + total]
    curve = PchipInterpolator(around, np.tile(values, (3, 1)))(np.arange(total))
    out = curve.copy()
    for at, travel, hold in spans:
        # What the model does between its ends, beyond a straight line from one to the other.
        for start, count, share in ((at, travel, 1), (at + travel, hold, plan.get('sway', .2) / .55)):
            if count < 3:
                continue
            part = table[start:start + count].copy()
            s = np.linspace(0, 1, count)[:, None]
            dev = part - ((1 - s) * part[0] + s * part[-1])
            dev *= np.clip(np.sin(np.pi * s) * 2, 0, 1)
            out[start:start + count] += dev * keep * share
    out[:, feet] = curve[:, feet]
    return out


def lead(table, frames):
    """The head and eyes go first, then the chest and hips; the hands follow."""
    out = table.copy()
    for name, columns in (('hips', slice(0, 3)), ('chest', slice(3, 7)), ('head', slice(7, 11))):
        out[:, columns] = np.roll(table[:, columns], -frames.get(name, 0), axis=0)
    return out


def life(table, options):
    """Breathing, and the small shifts of somebody who is not a statue. Whole cycles, so the loop closes."""
    out = table.copy()
    total = len(table)
    t = np.arange(total) / 30
    wave = lambda period, phase=0: np.sin(2 * np.pi * (max(1, round(total / 30 / period)) * t / (total / 30)) + phase)
    breath = options.get('breath', .018) * wave(options.get('period', 4.2))
    shift = options.get('shift', .008)
    out[:, 0] += shift * (.7 * wave(7.3, 1) + .3 * wave(3.1, 4))
    out[:, 2] += shift * .5 * (.7 * wave(8.9, 2) + .3 * wave(3.7))
    turn = lambda columns, pitch, yaw, roll: out.__setitem__((slice(None), columns), (
        Rotation.from_euler('YXZ', np.c_[yaw, pitch, roll]) * Rotation.from_quat(out[:, columns])).as_quat())
    turn(slice(3, 7), breath, shift * 1.5 * wave(9.7, 3), shift * wave(6.1, 5))
    idle = options.get('head', .022)
    turn(slice(7, 11), -breath * .6 + idle * .6 * wave(5.3, 2), idle * (.7 * wave(6.7) + .3 * wave(2.9, 1)), idle * .5 * wave(8.3, 4))
    for a in (3, 7):
        for i in range(1, total):
            if out[i, a:a + 4] @ out[i - 1, a:a + 4] < 0:
                out[i, a:a + 4] *= -1
    return out


def accents(table, beats, plan):
    """Small movements laid over the model's: each rises and dies away smoothly, and wraps round the loop."""
    time = np.arange(len(table)) / 30
    length = len(table) / 30
    start = {b['name']: b['start'] for b in beats}
    turn = {'chest': np.zeros((len(table), 3)), 'head': np.zeros((len(table), 3))}
    for beat, offset, span, change in plan.get('accents', []):
        u = ((time - start[beat] - offset) % length) / span
        bump = np.where(u < 1, np.sin(np.pi * np.clip(u, 0, 1)) ** 2, 0)[:, None]
        for name, first in (('hips', 0), ('L', 11), ('R', 14)):
            if name in change:
                table[:, first:first + 3] += bump * change[name]
        # The body faces -Z here: leaning and nodding forward turn backwards about X.
        turn['chest'] += bump * [-change.get('lean', 0), change.get('turn', 0), 0]
        turn['head'] += bump * [-change.get('nod', 0), change.get('look', 0), change.get('tilt', 0)]
    for name, first in (('chest', 3), ('head', 7)):
        table[:, first:first + 4] = (Rotation.from_quat(table[:, first:first + 4]) * Rotation.from_rotvec(turn[name])).as_quat()
        for i in range(1, len(table)):
            if table[i, first:first + 4] @ table[i - 1, first:first + 4] < 0:
                table[i, first:first + 4] *= -1
    ahead = int(round(plan.get('lead', 0) * 30))
    table[:, 7:11] = np.roll(table[:, 7:11], -ahead, axis=0)
    return table


def bake(model, body, plan):
    poser = Poser(body, plan['rig'])
    poses = {name: poser.pose({**plan['base'], **key}) for name, key in plan['poses'].items()}
    loop = plan['loop']
    first = poses[loop[-1][0]]
    joints, matrices = np.repeat(first[0][None], 4, 0), np.repeat(first[1][None], 4, 0)
    beats, counts, marks, keyed, at, clock = [], [], [], {}, 0, 0
    # Under "flow" the fifth items are read by flow() instead.
    has_keys = not plan.get('flow') and any(len(entry) > 4 for entry in loop)
    for step, entry in enumerate(loop):
        pose, travel, hold, name = entry[:4]
        keys = entry[4] if has_keys and len(entry) > 4 else []
        beats.append({'name': name, 'pose': pose, 'start': round(at / 30, 3), 'travel': travel, 'hold': hold})
        # Stretches to make: (target name, seconds, travelling). Keys cut the hold into small moves.
        stretches, done_hold, last = [(pose, travel, True)], 0, pose
        for i, (when, changes) in enumerate(keys):
            key = f'{pose}~{step}.{i}'
            keyed[key] = {**plan['base'], **plan['poses'][pose], **changes}
            poses[key] = poser.pose(keyed[key])
            stretches.append((key, when - done_hold, False))
            done_hold, last = when, key
        stretches.append((last, hold - done_hold, False))
        done, parts = 0, [0, 0]
        # A long move or hold is chained in pieces the model can make at once.
        for target, seconds, travelling in stretches:
            before = done
            if plan.get('lock'):
                # Frames are counted from the start of the loop, so short keys are not dropped and loops of the
                # same length stay in step.
                clock += seconds
                left = round(clock * 30) - at - done
                while left > 0:
                    piece = left if left <= 54 else min(48, left // 2)
                    j, r = move(model, poser, joints, matrices, poses[target], piece / 30, 1)
                    joints, matrices = np.concatenate([joints, j]), np.concatenate([matrices, r])
                    left -= piece
                    done += len(j)
                seconds = 0
            while seconds > .2:
                piece = seconds if seconds <= 1.8 else min(1.6, seconds / 2)
                j, r = move(model, poser, joints, matrices, poses[target], piece)
                joints, matrices = np.concatenate([joints, j]), np.concatenate([matrices, r])
                seconds -= piece
                done += len(j)
            parts[0 if travelling else 1] += done - before
            marks.append((at + done, target, travelling))
        counts.append(parts)
        at += done
        print(name, done, 'frames', flush=True)
    table = poser.table(joints[4:], matrices[4:])
    turns = lambda pose: [pose.get('heading', 0), pose.get('yawL', pose.get('heading', 0)), pose.get('yawR', pose.get('heading', 0))]
    named = {name: {**plan['base'], **key} for name, key in plan['poses'].items()}
    if plan.get('turns'):
        table = np.c_[table, np.zeros((len(table), 3))]
    if plan.get('flow'):
        goals = {name: poser.table(pos[None], rot[None])[0] for name, (pos, rot) in poses.items()}
        table = flow(plan, poser, table, beats, [(sum(t[:1]), sum(t[1:])) for t in counts], goals)
    elif plan.get('contact'):
        goals = {name: poser.table(pos[None], rot[None])[0] for name, (pos, rot) in poses.items()}
        if plan.get('planted'):
            # The game's hips sit higher than the model's, so the model's legs would lift an ankle it can reach.
            for name, row in goals.items():
                key = keyed.get(name) or named[name]
                row[17:23] = [*key['footL'], *key['footR']]
        if plan.get('turns'):
            goals = {name: np.r_[goal, turns(keyed.get(name) or named[name])] for name, goal in goals.items()}
        if has_keys:
            table = settle_keys(table, marks, goals, plan.get('sway', .2), plan.get('firm', False), plan.get('planted', False))
        else:
            table = settle(table, beats, counts, goals, plan.get('sway', .2), plan.get('firm', False))
    frames = plan.get('lead') if isinstance(plan.get('lead'), dict) else None
    if frames:
        plan = {**plan, 'lead': 0}
    # A keyed plan's head lead is the one roll below; accents() would add a second.
    if plan.get('accents') or plan.get('lead') and not has_keys:
        table = accents(table, beats, plan)
    table = gaussian_filter1d(table, 1.5, axis=0, mode='wrap')
    if plan.get('lock'):
        # After the filter, so a planted shoe does not creep; the arcs are smooth of themselves.
        lock(table, beats, counts, goals)
    if plan.get('shift'):
        phase = np.arange(len(table)) / len(table) * 2 * np.pi * max(1, round(len(table) / 30 / 8))
        yaw = table[:, 23] if table.shape[1] > 23 else 0
        sway = plan['shift'] * np.sin(phase)
        table[:, 0] += sway * np.cos(yaw)
        table[:, 2] -= sway * np.sin(yaw)
        table[:, 1] -= np.abs(sway) * .25
    table[:, 7:11] = np.roll(table[:, 7:11], -round(plan.get('lead', 0) * 30), axis=0)
    for a in (3, 7):
        table[:, a:a + 4] /= np.linalg.norm(table[:, a:a + 4], axis=1)[:, None]
    if frames:
        table = lead(table, frames)
    # Older plans carry a bare "life": 1, which means nothing here.
    if isinstance(plan.get('life'), dict):
        table = life(table, plan['life'])
        for a in (3, 7):
            table[:, a:a + 4] /= np.linalg.norm(table[:, a:a + 4], axis=1)[:, None]
    if not np.isfinite(table).all():
        raise ValueError('Invalid motion')
    return {'fps': 30, 'beats': beats, 'frames': np.round(table, 3).tolist()}


if __name__ == '__main__':
    path, kimodo, plan, out = map(Path, sys.argv[1:5])
    with path.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != walks.MODEL:
            raise ValueError('Use the MotionBricks SOMA v6 FP32 model')
    options = ort.SessionOptions()
    options.enable_cpu_mem_arena = False
    model = ort.InferenceSession(str(path), options, providers=['CPUExecutionProvider'])
    if kimodo.suffix == '.json':
        rig = json.loads(kimodo.read_text())
        body = np.array(rig['rest']), np.array(rig['bind'])
    else:
        body = walks.skeleton(kimodo)
    result = bake(model, body, json.loads(plan.read_text()))
    out.write_text(json.dumps(result, separators=(',', ':')) + '\n')
    print(len(result['frames']) / 30, 's', out.stat().st_size // 1024, 'kB')
