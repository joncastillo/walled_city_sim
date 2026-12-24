# Put a portrait's subject on white by removing the grey around it: in.png out.png
import sys
import numpy as np
from PIL import Image, ImageFilter
a = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float)
grey = ((a.max(axis=2) - a.min(axis=2)) < 16) & (a.mean(axis=2) > 95)
# Grow the backdrop in from the border so grey hair inside the head stays.
back = np.zeros_like(grey)
back[0], back[-1], back[:, 0], back[:, -1] = grey[0], grey[-1], grey[:, 0], grey[:, -1]
while True:
    more = back.copy()
    for axis in (0, 1):
        more |= np.roll(back, 1, axis) | np.roll(back, -1, axis)
    more &= grey
    if (more == back).all():
        break
    back = more
mask = Image.fromarray(np.uint8(~back * 255)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
m = np.asarray(mask, float)[:, :, None] / 255
Image.fromarray(np.uint8(a * m + 255 * (1 - m))).save(sys.argv[2])
