# Turns a P-H3-Image output into a map for a Building 1 part: evens painted-in highlights and closes the seam.
#   python tools-project/blender/b1/prepare_maps.py in.png out.png --even 0.75 --tile x
import argparse
import numpy as np
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument('source'); p.add_argument('out')
p.add_argument('--even', type=float, default=0, help='how far to pull each row toward the mean colour')
p.add_argument('--tile', default='', help='x, y or xy: cross fade the edges so the map repeats')
p.add_argument('--size', type=int, nargs=2)
p.add_argument('--sheen', type=float, default=0, help='lighten a soft band along the middle and darken the edges')
p.add_argument('--gain', type=float, nargs=3, help='multiply red, green and blue')
a = p.parse_args()
im = Image.open(a.source).convert('RGB')
if a.size: im = im.resize(tuple(a.size), Image.LANCZOS)
data = np.asarray(im).astype(np.float32)
if a.even:
    rows = np.median(data, axis=1, keepdims=True)
    data += a.even * (np.median(data, axis=(0, 1), keepdims=True) - rows)
if a.gain: data *= np.array(a.gain, np.float32)
if a.sheen:
    v = (np.arange(data.shape[0]) + .5) / data.shape[0]
    band = np.exp(-((v - .46) / .055) ** 2)[:, None, None]
    edges = (np.abs(v - .5) * 2)[:, None, None] ** 3
    data = data + a.sheen * band * (np.array([235, 205, 195], np.float32) - data)
    data *= 1 - .35 * edges
for axis, name in ((1, 'x'), (0, 'y')):
    if name not in a.tile: continue
    n = data.shape[axis]; w = n // 8
    half = np.roll(data, n // 2, axis=axis)
    edge = np.minimum(np.arange(n), n - 1 - np.arange(n))
    k = np.clip(1 - edge / w, 0, 1)
    k = k[None, :, None] if axis == 1 else k[:, None, None]
    data = data * (1 - k) + half * k
Image.fromarray(np.clip(data, 0, 255).astype(np.uint8)).save(a.out)
