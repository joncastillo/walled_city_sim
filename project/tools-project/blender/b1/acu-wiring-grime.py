# The dirt the acupuncturist's wiring leaves on the walls, four cut-out cells in a row: soot fanned above a hot fuse
# box, rust wept from saddle screws, the grey handling round a switch, a dusty corner web.
#   python tools-project/blender/b1/acu-wiring-grime.py
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops

MAPS = 'tools-project/blender/b1/maps/'
S = 256
r = random.Random(71)


def noise(cell):
    n = Image.new('L', (S // cell + 2, S // cell + 2))
    n.putdata([r.randint(0, 255) for _ in range(n.width * n.height)])
    return n.resize((S, S), Image.BICUBIC)


def cell(colour, alpha):
    im = Image.new('RGBA', (S, S), colour + (0,))
    im.putalpha(alpha)
    return im


def falloff(cx, cy, rx, ry, strength):
    a = Image.new('L', (S, S))
    a.putdata([int(strength * max(0, 1 - math.hypot((i % S - cx) / rx, (i // S - cy) / ry)) ** .8) for i in range(S * S)])
    return ImageChops.multiply(a, noise(22).point(lambda v: min(255, 90 + v)))


soot = falloff(128, 190, 110, 180, 190)
drip = Image.new('L', (S, S))
d = ImageDraw.Draw(drip)
for x, long in ((44, 150), (60, 80), (132, 215), (190, 120), (204, 60), (226, 100)):
    d.ellipse([x - 6, 14, x + 6, 26], fill=230)
    for y in range(22, 22 + long):
        d.point((x + int(3 * math.sin(y / 23 + x)), y), fill=int(200 * (1 - (y - 22) / long) ** .6))
        d.point((x + 1 + int(3 * math.sin(y / 23 + x)), y), fill=int(150 * (1 - (y - 22) / long)))
drip = drip.filter(ImageFilter.GaussianBlur(1.3))
hand = falloff(128, 128, 118, 118, 120)
d = ImageDraw.Draw(hand)
for _ in range(34):
    x, y = r.gauss(128, 44), r.gauss(140, 44)
    d.ellipse([x - 4, y - 7, x + 4, y + 7], fill=r.randint(70, 150))
hand = ImageChops.multiply(hand.filter(ImageFilter.GaussianBlur(2.5)), falloff(128, 128, 126, 126, 255).point(lambda v: min(255, v * 2)))
# the web fills the corner at the picture's top left
web = Image.new('L', (S, S))
d = ImageDraw.Draw(web)
spokes = [(a, r.uniform(150, 250)) for a in (.04, .28, .55, .82, 1.08, 1.34, 1.53)]
for a, long in spokes:
    d.line([2, 2, 2 + math.cos(a) * long, 2 + math.sin(a) * long], fill=130, width=1)
for k in range(1, 12):
    for (a, la), (b, lb) in zip(spokes, spokes[1:]):
        if r.random() < .82:
            p, q = k * 16 + r.uniform(-4, 4), k * 16 + r.uniform(-4, 4)
            mid = ((math.cos(a) * p + math.cos(b) * q) / 2 * .93, (math.sin(a) * p + math.sin(b) * q) / 2 * .93)
            d.line([2 + math.cos(a) * p, 2 + math.sin(a) * p, 2 + mid[0], 2 + mid[1], 2 + math.cos(b) * q, 2 + math.sin(b) * q], fill=95, width=1)

sheet = Image.new('RGBA', (S * 4, S))
for i, im in enumerate((cell((38, 30, 20), soot), cell((112, 60, 26), drip), cell((74, 62, 46), hand), cell((176, 172, 160), web))):
    sheet.paste(im, (i * S, 0))
sheet.save(MAPS + 'acu-wiregrime.png')
