"""Try many timings and passing points for one of Uncle Keung's walks and keep the most natural take.
Runs on a queue worker: python sweep.py soma.onnx skel.json route.json NAME [--tries N] (stop after N ties or declines in a row)
MotionBricks is deterministic, so the variety comes from the keys. Writes best.json (generate.py's format) and scores.json.
"""
import argparse
import json
from pathlib import Path

import numpy as np

import bake
import generate


def vary(spec, rng):
    keys = []
    for i, key in enumerate(spec['keys']):
        k = dict(key, at=list(key['at']), seconds=round(key['seconds'] * rng.uniform(.8, 1.3), 3))
        if i < len(spec['keys']) - 1:
            k['at'] = [k['at'][0] + rng.uniform(-.06, .06), k['at'][1] + rng.uniform(-.05, .05), k['at'][2] + rng.uniform(-.25, .25)]
            k['speed'] = round(float(np.clip(key.get('speed', 0) * rng.uniform(.7, 1.3), .2, .8)), 3)
        k['body'] = dict(key.get('body', {}), lean=round(rng.uniform(.04, .16), 3))
        keys.append(k)
    return dict(spec, keys=keys)


def score(table):
    """Lower is better. Each part is in units of a plainly visible fault."""
    t = np.array(table)
    root = t[:, :2]
    speed = np.linalg.norm(np.diff(root, axis=0), axis=1) * 30
    jerk = np.abs(np.diff(speed, 2)).mean() * 30 if len(speed) > 3 else 0
    slide = max(np.linalg.norm(np.diff(t[:, c:c + 2], axis=0), axis=1)[(t[1:, c + 2] == 0) & (t[:-1, c + 2] == 0)].max(initial=0) for c in (9, 13))
    # Shoes far from the hips are over-long strides or crossed legs.
    reach = max(np.linalg.norm(t[:, c:c + 2] - root, axis=1).max() for c in (9, 13))
    apart = np.linalg.norm(t[:, 9:11] - t[:, 13:15], axis=1).min()
    steps = sum(len(list(bake.runs(t[:, c + 2] > 0, True))) for c in (9, 13))
    length = np.linalg.norm(np.diff(root, axis=0), axis=1).sum()
    stride = length / max(steps, 1)
    turn = np.abs(np.diff(np.unwrap(t[:, 2]))).max() * 30
    parts = dict(slide=slide / .005, jerk=jerk / 1.5, reach=max(0, reach - .34) / .05, apart=max(0, .13 - apart) / .03,
                 stride=abs(stride - .34) / .1, turn=max(0, turn - 2.6) / .8, fast=max(0, speed.max() - .9) / .2,
                 slow=len(t) / 30 / max(length, .1) * .25)
    return float(sum(parts.values())), {k: round(float(v), 3) for k, v in parts.items()}


def candidate(spec, name, index):
    """Number each variation so a machine can resume from the last accepted take."""
    if index == 0:
        return spec
    rng = np.random.default_rng([index, *name.encode('utf-8')])
    return vary(spec, rng)


def evaluate(model, body, spec, name, index):
    trial = candidate(spec, name, index)
    clip = generate.run(model, body, {name: trial})[name]
    total, parts = score(bake.bake(clip, trial))
    if not np.isfinite(total):
        raise ValueError('Motion score must be finite')
    return dict(total=total, parts=parts, spec=trial, index=index), clip


def refine(tries, attempt, keep):
    """The original take is the baseline. A tie keeps the earlier take."""
    if not 3 <= tries <= 10:
        raise ValueError('Choose 3 to 10 consecutive attempts without improvement')
    top = []
    index = unchanged = 0
    while unchanged < tries:
        row, clip = attempt(index)
        if not np.isfinite(row['total']):
            raise ValueError('Motion score must be finite')
        if index == 0:
            base = row
        if not top or row['total'] < top[0]['total']:
            keep(row, clip)
            unchanged = 0
        else:
            unchanged += 1
        top = sorted(top + [row], key=lambda r: r['total'])[:10]
        index += 1
    return dict(base=base, trials=index, without_gain=unchanged, top=top)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for field in ('model', 'skeleton', 'route', 'name'):
        parser.add_argument(field)
    parser.add_argument('--tries', type=int, default=3, choices=range(3, 11))
    parser.add_argument('--threads', type=int, default=2)
    args = parser.parse_args()
    body = generate.skeleton(args.skeleton)
    spec = json.loads(Path(args.route).read_text(encoding='utf-8'))[args.name]
    model = generate.open_model(args.model, args.threads)

    def keep(row, clip):
        Path('best.json').write_text(json.dumps({args.name: clip}, separators=(',', ':')))
        Path('best-route.json').write_text(json.dumps({args.name: row['spec']}))
        print(args.name, 'trial', row['index'] + 1, 'score', round(row['total'], 3), row['parts'], flush=True)

    scores = refine(args.tries, lambda i: evaluate(model, body, spec, args.name, i), keep)
    Path('scores.json').write_text(json.dumps(scores, allow_nan=False))


if __name__ == '__main__':
    main()
