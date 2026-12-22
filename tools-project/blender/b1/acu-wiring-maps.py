# Procedural maps for the acupuncturist's beams and wiring: stained concrete, painted conduit, a wooden block and
# the fuse box door.
#   python tools-project/blender/b1/acu-wiring-maps.py
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

MAPS = 'tools-project/blender/b1/maps/'
r = random.Random(63)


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


beam = Image.new('RGB', (512, 512), (150, 140, 114))
mottle(beam, (116, 98, 68), 120, 2, 140, 20, 190)
mottle(beam, (88, 80, 58), 40, 3, 175, 6, 170)
mottle(beam, (180, 172, 150), 26, 4, 190, 2, 200)
mottle(beam, (60, 52, 38), 5, 5, 215, 1, 150)
shade(beam, .2, 3, 6).save(MAPS + 'acu-beam.png')

tube = Image.new('RGB', (256, 256), (112, 116, 104))
mottle(tube, (84, 80, 62), 46, 11, 150, 8, 180)
mottle(tube, (116, 66, 34), 20, 12, 188, 3, 210)
mottle(tube, (168, 168, 156), 12, 13, 205, 1, 170)
shade(tube, .2, 4, 14).save(MAPS + 'acu-conduit.png')

wood = Image.new('RGB', (256, 256), (92, 58, 32))
d = ImageDraw.Draw(wood)
for i in range(70):
    x = r.randrange(256)
    d.line([x, 0, x + r.randint(-14, 14), 256], fill=r.choice([(68, 42, 22), (112, 74, 42)]), width=r.randint(1, 3))
mottle(wood, (44, 30, 18), 60, 21, 155, 10, 160)
shade(wood, .2, 4, 22).save(MAPS + 'acu-board.png')

fuse = Image.new('RGB', (512, 480), (74, 84, 80))
mottle(fuse, (54, 58, 52), 90, 31, 145, 14, 180)
d = ImageDraw.Draw(fuse)
d.rectangle([18, 18, 493, 461], outline=(40, 44, 40), width=8)
d.rectangle([116, 70, 396, 180], fill=(196, 184, 150), outline=(130, 34, 26), width=7)
d.text((256, 125), '電掣', font=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 80), fill=(130, 34, 26), anchor='mm')
d.rectangle([150, 214, 362, 306], fill=(206, 196, 164))
d.text((256, 260), '危險', font=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 74), fill=(168, 36, 24), anchor='mm')
d.text((256, 340), 'DANGER 220V', font=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 38), fill=(190, 178, 146), anchor='mm')
# rust gathers at the edges and the screws; a few big chips show primer and bare metal
edge = Image.new('L', fuse.size, 255)
ImageDraw.Draw(edge).rectangle([46, 46, 465, 433], fill=0)
rust = ImageChops.multiply(noise(fuse.size, 18, 32).point(lambda v: 255 if v > 120 else 0), edge.filter(ImageFilter.GaussianBlur(14)))
fuse.paste(Image.new('RGB', fuse.size, (116, 66, 32)), (0, 0), rust)
mottle(fuse, (150, 140, 116), 44, 33, 212, 1, 230)
shade(fuse, .2, 4, 34).save(MAPS + 'acu-fuse.png')
