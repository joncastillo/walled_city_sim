# Find lot cells from the line segments drawn on the resident plan. Usage: python -I tools-project/map-trace/cells.py seeds.json [debug.png]
# Detects straight segments with LSD on a 4x enlargement, draws them (slightly extended) with the alleys as walls,
# and keeps each enclosed area that is compact enough to be a lot.
import sys, json, os, math, re
import cv2, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
S = 4
im = cv2.imread(os.path.join(root, 'public/references/study-3.png'))
big = cv2.resize(im, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
gray = cv2.cvtColor(big, cv2.COLOR_BGR2GRAY)
b, g, r = [big[:, :, i].astype(int) for i in range(3)]
orange = ((r > 190) & (g > 120) & (g < 200) & (b < 140)) | ((r > 225) & (g > 190) & (g < 225) & (b > 150) & (b < 205))
lsd = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
segs = lsd.detect(gray)[0]
wall = orange.astype(np.uint8)
MIN = float(os.environ.get('MINLEN', 10)) * S
EXT = float(os.environ.get('EXT', 3)) * S
kept = 0
for s in (segs.reshape(-1, 4) if segs is not None else []):
    x1, y1, x2, y2 = s
    L = math.hypot(x2 - x1, y2 - y1)
    if L < MIN: continue
    ux, uy = (x2 - x1) / L, (y2 - y1) / L
    cv2.line(wall, (int(x1 - ux * EXT), int(y1 - uy * EXT)), (int(x2 + ux * EXT), int(y2 + uy * EXT)), 1, 3); kept += 1
mouth = (462, 112); ang = math.atan2(60, 136)
cv2.line(wall, (int((mouth[0] - 420 * math.cos(ang)) * S), int((mouth[1] + 420 * math.sin(ang)) * S)), (int((mouth[0] + 420 * math.cos(ang)) * S), int((mouth[1] - 420 * math.sin(ang)) * S)), 1, 7)
wall = cv2.dilate(wall, np.ones((3, 3), np.uint8))
free = (1 - wall).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(free, connectivity=4)
H, W = free.shape
yy, xx = np.mgrid[0:H, 0:W]
plan = open(os.path.join(root, 'world/kowloon/north-block/plan.ts')).read()
reg = np.zeros((H, W), np.uint8)
for nm in ('alleyB', 'crossLane'):
    m = re.search(r'export const ' + nm + r'[^=]*= (\[(?:\s*\[[^\]]*\],?)+\s*\])', plan)
    pl = np.array(json.loads(re.sub(r',\s*\]', ']', m.group(1)))) * S
    cv2.polylines(reg, [np.round(pl).astype(np.int32)], False, 1, 1)
near = cv2.distanceTransform(1 - reg, cv2.DIST_L2, 3) < 45 * S
north = yy / S < np.interp(xx / S, [440, 460, 490, 518, 560, 600, 640], [214, 212, 210, 208, 196, 184, 172]) + 2
out = []; vis = big.copy()
for i in range(1, n):
    a = st[i][4] / (S * S)
    if a < 90 or a > 2200: continue
    m = (lab == i).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    M = cv2.moments(c)
    if M['m00'] == 0: continue
    cx, cy = M['m10'] / M['m00'], M['m01'] / M['m00']
    if not (near[int(cy), int(cx)] and north[int(cy), int(cx)]): continue
    if cv2.contourArea(c) / max(cv2.contourArea(cv2.convexHull(c)), 1) < .72: continue
    ap = cv2.approxPolyDP(c, 1.6 * S, True)[:, 0, :] / S
    if len(ap) < 3: continue
    out.append([[round(float(x), 1), round(float(y), 1)] for x, y in ap])
    cv2.polylines(vis, [(ap * S).astype(np.int32)], True, (0, 160, 0), 3)
json.dump(out, open(sys.argv[1], 'w'))
if len(sys.argv) > 2: cv2.imwrite(sys.argv[2], vis[95 * S:252 * S, 380 * S:600 * S])
print(kept, 'segments,', len(out), 'cells')
