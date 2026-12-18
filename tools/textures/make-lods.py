"""Make mid and small copies of every master texture for weaker devices.
Run: python tools/textures/make-lods.py [--dry] [folder ...]   (default folders: materials)
Masters are any .webp or .png without a -mid or -phone suffix. For name.webp this writes
name-mid.webp (longest side 1024) and name-phone.webp (longest side 512). A copy is skipped when the master
is already that small, or when the copy is newer than the master. Normal maps (name contains 'normal') are
renormalised after shrinking so the relief stays correct. Keep the masters large; the game loads the -phone copies on touch devices."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SIZES = {'-mid': 1024, '-phone': 512}


def shrink(image, side, normal):
    scale = side / max(image.size)
    out = image.resize((max(1, round(image.width * scale)), max(1, round(image.height * scale))), Image.LANCZOS)
    if normal:
        v = np.asarray(out.convert('RGB')).astype('float32') / 127.5 - 1
        v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-6)
        out = Image.fromarray(((v * .5 + .5) * 255).astype('uint8'))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry' in sys.argv
    root = Path(__file__).resolve().parents[2]
    made = skipped = 0
    for folder in args or ['materials']:
        for path in sorted((root / folder).rglob('*')):
            if path.suffix not in ('.webp', '.png') or path.stem.endswith(tuple(SIZES)):
                continue
            image = Image.open(path)
            normal = 'normal' in path.stem
            for suffix, side in SIZES.items():
                target = path.with_name(path.stem + suffix + '.webp')
                if max(image.size) <= side or (target.exists() and target.stat().st_mtime >= path.stat().st_mtime):
                    skipped += 1
                    continue
                print(('would make ' if dry else 'making ') + str(target.relative_to(root)), max(image.size), '->', side)
                if not dry:
                    shrink(image.convert('RGB'), side, normal).save(target, quality=88)
                made += 1
    print(f'{made} made, {skipped} skipped')


main()
