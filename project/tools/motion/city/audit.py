"""Review the individual measurements on returned clips. This does not approve playback."""
import argparse
import json
from pathlib import Path

import numpy as np

from checked import load, pairs


def measure(t):
    root = t[:, :2]
    speed = np.linalg.norm(np.diff(root, axis=0), axis=1) * 30
    reach = max(np.max(np.linalg.norm(t[:, i:i+2] - root, axis=1)) for i in (9, 13))
    apart = np.min(np.linalg.norm(t[:, 9:11] - t[:, 13:15], axis=1))
    angle = np.unwrap(t[:, 2])
    turn = np.abs(np.diff(angle)) * 30
    slide = 0.
    for col in (9, 13):
        fixed = t[:, col + 2] == 0
        move = np.linalg.norm(np.diff(t[:, col:col+2], axis=0), axis=1)
        slide = max(slide, float(move[fixed[1:] & fixed[:-1]].max(initial=0)))
    return dict(seconds=(len(t) - 1) / 30, metres=speed.sum() / 30, peak_speed=speed.max(), peak_turn=turn.max(),
                reach=reach, separation=apart, slide=slide, airborne=int(np.count_nonzero((t[:, 11] > 0) & (t[:, 15] > 0))),
                drift=np.max(np.linalg.norm(root - root[0], axis=1)))


def review(spec, t):
    measurements = measure(t)
    start = spec['from'][:2]
    stationary = all(k['at'][:2] == start for k in spec['keys'])
    if stationary:
        # A stool, a chair or planted hands make independent limits.
        notes = ['keep scene support', 'fit actual hand contacts']
        if measurements['drift'] > .02:
            notes.append('discard root drift')
    else:
        notes = []
        limits = dict(reach=.34, peak_speed=1.5, peak_turn=2.6, slide=.002, airborne=0)
        for key, limit in limits.items():
            if measurements[key] > limit:
                notes.append(key)
        if measurements['separation'] < .12:
            notes.append('separation')
    values = {key: round(float(value), 5) for key, value in measurements.items()}
    return dict(use='upper body' if stationary else 'route', measurements=values, review=notes)


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('requests', type=Path)
    args.add_argument('folder', type=Path)
    args.add_argument('report', type=Path)
    args.add_argument('--partial', action='store_true')
    a = args.parse_args()
    requests = load(a.requests)
    tables = pairs(a.folder, requests)
    pending = sorted(set(requests) - set(tables))
    checked = {name: review(requests[name], rows) for name, rows in tables.items()}
    report = dict(checked=checked, pending=pending)
    a.report.write_text(json.dumps(report, indent=2, sort_keys=True, allow_nan=False) + '\n', encoding='utf8')
    print(len(checked), 'reproduced checks,', len(pending), 'missing. Scene review required.')
    if not a.partial and pending:
        raise SystemExit('Missing paired results')


if __name__ == '__main__':
    main()
