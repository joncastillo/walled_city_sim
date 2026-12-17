"""Encode linear irradiance in an sRGB PNG for hardware decoding."""
import struct
import sys
from pathlib import Path
from PIL import Image, ImageFilter

def channel(value):
    value = min(1, max(0, value))
    srgb = 12.92 * value if value <= .0031308 else 1.055 * value ** (1 / 2.4) - .055
    return round(255 * srgb)

pixels = bytearray()
for i, rgb in enumerate(struct.iter_unpack('<fff', Path(sys.argv[1]).read_bytes())):
    row = i // 60
    fade = min(1, row / 8, (279 - row) / 8)
    pixels.extend(channel(value * fade) for value in rgb)

assert len(pixels) == 60 * 280 * 3
image = Image.frombytes('RGB', (60, 280), bytes(pixels))
image.filter(ImageFilter.GaussianBlur(.68)).save('world/kowloon/kwong-ming/workshop/pavement.png')
