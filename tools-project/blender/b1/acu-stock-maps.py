# Procedural maps for the stock kept in the corner behind the stair: sacking, printed cartons, jar labels and
# woven bamboo.
#   python tools-project/blender/b1/acu-stock-maps.py
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

MAPS = 'tools-project/blender/b1/maps/'
r = random.Random(77)


def noise(size, cell, seed):
    rnd = random.Random(seed)
    n = Image.new('L', (size[0] // cell + 2, size[1] // cell + 2))
    n.putdata([rnd.randint(0, 255) for _ in range(n.width * n.height)])
    return n.resize(size, Image.BICUBIC)


def mottle(im, color, cell, seed, level, soft=0, strength=255):
    mask = noise(im.size, cell, seed).point(lambda v: strength if v > level else 0)
    if soft:
        mask = mask.filter(ImageFilter.GaussianBlur(soft))
    im.paste(Image.new('RGB', im.size, color), (0, 0), mask)


def shade(im, amount, cell, seed):
    return ImageChops.multiply(im, noise(im.size, cell, seed).point(lambda v: int(255 - amount * (255 - v))).convert('RGB'))


font = lambda size: ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', size)

# coarse sacking: warp and weft, browned where it sat on the damp floor
sack = Image.new('RGB', (512, 512), (158, 134, 92))
d = ImageDraw.Draw(sack)
for i in range(0, 512, 5):
    d.line([i, 0, i, 512], fill=(128 + r.randrange(30), 106 + r.randrange(26), 70 + r.randrange(20)), width=2)
    d.line([0, i, 512, i], fill=(170 + r.randrange(26), 146 + r.randrange(22), 102 + r.randrange(20)), width=2)
mottle(sack, (104, 78, 44), 110, 3, 150, 18, 170)
mottle(sack, (74, 56, 34), 24, 5, 190, 4, 150)
shade(sack, .22, 7, 9).save(MAPS + 'acu-sack.png')

# one carton face: kraft board, red printing, tape, scuffs
card = Image.new('RGB', (512, 384), (150, 112, 70))
d = ImageDraw.Draw(card)
for x in range(0, 512, 7):
    d.line([x, 0, x, 384], fill=(142, 105, 66), width=2)
d.rectangle([40, 70, 472, 310], outline=(140, 40, 30), width=6)
d.text((256, 138), '藥材', font=font(92), fill=(132, 36, 28), anchor='mm')
d.text((256, 232), '廣安堂藥行', font=font(52), fill=(132, 36, 28), anchor='mm')
d.text((256, 284), 'HONG KONG  NET WT 10 KG', font=font(24), fill=(70, 48, 34), anchor='mm')
d.rectangle([0, 0, 512, 34], fill=(174, 146, 96))
mottle(card, (108, 78, 48), 90, 11, 150, 14, 160)
mottle(card, (186, 158, 112), 16, 13, 200, 2, 170)
mottle(card, (76, 54, 32), 130, 17, 168, 24, 190)
shade(card, .2, 5, 19).save(MAPS + 'acu-carton.png')

# eight paper jar labels side by side
labels = Image.new('RGB', (1024, 192), (196, 180, 140))
d = ImageDraw.Draw(labels)
for i, name in enumerate(('當歸', '黨參', '黃芪', '甘草', '陳皮', '川芎', '白朮', '枸杞')):
    x = i * 128
    d.rectangle([x + 10, 8, x + 117, 183], outline=(150, 40, 30), width=5)
    for j, c in enumerate(name):
        d.text((x + 64, 56 + j * 80), c, font=font(70), fill=(30, 22, 16), anchor='mm')
mottle(labels, (150, 118, 72), 70, 23, 150, 10, 150)
mottle(labels, (110, 82, 50), 18, 29, 196, 3, 150)
shade(labels, .18, 4, 31).save(MAPS + 'acu-labels.png')

# split bamboo, plaited over and under
weave = Image.new('RGB', (512, 512), (84, 60, 30))
d = ImageDraw.Draw(weave)
for j in range(32):
    for i in range(32):
        over = (i + j) % 4 < 2
        k = r.randrange(-16, 17)
        color = (164 + k, 128 + k, 70 + k // 2) if over else (138 + k, 104 + k, 56 + k // 2)
        box = [i * 16, j * 16 + 2, i * 16 + 15, j * 16 + 13] if over else [i * 16 + 2, j * 16, i * 16 + 13, j * 16 + 15]
        d.rounded_rectangle(box, 4, fill=color)
mottle(weave, (86, 58, 28), 100, 37, 150, 16, 170)
shade(weave, .2, 6, 41).save(MAPS + 'acu-weave.png')
