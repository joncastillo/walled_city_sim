"""Try many timings and passing points for one of Uncle Keung's walks and keep the most natural take.
Runs on a queue worker: python sweep.py soma.onnx skel.json route.json NAME MINUTES
MotionBricks is deterministic, so the variety comes from the keys. Writes best.json (generate.py's format) and scores.json.
"""
import json
import sys
import time

import numpy as np
import onnxruntime as ort

import bake
import generate


def vary(spec, rng):
    keys = []
    for i, key in enumerate(spec['keys']):
        k = dict(key, at=list(key['at']), seconds=round(key['seconds'] * rng.uniform(.8, 1.3), 3))
        if i < len(spec['keys']) - 1:
            k['at'] = [k['at'][0] + rng.uniform(-.06, .06), k['at'][1] + rng.uniform(-.05, .05), k['at'][2] + rng.uniform(-.25, .25)]
            k['speed'] = round(float(np.clip(key.get('speed', 0) * rng.uniform(.7, 1.3), .2, .8)), 3)
        k['body'] = dict(lean=round(rng.uniform(.04, .16), 3))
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


def main():
    model_path, skel, route, name, minutes = sys.argv[1:6]
    body = generate.skeleton(skel)
    spec = json.load(open(route, encoding='utf-8'))[name]
    model = ort.InferenceSession(model_path, providers=['CPUExecutionProvider'])
    rng = np.random.default_rng(sum(map(ord, name)))
    rows, best, stop = [], None, time.time() + float(minutes) * 60
    while time.time() < stop and len(rows) < 1500:
        trial = spec if not rows else vary(spec, rng)
        clip = generate.run(model, body, {name: trial})[name]
        total, parts = score(bake.bake(clip, trial))
        rows.append(dict(total=round(total, 3), parts=parts, spec=trial))
        if best is None or total < best:
            best = total
            json.dump({name: clip}, open('best.json', 'w'), separators=(',', ':'))
            json.dump({name: trial}, open('best-route.json', 'w'))
            print(name, 'trial', len(rows), 'score', round(total, 3), parts, flush=True)
    json.dump(dict(base=rows[0], trials=len(rows), top=sorted(rows, key=lambda r: r['total'])[:10]), open('scores.json', 'w'))


if __name__ == '__main__':
    main()
