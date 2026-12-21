"""Score game captures against reference photographs. Run from the repository root.
python tools-project/realism/score.py <label> [barber|shop ...]   (captures from tools-project/realism/capture.mjs)

This measures how close picture statistics are to the photographs, after both are brought to the same exposure.
It cannot certify realism. A high score is necessary, and a person still judges the pictures side by side.
Do not add grain, blur or noise to the picture only to raise a number."""
import csv
import sys
import time
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[2]
REFS = {
    'barber': ['study-9.jpg', 'study-6.jpg'],
    'shop': ['study-1.jpg', 'study-7.jpg', 'study-6.jpg', 'study-8.jpg'],
}
VIEWS = {'barber': ['barber', 'salon'], 'shop': ['keeper', 'provisions']}
# metric: weight. Each is compared to the spread of the reference photographs.
WEIGHTS = dict(p5=8, p95=8, spread=8, micro=14, fine=14, patch=14, flat=14, crisp=10, sat=5, cast=5)


def load(path, width=640):
    image = Image.open(path).convert('RGB')
    return image.resize((width, int(image.height * width / image.width)), Image.Resampling.LANCZOS)


def blur(lum, sigma):
    image = Image.fromarray((np.clip(lum, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(sigma))
    return np.asarray(image) / 255.0


def windows(lum, size):
    h, w = lum.shape[0] // size * size, lum.shape[1] // size * size
    return lum[:h, :w].reshape(h // size, size, w // size, size).transpose(0, 2, 1, 3).reshape(-1, size * size)


def metrics(image):
    a = np.asarray(image) / 255.0
    lum = a @ [.2126, .7152, .0722]
    gain = .42 / max(lum.mean(), 1e-3)
    a = np.clip(a * gain, 0, 1)
    lum = np.clip(lum * gain, 0, 1)
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > .03, (mx - mn) / np.maximum(mx, .03), 0)
    grad = np.hypot(*np.gradient(blur(lum, .8)))
    strong = grad > np.percentile(grad, 70)
    fine = np.abs(lum - blur(lum, 2.0))
    cells = windows(lum, 16)
    coarse = windows(blur(lum, 3), 40).mean(1)
    return dict(
        p5=np.percentile(lum, 5), p95=np.percentile(lum, 95), spread=np.percentile(lum, 95) - np.percentile(lum, 5),
        micro=cells.std(1).mean(),                      # local contrast inside small cells
        fine=fine.mean(),                               # fine detail energy
        patch=coarse.std(),                             # uneven dirt, fade and light across surfaces
        flat=(windows(blur(lum, .6), 8).std(1) < .006).mean(),  # share of perfectly smooth patches
        crisp=(grad[strong] > .09).mean(),              # share of hard edges among the edges
        sat=sat.mean(), cast=(a[..., 0] - a[..., 2]).mean(),
    )


def band(values):
    lo, hi = min(values), max(values)
    pad = max((hi - lo) * .25, abs(np.mean(values)) * .08, .004)
    return lo - pad, hi + pad


def score(m, bands):
    got, parts = 0., {}
    for key, weight in WEIGHTS.items():
        lo, hi = bands[key]
        off = max(lo - m[key], m[key] - hi, 0)
        value = 1 - min(1, off / max(hi - lo, .01))
        parts[key] = round(100 * value)
        got += weight * value
    return round(100 * got / sum(WEIGHTS.values()), 1), parts


if __name__ == '__main__':
    label = sys.argv[1]
    kinds = sys.argv[2:] or list(REFS)
    rows = []
    for kind in kinds:
        refs = [metrics(load(root / 'public/references' / name)) for name in REFS[kind]]
        bands = {key: band([r[key] for r in refs]) for key in WEIGHTS}
        for view in VIEWS[kind]:
            path = root / '.local/realism' / label / (view + '.png')
            if not path.is_file():
                continue
            m = metrics(load(path))
            total, parts = score(m, bands)
            rows.append((kind, view, total, parts, m, bands))
            worst = sorted(parts.items(), key=lambda p: p[1])[:3]
            print(f'{kind:7} {view:10} {total:5.1f}   weakest: ' + ', '.join(f'{k} {v}' for k, v in worst))
            print('        ' + ' '.join(f'{k}={m[k]:.3f}[{bands[k][0]:.3f}-{bands[k][1]:.3f}]' for k in WEIGHTS))
    for kind in kinds:
        own = [r[2] for r in rows if r[0] == kind]
        if own:
            print(f'{kind} average {sum(own) / len(own):.1f}')
    log = root / '.local/realism/history.csv'
    new = not log.exists()
    with log.open('a', newline='') as f:
        w = csv.writer(f)
        if new:
            w.writerow(['time', 'label', 'kind', 'view', 'score'])
        for kind, view, total, *_ in rows:
            w.writerow([time.strftime('%Y-%m-%d %H:%M'), label, kind, view, total])
