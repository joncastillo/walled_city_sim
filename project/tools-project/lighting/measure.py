"""Measure how a screenshot is exposed: brightness, crushed blacks, clipped whites, colour. Used by grade.py."""
import sys
import numpy as np
from PIL import Image

def metrics(path):
    a = np.asarray(Image.open(path).convert('RGB').resize((700, 400))) / 255.0
    L = a @ [.2126, .7152, .0722]
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > .02, (mx - mn) / np.maximum(mx, .02), 0)
    gx, gy = np.abs(np.diff(L, axis=1))[:-1], np.abs(np.diff(L, axis=0))[:, :-1]
    edge = (gx + gy)
    lit = L > .12
    warm = float(((a[..., 0] - a[..., 2])[lit]).mean()) if lit.any() else 0
    hot = ((sat > .55) & (L > .42)).mean()
    return dict(hot=hot, mean=L.mean(), p5=np.percentile(L, 5), p95=np.percentile(L, 95), crush=(L < .03).mean(), clip=(L > .97).mean(),
                visible=((L > .08) & (L < .9)).mean(), detail=edge[L[:-1, :-1] > .05].mean() if (L > .05).any() else 0, sat=sat.mean(), warm=warm)

if __name__ == '__main__':
    for p in sys.argv[1:]:
        m = metrics(p)
        print(p.split('/')[-1][:28].ljust(28), ' '.join(f'{k}={v:.3f}' for k, v in m.items()))
