
# Segment the lots of the resident plan into polygons. Usage: python -I lots.py out.json overlay.png
import sys, json
import cv2, numpy as np
src = r'D:/dev/projects/walled_city_sim/.claude/worktrees/realism/public/references/study-3.png'
im = cv2.imread(src)  # BGR
S = 4
big = cv2.resize(im, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
b, g, r = [big[:, :, i].astype(int) for i in range(3)]
import os
dark = (np.maximum(np.maximum(r, g), b) < int(os.environ.get('DARK', 110)))
orange = (r > 190) & (g > 120) & (g < 200) & (b < 140)
peach = (r > 225) & (g > 190) & (g < 225) & (b > 150) & (b < 205)
grey = (abs(r - g) < 14) & (abs(g - b) < 14) & (r > 120) & (r < int(os.environ.get('LIGHT', 215)))
# Drop small ink (characters and numbers) so only the long lines of lot edges and alleys remain.
dm = dark.astype(np.uint8)
nd, ld, sd, _ = cv2.connectedComponentsWithStats(dm, connectivity=8)
keepInk = np.zeros_like(dm)
minExtent = int(os.environ.get('INK', 22)) * S
for j in range(1, nd):
    if max(sd[j][2], sd[j][3]) >= minExtent: keepInk[ld == j] = 1
barrier = (keepInk.astype(bool) | orange | peach | grey).astype(np.uint8)
# The road edge is dash-dotted on the plan. Close it so the lots on the road are separate from the road.
import math
mouth = (462, 112); ang = math.atan2(60, 136)
for (u0, u1) in [(-420, 420)]:
    p0 = (mouth[0] + u0 * math.cos(ang), mouth[1] - u0 * math.sin(ang))
    p1 = (mouth[0] + u1 * math.cos(ang), mouth[1] - u1 * math.sin(ang))
    cv2.line(barrier, (int(p0[0] * S), int(p0[1] * S)), (int(p1[0] * S), int(p1[1] * S)), 1, 5)
k = int(os.environ.get('DIL', 5))
barrier = cv2.dilate(barrier, np.ones((k, k), np.uint8))
free = (1 - barrier).astype(np.uint8)
n, lab, stats, cent = cv2.connectedComponentsWithStats(free, connectivity=4)
def below_road(x, y): return (x - mouth[0]) * math.sin(ang) + (y - mouth[1]) * math.cos(ang) > 1.5
x0, y0, x1, y1 = 380, 90, 640, 300
out = []
vis = big.copy()
for i in range(1, n):
    x, y, w, h, a = stats[i]
    cx, cy = cent[i] / S
    if not (x0 < cx < x1 and y0 < cy < y1): continue
    if a < 120 * S * S or a > 4200 * S * S: continue
    if not below_road(cx, cy): continue
    mask = (lab == i).astype(np.uint8)
    cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    ap = cv2.approxPolyDP(c, 2.0 * S, True)[:, 0, :] / S
    if len(ap) < 3: continue
    solid = cv2.contourArea(c) / max(cv2.contourArea(cv2.convexHull(c)), 1)
    if solid < .8: continue
    out.append({'id': len(out), 'area': float(a) / (S * S), 'poly': [[round(float(px), 1), round(float(py), 1)] for px, py in ap]})
    col = tuple(int(v) for v in np.random.RandomState(i).randint(60, 255, 3))
    cv2.polylines(vis, [(ap * S).astype(np.int32)], True, col, 3)
    cv2.putText(vis, str(len(out) - 1), (int(cx * S) - 10, int(cy * S) + 8), cv2.FONT_HERSHEY_SIMPLEX, 1.1, (0, 0, 255), 3)
json.dump(out, open(sys.argv[1], 'w'))
crop = vis[y0 * S:y1 * S, x0 * S:x1 * S]
cv2.imwrite(sys.argv[2], crop)
print(len(out), 'lots')
