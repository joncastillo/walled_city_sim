# Printed and painted maps for the clinic's small things. Guides go to P-H3-Image; lettering is laid back from here.
#   python tools-project/blender/b1/clinic-small-maps.py guides folder
#   python tools-project/blender/b1/clinic-small-maps.py over name=painted.png ...
import sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MAPS = 'tools-project/blender/b1/maps/small-'
brush = lambda n: ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', n)
bold = lambda n: ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', n)
song = lambda n: ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', n)


def layers(size, colour):
    base = Image.new('RGB', size, colour)
    ink, mask = Image.new('RGB', size), Image.new('L', size, 0)
    d, w, m = ImageDraw.Draw(base), ImageDraw.Draw(ink), ImageDraw.Draw(mask)

    def say(at, text, font, fill):
        w.text(at, text, font=font, fill=fill, anchor='mm')
        m.text(at, text, font=font, fill=255, anchor='mm')
    return base, ink, mask, d, say


def labels():
    base, ink, mask, d, say = layers((1024, 512), '#e3d5ae')
    for i, name in enumerate(('當歸', '甘草', '熟地', '桂枝')):
        x = i * 256
        d.rectangle((x + 12, 12, x + 243, 499), outline='#8a2a20', width=10)
        for k, ch in enumerate(name):
            say((x + 128, 150 + k * 210), ch, brush(180), '#1f1812')
    return base, ink, mask


def bottles():
    base, ink, mask, d, say = layers((1024, 512), '#ded6c2')
    for i, (name, band) in enumerate((('跌打酒', '#8a2a20'), ('風油精', '#2d5a40'), ('紅藥水', '#a5301f'), ('藥用酒精', '#27466e'))):
        x = i * 256
        d.rectangle((x, 0, x + 255, 90), fill=band)
        d.rectangle((x, 420, x + 255, 511), fill=band)
        say((x + 128, 252), '\n'.join(name), bold(68 if len(name) > 3 else 88), '#211a14')
    return base, ink, mask


def calendar():
    base, ink, mask, d, say = layers((512, 896), '#ece5d2')
    d.rectangle((0, 0, 511, 215), fill='#a52a22')
    say((256, 70), '永安堂藥行', bold(70), '#f3d98a')
    say((256, 165), '參茸藥材 童叟無欺', bold(40), '#f6ecd0')
    say((256, 270), '一九八九年', bold(56), '#1f1a14')
    say((256, 345), '三月 MARCH', bold(48), '#1f1a14')
    say((256, 550), '17', bold(330), '#a52a22')
    say((256, 750), '星期五 FRI', bold(52), '#1f1a14')
    say((256, 830), '農曆二月初十 宜祭祀', bold(36), '#3a3128')
    return base, ink, mask


def certificate():
    base, ink, mask, d, say = layers((768, 576), '#e8ddba')
    d.rectangle((20, 20, 747, 555), outline='#8a2a20', width=14)
    d.rectangle((46, 46, 721, 529), outline='#a98a45', width=4)
    say((384, 118), '香港中醫師公會', bold(64), '#1f1812')
    say((384, 200), '會員證書', bold(52), '#8a2a20')
    for i, line in enumerate(('茲證明 陳濟生 君', '精研針灸跌打 學驗俱優', '准予入會 特發此證')):
        say((384, 280 + i * 58), line, song(40), '#2a221a')
    say((384, 488), '一九六四年五月', song(36), '#2a221a')
    d.ellipse((560, 390, 660, 490), outline='#a5301f', width=9)
    return base, ink, mask


def portrait():
    base = Image.new('RGB', (384, 480), '#8c8478')
    d = ImageDraw.Draw(base)
    d.ellipse((132, 70, 252, 220), fill='#c4b9a8')
    d.polygon(((60, 479), (110, 250), (192, 220), (274, 250), (324, 479)), fill='#3c3935')
    return base


def group():
    base = Image.new('RGB', (640, 432), '#9a9284')
    d = ImageDraw.Draw(base)
    for row, y in ((0, 130), (1, 250)):
        for i in range(5):
            x = 80 + i * 118 + row * 20
            d.ellipse((x - 24, y - 60, x + 24, y), fill='#c9bfae')
            d.polygon(((x - 50, y + 120), (x - 30, y), (x + 30, y), (x + 50, y + 120)), fill='#35322e' if (i + row) % 2 else '#d8d2c4')
    return base


def tin():
    base, ink, mask, d, say = layers((256, 512), '#6e1f18')
    d.rectangle((8, 8, 247, 503), outline='#c8a44e', width=10)
    d.ellipse((48, 40, 208, 200), fill='#e8d9a8')
    say((128, 120), '藥', brush(104), '#6e1f18')
    for i, ch in enumerate('雲南白藥'):
        say((128, 252 + i * 66), ch, brush(62), '#f0dca0')
    base.paste(ink, (0, 0), mask)
    return base


def flask():
    """The vacuum flask's printed body: peonies and leaves on red."""
    base = Image.new('RGB', (768, 512), '#a8261c')
    d = ImageDraw.Draw(base)
    random.seed(4)
    for x in (192, 576):
        for _ in range(14):
            a, b = x + random.randint(-110, 110), 256 + random.randint(-150, 150)
            d.ellipse((a - 34, b - 14, a + 34, b + 14), fill='#3f6b46')
        for cx, cy, r in ((x, 240, 74), (x - 82, 350, 42), (x + 76, 150, 46)):
            for k in range(8):
                px, py = cx + r * .7 * np.cos(k * np.pi / 4), cy + r * .7 * np.sin(k * np.pi / 4)
                d.ellipse((px - r * .52, py - r * .52, px + r * .52, py + r * .52), fill='#e8a0a0', outline='#c85a68', width=3)
            d.ellipse((cx - r * .5, cy - r * .5, cx + r * .5, cy + r * .5), fill='#f2cdc4')
            d.ellipse((cx - r * .2, cy - r * .2, cx + r * .2, cy + r * .2), fill='#e3b23c')
    for y in (18, 494):
        d.line((0, y, 767, y), fill='#d9b45a', width=8)
    return base


def plain(size, colour):
    return Image.new('RGB', size, colour)


MAKE = dict(labels=labels, bottles=bottles, calendar=calendar, certificate=certificate, portrait=portrait, group=group,
            flask=flask, tin=tin, cotton=lambda: plain((768, 768), '#d4d1c6'), enamel=lambda: plain((768, 768), '#d9d5c4'), indigo=lambda: plain((768, 768), '#27304e'))


def age(im, seed, amount):
    rng = np.random.default_rng(seed)
    w, h = im.size

    def noise(cell):
        s = (rng.random((h // cell + 2, w // cell + 2)) * 255).astype(np.uint8)
        return np.asarray(Image.fromarray(s).resize((w, h), Image.BICUBIC), np.float32) / 255

    a = np.asarray(im.convert('RGB'), np.float32)
    edge = np.minimum(np.minimum(*np.meshgrid(np.arange(w), np.arange(h))), np.minimum(*np.meshgrid(w - 1 - np.arange(w), h - 1 - np.arange(h))))
    m = (np.clip((noise(56) - .7) * 2 + .18 + np.exp(-edge / 30.0) * .6, 0, 1) * amount)[..., None]
    a = a * (1 - m) + a * np.array((.78, .66, .46), np.float32) * m + (noise(3) - .5)[..., None] * 16
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


if sys.argv[1] == 'guides':
    for i, (name, make) in enumerate(MAKE.items()):
        made = make()
        if isinstance(made, tuple):
            base, ink, mask = made
            base.paste(ink, (0, 0), mask)
        else:
            base = made
        base.save(sys.argv[2] + '/' + name + '.png')
        age(base, i + 1, .45).save(MAPS + name + '_flat.png')
else:
    for pair in sys.argv[2:]:
        name, painted = pair.split('=', 1)
        made = MAKE[name]()
        out = Image.open(painted).convert('RGB')
        if isinstance(made, tuple):
            base, ink, mask = made
            out = out.resize(base.size, Image.LANCZOS)
            if name == 'calendar':  # the day is printed here afresh, so nothing painted may show through
                out.paste(out.crop((20, 390, 60, 430)).resize((472, 310), Image.BILINEAR).filter(ImageFilter.GaussianBlur(12)), (20, 390))
            under = mask.point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MaxFilter(11))
            out.paste(out.filter(ImageFilter.MedianFilter(31)), (0, 0), under.filter(ImageFilter.GaussianBlur(2)))
            out.paste(ink, (0, 0), mask)
        else:
            out = out.resize(made.size, Image.LANCZOS)
        out.save(MAPS + name + '.png')
