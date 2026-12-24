"""Numbers on a log from shoot.mjs (log:SECONDS): planted-shoe slide, sudden starts and jumps, and frozen stretches.
python tools-project/keung-motion/measure.py OUT/log.json
"""
import json
import sys

import numpy as np
from scipy.spatial.transform import Rotation

rows = json.load(open(sys.argv[1]))
doing = [r['doing'] for r in rows]
P = {k: np.array([r['p'][k] for r in rows]) for k in rows[0]['p']}
Q = {k: np.array([r['q'][k] for r in rows]) for k in rows[0]['q']}


def where(i):
    return '%.2fs %s' % (rows[i]['t'], doing[i])


print('-- largest change of speed in one frame (m/s per frame); above .25 reads as a snap')
for name in ('hips', 'head', 'handL', 'handR', 'gripL', 'gripR', 'elbowL', 'elbowR', 'ankleL', 'ankleR'):
    v = np.diff(P[name], axis=0) * 30
    a = np.linalg.norm(np.diff(v, axis=0), axis=1)
    top = np.argsort(a)[::-1]
    shown = []
    for i in top:
        if all(abs(i - j) > 15 for j in shown):
            shown.append(i)
        if len(shown) == 4:
            break
    print(name, 'speed max %.2f' % np.linalg.norm(v, axis=1).max(), '|', ', '.join('%.2f at %s' % (a[i], where(i + 1)) for i in shown))
print('-- fastest joint turning (rad/s)')
for name in Q:
    r = Rotation.from_quat(Q[name])
    w = (r[1:] * r[:-1].inv()).magnitude() * 30
    i = int(w.argmax())
    print(name, '%.1f at %s' % (w[i], where(i)), end='; ')
print()
print('-- shoe slide while low and slow (mm per frame)')
for name in ('ankleL', 'ankleR'):
    a = P[name]
    low = a[:, 1] < a[:, 1].min() + .004
    d = np.linalg.norm(np.diff(a[:, [0, 2]], axis=0), axis=1) * 1000
    d = np.where(low[1:] & low[:-1], d, 0)
    print(name, 'max %.1f at %s, total %.0f mm' % (d.max(), where(int(d.argmax())), d.sum()))
print('-- closest the ankles come: %.3f m' % np.linalg.norm(P['ankleL'] - P['ankleR'], axis=1).min())
print('-- hands inside things on the counter (stretches deeper than 2 cm)')
for name in ('inL', 'inR', 'armL', 'armR'):
    start = None
    for i, r in enumerate(rows + [dict(inL=0, inR=0, armL=0, armR=0)]):
        if r[name] > .02 and start is None:
            start = i
        elif r[name] <= .02 and start is not None:
            worst = max(range(start, i), key=lambda k: rows[k][name])
            print(name, '%.2f-%.2f' % (rows[start]['t'], rows[i - 1]['t']), doing[worst], 'worst %.3f at %.2f' % (rows[worst][name], rows[worst]['t']), 'hand', rows[worst]['p']['grip' + name[-1]], 'elbow', rows[worst]['p']['elbow' + name[-1]])
            start = None
