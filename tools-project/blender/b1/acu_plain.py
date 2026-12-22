# The procedural maps, matched to References study-6. In a blind check they scored above the P-H3-Image paint
# for every surface but the refrigerator door.   python tools-project/blender/b1/acu_plain.py
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import os, math, random
out = os.path.join(os.path.dirname(__file__), 'maps')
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
wood = Image.new('RGB', (512, 512), (116, 76, 46)); d = ImageDraw.Draw(wood)
for i in range(420):
    x = rng.uniform(0, 512); tone = rng.randint(-22, 20); phase = rng.uniform(0, 6)
    d.line([(x + 5 * math.sin(y / 70 + phase), y) for y in range(0, 521, 16)], fill=(116 + tone, 76 + tone * 2 // 3, 46 + tone // 3), width=rng.randint(1, 3))
for i in range(90):
    x, y = rng.uniform(0, 512), rng.uniform(0, 512)
    d.line((x, y, x + rng.uniform(-30, 30), y + rng.uniform(-8, 8)), fill=(150, 108, 72), width=1)
wood = noise(stain(stain(wood, 30, (134, 94, 62), .45, 40), 40, (34, 20, 12), .5, 46), 7)
save(wood, 'wood'); save(wood.transpose(Image.ROTATE_90), 'wood-flat')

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

# The bed curtain's flowered cotton, the enamel of the lamp shade, the clock dial and the point chart.
cur = Image.new('RGB', (512, 768), (169, 158, 134)); d = ImageDraw.Draw(cur)
for i in range(150):
    x, y = rng.uniform(0, 512), rng.uniform(0, 768)
    for k in range(3): d.ellipse((x + 10 + k * 7, y + 6 + k * 5, x + 24 + k * 7, y + 12 + k * 5), fill=(94, 112, 92))
    flower(d, x, y, rng.uniform(7, 11), (138, 78, 66), 5); d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(196, 168, 110))
cur = stain(weave(cur), 30, (110, 92, 66), .35, 60)
cur = stain(cur, 90, (84, 66, 46), .5, 46, (0, 660, 512, 768))
d = ImageDraw.Draw(cur)
for y in (726, 731): d.line((0, y, 512, y), fill=(98, 78, 56), width=2)
save(cur, 'curtain')
e = noise(Image.new('RGB', (512, 256), (48, 86, 72)), 4, 2)
e = stain(e, 26, (30, 52, 44), .4, 30)
d = ImageDraw.Draw(e)
for i in range(60):
    x, y = rng.uniform(0, 512), rng.choice((rng.uniform(0, 26), rng.uniform(0, 256)))
    r = rng.uniform(1, 5)
    d.ellipse((x - r - 1, y - r - 1, x + r + 1, y + r + 1), fill=(120, 72, 36)); d.ellipse((x - r, y - r * .8, x + r * .7, y + r * .8), fill=(28, 22, 18))
save(e, 'enamel')
face = Image.new('RGB', (512, 512), (222, 214, 186)); d = ImageDraw.Draw(face)
for i in range(60):
    a = i / 60 * math.tau; r = 236 if i % 5 else 218
    d.line((256 + math.sin(a) * r, 256 - math.cos(a) * r, 256 + math.sin(a) * 248, 256 - math.cos(a) * 248), fill=(30, 26, 20), width=3 if i % 5 else 9)
num = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 46)
for i in range(1, 13):
    a = i / 12 * math.tau
    d.text((256 + math.sin(a) * 182, 256 - math.cos(a) * 182), str(i), font=num, fill=(25, 22, 18), anchor='mm')
song = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 34)
d.text((256, 172), '鑽石牌', font=song, fill=(140, 36, 28), anchor='mm'); d.text((256, 336), '香港製造', font=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 24), fill=(40, 34, 28), anchor='mm')
save(stain(noise(face, 3, 2), 18, (170, 150, 108), .35, 70), 'dial')

def chart(paper):
    """The figure, its channels and point names, lettered over a sheet of paper."""
    im = paper.copy(); d = ImageDraw.Draw(im)
    f = lambda s: ImageFont.truetype('C:/Windows/Fonts/kaiu.ttf' if os.path.exists('C:/Windows/Fonts/kaiu.ttf') else 'C:/Windows/Fonts/msjh.ttc', s)
    d.rectangle((16, 16, 495, 719), outline=(74, 53, 34), width=6); d.rectangle((28, 28, 483, 707), outline=(74, 53, 34), width=2)
    d.text((256, 72), '人體經絡穴位圖', font=f(52), fill=(138, 36, 24), anchor='mm')
    d.text((256, 112), '正面　十四經脈', font=f(24), fill=(58, 42, 28), anchor='mm')
    half = [(18, 204), (20, 222), (70, 236), (96, 262), (128, 380), (156, 444), (142, 458), (118, 440), (84, 340), (66, 300), (58, 380), (68, 440), (62, 540), (56, 640), (76, 674), (30, 676), (24, 560), (6, 468)]
    body = [(256 - x, y) for x, y in half] + [(256 + x, y) for x, y in reversed(half)]
    d.polygon(body, fill=(226, 202, 164), outline=(58, 42, 28), width=3)
    d.ellipse((220, 130, 292, 210), fill=(226, 202, 164), outline=(58, 42, 28), width=3)
    for x in (-14, 14): d.arc((256 + x - 8, 158, 256 + x + 8, 168), 200, 340, fill=(58, 42, 28), width=2)
    d.line((256, 166, 252, 182, 258, 184), fill=(58, 42, 28), width=2); d.line((246, 194, 266, 194), fill=(58, 42, 28), width=2)
    for y in (262, 282, 302): d.arc((214, y - 16, 298, y + 12), 20, 160, fill=(150, 120, 90), width=2)
    lines = [((176, 42, 28), [(0, 132), (0, 210), (0, 300), (0, 400), (0, 450)]), ((43, 93, 134), [(-24, 200), (-34, 250), (-30, 360), (-38, 470), (-44, 560), (-46, 660)]),
             ((63, 107, 53), [(24, 200), (36, 250), (30, 360), (40, 470), (44, 560), (48, 660)]), ((138, 90, 18), [(-52, 232), (-86, 268), (-104, 350), (-126, 404), (-142, 446)]),
             ((90, 48, 104), [(52, 232), (86, 268), (104, 350), (126, 404), (142, 446)])]
    for colour, line in lines:
        d.line([(256 + x, y) for x, y in line], fill=colour, width=2)
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 15))
            for i in range(n):
                px, py = 256 + x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
                d.ellipse((px - 3, py - 3, px + 3, py + 3), fill=colour, outline=(40, 26, 16))
    # Name, point on the figure, side of the sheet and the height its label stands at.
    for name, x, y, side, at in (('百會', 0, 132, -1, 140), ('風池', 22, 192, 1, 170), ('中府', -40, 244, -1, 210), ('曲池', 100, 334, 1, 262), ('內關', -112, 370, -1, 330),
                                 ('神門', 128, 410, 1, 382), ('合谷', -138, 436, -1, 430), ('氣海', 0, 392, 1, 430), ('關元', 0, 418, -1, 478),
                                 ('足三里', 42, 494, 1, 500), ('陽陵泉', -42, 480, -1, 530), ('太谿', 46, 640, 1, 628), ('太衝', -46, 660, -1, 660)):
        end = 256 + side * 160
        d.line((256 + x, y, 256 + side * 128, at, end, at), fill=(92, 72, 50), width=1)
        d.text((end + side * 34, at), name, font=f(20), fill=(40, 30, 20), anchor='mm')
    for y in range(250, 320, 12): d.line((236, y, 252, y + 4), fill=(150, 120, 90), width=1); d.line((276, y, 260, y + 4), fill=(150, 120, 90), width=1)
    return im
paper = stain(noise(Image.new('RGB', (512, 736), (217, 203, 166)), 4, 2), 40, (150, 118, 68), .35, 60)
save(chart(paper), 'chart')
h3 = '.local/reviews/b1-home-obj/'
for name, size in (('curtain', (512, 768)), ('enamel', (512, 256)), ('clock', (512, 512)), ('chartpaper', (512, 736))):
    if not os.path.exists(h3 + name + '.png'): continue
    im = Image.open(h3 + name + '.png').convert('RGB').resize(size, Image.LANCZOS)
    if name == 'chartpaper': save(chart(im), 'chart-h3')
    elif name == 'clock': save(im, 'dial-h3')
    else: save(im, name + '-h3')
