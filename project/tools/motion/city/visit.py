"""Keep Mei's checked root paths and timing. Her scaled gait owns both feet."""
import argparse
import json
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d

from checked import load, pairs, require


def guide(names, tables):
    # A worker take starts and ends standing. Sample by distance to join
    # through-points at walking pace, retaining real stops only at the ends.
    path = []
    for name in names:
        table = tables[name]
        if path:
            require(np.linalg.norm(table[0, :2] - path[-1][-1, :2]) < .001, name, 'gap at join')
        metres = np.linalg.norm(np.diff(table[:, :2], axis=0), axis=1).sum()
        pace = np.clip(30 * metres / (len(table) - 1), .43, .94)
        # Look turns from the trunk and head, damped to leave room for her stride.
        twist = np.clip((table[:, 5] + table[:, 8]) * .63, -.26, .26)
        path.append(np.c_[table[:, :2], np.full(len(table), pace), twist])
    samples = np.concatenate(path)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(samples[:, :2], axis=0), axis=1))]
    at = np.linspace(0, d[-1], int(d[-1] / .025) + 1)
    curve = np.stack([np.interp(at, d, v) for v in samples.T], axis=1)
    # Suppress lateral hip sway in the travel track. Her own child-sized gait
    # already supplies the counter-rotation, acceleration and sway once.
    pos = gaussian_filter1d(curve[:, :2], 5.5, axis=0, mode='nearest')
    pos[0], pos[-1] = samples[0, :2], samples[-1, :2]
    # A tight turn or short step needs a smaller bend radius.
    joined = np.c_[pos, gaussian_filter1d(curve[:, 2], 8, mode='nearest'),
                   gaussian_filter1d(curve[:, 3], 3, mode='nearest')]
    keep = [*range(0, len(joined) - 5, 8), len(joined) - 1]
    return np.round(joined[keep], 4).tolist()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('requests', type=Path)
    parser.add_argument('results', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    requests = load(args.requests)
    names = [n for n in requests if n.startswith('mei-') and not n.startswith('mei-mum-')]
    tables = pairs(args.results, requests, names)
    if len(names) != 15 or len(tables) != len(names):
        raise ValueError('Need all fifteen legs of the round trip, in order')
    turn = names.index('mei-leave-counter')
    plan = dict(outward=guide(names[:turn], tables), home=guide(names[turn:], tables))
    for a, b in [('outward', 'home'), ('home', 'outward')]:
        require(plan[a][-1][:2] == plan[b][0][:2], a, 'wrong destination')
    args.out.write_text(json.dumps(plan, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf8')


if __name__ == '__main__':
    main()
