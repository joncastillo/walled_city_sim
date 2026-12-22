# The unwrapped maps: the same surfaces drawn procedurally (no P-H3-Image), matched to References study-6, to
# compare with the painted ones.   python tools-project/blender/b1/acu_plain.py
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import os, math, random
out = os.path.join(os.path.dirname(__file__), 'maps', 'plain'); os.makedirs(out, exist_ok=True)
rng = random.Random(11)
def noise(im, amount, cell=1):
    w, h = im.size
    n = Image.frombytes('L', (w // cell, h // cell), bytes(int(128 + rng.gauss(0, amount)) % 256 for _ in range((w // cell) * (h // cell)))).resize((w, h), Image.BILINEAR)
    return ImageChops.add(im, Image.merge('RGB', (n, n, n)), 1, -128)
def stain(im, count, colour, strength, size, box=None):
    w, h = im.size; x0, y0, x1, y1 = box or (0, 0, w, h)
    layer = Image.new('L', im.size, 0); d = ImageDraw.Draw(layer)
    for _ in range(count):
        x, y, r = rng.uniform(x0, x1), rng.uniform(y0, y1), rng.uniform(size / 3, size)
        d.ellipse((x - r, y - r, x + r, y + r), fill=int(255 * strength * rng.uniform(.4, 1)))
    return Image.composite(Image.new('RGB', im.size, colour), im, layer.filter(ImageFilter.GaussianBlur(size / 3)))
def save(im, name): im.save(os.path.join(out, 'acu-' + name + '.jpg'), quality=88)

# Varnished brown wood: grain, pores, scratches and pale rubbed patches.
wood = Image.new('RGB', (512, 512), (84, 50, 30)); d = ImageDraw.Draw(wood)
for i in range(420):
    x = rng.uniform(0, 512); tone = rng.randint(-22, 20); phase = rng.uniform(0, 6)
    d.line([(x + 5 * math.sin(y / 70 + phase), y) for y in range(0, 521, 16)], fill=(84 + tone, 50 + tone * 2 // 3, 30 + tone // 3), width=rng.randint(1, 3))
for i in range(90):
    x, y = rng.uniform(0, 512), rng.uniform(0, 512)
    d.line((x, y, x + rng.uniform(-30, 30), y + rng.uniform(-8, 8)), fill=(150, 108, 72), width=1)
wood = noise(stain(stain(wood, 30, (134, 94, 62), .45, 40), 40, (34, 20, 12), .5, 46), 7)
save(wood, 'wood'); save(wood.transpose(Image.ROTATE_90), 'wood-flat')
top = Image.open(os.path.join(os.path.dirname(__file__), 'maps', 'acu-top.jpg')); save(top, 'top')

# Cream enamel door: yellowing, hand grime by the latch, rust at corners, hinge side and foot, a red paper.
f = noise(Image.new('RGB', (384, 768), (198, 190, 160)), 3, 2)
f = stain(f, 50, (178, 160, 112), .35, 70)
f = stain(f, 30, (108, 92, 64), .35, 26, (300, 240, 360, 420))
f = stain(f, 70, (122, 68, 30), .9, 11, (0, 706, 384, 768))
f = stain(f, 18, (122, 68, 30), .8, 10, (0, 0, 20, 768))
d = ImageDraw.Draw(f)
for i in range(46):
    x, y = rng.uniform(0, 384), 768 - rng.random() ** 3 * 110
    d.ellipse((x, y, x + rng.uniform(2, 7), y + rng.uniform(2, 6)), fill=(96, 48, 22))
    if i % 5 == 0: d.line((x + 2, y, x + 2, min(767, y + rng.uniform(20, 60))), fill=(150, 104, 62), width=2)
d.polygon([(110, 150), (170, 210), (110, 270), (50, 210)], fill=(158, 40, 28))
d.text((110, 210), '福', font=ImageFont.truetype('C:/Windows/Fonts/kaiu.ttf' if os.path.exists('C:/Windows/Fonts/kaiu.ttf') else 'C:/Windows/Fonts/msjh.ttc', 56), fill=(216, 176, 84), anchor='mm')
save(f, 'fridge')

def weave(im):
    d = ImageDraw.Draw(im)
    for y in range(0, im.size[1], 3): d.line((0, y, im.size[0], y), fill=tuple(int(c * .93) for c in im.getpixel((2, y))), width=1) if False else None
    return noise(noise(im, 9), 8, 3)
def flower(d, x, y, r, colour, petals):
    for k in range(petals):
        a = k * math.tau / petals
        d.ellipse((x + math.cos(a) * r - r * .45, y + math.sin(a) * r - r * .45, x + math.cos(a) * r + r * .45, y + math.sin(a) * r + r * .45), fill=colour)
    d.ellipse((x - r * .4, y - r * .4, x + r * .4, y + r * .4), fill=colour)
s = Image.new('RGB', (512, 512), (212, 210, 198)); d = ImageDraw.Draw(s)
for x in range(0, 512, 128): d.rectangle((x, 0, x + 46, 511), fill=(128, 154, 188)); d.rectangle((x + 58, 0, x + 62, 511), fill=(140, 164, 194))
for i in range(40): flower(d, rng.uniform(0, 512), rng.uniform(0, 512), rng.uniform(7, 14), rng.choice(((182, 118, 112), (150, 160, 130))), 6)
save(stain(weave(s), 26, (150, 130, 92), .35, 40), 'sheet')
b = Image.new('RGB', (512, 512), (172, 78, 36)); d = ImageDraw.Draw(b)
for j in range(4):
    for i in range(4):
        x, y = i * 128 + (64 if j % 2 else 0), j * 128 + 30
        flower(d, x, y, 34, (206, 150, 100), 14); flower(d, x, y, 17, (188, 112, 66), 9)
        for k in range(3): d.line((x + 40, y + 30 + k * 9, x + 80, y + 60 + k * 4), fill=(196, 138, 90), width=5)
save(stain(weave(b), 24, (96, 50, 28), .4, 46), 'blanket')
c = Image.new('RGB', (512, 512), (214, 210, 196)); d = ImageDraw.Draw(c)
for j in range(4):
    for i in range(4):
        x, y = i * 128, j * 128
        if (i + j) % 2 == 0: d.rectangle((x, y, x + 127, y + 127), fill=(46, 76, 146)); flower(d, x + 64, y + 64, 26, (86, 112, 170), 8)
        else: flower(d, x + 64, y + 64, 24, (92, 116, 166), 8); d.rectangle((x + 8, y + 8, x + 119, y + 119), outline=(130, 148, 180), width=4)
save(stain(weave(c), 20, (130, 116, 90), .3, 44), 'check')
# Drawer fronts on the procedural wood, lettered as the painted ones.
herbs = '當歸 人參 黃芪 甘草 白朮 川芎 熟地 茯苓 杜仲 枸杞 陳皮 艾葉 丹參 防風 桂枝 半夏 麥冬 五味 山藥 澤瀉 牛膝 天麻 黃連 黃柏 梔子 連翹 菊花 薄荷 柴胡 葛根 厚朴 砂仁 木香 紅花 桃仁'.split()
font = ImageFont.truetype('C:/Windows/Fonts/kaiu.ttf' if os.path.exists('C:/Windows/Fonts/kaiu.ttf') else 'C:/Windows/Fonts/msjh.ttc', 40)
atlas = Image.new('RGB', (640, 1120))
for i in range(5):
    for j in range(7):
        k = i * 7 + j
        cell = wood.crop((i * 90, (j * 61) % 340, i * 90 + 128, (j * 61) % 340 + 160)); d = ImageDraw.Draw(cell)
        d.rectangle((0, 0, 127, 159), outline=(34, 17, 8), width=5)
        d.rectangle((40, 14, 88, 108), fill=(196 - (k % 3) * 9, 176 - (k % 4) * 7, 130))
        for n, ch in enumerate(herbs[k]): d.text((64, 40 + n * 44), ch, font=font, fill=(34, 22, 12), anchor='mm')
        atlas.paste(cell, (i * 128, j * 160))
save(atlas, 'drawers')
