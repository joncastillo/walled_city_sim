"""Flat guides for the minibus's lettering: right words, shape and colours, until painted pictures replace them.

    python3 -I components/vehicles/minibus/art/guides.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
NOTO = '/usr/share/fonts/opentype/noto/'
RED, WHITE, CREAM = '#a5201b', '#f1ede0', '#ece5cc'


def font(name, size):
    path = NOTO + name
    face = ImageFont.truetype(path, size)
    for i in range(10):
        try:
            face = ImageFont.truetype(path, size, index=i)
        except OSError:
            break
        if face.getname()[0].endswith('TC'):
            break
    return face


def fitted(draw, box, text, name, color):
    """Words filling a box, squeezed to its width as a sign writer would."""
    x0, y0, x1, y1 = box
    face = font(name, 200)
    left, top, right, bottom = face.getbbox(text)
    words = Image.new('RGBA', (right - left, bottom - top))
    ImageDraw.Draw(words).text((-left, -top), text, font=face, fill=color)
    words = words.resize((int(x1 - x0), int(y1 - y0)), Image.LANCZOS)
    draw.paste(words, (int(x0), int(y0)), words)


def save(image, name):
    image.save(HERE / name, optimize=True)


# Roof side: 3.6 m by 0.12 m.
side = Image.new('RGB', (2048, 80), RED)
fitted(side, (20, 14, 960, 68), 'PUBLIC LIGHT BUS 16 SEATS', 'NotoSansCJK-Bold.ttc', WHITE)
fitted(side, (1090, 10, 2028, 72), '公共小型巴士十六座位', 'NotoSansCJK-Bold.ttc', WHITE)
save(side, 'side-lettering.png')

# Destination board on the roof hump: 0.71 m by 0.22 m. The route is invented.
sign = Image.new('RGB', (1024, 320), CREAM)
ImageDraw.Draw(sign).rectangle((10, 10, 1013, 309), outline='#8c1f17', width=8)
fitted(sign, (42, 30, 440, 200), '旺角', 'NotoSerifCJK-Bold.ttc', '#a0201a')
fitted(sign, (584, 30, 982, 200), '九龍城', 'NotoSerifCJK-Bold.ttc', '#a0201a')
fitted(sign, (460, 96, 564, 132), '↔', 'NotoSansCJK-Bold.ttc', '#1b1915')
fitted(sign, (60, 226, 964, 284), 'MONG KOK ↔ KOWLOON CITY', 'NotoSansCJK-Bold.ttc', '#1b1915')
save(sign, 'sign.png')

# Cards in the windscreen: route 0.42 m by 0.14 m, fare 0.16 m by 0.18 m.
route = Image.new('RGB', (600, 200), CREAM)
ImageDraw.Draw(route).rectangle((0, 130, 599, 199), fill='#1f6a46')
fitted(route, (40, 16, 560, 120), '九龍城', 'NotoSerifCJK-Bold.ttc', '#a3221a')
fitted(route, (80, 142, 520, 188), '經太子道', 'NotoSansCJK-Bold.ttc', CREAM)
save(route, 'card-route.png')

fare = Image.new('RGB', (256, 288), '#efe9d6')
fitted(fare, (40, 20, 216, 180), '$3', 'NotoSerifCJK-Bold.ttc', '#a3221a')
fitted(fare, (90, 196, 166, 268), '元', 'NotoSerifCJK-Bold.ttc', '#a3221a')
save(fare, 'card-fare.png')
