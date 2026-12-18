"""Pack a baked float light map as a small sRGB image with its brightness scale."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

source, folder, key = sys.argv[1:]
light = np.load(source)
# Filter lighting noise in perceptual space. The two-texel radius stays
# inside the atlas gutter. Preserve contact shadows and bright edges.
root = np.sqrt(np.maximum(light, 0))
guide = root.mean(axis=2)
total = np.zeros_like(root)
weights = np.zeros_like(guide)
for y in range(-2, 3):
    for x in range(-2, 3):
        delta = np.roll(guide, (y,x), (0,1)) - guide
        weight = np.exp(-.22 * (x*x+y*y) - .5 * (delta / (.035 + .09*guide))**2)
        total += np.roll(root, (y,x), (0,1)) * weight[...,None]
        weights += weight
light = (total / weights[...,None])**2
used = light[light.max(axis=2) > 0]
scale = float(np.percentile(used, 99.7))
linear = np.clip(light / scale, 0, 1)
srgb = np.where(linear <= .0031308, linear * 12.92, 1.055 * linear ** (1 / 2.4) - .055)
noise = np.random.default_rng(1).random(srgb.shape) - .5
image = Image.fromarray(np.clip(srgb * 255 + .5 + noise * .8, 0, 255).astype(np.uint8))
image.save(Path(folder) / "surface-light.webp", quality=93, method=6)
info = dict(key=key, size=light.shape[0], scale=round(scale, 4))
(Path(folder) / "surface-light.json").write_text(json.dumps(info) + "\n", encoding="ascii")
print(info, "median", round(float(np.median(used)), 4))
