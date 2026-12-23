# Sharper pictures for the acupuncturist's doors, made from acu-maps.py's door face: at twice the size with crisp
# flake edges, brush ridges and crazed varnish, and timber for the mouldings (it was a stretched crop).
#   python tools-project/blender/b1/acu-door-fine.py
import random, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

MAPS = 'tools-project/blender/b1/maps/'
r = random.Random(61)


def noise(size, cell, seed):
    q = random.Random(seed)
    n = Image.new('L', (size[0] // cell[0] + 2, size[1] // cell[1] + 2))
    n.putdata([q.randint(0, 255) for _ in range(n.width * n.height)])
    return n.resize(size, Image.BICUBIC)


def craze(im, count, step):
    """Crazed old varnish: short wandering cracks, dark with a lit lower lip."""
    d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(count):
        x, y = r.random() * im.width, r.random() * im.height
        a = r.choice((0, math.pi / 2)) + r.uniform(-.35, .35)
        pts = [(x, y)]
        for _ in range(r.randint(3, 9)):
            a += r.uniform(-.6, .6)
            x, y = x + math.cos(a) * step, y + math.sin(a) * step
            pts.append((x, y))
        d.line([(px + 1, py + 1) for px, py in pts], fill=(196, 150, 116, 60), width=1)
        d.line(pts, fill=(18, 8, 4, 150), width=1)


def detail(im, seed):
    # Brush ridges running up the leaf and fine grit, then flecks knocked through to the undercoat.
    for cell, amount, s in (((3, 46), .18, 0), ((2, 2), .1, 1), ((60, 200), .08, 2)):
        tone = noise(im.size, cell, seed + s).point(lambda v: int(128 + (v - 128) * amount * 2))
        im = ImageChops.soft_light(im, Image.merge('RGB', (tone,) * 3))
    craze(im, im.width * im.height // 5200, 9)
    d = ImageDraw.Draw(im)
    for _ in range(im.width * im.height // 9000):
        x, y, s = r.random() * im.width, r.random() * im.height, .8 + r.random() ** 3 * 2.6
        d.polygon([(x + math.cos(k) * s * r.uniform(.4, 1.3), y + math.sin(k) * s * r.uniform(.4, 1.3)) for k in range(6)],
                  fill=r.choice(((170, 146, 108), (132, 98, 66), (34, 18, 10))))
    return im


door = Image.open(MAPS + 'acu-door.png').convert('RGB').resize((1024, 2560), Image.LANCZOS)
door = door.filter(ImageFilter.UnsharpMask(3, 130, 2))
detail(door, 5).save(MAPS + 'acu-door-fine.png', optimize=True)

# The mouldings and panel fields take this half metre square as it comes, at any offset, so nothing in it sits in
# rows: fine grain running up, crazing and small flecks.
trim = Image.new('RGB', (1024, 1024), (78, 40, 28))
for cell, amount, seed in (((5, 90), .16, 17), ((40, 300), .14, 18)):
    tone = noise(trim.size, cell, seed).point(lambda v: int(128 + (v - 128) * amount * 2))
    trim = ImageChops.soft_light(trim, Image.merge('RGB', (tone,) * 3))
detail(trim, 23).save(MAPS + 'acu-door-trim-fine.png', optimize=True)
