# Snap hand-seeded lot outlines to the lines drawn on the resident plan, then write world/kowloon/north-block/lots.ts.
# Usage: python -I tools-project/map-trace/refine.py seeds.json
# Each vertex moves up to 7 px to the place where its two edges sit on the most ink. Lots may not grow or shrink by more
# than a third, and may not cover an alley.
import sys, json, os, math
import cv2, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
im = cv2.imread(os.path.join(root, 'public/references/study-3.png'))
b, g, r = [im[:, :, i].astype(int) for i in range(3)]
mx = np.maximum(np.maximum(r, g), b)
orange = (r > 190) & (g > 120) & (g < 200) & (b < 140)
line = ((mx < 200) | ((abs(r - g) < 16) & (abs(g - b) < 16) & (r < 236))) | orange
ink = line.astype(np.uint8)
dist = cv2.distanceTransform(1 - ink, cv2.DIST_L2, 3)
H, W = dist.shape
alley = np.zeros((H, W), np.uint8)
plan = open(os.path.join(root, 'world/kowloon/north-block/plan.ts')).read()
import re
for name in ('alleyB', 'crossLane'):
    m = re.search(r'export const ' + name + r'[^=]*= (\[(?:\s*\[[^\]]*\],?)+\s*\])', plan)
    pl = np.array(json.loads(re.sub(r',\s*\]', ']', m.group(1))), dtype=np.float32)
    cv2.polylines(alley, [np.round(pl).astype(np.int32)], False, 1, 5)
mouth = (462, 112); ang = math.atan2(60, 136)
def below(x, y): return (x - mouth[0]) * math.sin(ang) + (y - mouth[1]) * math.cos(ang) > 3
def below_m(v): return (v[0] - mouth[0]) * math.sin(ang) + (v[1] - mouth[1]) * math.cos(ang)
def support(p):
    s = 0.0; n = 0
    for a, c in zip(p, np.roll(p, -1, axis=0)):
        L = max(2, int(np.hypot(*(c - a)) / 1.0))
        for t in range(L):
            q = a + (c - a) * t / L
            x, y = int(round(q[0])), int(round(q[1]))
            if 0 <= x < W and 0 <= y < H:
                s += max(0.0, min(1.0, (6 - dist[y, x]) / 3.5)); n += 1
    return s / max(n, 1)
def area(p): return abs(cv2.contourArea(p.astype(np.float32)))
def hits_alley(p):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(p).astype(np.int32)], 1)
    return float((m & alley).sum()) > 0.02 * max(float(m.sum()), 1)
seeds = [np.array(p, dtype=np.float32) for p in json.load(open(sys.argv[1]))]
out = []
for p in seeds:
    a0 = area(p); best = support(p)
    for sweep in range(0 if os.environ.get('SNAP') == '0' else 6):
        moved = False
        for i in range(len(p)):
            for dx in range(-7, 8, 1):
                for dy in range(-7, 8, 1):
                    q = p.copy(); q[i] += (dx, dy)
                    if not (.8 * a0 < area(q) < 1.2 * a0) or hits_alley(q) or not all(below(*v) for v in q): continue
                    s = support(q)
                    if s > best + 1e-4: p, best, moved = q, s, True
        if not moved: break
    out.append(p)
    print('lot %2d  support %.2f' % (len(out), best))
# Overlaps: a later lot gives way to the earlier ones and to the alleys.
yy, xx = np.mgrid[0:H, 0:W]
roadSide = ((xx - mouth[0]) * math.sin(ang) + (yy - mouth[1]) * math.cos(ang) > 3).astype(np.uint8)
claimed = alley.copy(); clipped = []
for p in out:
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(p).astype(np.int32)], 1)
    m = m & (1 - claimed) & roadSide
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs: continue
    c = max(cs, key=cv2.contourArea)
    if cv2.contourArea(c) < 40: continue
    ap = cv2.approxPolyDP(c, 1.0, True)[:, 0, :].astype(np.float32)
    if len(ap) < 3: continue
    clipped.append(ap); claimed |= cv2.dilate(m, np.ones((2, 2), np.uint8))
# Drop outlines that never found their lines on the plan.
out = [p for p in clipped if support(p) >= .5]
# A service route across 11A was traced as a separate lot. Keep reviewed boundaries
# and the existing lot IDs used by shops when rebuilding from the resident plan.
reviewed = json.loads(open(os.path.join(root, 'tools-project/map-trace/reviewed-lots.json')).read())
rows = []
for i, polygon in enumerate(out, 1):
    points = reviewed.get(str(i), polygon.tolist())
    if points:
        rows.append('  { id: %d, poly: %s },' % (i, json.dumps(points)))
open(os.path.join(root, 'world/kowloon/north-block/lots.ts'), 'w').write(
"// Lot outlines in plan pixels, seeded by hand from the resident plan (study-3.png) and snapped to its drawn lines by\n"
"// tools-project/map-trace/refine.py. Manual boundary readings are in tools-project/map-trace/reviewed-lots.json.\n"
"import type { Plan } from './plan'\n\nexport const lots: { id: number, poly: Plan[] }[] = [\n" + '\n'.join(rows) + '\n]\n')
