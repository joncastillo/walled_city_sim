"""Paint tiling surfaces with a local Krea 2 model, guided by reference photographs.
Run: python tools/textures/paint.py <photo folder> <work folder> [names]
The photographs only set color and wear. Their pixels never enter a texture.
ComfyUI must be listening on port 8199 with <work folder>/in and <work folder>/faces as its folders."""
import json
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
photos, work = Path(sys.argv[1]), Path(sys.argv[2])
specs = json.loads(Path(__file__).with_name('surfaces.json').read_text())


def toned(scan, patch, light):
    """Move a scan to the hue and contrast of a photographed patch at a plain daylight level."""
    parts = lambda p: np.dstack([p.mean(2), p[..., 0] - p[..., 1], p[..., 1] - p[..., 2]])
    a, b = parts(scan), parts(patch)
    gain = light / max(.05, b[..., 0].mean())
    for c in range(3):
        spread = np.clip(b[..., c].std() * gain / max(.01, a[..., c].std()), .6, 1.6)
        a[..., c] = (a[..., c] - a[..., c].mean()) * spread + (b[..., c].mean() * min(gain, 1.6) if c else light)
    green = a[..., 0] - (a[..., 1] - a[..., 2]) / 3
    return np.clip(np.dstack([green + a[..., 1], green, green - a[..., 2]]), 0, 1)


def paint(name, text, strength, seed):
    n = lambda kind, **inputs: {'class_type': kind, 'inputs': inputs}
    graph = {
        '1': n('UNETLoader', unet_name='krea2_turbo_int8_convrot.safetensors', weight_dtype='default'),
        '2': n('CLIPLoader', clip_name='qwen3vl_4b_fp8_scaled.safetensors', type='krea2', device='default'),
        '3': n('VAELoader', vae_name='qwen_image_vae.safetensors'),
        '4': n('CLIPTextEncode', text=text, clip=['2', 0]),
        '5': n('ConditioningZeroOut', conditioning=['4', 0]),
        '10': n('LoadImage', image=f'{name}.png'),
        '6': n('VAEEncode', pixels=['10', 0], vae=['3', 0]),
        '7': n('KSampler', model=['1', 0], seed=seed, steps=12, cfg=1, sampler_name='euler', scheduler='simple',
               positive=['4', 0], negative=['5', 0], latent_image=['6', 0], denoise=strength),
        '8': n('VAEDecodeTiled', samples=['7', 0], vae=['3', 0], tile_size=512, overlap=64, temporal_size=64, temporal_overlap=8),
        '9': n('SaveImage', images=['8', 0], filename_prefix=f'tile-{name}'),
    }
    before = set((work / 'faces').glob(f'tile-{name}_*'))
    urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8199/prompt', json.dumps({'prompt': graph}).encode(),
                                                  {'Content-Type': 'application/json'}))
    for _ in range(90):
        time.sleep(2)
        new = set((work / 'faces').glob(f'tile-{name}_*')) - before
        if new:
            time.sleep(1)
            return np.asarray(Image.open(new.pop()).convert('RGB')) / 255
    raise SystemExit(f'No picture for {name}')


def blurred(image, radius):
    spread = np.pad(image, [(192, 192), (192, 192), (0, 0)], 'wrap')
    soft = Image.fromarray((spread * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(soft)[192:-192, 192:-192] / 255


def tiled(image):
    """Level the lighting, then hide each border in turn under a half-shifted copy."""
    image = np.clip(image * (image.mean((0, 1)) / np.maximum(.04, blurred(image, 150))) ** .75, 0, 1)
    size = image.shape[0]
    edge = np.clip(np.minimum(np.arange(size), np.arange(size)[::-1]) / (size * .18), 0, 1)
    for axis in (0, 1):
        ramp = edge[:, None] if axis == 0 else edge[None]
        shifted = np.roll(image, size // 2, axis)
        bright = image.mean(2) - shifted.mean(2)
        keep = np.clip((ramp - .5 + bright * .8) * 3 + .5, 0, 1) * np.clip(ramp * 12, 0, 1)
        keep = np.maximum(keep, np.clip(ramp * 6 - 5, 0, 1))
        image = image * keep[..., None] + shifted * (1 - keep[..., None])
    return image


def normals(image, depth):
    high = image.mean(2, keepdims=True).repeat(3, 2)
    high = (high - blurred(high, 24))[..., 0]
    dx, dy = (np.roll(high, -1, 1) - np.roll(high, 1, 1)) * depth, (np.roll(high, -1, 0) - np.roll(high, 1, 0)) * depth
    made = np.dstack([-dx, dy, np.ones_like(dx)])
    return made / np.linalg.norm(made, axis=2, keepdims=True) * .5 + .5


for name, spec in specs.items() if __name__ == '__main__' else ():
    if len(sys.argv) > 3 and name not in sys.argv[3:]:
        continue
    side = spec.get('size', 2048)
    if side not in (1024, 2048):
        raise ValueError('Choose a 1024 or 2048 master')
    scan = np.asarray(Image.open(ROOT / spec['scan']).convert('RGB').resize((side, side), Image.LANCZOS)) / 255
    patch = np.asarray(Image.open(photos / spec['photo']).convert('RGB').crop(spec['patch'])) / 255
    Image.fromarray((toned(scan, patch, spec['light']) * 255).astype('uint8')).save(work / 'in' / f'{name}.png')
    image = tiled(paint(name, spec['text'], spec['strength'], spec.get('seed', 5)))
    if spec.get('neutral'):
        # A shade to multiply over any paint color.
        image = .82 + (image * .45 + image.mean(2, keepdims=True) * .55 - image.mean((0, 1))) * .9
    out = ROOT / 'materials' / 'painted'
    for kind, pixels in [('color', image), ('normal', normals(image, spec['depth']))]:
        Image.fromarray((np.clip(pixels, 0, 1) * 255).astype('uint8')).save(out / f'painted-{name}-{kind}.webp', quality=86)
    print('PAINTED', name)
