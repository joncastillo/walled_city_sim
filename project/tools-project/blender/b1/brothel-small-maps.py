# The maps for brothel-small.py: shrine paper, clock dial, orange skin and the glazed figure.
# Run: python tools-project/blender/b1/brothel-small-maps.py
import math, os, random
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), 'maps')
rand = random.Random(9)


def font(size):
    for name in ('kaiu.ttf', 'simkai.ttf', 'mingliu.ttc', 'msjhbd.ttc', 'msyhbd.ttc'):
        try:
            return ImageFont.truetype('C:/Windows/Fonts/' + name, size)
        except OSError:
            pass
    raise SystemExit('No Chinese font')


def aged(image, amount):
    w, h = image.size
    stain = Image.new('L', (12, 16))
    stain.putdata([rand.randint(255 - amount, 255) for _ in range(12 * 16)])
    stain = stain.resize((w, h), Image.BICUBIC)
    out = Image.composite(image, Image.new('RGB', (w, h), (70, 38, 20)), stain)
    grain = Image.effect_noise((w, h), 26).point(lambda v: max(0, min(255, v + 118))).convert('RGB')
    from PIL import ImageChops
    return Image.blend(out, ImageChops.multiply(out, grain), .5)


paper = Image.new('RGB', (384, 512), (166, 34, 26))
d = ImageDraw.Draw(paper)
gold = (222, 176, 66)
d.rectangle((14, 14, 369, 497), outline=gold, width=7)
d.rectangle((30, 30, 353, 481), outline=gold, width=2)
for i, word in enumerate('君帝聖關'):
    d.text((78 + i * 76, 80), word, font=font(68), fill=gold, anchor='mm')
d.line((60, 132, 324, 132), fill=gold, width=3)
for x, text in ((55, '義氣千秋'), (329, '忠心貫日')):
    for i, word in enumerate(text):
        d.text((x, 188 + i * 76), word, font=font(40), fill=gold, anchor='mm')
aged(paper, 110).save(os.path.join(OUT, 'small-shrine-paper.png'))

face = Image.new('RGB', (512, 512), (222, 214, 190))
d = ImageDraw.Draw(face)
for i in range(60):
    a = i / 60 * math.tau
    r0 = 214 if i % 5 == 0 else 226
    d.line((256 + r0 * math.sin(a), 256 - r0 * math.cos(a), 256 + 238 * math.sin(a), 256 - 238 * math.cos(a)), fill=(30, 26, 20), width=7 if i % 5 == 0 else 2)
numeral = ImageFont.truetype('C:/Windows/Fonts/timesbd.ttf', 50)
for h in range(1, 13):
    a = h / 12 * math.tau
    d.text((256 + 182 * math.sin(a), 256 - 182 * math.cos(a)), str(h), font=numeral, fill=(30, 26, 20), anchor='mm')
d.text((256, 160), '天鵝', font=font(34), fill=(140, 40, 30), anchor='mm')
d.text((256, 348), 'QUARTZ', font=ImageFont.truetype('C:/Windows/Fonts/times.ttf', 24), fill=(30, 26, 20), anchor='mm')
# Hands at twenty five past nine, and their shadow.
for angle, long, wide in ((9.42 / 12, 118, 16), (25 / 60, 180, 10)):
    a = angle * math.tau
    for off, tone in ((7, (150, 142, 122)), (0, (24, 20, 16))):
        d.line((256 - 30 * math.sin(a) + off, 256 + 30 * math.cos(a) + off, 256 + long * math.sin(a) + off, 256 - long * math.cos(a) + off), fill=tone, width=wide)
a = 47 / 60 * math.tau
d.line((256 - 50 * math.sin(a), 256 + 50 * math.cos(a), 256 + 196 * math.sin(a), 256 - 196 * math.cos(a)), fill=(160, 40, 30), width=4)
d.ellipse((242, 242, 270, 270), fill=(120, 96, 50))
face = aged(face, 24)
d = ImageDraw.Draw(face)
# Yellowed from the rim inwards, with a few uneven rust blooms where the damp got under the glass.
from PIL import ImageChops, ImageFilter
edge = Image.new('L', face.size, 0)
ImageDraw.Draw(edge).ellipse((60, 60, 452, 452), fill=255)
edge = edge.filter(ImageFilter.GaussianBlur(46))
face = Image.composite(face, ImageChops.multiply(face, Image.new('RGB', face.size, (222, 190, 128))), edge)
bloom = Image.new('L', face.size, 0)
b = ImageDraw.Draw(bloom)
for cx, cy, spread, n in ((118, 372, 40, 60), (396, 148, 18, 22), (300, 452, 26, 30)):
    for _ in range(n):
        x, y, r = rand.gauss(cx, spread / 2), rand.gauss(cy, spread / 2), rand.random() ** 3 * 7 + .7
        b.ellipse((x - r, y - r, x + r, y + r), fill=rand.randint(70, 190))
face = Image.composite(Image.new('RGB', face.size, (140, 92, 46)), face, bloom.filter(ImageFilter.GaussianBlur(1.2)))
d = ImageDraw.Draw(face)
face.save(os.path.join(OUT, 'small-clock-face.png'))


# The orange's pitted skin.
pits = random.Random(4)
skin = Image.new('RGB', (256, 256), (222, 122, 26))
d = ImageDraw.Draw(skin)
for _ in range(2600):
    x, y, s = pits.randrange(256), pits.randrange(256), pits.choice((1, 1, 2))
    d.ellipse((x, y, x + s, y + s), fill=pits.choice(((190, 92, 14), (240, 150, 44), (204, 104, 18))))
patch = Image.new('L', (8, 8))
patch.putdata([pits.randrange(90) for _ in range(64)])
skin = Image.composite(Image.new('RGB', skin.size, (196, 76, 14)), skin, patch.resize(skin.size, Image.BICUBIC))
skin.filter(ImageFilter.GaussianBlur(.6)).save(os.path.join(OUT, 'small-orange.png'))

# The figure's texture: the picture its draft was made from, with its colours bled out past the edge so that no
# white rims the silhouette. Skipped where the draft is not to hand.
picture = os.path.join(os.environ.get('B1_DRAFTS', os.path.join(OUT, '..', '..', '..', '..', '.local', 'drafts')), 'b1-2f-brothel-shrine', 'input.png')
if os.path.exists(picture):
    import numpy as np
    from scipy import ndimage
    a = np.array(Image.open(picture).convert('RGB'), float)
    from scipy import ndimage
    pale = a.min(2) >= 236
    label, _ = ndimage.label(pale)
    edge = np.unique(np.concatenate((label[0], label[-1], label[:, 0], label[:, -1])))
    fg = ~np.isin(label, edge[edge > 0])
    def erode(m, n):
        for _ in range(n):
            m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
        return m
    have = erode(fg, 4)
    a[~have] = 0
    for _ in range(120):
        acc = np.zeros_like(a); n = np.zeros(have.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            h = np.roll(have, (dy, dx), (0, 1))
            acc += np.roll(a, (dy, dx), (0, 1)) * h[..., None]; n += h
        new = ~have & (n > 0)
        a[new] = acc[new] / n[new][:, None]
        have = have | new
    a[~have] = (90, 120, 70)
    Image.fromarray(a.astype(np.uint8)).save(os.path.join(OUT, 'small-guanyu.png'), optimize=True)
