# Makes the chart's printed sheet. P-H3-Image edits the squared-up photograph (the man's head removed, the hidden arm
# finished); this squares the photo up for it, then lays the photographed ear heading back and ages the paper.
#   python tools-project/blender/b1/bodychart-map.py guide photo.png guide.png
#   python tools-project/blender/b1/bodychart-map.py finish guide.png painted.png
import sys
import numpy as np
from PIL import Image, ImageFilter

if sys.argv[1] == 'guide':
    photo = Image.open(sys.argv[2]).convert('RGB')
    corners = [(71.5, 42), (42.5, 516.5), (268.5, 549), (300.5, 32)]
    photo.transform((768, 1536), Image.QUAD, [v for p in corners for v in p], Image.BICUBIC).save(sys.argv[3])
    sys.exit()

guide, paint = (Image.open(f).convert('RGB') for f in sys.argv[2:4])
box = (70, 1010, 262, 1066)
heading, under = (np.asarray(i.crop(box), np.float32) for i in (guide, paint))
paper = lambda x: np.percentile(x.reshape(-1, 3), 85, axis=0)
patch = Image.fromarray(np.clip(heading * (paper(under) / paper(heading)), 0, 255).astype(np.uint8))
mask = Image.new('L', patch.size, 0)
mask.paste(255, (6, 6, patch.width - 6, patch.height - 6))
paint.paste(patch, box[:2], mask.filter(ImageFilter.GaussianBlur(3)))
sheet = paint.resize((640, 1280), Image.LANCZOS)

# Tide lines rising from the foot, a browned margin and foxing gathered near the edges.
w, h = sheet.size
rng = np.random.default_rng(12)


def noise(cell):
    small = (rng.random((h // cell + 2, w // cell + 2)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC), np.float32) / 255


def stain(a, amount, tone):
    return a * (1 - amount[..., None]) + np.array(tone, np.float32) * amount[..., None]


a = np.asarray(sheet, np.float32)
yy, xx = np.mgrid[0:h, 0:w]
edge = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))
line = h - 105 - 70 * noise(90) - 14 * noise(17) - 90 * np.exp(-((xx - 70) / 80.0) ** 2)
a = stain(a, np.clip((yy - line) / 10, 0, 1) * .28 + np.exp(-((yy - line) / 3.5) ** 2) * .45
          + np.exp(-((yy - line - 48) / 3.0) ** 2) * .25 * (yy > line), (150, 112, 66))
a = stain(a, np.exp(-edge / 22.0) * (.25 + .3 * noise(30)), (168, 138, 92))
a = stain(a, np.clip((noise(6) - .78) * 5, 0, 1) * (.25 + .75 * np.exp(-edge / 70.0)) * .75, (136, 88, 48))
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('tools-project/blender/b1/maps/bodychart.png')
