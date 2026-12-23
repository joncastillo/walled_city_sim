"""Write one place's light map in the two sizes the game loads, as sRGB pictures with one brightness scale."""
import gzip
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

light = np.load(sys.argv[1])
folder, master = Path(sys.argv[2]), Path(sys.argv[3])
scene = json.loads(Path(sys.argv[4]).read_text())['parts']
area = sys.argv[6]
used = light[light.max(axis=2) > 0]
if len(used) < light.shape[0] * light.shape[1] / 10:
    sys.exit('The bake came out black. See the Blender log, and check the free space on the temporary drive.')
scale = float(np.percentile(used, 99.3))
# Deepen the corners a little: a small dim room keeps more contrast than the camera-like mean of the bounces.
light = light * (np.clip(light.mean(axis=2, keepdims=True) / scale, 1e-4, 1)) ** .25


def picture(values):
    linear = np.clip(values / scale, 0, 1)
    srgb = np.where(linear <= .0031308, linear * 12.92, 1.055 * linear ** (1 / 2.4) - .055)
    noise = np.random.default_rng(1).random(srgb.shape) - .5
    return Image.fromarray(np.clip(srgb * 255 + .5 + noise * .8, 0, 255).astype(np.uint8))


def shrink(values, size):
    # Average in linear light.
    n = values.shape[0] // size
    return values.reshape(size, n, size, n, 3).mean((1, 3))


picture(light).save(master / ('light-%d.webp' % light.shape[0]), quality=93, method=6)
for size, name in ((2048, ''), (1024, '-1024')):
    picture(shrink(light, size)).save(folder / (area + '-light' + name + '.webp'), quality=92, method=6)
# Each mesh's places in the map once, then for every triangle corner which of them it takes, counted back from the
# next new one. Nearly all of those counts are small, so the file packs well.
corners = np.fromfile(sys.argv[5], dtype=np.uint16).reshape(-1, 2)
meshes, tables, codes, first = [], [], [], 0
for part in scene:
    if not part['receives']:
        continue
    count = int(part['id'].split(':')[0])
    packed = corners[first:first + count].astype(np.uint32) @ np.array([1, 65536], dtype=np.uint32)
    first += count
    values, start, inverse = np.unique(packed, return_index=True, return_inverse=True)
    order = np.argsort(start)
    rank = np.empty(len(order), dtype=np.int64)
    rank[order] = np.arange(len(order))
    index = rank[inverse]
    following = np.concatenate([[0], np.maximum.accumulate(index)[:-1] + 1])
    codes.append((following - index).astype(np.uint32))
    tables.append(values[order])
    meshes.append([part['id'], count, len(values)])
assert first == len(corners)
raw = np.concatenate(tables).astype(np.uint32).tobytes() + np.concatenate(codes).tobytes()
(folder / (area + '-light.bin')).write_bytes(gzip.compress(raw, 9, mtime=0))
info = dict(scale=round(scale, 5), median=round(float(np.median(used)), 5), meshes=meshes)
(folder / (area + '-light.json')).write_text(json.dumps(info) + '\n', encoding='ascii')
print('scale', info['scale'], 'median', info['median'])
