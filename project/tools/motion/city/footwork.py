"""Build 30 Hz acting and foot targets. Source pairs stay unchanged."""

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d

from audit import review
from checked import bake, require

HZ = 30
# Provisional stride lengths relative to an adult. The roof children
# use Mei's rig at .91 and .95 in roof-play.ts.
SMALL = {
    'mei': 0.79,
    'noodle-child': 0.61,
    'home-roof-child-small': 0.79 * 0.91,
    'home-roof-child-tall': 0.79 * 0.95,
    'street-front-b5': 0.7,
}


ramp = bake.ramp


def body(key):
    """Torso pitch, twist, roll, neck pitch and yaw in the game's frame."""
    b = key.get('body', {})
    lean = b.get('lean', 0.06)
    return [-lean, b.get('turn', 0), 0, lean / 2 - b.get('head', 0), 0]


def samples(spec, raw):
    # Keep the original request's event boundaries, not randomized trial lengths.
    lengths = np.array([key['seconds'] for key in spec['keys']])
    frames = np.r_[0, np.cumsum(np.rint(lengths * HZ).astype(int))]
    phase = np.arange(frames[-1] + 1)
    keys = [{'at': spec['from'], 'body': spec.get('body', {})}, *spec['keys']]
    targets = np.array([body(k) for k in keys])
    actual = gaussian_filter1d(raw[:, 4:9], 2, axis=0, mode='nearest')
    values = PchipInterpolator(np.linspace(0, frames[-1], len(raw)), actual)(phase)
    # Keep the timing of the performance within each beat. Remove deviations
    # from the intended held poses, particularly the generated lean at the end.
    baseline = values.copy()
    for a, b, start, end in zip(frames, frames[1:], targets, targets[1:]):
        t = np.arange(b - a + 1)[:, None] / (b - a)
        weight = ramp(t)
        block = baseline[a : b + 1]
        residue = block - block[0] * (1 - weight) - block[-1] * weight
        limit = 0.016 + 0.21 * np.abs(end - start)
        values[a : b + 1] = (
            start + weight * (end - start) + np.sin(np.pi * t) ** 2 * limit * np.tanh(residue / limit)
        )
    return frames, values


def route(spec, raw, marks, size):
    # Use smooth paths through every requested station. Keep small lateral
    # deviations from the take and meet the exact marks during the turn.
    at = np.array([spec['from']] + [k['at'] for k in spec['keys']], float)
    at[:, 2] = np.unwrap(at[:, 2] + np.pi)
    u = np.arange(marks[-1] + 1)
    curve = PchipInterpolator(marks, at)(u)
    traced = raw[:, :3].copy()
    traced[:, 2] = np.unwrap(traced[:, 2])
    traced = gaussian_filter1d(traced, 5, axis=0, mode='nearest')
    source = PchipInterpolator(np.linspace(0, marks[-1], len(raw)), traced)(u)
    residual = source - PchipInterpolator(marks, source[marks])(u)
    limit = np.array([0.06, 0.06, 0.16])
    curve += np.tanh(residual / limit) * limit
    # Count steps by both travel and turn. A turn on the spot also needs
    # alternating support, even if the hips go almost nowhere.
    dx = np.linalg.norm(np.diff(curve[:, :2], axis=0), axis=1)
    da = np.abs(np.diff(curve[:, 2]))
    yaw = 0.5 * (curve[1:, 2] + curve[:-1, 2])
    across = np.diff(curve[:, 0]) * np.cos(yaw) - np.diff(curve[:, 1]) * np.sin(yaw)
    effort = np.sqrt((dx / (0.364 * size)) ** 2 + (da / 0.61) ** 2 + (across / (0.16 * size)) ** 2)
    effort = np.maximum(effort, 0.008)
    knots = np.r_[0.0, effort.cumsum()]
    count = max(1, int(np.ceil(knots[-1])))
    centers = np.interp(np.linspace(0, knots[-1], count + 1), knots, u)
    return curve, centers


def placements(raw, stations, centers, size):
    count = len(stations) - 1
    # The first lifted foot follows the generated lead, where it has one.
    lift = np.flatnonzero((raw[:, 11] > 0) | (raw[:, 15] > 0))
    first = int(len(lift) > 0 and raw[lift[0], 15] > 0)
    half = 0.074 + 0.022 * size

    def stance(p, side):
        x, z, yaw = p
        return np.array([x + side * half * np.cos(yaw), z - side * half * np.sin(yaw), yaw])

    lateral = np.dot(stations[1, :2] - stations[0, :2], [np.cos(stations[0, 2]), -np.sin(stations[0, 2])])
    if abs(lateral) > 0.065:
        first = int(lateral > 0)
    where = np.array([stance(p, 2 * ((j + first + 1) % 2) - 1) for j, p in enumerate(stations)])
    # A sidestep requires the leading foot to move first. Keep the trailing
    # shoe on its own side even through a turn. Never move an end stance.
    for _ in range(12):
        for j in range(1, count + 1):
            side = 2 * ((j + first + 1) % 2) - 1
            yaw = np.mean(where[j - 1 : j + 1, 2])
            across = side * np.array([np.cos(yaw), -np.sin(yaw)])
            gap = np.dot(where[j, :2] - where[j - 1, :2], across)
            if gap < 0.14:
                push = (0.14 - gap) * across / (2 if 1 < j < count else 1)
                if j > 1:
                    where[j - 1, :2] -= push
                if j < count:
                    where[j, :2] += push
    steps = [[], []]
    duration = []
    edges = np.r_[0, (centers[1:] + centers[:-1]) * 0.5, centers[-1]]
    for j in range(count + 1):
        i = (j + first) % 2
        side = 2 * i - 1
        a = where[j - 1] if j else stance(stations[0], side)
        b = where[j + 1] if j < count else stance(stations[-1], side)
        # Slow the clock for a far reach. A short gathering step closes a walk.
        far = np.linalg.norm(b[:2] - a[:2])
        turn = int(np.ceil(HZ * abs(b[2] - a[2]) / 3.2)) + 2
        length = max(
            10, turn, int(round(edges[j + 1] - edges[j])), int(np.ceil(HZ * far / (2.08 * np.sqrt(size)))) + 2
        )
        duration.append(length)
        steps[i].append((j, a, b))
    return steps, np.array(duration)


def clock(duration, centers, marks):
    bounds = np.r_[0, np.cumsum(duration)]
    time = np.arange(bounds[-1] + 1)
    # One support interval either side of a swing. Lift starts and ends
    # with both feet planted. At the two ends ease into and out of travel.
    mid = bounds[:-1] + duration / 2
    src = PchipInterpolator(mid, centers)(np.clip(time, mid[0], mid[-1]))
    src = gaussian_filter1d(src, 5.0, mode='nearest')
    # Ease into the first step and stop with no residual glide. Align
    # passing keys to a whole frame so another actor can cue from them.
    delta = np.diff(src)
    edge = np.arange(len(delta))
    delta *= ramp((edge + 0.5) / 8) * ramp((edge[::-1] + 0.5) / 8)
    src = np.r_[0, np.cumsum(delta)] * centers[-1] / delta.sum()
    nearest = np.array([np.argmin(np.abs(src - mark)) for mark in marks])
    nearest[0], nearest[-1] = 0, len(src) - 1
    require(np.all(np.diff(nearest) > 0), 'footwork', 'two station marks occupy the same frame')
    src = PchipInterpolator(src[nearest], marks)(src)
    return bounds, time, src, nearest


def fit(spec, raw, actor):
    marks, angles = samples(spec, raw)
    if all(k['at'][:2] == spec['from'][:2] for k in spec['keys']):
        # Never supply a position, hands, legs or hips to an actor on a
        # chair, up a ladder, holding a prop or leaning on a fixed counter.
        return {'upper': np.round(angles, 5).tolist(), 'marks': marks.tolist()}
    size = SMALL.get(actor, 1.0)
    curve, centers = route(spec, raw, marks, size)
    sample = PchipInterpolator(np.arange(len(curve)), curve)
    stations = sample(centers)
    steps, duration = placements(raw, stations, centers, size)
    bounds, time, src, nearest = clock(duration, centers, marks)
    target = gaussian_filter1d(sample(src), 3.4, axis=0)
    target += PchipInterpolator(nearest, curve[marks] - target[nearest])(time)
    t = np.zeros((len(time), 17))
    t[:, :3] = target
    t[:, 4:9] = PchipInterpolator(np.arange(len(angles)), angles)(src)
    for i, col in enumerate((9, 13)):
        t[:, col : col + 2] = steps[i][0][1][:2]
        t[:, col + 3] = stations[0, 2]
        for index, a, b in steps[i]:
            lo, hi = bounds[index] + 1, bounds[index + 1] - 1
            u = np.clip((time[lo:] - lo) / (hi - lo), 0, 1)
            phase = ramp(u)
            t[lo:, col : col + 2] = a[:2] + phase[:, None] * (b[:2] - a[:2])
            t[lo:, col + 3] = a[2] + phase * (b[2] - a[2])
            t[lo:hi, col + 2] = (0.048 * size) * np.sin(np.pi * u[: hi - lo] ** 0.9) ** 1.45
    tracks = [t[:, col : col + 3] for col in (9, 13)]
    bake.around(tracks, t[:, 2] - np.pi)
    # A small rise as the leg passes over the planted foot. Do not add
    # this twice if the scene already applies the character's own gait.
    t[:, 3] = gaussian_filter1d((t[:, 11] + t[:, 15]) * 0.36, 1.1) * ramp(time / 5) * ramp((time[-1] - time) / 5)
    return {'walk': np.round(t, 5).tolist(), 'marks': nearest.tolist()}


def match_duration(a, b):
    """Let the child take more steps. Do not make the adult reach the stop first."""
    frames = max(len(a['walk']), len(b['walk']))
    for clip in (a, b):
        table = np.array(clip['walk'])
        if len(table) == frames:
            continue
        before = np.array(clip['marks'])
        after = np.rint(before * (frames - 1) / (len(table) - 1)).astype(int)
        u = PchipInterpolator(after, before)(np.arange(frames))
        clip['walk'] = PchipInterpolator(np.arange(len(table)), table)(u).round(5).tolist()
        clip['marks'] = after.tolist()


def guides(requests, tables, cues):
    """Fit only verified inputs. Preserve each role and intended action."""
    require(len(cues) == len(requests) and {b['name'] for b in cues} == set(requests), 'cues', 'different batch')
    out = {}
    for beat in cues:
        name, actor = beat['name'], beat['actor']
        require(actor + '-' + beat['action'] == name, name, 'wrong actor')
        guide = fit(requests[name], tables[name], actor)
        if beat['space'] in {'fixed', 'stand', 'seat', 'chair', 'breath'}:
            require('upper' in guide, name, 'fixed support cannot use a walk')
        out[name] = guide
    for child, adult in [('find-adult', 'wait-for-child'), ('continue', 'continue')]:
        a = out.get('street-front-b5-' + child)
        b = out.get('street-front-b6-' + adult)
        if a and b:
            match_duration(a, b)
    for name, guide in out.items():
        if 'walk' not in guide:
            continue
        t = np.array(guide['walk'])
        spec = requests[name]
        at = np.array([spec['from'], *(k['at'] for k in spec['keys'])])
        marks = t[guide['marks'], :3]
        require(np.max(np.abs(at[:, :2] - marks[:, :2])) < 0.00001, name, 'missed position')
        delta = at[:, 2] + np.pi - marks[:, 2]
        require(np.max(np.abs(np.arctan2(np.sin(delta), np.cos(delta)))) < 0.00001, name, 'missed heading')
        guide['check'] = review(spec, t)
    return out
