# Add the cells that the hand seeds missed. Usage: python -I tools-project/map-trace/discover.py seeds.json seeds-full.json
# Takes plan pixels that are not ink, orange alley or an existing lot, groups them, and keeps compact groups as new seeds.
import sys, json, os, math
import cv2, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
im = cv2.imread(os.path.join(root, 'public/references/study-3.png'))
b, g, r = [im[:, :, i].astype(int) for i in range(3)]
mx = np.maximum(np.maximum(r, g), b)
orange = (r > 190) & (g > 120) & (g < 200) & (b < 140)
peach = (r > 225) & (g > 190) & (g < 225) & (b > 150) & (b < 205)
line = ((mx < 200) | ((abs(r - g) < 16) & (abs(g - b) < 16) & (r < 236))) & ~orange
H, W = r.shape
mouth = (462, 112); ang = math.atan2(60, 136)
yy, xx = np.mgrid[0:H, 0:W]
below = (xx - mouth[0]) * math.sin(ang) + (yy - mouth[1]) * math.cos(ang) > 3
x0, y0, x1, y1 = 380, 95, 600, 252
reg = np.zeros((H, W), np.uint8)
for nm in ('alleyB', 'crossLane'):
    import re
    m = re.search(r'export const ' + nm + r'[^=]*= (\[(?:\s*\[[^\]]*\],?)+\s*\])', open(os.path.join(root, 'world/kowloon/north-block/plan.ts')).read())
    cv2.polylines(reg, [np.round(np.array(json.loads(re.sub(r',\s*\]', ']', m.group(1))))).astype(np.int32)], False, 1, 1)
near45 = (cv2.distanceTransform(1 - reg, cv2.DIST_L2, 3) < 32) & (np.mgrid[0:H, 0:W][1] < 575)
win = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1) & below & near45 & (yy < np.interp(xx, [440, 460, 490, 518, 560, 600, 640], [214, 212, 210, 208, 196, 184, 172]) + 2)
seeds = json.load(open(sys.argv[1]))
taken = np.zeros((H, W), np.uint8)
for p in seeds: cv2.fillPoly(taken, [np.round(np.array(p)).astype(np.int32)], 1)
taken = cv2.dilate(taken, np.ones((3, 3), np.uint8))
free = (win & ~orange & ~peach & ~(cv2.dilate(line.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & (taken == 0)).astype(np.uint8)
free = cv2.morphologyEx(free, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(free, connectivity=4)
added = 0
for i in range(1, n):
    a = st[i][4]
    if a < 70 or a > 2600: continue
    m = (lab == i).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    hull = cv2.convexHull(c)
    if cv2.contourArea(c) / max(cv2.contourArea(hull), 1) < .7: continue
    ap = cv2.approxPolyDP(hull, 1.5, True)[:, 0, :]
    if len(ap) < 3: continue
    seeds.append([[float(x), float(y)] for x, y in ap]); added += 1
json.dump(seeds, open(sys.argv[2], 'w'))
print('added', added, 'total', len(seeds))
