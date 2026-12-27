"""Turn generate.py's joint tracks into the game's frames, with support feet locked to the floor.
python tools-project/keung-motion/bake.py out.json world/kowloon/ground/kwong-ming/keung/walks.json
Frame: [x, z, yaw, bob, lean, twist, roll, head pitch, head yaw, left foot x, z, lift, yaw, right foot x, z, lift, yaw,
left wrist from shoulder x, y, z, right wrist x, y, z]. Game axes: the body faces -Z at yaw zero, its right on +X.
footsteps() and plant() follow tools-project/motion/salon-walks.py.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation

HALF = .11
# The least a shoe's middle keeps to its own side of the other's.
WIDE = .13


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
    """A shoe that is nearly still is carrying weight. One shoe swings at a time, long enough to read as a step."""
    speed = [np.linalg.norm(np.gradient(track[:, [0, 2]], axis=0), axis=1) * 30 for track in ankles]
    n = len(speed[0])
    # The quicker shoe is the one in the air, so the two never leave the floor together.
    swing = [(s >= .3) & (s >= speed[1 - i]) for i, s in enumerate(speed)]
    for flags in swing:
        flags[0] = flags[-1] = False
        # A shoe that rests only a moment in mid step has not been put down.
        for first, last in list(runs(flags, False)):
            if last - first < 3 and first > 0 and last < n - 1:
                flags[first:last + 1] = True
    for i, flags in enumerate(swing):
        other = swing[1 - i]
        for first, last in list(runs(flags, True)):
            # Lengthen a short swing into the frames where the other shoe is down.
            while last - first + 1 < 10:
                before = first > 1 and not other[first - 1] and not flags[first - 1]
                after = last < n - 2 and not other[last + 1]
                if before:
                    first -= 1
                    flags[first] = True
                if after and last - first + 1 < 10:
                    last += 1
                    flags[last] = True
                if not before and not after:
                    break
        # What is still too short to be a step is a twitch: the shoe stays where it is.
        for first, last in list(runs(flags, True)):
            if last - first + 1 < 6:
                flags[first:last + 1] = False
    return [~swing[0], ~swing[1]]


def plant(track, contact, start, end):
    n = len(track)
    spans = [[a, b, track[(a + b) // 2, [0, 2]].copy()] for a, b in runs(contact, True)]
    if not spans or spans[0][0] > 0:
        spans.insert(0, [0, 2, None])
    if spans[-1][1] < n - 1:
        spans.append([n - 3, n - 1, None])
    spans[0][2], spans[-1][2] = np.array(start), np.array(end)
    return spans


def apart(spans, heading, n):
    """Move the footfalls so each shoe stays on its own side: no crossing, no shoe on top of the other."""
    for _ in range(8):
        for i, side in enumerate((-1, 1)):
            for k, (first, last, at) in enumerate(spans[i]):
                # The stances the walk starts and ends on are fixed by the route.
                if first == 0 or last == n - 1:
                    continue
                for a, b, other in spans[1 - i]:
                    if b < first - 6 or a > last + 6:
                        continue
                    h = heading[(max(a, first) + min(b, last)) // 2 % n]
                    right = np.array([-np.cos(h), np.sin(h)])
                    gap = side * np.dot(at - other, right)
                    if gap < WIDE:
                        at = at + side * right * (WIDE - gap) * .6
                spans[i][k][2] = at
    return spans


def lay(spans, n):
    out = np.zeros((n, 3))
    for first, last, at in spans:
        out[first:last + 1, :2] = at
    for a, b in zip(spans, spans[1:]):
        gap = b[0] - a[1]
        far = np.linalg.norm(b[2] - a[2])
        lift = min(.06, .02 + .18 * far) if far > .02 else 0
        for f in range(a[1] + 1, b[0]):
            t = (f - a[1]) / gap
            u = np.clip((t - .06) / .88, 0, 1)
            out[f, :2] = a[2] + (b[2] - a[2]) * u * u * u * (u * (u * 6 - 15) + 10) * .5 + (b[2] - a[2]) * u * u * (3 - 2 * u) * .5
            # Up quickly off the toe, down gently.
            out[f, 2] = lift * np.sin(np.pi * t ** .85) ** 1.3
    return out


def around(tracks, heading):
    """A swinging shoe goes round the standing one instead of through it."""
    for i, side in enumerate((-1, 1)):
        track, other = tracks[i], tracks[1 - i]
        for first, last in list(runs(track[:, 2] > 0, True)):
            frames = np.arange(first, last + 1)
            bend = np.sin(np.pi * (frames - first + 1) / (len(frames) + 1)) ** 2
            right = np.stack([-np.cos(heading[frames]), np.sin(heading[frames])], 1)
            gap = side * ((track[frames, :2] - other[frames, :2]) * right).sum(1)
            near = np.linalg.norm(track[frames, :2] - other[frames, :2], axis=1) < .2
            need = np.where(near & (bend > .25), (WIDE - gap) / bend.clip(.25), 0).max()
            if need > 0:
                track[frames, :2] += side * right * (min(need, .16) * bend)[:, None]
    return tracks


def ramp(t):
    c = np.clip(t, 0, 1)
    return c * c * (3 - 2 * c)


def bake(clip, spec):
    joints = np.array(clip['joints'])
    rot = Rotation.from_quat(np.array(clip['quats']).reshape(-1, 4)).as_matrix().reshape(len(joints), 30, 3, 3)
    n = len(joints)
    frames = np.arange(n)
    start, end = spec['from'], spec['keys'][-1]['at']
    into, out = ramp(1 - frames / 14), ramp(1 - (n - 1 - frames) / 14)
    root = gaussian_filter1d(joints[:, 0], 2.5, axis=0, mode='nearest')
    across = joints[:, 26] - joints[:, 22]
    heading = gaussian_filter1d(np.unwrap(np.arctan2(across[:, 2], -across[:, 0])), 3, mode='nearest')
    for weight, at, station in ((into, 0, start), (out, -1, end)):
        root[:, 0] += weight * (station[0] - root[at, 0])
        root[:, 2] += weight * (station[1] - root[at, 2])
        miss = station[2] - heading[at]
        heading = heading + weight * np.arctan2(np.sin(miss), np.cos(miss))
    ankles = [gaussian_filter1d(joints[:, j], 1, axis=0, mode='nearest') for j in (24, 28)]
    feet, contact = [], footsteps(ankles)
    spans = []
    for i, side in enumerate((-1, 1)):
        def stance(p):
            return [p[0] + side * HALF * -np.cos(p[2]), p[1] + side * HALF * np.sin(p[2])]
        spans.append(plant(ankles[i], contact[i], stance(start), stance(end)))
    for i, track in enumerate(around([lay(each, n) for each in apart(spans, heading, n)], heading)):
        # A shoe keeps its direction while it bears weight and turns only in the air.
        toe = joints[:, 25 + i * 4] - joints[:, 24 + i * 4]
        yaw = np.unwrap(np.arctan2(toe[:, 0], toe[:, 2]))
        miss = np.arctan2(np.sin(yaw - heading), np.cos(yaw - heading))
        yaw = heading + np.clip(miss, -.35, .35)
        down = np.r_[True, np.linalg.norm(np.diff(track[:, :2], axis=0), axis=1) < 1e-6]
        down[0] = True
        held = yaw.copy()
        still = list(runs(down, True))
        for first, last in still:
            held[first:last + 1] = start[2] if first == 0 else end[2] if last == n - 1 else yaw[(first + last) // 2]
        for (_, a), (b, _) in zip(still, still[1:]):
            held[a:b + 1] = held[a] + np.arctan2(np.sin(held[b] - held[a]), np.cos(held[b] - held[a])) * ramp(np.linspace(0, 1, b - a + 1))
        feet.append(np.c_[track, held + np.pi])
    unyaw = Rotation.from_euler('y', -heading[:, None]).as_matrix()
    chest = unyaw @ rot[:, 3]
    head = rot[:, 3].swapaxes(-1, -2) @ rot[:, 6]
    ct, cx, cz = Rotation.from_matrix(chest).as_euler('YXZ').T
    ht, hx, _ = Rotation.from_matrix(head).as_euler('YXZ').T
    soft = lambda v, s=2: gaussian_filter1d(v, s, mode='nearest')
    hands = []
    for shoulder, wrist in ((11, 13), (17, 19)):
        d = joints[:, wrist] - joints[:, shoulder]
        right = d[:, 0] * -np.cos(heading) + d[:, 2] * np.sin(heading)
        fore = d[:, 0] * np.sin(heading) + d[:, 2] * np.cos(heading)
        hands += [soft(right), soft(d[:, 1]), soft(-fore)]
    bob = root[:, 1] - np.median(root[:, 1])
    bob *= ramp(frames / 10) * ramp((n - 1 - frames) / 10)
    table = np.c_[root[:, 0], root[:, 2], heading + np.pi, np.clip(bob, -.035, .02), soft(-cx), soft(ct), soft(-cz),
                  soft(-hx), soft(ht), feet[0], feet[1], np.array(hands).T]
    if not np.isfinite(table).all():
        raise ValueError('Invalid motion')
    return np.round(table, 4).tolist()


if __name__ == '__main__':
    raw = json.loads(Path(sys.argv[1]).read_text())
    route = json.loads(Path(__file__).with_name('route.json').read_text())
    walks = {name: bake(clip, route[name]) for name, clip in raw.items()}
    for name, table in walks.items():
        t = np.array(table)
        # Report the largest slide of a shoe on the floor and the largest step of the hips between frames.
        slide = max(np.linalg.norm(np.diff(t[:, c:c + 2], axis=0), axis=1)[(t[1:, c + 2] == 0) & (t[:-1, c + 2] == 0)].max(initial=0) for c in (9, 13))
        print(name, len(table), 'frames; planted slide %.4f m; hips step %.3f m' % (slide, np.linalg.norm(np.diff(t[:, :2], axis=0), axis=1).max()))
    Path(sys.argv[2]).parent.mkdir(parents=True, exist_ok=True)
    Path(sys.argv[2]).write_text(json.dumps(walks, separators=(',', ':')) + '\n')
