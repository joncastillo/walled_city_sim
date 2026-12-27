"""Suppress isolated bright samples from the small fluorescent tubes on 1/F.
Run after a new bake. Stay inside the three-pixel lightmap gutter.
"""
import sys
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageFilter

folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent
texture = folder / 'surface-light.webp'
metadata = folder / 'surface-light.json'
info = json.loads(metadata.read_text())
digest = lambda: hashlib.sha256(texture.read_bytes()).hexdigest()
if 'image' in info and info['image'] != digest():
    raise ValueError('Expected the original bake')
if 'filtered' not in info:
    with Image.open(texture) as light:
        # A rank filter removes the sparse highlights without washing out
        # contact shadows. Smooth the remaining one-pixel steps.
        clean = light.convert('RGB').filter(ImageFilter.MedianFilter(5))
        clean = clean.filter(ImageFilter.BoxBlur(1))
        clean.save(texture.with_suffix('.tmp'), format='WEBP', quality=97, method=6)
    texture.with_suffix('.tmp').replace(texture)
    info.update(image=digest(), filtered='median5-box3')
    metadata.write_text(json.dumps(info, separators=(',', ':')) + '\n')
