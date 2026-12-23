"""Paint the backstreet clinic's pasted bills. The wording is composed for the game after the terms Hong Kong law
names (docs-project/research/unlicensed-medicine.md); the practitioner is made up. Windows fonts.
  python tools-project/textures/clinic-bills.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

out = Path('components/signs/clinic-bills')
out.mkdir(parents=True, exist_ok=True)
BOLD = 'C:/Windows/Fonts/msjhbd.ttc'
SONG = 'C:/Windows/Fonts/simsun.ttc'
W, H = 384, 576
RED, BLACK = (158, 28, 24), (34, 30, 28)


def down(draw, text, x, top, size, fill, font=BOLD):
    face = ImageFont.truetype(font, size)
    for i, mark in enumerate(text):
        draw.text((x, top + i * size * 1.04), mark, font=face, fill=fill, anchor='mt')


def across(draw, text, y, size, fill, font=BOLD):
    draw.text((W / 2, y), text, font=ImageFont.truetype(font, size), fill=fill, anchor='mm')


def weather(sheet, seed):
    rng = np.random.default_rng(seed)

    def cloud(cell):
        small = rng.random((H // cell + 2, W // cell + 2))
        return np.asarray(Image.fromarray(np.uint8(small * 255)).resize((W, H), Image.BICUBIC), float) / 255

    a = np.asarray(sheet, float)
    blotch = cloud(64) * .6 + cloud(17) * .4
    a *= (1 - np.clip(blotch - .48, 0, 1)[:, :, None] * np.array([.3, .42, .6]))
    # Ink worn off in patches, paper grain, and damp rising from the bottom edge.
    worn = np.clip((cloud(9) * .5 + cloud(31) * .5 - .58) * 3, 0, .7)[:, :, None]
    a = a * (1 - worn) + np.array([196, 184, 150]) * worn
    a += (rng.random((H, W)) - .5)[:, :, None] * 16
    a *= (1 - np.clip((np.arange(H) / H - .72) * 1.4, 0, 1)[:, None, None] * cloud(40)[:, :, None] * .6)
    # Torn edges and a missing corner.
    x, y = np.meshgrid(np.arange(W), np.arange(H))
    edge = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y))
    alpha = edge > 3 + cloud(12) * 9
    corner = (W - x if seed % 2 else x) + (H - y) < 50 + cloud(20) * 60
    alpha &= ~corner
    rgba = np.dstack([np.clip(a, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA').filter(ImageFilter.GaussianBlur(.5))


def first():
    s = Image.new('RGB', (W, H), (219, 199, 140))
    d = ImageDraw.Draw(s)
    d.rectangle((16, 16, W - 17, H - 17), outline=RED, width=5)
    across(d, '婦　科', 70, 74, RED)
    d.line((32, 120, W - 32, 120), fill=RED, width=3)
    down(d, '遲經經閉', 286, 138, 70, BLACK)
    down(d, '通經見效', 186, 138, 70, RED)
    down(d, '無痛安全', 106, 142, 44, BLACK)
    down(d, '保守秘密', 52, 142, 44, BLACK)
    d.line((32, 444, W - 32, 444), fill=RED, width=3)
    across(d, '莫秉和醫師', 484, 52, BLACK, SONG)
    across(d, '本樓七樓', 536, 40, RED)
    return weather(s, 4)


def second():
    s = Image.new('RGB', (W, H), (214, 208, 190))
    d = ImageDraw.Draw(s)
    across(d, '經期過期？', 72, 66, BLACK)
    d.rectangle((24, 124, W - 24, 330), fill=RED)
    across(d, '通經妙法', 186, 78, (224, 210, 160))
    across(d, '一次見效', 276, 68, (224, 210, 160))
    across(d, '快捷無痛　即日可返', 374, 36, BLACK, SONG)
    across(d, '莫醫師', 444, 56, BLACK, SONG)
    across(d, '請上七樓', 522, 52, RED)
    return weather(s, 9)


for name, bill in (('late-period', first()), ('overdue', second())):
    bill.save(out / (name + '.webp'), quality=86)
