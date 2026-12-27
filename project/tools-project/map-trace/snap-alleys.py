# Move each alley centre-line point to the middle of the orange band beside it. Usage: python -I tools-project/map-trace/snap-alleys.py
import re, json, os
import cv2, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
im = cv2.imread(os.path.join(root, 'public/references/study-3.png'))
b, g, r = [im[:, :, i].astype(int) for i in range(3)]
orange = ((r > 190) & (g > 120) & (g < 200) & (b < 140)) | ((r > 225) & (g > 190) & (g < 225) & (b > 150) & (b < 205))
ys, xs = np.nonzero(orange)
path = os.path.join(root, 'world/kowloon/north-block/plan.ts')
src = open(path).read()
def snap(m):
    pts = json.loads(re.sub(r',\s*\]', ']', m.group(2)))
    dense = []
    for (ax, ay), (cx, cy) in zip(pts[:-1], pts[1:]):
        n = max(1, int(np.hypot(cx - ax, cy - ay) / 5))
        dense += [[ax + (cx - ax) * t / n, ay + (cy - ay) * t / n] for t in range(n)]
    dense.append(pts[-1]); pts = dense
    out = []
    for x, y in pts:
        d = np.hypot(xs - x, ys - y); k = d < 7
        out.append([round(float(xs[k].mean()), 1), round(float(ys[k].mean()), 1)] if k.sum() > 12 else [x, y])
    return m.group(1) + json.dumps(out)
for name in ('alleyB', 'crossLane'):
    src = re.sub(r'(export const ' + name + r'[^=]*= )(\[(?:\s*\[[^\]]*\],?)+\s*\])', snap, src)
open(path, 'w').write(src)
