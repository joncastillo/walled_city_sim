"""Shared helpers for physically based game maps.

Colour is sRGB. Normals are tangent space, OpenGL convention (green points up
the image, matching three.js with flipY textures). Roughness is linear grey.
Heights are floats in metres-ish units chosen by each recipe; never derive
them from colour brightness.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parents[2]
SCANS = ROOT / '.local' / 'scans'


def rng(seed):
    return np.random.default_rng(int(seed) & 0xFFFFFFFF)


def load_rgb(path):
    return np.asarray(Image.open(path).convert('RGB'), dtype=np.float32) / 255


def load_gray(path):
    return np.asarray(Image.open(path).convert('L'), dtype=np.float32) / 255


def srgb_to_linear(c):
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def linear_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def resample(img, size, order=1):
    """Resample an HxW or HxWxC float image to (w, h) with area-friendly smoothing."""
    w, h = size
    src_h, src_w = img.shape[:2]
    if (w, h) == (src_w, src_h):
        return img
    sx, sy = src_w / w, src_h / h
    out = img
    if sx > 1 or sy > 1:
        sig = (max(0, sy / 2 - .25), max(0, sx / 2 - .25)) + ((0,) if img.ndim == 3 else ())
        out = gaussian_filter(img, sig, mode='wrap' if False else 'nearest')
    ys, xs = (np.arange(h) + .5) * sy - .5, (np.arange(w) + .5) * sx - .5
    gy, gx = np.meshgrid(ys, xs, indexing='ij')
    if out.ndim == 2:
        return map_coordinates(out, [gy, gx], order=order, mode='nearest').astype(np.float32)
    return np.stack([map_coordinates(out[..., k], [gy, gx], order=order, mode='nearest') for k in range(out.shape[2])], -1).astype(np.float32)


def noise(shape, cells, seed, wrap_x=False, octaves=4):
    """Deterministic value noise in 0..1. cells = (cells_y, cells_x) at the base octave."""
    h, w = shape
    r = rng(seed)
    total, amp, norm = np.zeros(shape, np.float32), 1.0, 0.0
    cy, cx = cells
    for _ in range(octaves):
        grid = r.random((cy + 2, cx + 2)).astype(np.float32)
        if wrap_x:
            grid[:, -1] = grid[:, 0]
            grid[:, -2] = grid[:, 0] if cx == 0 else grid[:, -2]
        ys, xs = np.linspace(0, cy, h, endpoint=False), np.linspace(0, cx, w, endpoint=False)
        gy, gx = np.meshgrid(ys, xs, indexing='ij')
        layer = map_coordinates(grid, [gy, gx], order=3, mode='wrap' if wrap_x else 'nearest')
        total += amp * layer
        norm += amp
        amp *= .5
        cy, cx = cy * 2, cx * 2
    out = total / norm
    return ((out - out.min()) / max(1e-6, out.max() - out.min())).astype(np.float32)


def height_to_normal(height, strength, wrap_x=False, wrap_y=False):
    """Height (same units as 1 px width = 1) to OpenGL tangent-space normal in 0..1 RGB.

    strength scales slope: a value of 1 means a height of 1 px changes by 1 px per px.
    Rows run downward, so n.y = +dh/drow gives green up the image.
    """
    pad = ((1, 1), (1, 1))
    mode = {'wrap_x': wrap_x, 'wrap_y': wrap_y}
    h = np.pad(height, pad, mode='edge')
    if wrap_x:
        h[:, 0], h[:, -1] = h[:, -2], h[:, 1]
    if wrap_y:
        h[0, :], h[-1, :] = h[-2, :], h[1, :]
    dx = (h[1:-1, 2:] - h[1:-1, :-2]) * .5
    dy = (h[2:, 1:-1] - h[:-2, 1:-1]) * .5
    n = np.stack([-dx * strength, dy * strength, np.ones_like(dx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return (n * .5 + .5).astype(np.float32)


def blend_normals(base, detail):
    """Combine two 0..1 normal maps by adding slopes (reoriented-lite, fine for shallow relief)."""
    a, b = base * 2 - 1, detail * 2 - 1
    xy = a[..., :2] / np.maximum(a[..., 2:], .2) + b[..., :2] / np.maximum(b[..., 2:], .2)
    n = np.concatenate([xy, np.ones_like(xy[..., :1])], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return (n * .5 + .5).astype(np.float32)


def gloss_to_roughness(gloss):
    return 1 - gloss


def stamp(field, cy, cx, radius_y, radius_x, depth, angle=0.0, profile=2.0):
    """Add a soft elliptical dent (depth < 0) or bump into a float field, in place."""
    h, w = field.shape
    ry, rx = max(radius_y, .6), max(radius_x, .6)
    y0, y1 = int(max(0, cy - ry * 2.2)), int(min(h, cy + ry * 2.2 + 1))
    x0, x1 = int(max(0, cx - rx * 2.2)), int(min(w, cx + rx * 2.2 + 1))
    if y0 >= y1 or x0 >= x1:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    dy, dx = yy - cy, xx - cx
    c, s = np.cos(angle), np.sin(angle)
    u, v = (dx * c + dy * s) / rx, (-dx * s + dy * c) / ry
    d = np.sqrt(u * u + v * v)
    field[y0:y1, x0:x1] += depth * np.exp(-(d ** profile))


def scratch(field, x0, y0, x1, y1, width, depth, steps=None):
    """Add a thin groove between two points, in place. Width in px."""
    steps = steps or int(max(abs(x1 - x0), abs(y1 - y0)) + 2)
    for t in np.linspace(0, 1, steps):
        stamp(field, y0 + (y1 - y0) * t, x0 + (x1 - x0) * t, width, width, depth, profile=2.0)


def save_webp(path, img, kind, quality=86):
    """kind: 'color' (sRGB 0..1), 'normal' (0..1 RGB) or 'rough' (0..1 grey)."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    a = np.clip(img, 0, 1)
    if a.ndim == 2:
        a = np.repeat(a[..., None], 3, -1)
    Image.fromarray((a * 255 + .5).astype(np.uint8)).save(path, 'WEBP', quality=quality, method=6)
    return path.stat().st_size


def report(name, files):
    print(name, {Path(k).name: v for k, v in files.items()})


def write_manifest_entry(entry_id, data, manifest=ROOT / 'materials' / 'pbr' / 'manifest.json'):
    manifest = Path(manifest)
    doc = json.loads(manifest.read_text('utf8')) if manifest.exists() else {'assets': {}}
    doc['assets'][entry_id] = data
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(doc, indent=2, ensure_ascii=True) + '\n', 'utf8')
