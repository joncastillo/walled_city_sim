"""Flat guides for two sheets pasted on Building 1's clinic stair: a room to let and a residents' notice. The wording
is composed for the game. P-H3-Image paints over these (out/texture-requests).
  python tools-project/textures/stair-bills.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

out = Path('components/signs/stair-bills')
out.mkdir(parents=True, exist_ok=True)
FONTS = ('C:/Windows/Fonts/kaiu.ttf', '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSerifCJK-Bold.ttc')
FONT = next(f for f in FONTS if Path(f).exists())
INK, RED = (26, 20, 18), (150, 30, 24)


def aged(sheet, seed):
    """Sun-faded blotches, paper grain, paste browning the edges and damp up from the foot."""
    w, h = sheet.size
    rng = np.random.default_rng(seed)

    def cloud(cell):
        small = rng.random((h // cell + 2, w // cell + 2))
        return np.asarray(Image.fromarray(np.uint8(small * 255)).resize((w, h), Image.BICUBIC), float) / 255

    a = np.asarray(sheet, float)
    fade = np.clip((cloud(90) * .6 + cloud(23) * .4 - .45) * 1.8, 0, .55)[:, :, None]
    a = a * (1 - fade) + np.array([196, 170, 138]) * fade
    dirt = np.clip((cloud(48) * .7 + cloud(11) * .3 - .42) * 1.6, 0, 1)[:, :, None]
    a *= 1 - dirt * np.array([.22, .3, .45])
    x, y = np.meshgrid(np.arange(w), np.arange(h))
    edge = np.clip(1 - np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / (20 + cloud(30) * 40), 0, 1)
    a *= 1 - edge[:, :, None] * np.array([.18, .28, .42])
    tide = h * (.84 - .07 * cloud(60))
    a *= 1 - (y > tide)[:, :, None] * np.array([.1, .16, .26]) - (np.abs(y - tide) < 4)[:, :, None] * .2
    a += (rng.random((h, w)) - .5)[:, :, None] * 18
    return Image.fromarray(np.uint8(np.clip(a, 0, 255)))


def face(size):
    # The collection's fifth face is the Hong Kong one.
    return ImageFont.truetype(FONT, size, index=4 if FONT.endswith('.ttc') else 0)


def across(d, text, x, y, size, fill=INK):
    d.text((x, y), text, font=face(size), fill=fill, anchor='mm')


def down(d, text, x, top, size, fill=INK):
    for i, mark in enumerate(text):
        d.text((x, top + i * size * 1.08), mark, font=face(size), fill=fill, anchor='mt')


# Red paper, brushed by hand, 0.2 m by 0.3 m.
let = Image.new('RGB', (384, 576), (168, 50, 36))
d = ImageDraw.Draw(let)
across(d, '招租', 192, 92, 130)
down(d, '梗房一間', 300, 190, 66)
down(d, '水電另計', 208, 190, 52)
down(d, '單身合適', 126, 190, 52)
down(d, '八樓陳太洽', 52, 190, 40)
aged(let, 5).save(out / 'to-let.webp', quality=90)

# The residents' notice, duplicated on thin paper, 0.3 m by 0.22 m.
note = Image.new('RGB', (576, 422), (218, 212, 190))
d = ImageDraw.Draw(note)
across(d, '街坊福利會通告', 288, 54, 54, RED)
d.line((40, 96, 536, 96), fill=RED, width=4)
for i, line in enumerate(('各住戶注意：', '梯間請勿堆放雜物', '請勿亂拋垃圾污水', '小心火燭　注意門戶')):
    across(d, line, 288, 140 + i * 56, 42)
across(d, '一九八九年三月', 424, 380, 30)
d.ellipse((60, 334, 134, 408), outline=RED, width=5)
across(d, '福', 97, 371, 40, RED)
aged(note, 8).save(out / 'stair-notice.webp', quality=90)
