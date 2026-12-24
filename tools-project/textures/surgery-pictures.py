# Flat guides for the printed things in the 7/F clinic of Mei's building (components/household/surgery-things).
# Each is drawn to the final shape, layout and words so the game shows it now; P-H3-Image repaints it on the owner's PC.
#   python tools-project/textures/surgery-pictures.py
# The medicine names and makers are invented generic ones, not real brands.
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = 'components/household/surgery-things/pictures/'
SERIF = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
font = lambda size, face=SERIF: ImageFont.truetype(face, size, index=3)  # index 3: Traditional Chinese, Hong Kong


def aged(im, seed, amount=1.0):
    r = random.Random(seed)
    w, h = im.size
    stain = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(stain)
    for _ in range(int(w * h / 9000)):
        x, y, s = r.random() * w, r.random() * h, 4 + r.random() ** 2 * 40
        d.ellipse((x - s, y - s * .7, x + s, y + s * .7), fill=int((14 + r.random() * 40) * amount))
    stain = stain.filter(ImageFilter.GaussianBlur(9))
    im = Image.composite(Image.new('RGB', (w, h), (128, 96, 52)), im, stain)
    d = ImageDraw.Draw(im)
    for _ in range(int(w * h / 500 * amount)):
        x, y = r.random() * w, r.random() * h
        d.point((x, y), fill=(92, 66, 38) if r.random() < .7 else (246, 238, 212))
    return im


# name, small line, paper, ink, band
LABELS = [
    ('止咳藥水', '每服一湯匙', '#e8ddbc', '#7a1c14', '#7a1c14'), ('安寧藥片', '每服兩粒', '#dfe3d4', '#1d3a66', '#1d3a66'),
    ('維他命B', '一百粒裝', '#ecdca4', '#5a2a10', '#b4661c'), ('消炎藥膏', '外用', '#e6e1d0', '#1f5238', '#1f5238'),
    ('胃藥散', '飯後服用', '#e4d2b4', '#8a1e1e', '#2c5a46'), ('紗布繃帶', '已消毒', '#e9e6da', '#1d3a66', '#3f6c8c'),
    ('葡萄糖', '注射液 5%', '#e6e4da', '#1f2a2a', '#3f6c8c'), ('蒸餾水', '注射用', '#ded9c6', '#24211d', '#8c2a1c'),
    ('消毒酒精', '切勿內服', '#e8e0c8', '#a81e14', '#a81e14'), ('紅藥水', '外用消毒', '#e9d7c2', '#8a1420', '#8a1420'),
    ('退熱丸', '兒童減半', '#e2ddc0', '#23502e', '#8c2a1c'), ('眼藥水', '每日三次', '#dde4e2', '#1d3a66', '#1f5238'),
    ('藥棉', '淨重一百克', '#e6e6de', '#2c3c6a', '#2c3c6a'), ('喉片', '清涼潤喉', '#ead9ae', '#1f5238', '#8c2a1c'),
    ('肚痛散', '開水送服', '#e3d5b8', '#4a2410', '#6e3a1a'), ('藥膠布', '十碼裝', '#e8e2cc', '#8c2a1c', '#1d3a66'),
]


def labels():
    sheet = Image.new('RGB', (1024, 1024), '#e6dcc0')
    for n, (name, small, paper, ink, band) in enumerate(LABELS):
        cell = Image.new('RGB', (256, 256), paper)
        d = ImageDraw.Draw(cell)
        d.rectangle((8, 8, 247, 247), outline=band, width=6)
        d.rectangle((14, 14, 241, 58), fill=band)
        d.text((128, 36), '和安藥行', font=font(28), fill=paper, anchor='mm')
        size = min(76, 220 // len(name))
        d.text((128, 122), name, font=font(size), fill=ink, anchor='mm')
        d.line((44, 176, 212, 176), fill=band, width=3)
        d.text((128, 201), small, font=font(26, SANS), fill=ink, anchor='mm')
        d.text((128, 229), '香港九龍製', font=font(17, SANS), fill=band, anchor='mm')
        sheet.paste(aged(cell, 40 + n, .8), (n % 4 * 256, n // 4 * 256))
    sheet.save(OUT + 'labels.webp', quality=92)


if __name__ == '__main__':
    labels()
