# Pictures for the things on the acupuncturist's walls and shelves: cloth, a nylon tote, a biscuit tin, leather.
#   python tools-project/blender/b1/acu-room-maps.py
import os, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
rng = random.Random(1989)


def grain(im, amount, seed):
    random.seed(seed)
    noise = Image.effect_noise(im.size, amount).convert('RGB')
    return ImageChops.add(im, noise, 1, -128)


def blot(im, count, colour, strength, size):
    mask = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(mask)
    for _ in range(count):
        x, y, r = rng.uniform(0, im.width), rng.uniform(0, im.height), rng.uniform(size / 3, size)
        d.ellipse((x - r, y - r, x + r, y + r), fill=int(255 * strength * rng.uniform(.3, 1)))
    return Image.composite(Image.new('RGB', im.size, colour), im, mask.filter(ImageFilter.GaussianBlur(size / 3)))


def save(im, name):
    im.convert('RGB').save(os.path.join(HERE, 'acu-' + name + '.jpg'), quality=88)


# The red, white and blue woven nylon every household carried.
tote = Image.new('RGB', (256, 256), (206, 204, 192))
d = ImageDraw.Draw(tote)
for x in range(0, 256, 64):
    d.rectangle((x, 0, x + 17, 255), fill=(48, 78, 140))
    d.rectangle((x + 30, 0, x + 41, 255), fill=(170, 52, 46))
over = Image.new('RGB', (256, 256), (206, 204, 192))
d = ImageDraw.Draw(over)
for y in range(0, 256, 64):
    d.rectangle((0, y, 255, y + 15), fill=(58, 86, 142))
    d.rectangle((0, y + 30, 255, y + 39), fill=(172, 62, 52))
tote = Image.blend(tote, over, .42)
d = ImageDraw.Draw(tote)
for y in range(0, 256, 4):
    for x in range((y // 4 % 2) * 4, 256, 8):
        base = tote.getpixel((x, y))
        d.rectangle((x, y, x + 3, y + 2), fill=tuple(min(255, int(c * 1.14)) for c in base))
        d.line((x, y + 3, x + 3, y + 3), fill=tuple(int(c * .66) for c in base))
save(blot(grain(tote, 8, 1), 22, (92, 78, 54), .4, 40), 'tote')

# Scuffed case leather: pebbled, rubbed pale along the handling, scratched.
leather = Image.new('RGB', (256, 256), (116, 74, 44))
d = ImageDraw.Draw(leather)
for _ in range(2600):
    x, y, r = rng.uniform(0, 256), rng.uniform(0, 256), rng.uniform(1, 3)
    d.arc((x - r, y - r, x + r, y + r), 20, 200, fill=rng.choice(((84, 52, 30), (148, 102, 64))), width=1)
leather = blot(blot(leather, 30, (168, 126, 84), .55, 30), 26, (46, 28, 18), .6, 40)
d = ImageDraw.Draw(leather)
for _ in range(46):
    x, y = rng.uniform(0, 256), rng.uniform(0, 256)
    d.line((x, y, x + rng.uniform(-22, 22), y + rng.uniform(-7, 7)), fill=(186, 150, 108))
save(grain(leather, 10, 2), 'leather')

# A biscuit tin's printed front: cream panel, red border, blossoms and lettering, rusting at the seams.
font = ImageFont.truetype('C:/Windows/Fonts/kaiu.ttf' if os.path.exists('C:/Windows/Fonts/kaiu.ttf') else 'C:/Windows/Fonts/msjh.ttc', 62)
tin = Image.new('RGB', (384, 192), (158, 44, 34))
d = ImageDraw.Draw(tin)
d.rectangle((14, 14, 369, 177), fill=(214, 196, 146), outline=(188, 152, 70), width=6)
for cx, cy in ((52, 52), (332, 140), (330, 48), (58, 142)):
    for k in range(5):
        import math
        a = k * math.tau / 5
        d.ellipse((cx + math.cos(a) * 14 - 11, cy + math.sin(a) * 14 - 11, cx + math.cos(a) * 14 + 11, cy + math.sin(a) * 14 + 11), fill=(188, 74, 70))
    d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=(218, 170, 62))
d.text((192, 82), '嘉頓餅乾', font=font, fill=(150, 32, 26), anchor='mm')
d.text((192, 140), 'ASSORTED BISCUITS', font=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf', 22), fill=(46, 66, 108), anchor='mm')
save(blot(blot(grain(tin, 8, 3), 34, (126, 70, 34), .7, 13), 12, (90, 70, 40), .35, 40), 'tin')

# Dried leaves: midrib down the middle (u=.5), side veins, browned edges and blisters.
for name, base, vein in (('leaf', (112, 108, 56), (166, 156, 98)), ('leaf-dry', (138, 100, 48), (188, 152, 90))):
    leaf = Image.new('RGB', (128, 256), base)
    leaf = blot(blot(leaf, 24, (92, 66, 30), .7, 22), 16, tuple(min(255, c + 44) for c in base), .6, 18)
    d = ImageDraw.Draw(leaf)
    d.line((64, 0, 64, 256), fill=vein, width=4)
    for y in range(24, 244, 30):
        for s in (-1, 1):
            d.line((64, y + 16, 64 + s * 30, y - 2, 64 + s * 62, y - 22), fill=vein, width=2)
    for x in (0, 118):
        d.rectangle((x, 0, x + 9, 255), fill=(86, 58, 28))
    save(grain(leaf.filter(ImageFilter.GaussianBlur(.6)), 14, 5), name)

# Household cloth at a small size, so each prop file stays light.
for name in ('floral', 'floralblue', 'check', 'stripe', 'denim', 'white', 'rose', 'sage', 'khaki', 'dots', 'ochre'):
    Image.open(os.path.join(HERE, 'sw-%s.png' % name)).convert('RGB').resize((256, 256), Image.LANCZOS).save(os.path.join(HERE, 'acu-cloth-%s.jpg' % name), quality=86)

# Papers on the walls: a tear-off calendar, a red New Year charm and a faded family photograph.
F = 'C:/Windows/Fonts/msjh.ttc'
cal = Image.new('RGB', (256, 344), (222, 212, 186))
d = ImageDraw.Draw(cal)
d.rectangle((0, 0, 256, 86), fill=(150, 36, 28))
d.text((128, 44), '一九七九年', font=ImageFont.truetype(F, 36), fill=(236, 206, 130), anchor='mm')
d.text((128, 118), '十二月', font=ImageFont.truetype(F, 30), fill=(40, 30, 22), anchor='mm')
d.text((128, 208), '23', font=ImageFont.truetype(F, 130), fill=(150, 36, 28), anchor='mm')
small = ImageFont.truetype(F, 18)
for i, c in enumerate('日一二三四五六'):
    d.text((26 + i * 34, 292), c, font=small, fill=(60, 50, 40), anchor='mm')
    d.text((26 + i * 34, 318), str(23 + i), font=small, fill=(60, 50, 40), anchor='mm')
save(grain(cal, 12, 9), 'calendar')
charm = Image.new('RGB', (256, 256), (164, 34, 28))
d = ImageDraw.Draw(charm)
d.polygon([(128, 8), (248, 128), (128, 248), (8, 128)], outline=(226, 178, 84), width=7)
d.text((128, 128), '福', font=ImageFont.truetype(F, 120), fill=(232, 190, 92), anchor='mm')
save(grain(blot(charm, 20, (120, 24, 20), .5, 16), 16, 11), 'charm')
photo = Image.new('RGB', (256, 256), (196, 180, 148))
d = ImageDraw.Draw(photo)
d.rectangle((14, 14, 241, 241), fill=(150, 128, 96))
for x, y, s in ((86, 108, 1.0), (170, 100, 1.08), (128, 150, .74)):
    d.ellipse((x - 46 * s, y + 24 * s, x + 46 * s, y + 150 * s), fill=(58, 46, 34))
    d.ellipse((x - 22 * s, y - 30 * s, x + 22 * s, y + 30 * s), fill=(190, 162, 124))
    d.chord((x - 25 * s, y - 36 * s, x + 25 * s, y + 14 * s), 180, 360, fill=(46, 34, 24))
    for e in (-8, 8):
        d.ellipse((x + (e - 3) * s, y - 4 * s, x + (e + 3) * s, y), fill=(70, 52, 36))
    d.line((x - 6 * s, y + 15 * s, x + 6 * s, y + 15 * s), fill=(110, 80, 58), width=3)
d.rectangle((14, 222, 241, 241), fill=(90, 74, 52))
save(grain(blot(photo.filter(ImageFilter.GaussianBlur(1.2)), 26, (170, 150, 112), .4, 20), 18, 13), 'photo')
