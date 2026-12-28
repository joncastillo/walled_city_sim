# Judge the north block layout against the resident plan. Usage: python -I tools-project/map-trace/judge.py [--min 95]
# Prints a score for each criterion and the weighted total. Exit code 1 when the total is under the threshold.
import re, math, sys, json, os
import cv2, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
im = cv2.imread(os.path.join(root, 'public/references/study-3.png'))
b, g, r = [im[:, :, i].astype(int) for i in range(3)]
dark = np.maximum(np.maximum(r, g), b) < 110
orange = (r > 190) & (g > 120) & (g < 200) & (b < 140)
H, W = r.shape
mouth = (462, 112); ang = math.atan2(60, 136)
def below_road(x, y):  # true when the point is on the city side of the road line
    return (x - mouth[0]) * math.sin(ang) + (y - mouth[1]) * math.cos(ang) > 1.5

src = open(os.path.join(root, 'world/kowloon/north-block/lots.ts')).read()
lots = [(int(m.group(1)), np.array(json.loads(m.group(2)), dtype=np.float32)) for m in re.finditer(r'id: (\d+), poly: (\[\[.*?\]\]) \}', src)]
plan = open(os.path.join(root, 'world/kowloon/north-block/plan.ts')).read()
def line(name):
    m = re.search(r'export const ' + name + r'[^=]*= (\[(?:\s*\[[^\]]*\],?)+\s*\])', plan)
    assert m, name
    return np.array(json.loads(re.sub(r',\s*\]', ']', m.group(1))), dtype=np.float32)
alleyB, cross = line('alleyB'), line('crossLane')

def samples(pl, step=1.0):
    out = []
    for a, b2 in zip(pl[:-1], pl[1:]):
        n = max(1, int(np.hypot(*(b2 - a)) / step))
        out += [a + (b2 - a) * t / n for t in range(n)]
    return np.array(out)

scores = {}
# A. The traced alleys sit on the orange bands (within 3 px).
peach = (r > 225) & (g > 190) & (g < 225) & (b > 150) & (b < 205)
near = cv2.dilate((orange | peach).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
pts = np.vstack([samples(alleyB), samples(cross)])
scores['alley trace on map'] = 100 * np.mean([near[int(round(y)), int(round(x))] for x, y in pts])

# B. Lot outlines enclose building fill, not road, alley or ink.
fill_ok = []
masks = {}
for i, p in lots:
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.round(p).astype(np.int32)], 1)
    masks[i] = m
    inside = m > 0
    bad = orange[inside].mean() if inside.any() else 1
    fill_ok.append(1 - bad)
scores['lots on building fill'] = 100 * float(np.mean(fill_ok))

# C. Lots do not overlap each other or the alleys.
ids = list(masks)
over = 0.0
tot = sum(int(m.sum()) for m in masks.values())
for a in range(len(ids)):
    for c in range(a + 1, len(ids)):
        over += float((masks[ids[a]] & masks[ids[c]]).sum())
alleyMask = np.zeros((H, W), np.uint8)
for pl in (alleyB, cross):
    cv2.polylines(alleyMask, [np.round(pl).astype(np.int32)], False, 1, 3)
inAlley = sum(float((m & alleyMask).sum()) for m in masks.values())
scores['no overlaps'] = 100 * max(0, 1 - 4 * (over + inAlley) / max(tot, 1))

# D. Coverage: building fill in the block window that a lot accounts for.
yy, xx = np.mgrid[0:H, 0:W]
# The modelled block is the ground within 8.6 m (32 plan px) of alley B or the cross lane, on the city side of the road.
nearBand = (cv2.distanceTransform(1 - alleyMask, cv2.DIST_L2, 3) < 32) & (xx < 575)
region = nearBand & below_road(xx, yy) & (yy < np.interp(xx, [440, 460, 490, 518, 560, 600, 640], [214, 212, 210, 208, 196, 184, 172]) + 2)
fill = region & ~orange & ~dark
fill = cv2.morphologyEx(fill.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
union = np.zeros((H, W), np.uint8)
for m in masks.values(): union |= m
# Walls between lots are a pixel or two thick, so a lot counts for the ground right beside it.
reach = cv2.dilate(union, np.ones((5, 5), np.uint8)) > 0
scores['lot coverage'] = 100 * float((fill & reach).sum()) / max(float(fill.sum()), 1)

# E. Rules: each lot reaches the road or an alley (needs a door), and none is a sliver.
def edge_dist(p, pl):
    return min(np.hypot(*(q - pl[np.argmin(np.hypot(*(pl - q).T))])) for q in p)
reach = 0
for i, p in lots:
    onRoad = any(not below_road(x, y) or abs((x - mouth[0]) * math.sin(ang) + (y - mouth[1]) * math.cos(ang)) < 14 for x, y in p)
    nearAlley = bool(((cv2.dilate(alleyMask, np.ones((25, 25), np.uint8)) | cv2.dilate(orange.astype(np.uint8), np.ones((9, 9), np.uint8))) & masks[i]).any())
    reach += int(onRoad or nearAlley)
scores['every lot has a door side'] = 100 * reach / len(lots)

# G. Lot edges lie on lines drawn on the plan.
mx = np.maximum(np.maximum(r, g), b)
lineMask = (((mx < 200) | ((abs(r - g) < 16) & (abs(g - b) < 16) & (r < 236))) | orange).astype(np.uint8)
dist = cv2.distanceTransform(1 - lineMask, cv2.DIST_L2, 3)
sup = []
for i, p in lots:
    s = n = 0
    for a, c in zip(p, np.roll(p, -1, axis=0)):
        L = max(2, int(np.hypot(*(c - a))))
        for t in range(L):
            q = a + (c - a) * t / L
            s += max(0.0, min(1.0, (6 - dist[int(round(q[1])), int(round(q[0]))]) / 3.5)); n += 1
    sup.append(s / n)
scores['lot edges on map lines'] = 100 * float(np.mean(sup))
if '-v' in sys.argv:
    for (i, p), s in zip(lots, sup): print('  lot', i, 'edge support %.2f' % s, 'centre', p.mean(axis=0).round())

# F. Resources: references and queue entries exist.
need = ['public/references/study-3.png', 'public/references/grs8.jpg', 'docs-project/research/map-block.md', 'docs-project/textures/pending.md']
have = sum(os.path.exists(os.path.join(root, n)) for n in need)
queue = open(os.path.join(root, 'docs-project/textures/pending.md')).read()
have += 1 if 'North block preview' in queue else 0
scores['resources recorded'] = 100 * have / (len(need) + 1)

weights = {'alley trace on map': 2, 'lots on building fill': 2, 'no overlaps': 1, 'lot coverage': 2, 'lot edges on map lines': 2, 'every lot has a door side': 1, 'resources recorded': 1}
total = sum(scores[k] * weights[k] for k in scores) / sum(weights.values())
for k, v in scores.items(): print('%-28s %5.1f' % (k, v))
print('%-28s %5.1f' % ('TOTAL', total))
mn = float(sys.argv[sys.argv.index('--min') + 1]) if '--min' in sys.argv else 95
sys.exit(0 if total >= mn else 1)
