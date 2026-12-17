"""Bend a painted face onto the model's guide view. Run: python align.py <painted> <marks.json> <out.webp>
Marks pair guide and painted pixel positions, measured from the top left."""
import json
import sys

import numpy as np
from PIL import Image

painted = np.asarray(Image.open(sys.argv[1]).convert('RGB'), dtype=np.float64)
h, w = painted.shape[:2]
edge = [[x, y, x, y] for x in (0, w / 2, w) for y in (0, h) if (x, y) != (w / 2, 0)]
marks = np.array(json.load(open(sys.argv[2])) + edge, dtype=float)
to, start = marks[:, :2], marks[:, 2:]


def bend(d):
    return np.where(d > 0, d * d * np.log(np.maximum(d, 1e-9)), 0)


n = len(to)
ones = np.hstack([np.ones((n, 1)), to])
system = np.zeros((n + 3, n + 3))
system[:n, :n] = bend(np.linalg.norm(to[:, None] - to[None], axis=2)) + np.eye(n) * 40
system[:n, n:], system[n:, :n] = ones, ones.T
pull = np.linalg.solve(system, np.vstack([start, np.zeros((3, 2))]))
y, x = np.mgrid[0:h, 0:w]
at = np.stack([x.ravel(), y.ravel()], axis=1).astype(float)
source = np.hstack([np.ones((len(at), 1)), at]) @ pull[n:]
for i in range(n):
    source += bend(np.linalg.norm(at - to[i], axis=1))[:, None] * pull[i]
source = np.clip(source, 0, [w - 1.001, h - 1.001])
i, j = source[:, 0].astype(int), source[:, 1].astype(int)
fx, fy = (source[:, 0] - i)[:, None], (source[:, 1] - j)[:, None]
out = (painted[j, i] * (1 - fx) + painted[j, i + 1] * fx) * (1 - fy) + (painted[j + 1, i] * (1 - fx) + painted[j + 1, i + 1] * fx) * fy
Image.fromarray(out.reshape(h, w, 3).round().astype(np.uint8)).save(sys.argv[3], quality=93)
