# Procedural maps for the acupuncturist's doors and windows: worn varnish, flaked green paint, grimy glass and a
# faded red couplet, and the plain trim patch for the mouldings.
#   python tools-project/blender/b1/acu-maps.py
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

MAPS = 'tools-project/blender/b1/maps/'
r = random.Random(41)


def noise(size, cell, seed):
    rnd = random.Random(seed)
    n = Image.new('L', (size[0] // cell + 2, size[1] // cell + 2))
    n.putdata([rnd.randint(0, 255) for _ in range(n.width * n.height)])
    return n.resize(size, Image.BICUBIC)


def fractal(size, cell, seed):
    out = noise(size, cell, seed)
    for i, c in enumerate((cell // 3, cell // 9)):
        out = Image.blend(out, noise(size, max(2, c), seed + i + 1), .35)
    return out


def patch(im, color, cell, seed, level, soft=0):
    mask = fractal(im.size, cell, seed).point(lambda v: 255 if v > level else 0)
    if soft:
        mask = mask.filter(ImageFilter.GaussianBlur(soft))
    im.paste(Image.new('RGB', im.size, color), (0, 0), mask)


def grain(im, amount, seed, stretch=14):
    w, h = im.size
    streak = noise((w, max(2, h // stretch)), 3, seed).resize((w, h), Image.BICUBIC)
    return ImageChops.multiply(im, streak.point(lambda v: int(255 - amount * (255 - v))).convert('RGB'))


# door face, 0.8 x 2 m
door = Image.new('RGB', (512, 1280), (90, 48, 33))
patch(door, (74, 38, 27), 180, 3, 134, 24)
patch(door, (106, 62, 40), 90, 7, 156, 6)
door = grain(door, .28, 5)
d = ImageDraw.Draw(door)
for y0, y1 in ((110, 540), (700, 1180)):
    d.rectangle([70, y0, 442, y1], outline=(50, 28, 18), width=12)
    d.rectangle([92, y0 + 22, 420, y1 - 22], outline=(128, 80, 50), width=4)
# worn to the wood along the edges and round the latch
edge = Image.new('L', door.size, 255)
ImageDraw.Draw(edge).rectangle([26, 26, 485, 1253], fill=0)
edge = edge.filter(ImageFilter.GaussianBlur(14))
# Fine ragged noise in the edge of each chip and a soft ramp, so that up close it is paint and not square blocks.
wear = Image.blend(fractal(door.size, 36, 11), noise(door.size, 3, 71), .18).point(lambda v: max(0, min(230, (v - 134) * 14)))
wear = ImageChops.multiply(edge, wear.filter(ImageFilter.GaussianBlur(.9)))
door.paste(Image.new('RGB', door.size, (150, 114, 78)), (0, 0), wear)
hand = Image.new('L', door.size, 0)
ImageDraw.Draw(hand).ellipse([370, 560, 520, 760], fill=150)
door.paste(Image.new('RGB', door.size, (46, 34, 24)), (0, 0), ImageChops.multiply(hand.filter(ImageFilter.GaussianBlur(34)), fractal(door.size, 30, 13)).point(lambda v: min(255, v * 2)))
foot = Image.linear_gradient('L').resize((512, 260))
low = Image.new('L', door.size, 0)
low.paste(foot, (0, 1020))
door.paste(Image.new('RGB', door.size, (50, 40, 28)), (0, 0), ImageChops.multiply(low, fractal(door.size, 50, 17)).point(lambda v: min(255, int(v * 1.5))))
d = ImageDraw.Draw(door)
for i in range(90):
    x, y = r.randrange(512), r.randrange(1280)
    d.line([x, y, x + r.randint(-26, 26), y + r.randint(-6, 8)], fill=r.choice([(146, 108, 76), (52, 30, 20)]), width=1)
door.save(MAPS + 'acu-door.png')

# green oil paint on a narrow member, 8 cm by 80 cm
paint = Image.new('RGB', (64, 640), (72, 110, 90))
patch(paint, (80, 116, 96), 90, 19, 138, 8)
paint = grain(paint, .22, 23, 24)
for color, count, width in (((128, 110, 82), 34, 3), ((150, 142, 120), 18, 2), ((40, 46, 34), 60, 1)):
    d = ImageDraw.Draw(paint)
    for i in range(count):
        x, y = r.choice((r.randrange(0, 8), r.randrange(56, 64), r.randrange(64))), r.randrange(640)
        d.line([x, y, x + r.randint(-1, 1), y + r.randint(8, 46)], fill=color, width=width)
paint.save(MAPS + 'acu-paint.png')

paper = Image.new('RGB', (256, 896), (170, 40, 32))
patch(paper, (184, 62, 44), 130, 43, 135, 16)
patch(paper, (142, 30, 26), 70, 47, 150, 10)
d = ImageDraw.Draw(paper)
d.rectangle([10, 10, 245, 885], outline=(196, 150, 76), width=4)
f = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 170)
for i, c in enumerate('出入平安'):
    d.text((128, 128 + i * 213), c, fill=(34, 20, 14), font=f, anchor='mm')
for i in range(26):
    y = r.randrange(896)
    d.line([0, y, 256, y + r.randint(-30, 30)], fill=(196, 92, 66), width=1)
d.polygon([(256, 0), (206, 0), (256, 46)], fill=(120, 96, 70))
paper = grain(paper, .12, 53, 6)
paper.save(MAPS + 'acu-paper.png')

# Mouldings and rails: a plain stretch of the same face, so they read as the same wood.
for name, box in (('acu-door', (.14, .44, .86, .52)),):
    im = Image.open(MAPS + name + '.png').convert('RGB')
    w, h = im.size
    im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))).rotate(90, expand=True).resize((64, 512)).save(MAPS + name + '-trim.png')

# The landing face of the home door: two couplet strips and a lintel banner, black ink on red, in one picture
# (left strip, right strip, then the banner turned on its side), a tin number plate and a doorway shrine.
def red_paper(size, seed):
    im = Image.new('RGB', size, (168, 42, 32))
    patch(im, (186, 68, 48), 80, seed, 136, 10)
    patch(im, (140, 32, 28), 40, seed + 4, 152, 6)
    return grain(im, .14, seed + 9, 6)


def words(im, text, at, step, font, color):
    d = ImageDraw.Draw(im)
    for i, c in enumerate(text):
        d.text((at[0] + step[0] * i, at[1] + step[1] * i), c, fill=color, font=font, anchor='mm')


ink, gilt = (30, 18, 12), (214, 168, 74)
small = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 92)
couplets = red_paper((384, 1024), 83)
for x, text in ((64, '出入平安福'), (192, '身體健康壽')):
    words(couplets, text, (x, 112), (0, 200), small, ink)
banner = red_paper((1024, 128), 87)
words(banner, '闔府安康', (182, 64), (220, 0), small, ink)
couplets.paste(banner.rotate(90, expand=True), (256, 0))
couplets.save(MAPS + 'acu-couplets.png')

plate = Image.new('RGB', (256, 128), (190, 186, 170))
patch(plate, (120, 92, 62), 50, 89, 150, 3)
d = ImageDraw.Draw(plate)
d.rectangle([8, 8, 247, 119], outline=(38, 52, 96), width=6)
words(plate, '二樓B', (64, 64), (64, 0), ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 60), (30, 44, 90))
plate.save(MAPS + 'acu-plate.png')

shrine = Image.new('RGB', (256, 384), (156, 36, 28))
patch(shrine, (120, 30, 22), 60, 91, 142, 8)
d = ImageDraw.Draw(shrine)
d.rectangle([10, 10, 245, 373], outline=gilt, width=8)
words(shrine, '門口土地財神', (128, 46), (0, 58), ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 50), gilt)
shrine = grain(shrine, .16, 93, 8)
shrine.save(MAPS + 'acu-shrine.png')

# glass: thin and greenish in the middle, grime thick toward the corners, with runs
size = (256, 320)
grime = Image.new('L', size, 255)
ImageDraw.Draw(grime).ellipse([-10, -20, 266, 300], fill=0)
grime = grime.filter(ImageFilter.GaussianBlur(40))
dirt = ImageChops.add(grime, fractal(size, 40, 67).point(lambda v: max(0, v - 120)))
runs = noise((64, 6), 2, 71).resize(size, Image.BICUBIC).point(lambda v: max(0, v - 170))
dirt = ImageChops.add(dirt, runs)
glass = Image.composite(Image.new('RGB', size, (78, 70, 50)), Image.new('RGB', size, (22, 34, 34)), dirt)
glass.putalpha(dirt.point(lambda v: min(225, 165 + int(v * .25))))
glass.save(MAPS + 'acu-glass.png')
