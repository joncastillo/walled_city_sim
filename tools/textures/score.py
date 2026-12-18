"""Score a tiling texture against a photograph of the same real material.
Run: python tools/textures/score.py <texture.webp|png> <photo crop.jpg> [--seamless]
Prints each criterion (0-100) and the total. 90 or more passes. See docs/object-textures.md."""
import sys
import numpy as np
from PIL import Image


def load(path, size=512):
    return np.asarray(Image.open(path).convert('RGB').resize((size, size), Image.LANCZOS)) / 255.0


def parts(a):
    lum = a @ [.2126, .7152, .0722]
    fine = np.abs(lum - np.asarray(Image.fromarray((lum * 255).astype('uint8')).resize((128, 128), Image.BILINEAR).resize((512, 512), Image.BILINEAR)) / 255)
    coarse = np.asarray(Image.fromarray((lum * 255).astype('uint8')).resize((8, 8), Image.BOX)) / 255
    hue = a - a.mean(2, keepdims=True)
    return dict(lum=lum, fine=fine.mean(), coarse=coarse.std(), spread=np.percentile(lum, 95) - np.percentile(lum, 5),
                mean=lum.mean(), tint=hue.reshape(-1, 3).std(0).mean(), cast=a.mean((0, 1)) - a.mean())


def close(x, ref, tol):
    """100 when equal, 0 when off by tol times the reference."""
    return 100 * max(0., 1 - abs(x - ref) / max(ref * tol, 1e-3))


def seam(a):
    """Difference across the wrap edge, against the difference between neighbouring columns."""
    edge = np.abs(a[:, 0] - a[:, -1]).mean() + np.abs(a[0] - a[-1]).mean()
    inner = np.abs(a[:, 255] - a[:, 256]).mean() + np.abs(a[255] - a[256]).mean()
    return 100 * max(0., 1 - max(0., edge - inner) / max(inner, 1e-3) / 2)


def repeat(lum):
    """Penalise a strong second peak in the autocorrelation, which is the look of a visibly repeated pattern."""
    f = np.fft.rfft2(lum - lum.mean())
    ac = np.fft.irfft2(f * np.conj(f))
    ac /= ac[0, 0]
    near = np.hypot(np.minimum(np.arange(512), 512 - np.arange(512))[:, None], np.minimum(np.arange(512), 512 - np.arange(512))[None]) < 60
    ac[near] = 0
    return 100 * max(0., 1 - max(0., ac.max() - .3) / .4)


def main():
    tex, ref = parts(load(sys.argv[1])), parts(load(sys.argv[2]))
    a = load(sys.argv[1])
    got = {
        'fine detail': (close(tex['fine'], ref['fine'], .6), 20),
        'large patches': (close(tex['coarse'], ref['coarse'], .7), 15),
        'tonal range': (close(tex['spread'], ref['spread'], .5), 15),
        'brightness': (close(tex['mean'], ref['mean'], .5), 10),
        'colour variety': (close(tex['tint'], ref['tint'], .7), 10),
        'colour cast': (100 * max(0., 1 - np.abs(tex['cast'] - ref['cast']).mean() / .06), 10),
        'no visible repeat': (repeat(tex['lum']), 10),
    }
    if '--seamless' in sys.argv:
        got['seamless edges'] = (seam(a), 10)
    total = sum(v * w for v, w in got.values()) / sum(w for _, w in got.values())
    for k, (v, w) in got.items():
        print(f'{k:20s} {v:5.1f}  (weight {w})')
    print(f'TOTAL {total:.1f}  ' + ('PASS' if total >= 90 else 'refine'))


main()
