# Maps for the clinic's furniture: guides go to P-H3-Image, the clock's numerals and the case book's writing are
# laid back from here.
#   python tools-project/blender/b1/clinic-furniture-maps.py guides folder
#   python tools-project/blender/b1/clinic-furniture-maps.py over name=painted.png ...
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MAPS = 'tools-project/blender/b1/maps/room-'
font = lambda n: ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', n)


def noise(w, h, cx, cy, seed):
    a = (np.random.default_rng(seed).random((h // cy + 2, w // cx + 2)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC), np.float32) / 255


def rosewood():
    w = h = 768
    g = noise(w, h, 300, 9, 1) * .65 + noise(w, h, 120, 4, 2) * .35
    a = np.array((48, 25, 18), np.float32) + (g[..., None]) * np.array((28, 14, 8), np.float32)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def paint():
    w = h = 768
    a = np.ones((h, w, 3), np.float32) * np.array((93, 128, 112), np.float32)
    a *= (.85 + noise(w, h, 90, 90, 4) * .3)[..., None]
    chip = (noise(w, h, 18, 34, 5) * .6 + noise(w, h, 6, 8, 6) * .4) > .7
    a[chip] = (150, 130, 100)
    a[(noise(w, h, 11, 11, 7) > .8) & chip] = (96, 58, 34)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def clock():
    """Returns ground, ink and mask."""
    base = Image.new('RGB', (768, 768), '#e6dfc8')
    ink, mask = Image.new('RGB', (768, 768), '#1d1914'), Image.new('L', (768, 768), 0)
    d = ImageDraw.Draw(mask)
    for k in range(60):
        a = k * math.tau / 60
        r0 = 345 if k % 5 == 0 else 360
        d.line((384 + r0 * math.sin(a), 384 - r0 * math.cos(a), 384 + 376 * math.sin(a), 384 - 376 * math.cos(a)), fill=255, width=9 if k % 5 == 0 else 3)
    number = ImageFont.truetype('C:/Windows/Fonts/timesbd.ttf', 78)
    for n in range(1, 13):
        a = n * math.tau / 12
        d.text((384 + 285 * math.sin(a), 384 - 285 * math.cos(a)), str(n), font=number, fill=255, anchor='mm')
    d.text((384, 268), '鑽石牌', font=font(56), fill=255, anchor='mm')
    d.text((384, 505), 'QUARTZ', font=ImageFont.truetype('C:/Windows/Fonts/times.ttf', 40), fill=255, anchor='mm')
    return base, ink, mask


def pages():
    base = Image.new('RGB', (768, 544), '#e4dbc0')
    d = ImageDraw.Draw(base)
    ink, mask = Image.new('RGB', base.size, '#232a45'), Image.new('L', base.size, 0)
    m = ImageDraw.Draw(mask)
    for x0 in (0, 384):
        for y in range(70, 520, 44):
            d.line((x0 + 24, y, x0 + 360, y), fill='#b4745a', width=2)
    random.seed(5)
    words = ['陳大文 男 五十二', '腰痛三日 轉側不利', '舌淡苔白 脈沉緊', '針 腎俞 大腸俞 委中', '獨活寄生湯 三劑', '李秀英 女 四十', '頭痛失眠 脈弦', '針 風池 百會 神門', '收費 港幣廿五元']
    for x0 in (0, 384):
        for i in range(9):
            m.text((x0 + 30, 36 + i * 52), words[(i + (4 if x0 else 0)) % 9], font=font(34), fill=random.randint(190, 255))
    return base, ink, mask


MAKE = dict(rosewood=rosewood, paint=paint, clock=clock, pages=pages)

if sys.argv[1] == 'guides':
    for i, (name, make) in enumerate(MAKE.items()):
        made = make()
        if isinstance(made, tuple):
            base, ink, mask = made
            base.paste(ink, (0, 0), mask)
        else:
            base = made
        base.save(sys.argv[2] + '/' + name + '.png')
        base.save(MAPS + name + '_flat.png')
else:
    for pair in sys.argv[2:]:
        name, painted = pair.split('=', 1)
        made = MAKE[name]()
        out = Image.open(painted).convert('RGB')
        if isinstance(made, tuple):
            base, ink, mask = made
            out = out.resize(base.size, Image.LANCZOS)
            under = mask.point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MaxFilter(11))
            out.paste(out.filter(ImageFilter.MedianFilter(21)), (0, 0), under.filter(ImageFilter.GaussianBlur(2)))
            out.paste(ink, (0, 0), mask)
        else:
            out = out.resize(made.size, Image.LANCZOS)
            if name == 'rosewood':  # old lacquer: darker and quieter than the painted swatch
                a = np.asarray(out, np.float32)
                out = Image.fromarray(np.clip((a.mean((0, 1)) + (a - a.mean((0, 1))) * .6) * .62, 0, 255).astype(np.uint8))
        out.save(MAPS + name + '.png')
