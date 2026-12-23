# Code-drawn maps for the 2/F brothel parts (maps/br-*_flat.png). brothel-paint.py repaints them with H3-Image.
#   python tools-project/blender/b1/brothel-maps.py
import os, random, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
S = 1024


def wrap(d, fn, x, y, r):
    for dx in (-S, 0, S):
        for dy in (-S, 0, S):
            if -r < x + dx < S + r and -r < y + dy < S + r:
                fn(d, x + dx, y + dy)


def wear(im, seed, amount=1.0, stain=(48, 22, 14)):
    r = random.Random(seed)
    over = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    for i in range(int(90 * amount)):
        x, y, s = r.random() * S, r.random() * S, 14 + r.random() ** 2 * 120
        a = int(12 + r.random() * 34)
        wrap(d, lambda d, x, y: d.ellipse((x - s, y - s * .7, x + s, y + s * .7), fill=(*stain, a)), x, y, s)
    im = Image.alpha_composite(im.convert('RGBA'), over.filter(ImageFilter.GaussianBlur(18))).convert('RGB')
    random.seed(seed)
    grain = Image.effect_noise(im.size, 24).point(lambda v: 255 if v > 128 else 0)
    specks = Image.composite(Image.new('RGB', im.size, (255, 240, 225)), Image.new('RGB', im.size, (20, 8, 6)), grain)
    return Image.blend(im, specks, .05)


def flower(d, x, y, s, petal, heart):
    for i in range(5):
        px, py = x + math.cos(i * 1.256) * s, y + math.sin(i * 1.256) * s
        d.ellipse((px - s * .72, py - s * .72, px + s * .72, py + s * .72), fill=petal)
    d.ellipse((x - s * .6, y - s * .6, x + s * .6, y + s * .6), fill=heart)


def cloth(seed, ground, petal, heart, size, leaf=None):
    r = random.Random(seed)
    im = Image.new('RGB', (S, S), ground)
    d = ImageDraw.Draw(im)
    for i in range(8):
        for j in range(8):
            x, y = i * 128 + (j % 2) * 64 + r.random() * 16, j * 128 + r.random() * 16 + 40
            if leaf:
                wrap(d, lambda d, x, y: d.ellipse((x + size * .9, y + size * .5, x + size * 2.6, y + size * 1.2), fill=leaf), x, y, size * 3)
            wrap(d, lambda d, x, y: flower(d, x, y, size, petal, heart), x, y, size * 2)
    return wear(im, seed, .25)


def timber(seed, base):
    r = random.Random(seed)
    im = Image.new('RGB', (S, S), base)
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(360):
        y, w = r.random() * S, r.randint(1, 4)
        col = (30, 12, 6, 46) if r.random() < .6 else (230, 170, 120, 22)
        phase, amp = r.random() * 6, r.random() * 9
        for dy in (-S, 0, S):
            d.line([(x, y + dy + math.sin(x / S * math.tau + phase) * amp) for x in range(0, S + 1, 32)], fill=col, width=w)
    for i in range(150):
        x, y = r.random() * S, r.random() * S
        d.line((x, y, x + r.random() * 60 - 30, y + r.random() * 14 - 7), fill=(240, 200, 170, int(20 + r.random() * 50)), width=2)
    return wear(im, seed, .9)


def pinkiron():
    r = random.Random(5)
    im = Image.new('RGB', (S, S), '#c79a98')
    d = ImageDraw.Draw(im)
    for i in range(260):
        x, y, s = r.random() * S, r.random() * S, 2 + r.random() ** 3 * 22
        pts = [(x + math.cos(k * .9) * s * (.4 + r.random()), y + math.sin(k * .9) * s * (.4 + r.random())) for k in range(7)]
        d.polygon(pts, fill='#d6beaa')
        d.polygon([((px - x) * .65 + x, (py - y) * .65 + y) for px, py in pts], fill=r.choice(['#68341e', '#46281e', '#8c4e2c']))
    return wear(im, 5, 1.2)


def wornpink():
    """The bed frames' enamel, a tube's girth to a quarter of the width: yellowed paint, rust breaking out in clusters
    that bleed and run, and patches gone to bare iron. Clean stretches lie between, so it never reads as a sprinkle."""
    r = random.Random(41)
    im = Image.new('RGB', (S, S), '#b98d86')

    def soft(colour, alpha, x, y, rx, ry, d):
        wrap(d, lambda d, x, y: d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=(*colour, alpha)), x, y, max(rx, ry))

    def layer(draw, blur=0):
        over = Image.new('RGBA', im.size, (0, 0, 0, 0))
        draw(ImageDraw.Draw(over))
        if blur:
            over = over.filter(ImageFilter.GaussianBlur(blur))
        return Image.alpha_composite(im.convert('RGBA'), over).convert('RGB')

    def blot(d, x, y, s, colour):
        pts = [(math.cos(k / 14 * math.tau) * s * (.45 + r.random()), math.sin(k / 14 * math.tau) * s * (.45 + r.random())) for k in range(14)]
        wrap(d, lambda d, x, y: d.polygon([(x + a, y + b) for a, b in pts], fill=colour), x, y, s * 2)

    def tone(d):
        for i in range(70):
            soft(r.choice([(214, 190, 150), (128, 84, 60), (160, 108, 92), (222, 196, 186)]), r.randint(50, 120),
                 r.random() * S, r.random() * S, 30 + r.random() * 110, 30 + r.random() * 150, d)
    im = layer(tone, 30)
    seats = [(r.random() * S, i * S / 13 + r.random() * 60, 12 + r.random() ** 2 * 62) for i in range(13)]
    im = layer(lambda d: [soft((150, 78, 30), 150, x, y + s * .5, s * 1.7, s * 2.2, d) for x, y, s in seats], 16)

    def runs(d):
        for x, y, s in seats:
            for i in range(int(3 + s / 8)):
                px, long, wide = x + (r.random() - .5) * s * 1.6, 40 + r.random() * s * 6, 1.5 + r.random() * 5
                for k in range(10):
                    soft((128, 62, 22), int(150 * (1 - k / 10)), px, y + long * k / 10, wide * (1 - k / 14), long / 14, d)
    im = layer(runs, 2)

    def rust(d):
        for x, y, s in seats:
            # The paint lifts in a pale lip before it breaks.
            lip = r.randint(0, 9999)
            r.seed(lip); blot(d, x, y - 3, s * .86, (224, 200, 180, 255))
            r.seed(lip); blot(d, x, y, s * .76, (116, 56, 26, 255))
            blot(d, x, y + s * .1, s * .42, (58, 30, 20, 255))
            for i in range(int(s * 1.6)):
                a, far = r.random() * math.tau, s * (.6 + r.random() ** 2 * 1.5)
                blot(d, x + math.cos(a) * far, y + math.sin(a) * far, 1 + r.random() ** 3 * 8, r.choice([(122, 60, 26, 255), (166, 92, 38, 235), (62, 34, 24, 255)]))
            for i in range(int(s * 3)):
                soft((r.randint(100, 180), r.randint(52, 100), 24), 255, x + r.gauss(0, s * .35), y + r.gauss(0, s * .35), 2, 2, d)
    im = layer(rust, .6)
    return wear(im, 41, .9, (70, 40, 24))


def ticking():
    im = Image.new('RGB', (S, S), '#b3a48f')
    d = ImageDraw.Draw(im)
    for x in range(0, S, 64):
        d.rectangle((x, 0, x + 12, S), fill='#7d6a5a')
        d.rectangle((x + 20, 0, x + 23, S), fill='#8d7a68')
    return wear(im, 3, 1.4, (110, 70, 20))


def paper():
    # 1.15 m: faded stripes with loose sprays of blossom, tide marks, and joins that have opened
    r = random.Random(23)
    im = Image.new('RGB', (S, S), '#c4727f')
    d = ImageDraw.Draw(im, 'RGBA')
    for x in range(0, S, 128):
        d.rectangle((x, 0, x + 30, S), fill=(130, 40, 60, 46))
        d.line((x + 44, 0, x + 44, S), fill=(240, 205, 198, 52), width=4)
    for i in range(4):
        for j in range(4):
            cx, cy = i * 256 + 86 + r.random() * 30, j * 256 + (i % 2) * 128 + 60 + r.random() * 30

            def spray(d, x, y):
                d.line([(x - 40, y + 55), (x - 6, y + 14), (x + 30, y - 34)], fill=(120, 80, 60, 110), width=5)
                for dx, dy in ((-30, 34), (14, -8), (-2, 40), (34, -20)):
                    d.ellipse((x + dx - 17, y + dy - 7, x + dx + 17, y + dy + 7), fill=(122, 112, 80, 105))
                for dx, dy, s in ((0, 0, 19), (28, -36, 13), (-34, 26, 10)):
                    flower(d, x + dx, y + dy, s, (238, 196, 188, 175), (160, 62, 62, 190))
            wrap(d, spray, cx, cy, 80)
    stain = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    s = ImageDraw.Draw(stain)
    for i in range(7):  # water that ran down and dried
        x, top, long, wide = r.random() * S, r.random() * S, 120 + r.random() * 380, 14 + r.random() * 46
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                s.ellipse((x + dx - wide, top + dy, x + dx + wide, top + dy + long), fill=(120, 70, 34, 26), outline=(92, 48, 24, 70), width=5)
    im = Image.alpha_composite(im.convert('RGBA'), stain.filter(ImageFilter.GaussianBlur(3))).convert('RGB')
    d = ImageDraw.Draw(im, 'RGBA')
    for x in (3, 512):
        pts = [(x + r.random() * 5 - 2, y) for y in range(0, S + 1, 40)]
        d.line(pts, fill=(70, 24, 24, 120), width=4)
        d.line([(px + 4, y) for px, y in pts], fill=(236, 200, 186, 90), width=2)
    for i in range(900):
        x, y, q = r.random() * S, r.random() * S, 1 + r.random() * 2.4
        d.ellipse((x - q, y - q, x + q, y + q), fill=(92, 52, 30, int(30 + r.random() * 90)))
    return wear(im, 23, 1.4)


def boards():
    r = random.Random(7)
    im = Image.new('RGB', (S, S), '#66392c')
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(8):
        x = i * 128
        d.rectangle((x, 0, x + 128, S), fill=r.choice(['#6b3f31', '#603729', '#714536', '#593226']))
        for j in range(26):
            px, ph = x + 8 + r.random() * 112, r.random() * 6
            d.line([(px + math.sin(y / S * math.tau + ph) * 5, y) for y in range(0, S + 1, 32)], fill=(30, 10, 6, 70), width=r.randint(1, 3))
        d.rectangle((x, 0, x + 4, S), fill='#2a130e')
        y = r.random() * S
        d.rectangle((x, y, x + 128, y + 5), fill='#2a130e')
        for nx in (x + 24, x + 100):
            d.ellipse((nx - 4, y + 14, nx + 4, y + 22), fill=(45, 30, 24, 255))
    scuff = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(scuff)
    for i in range(420):  # the varnish trodden off along the way from the door to the bed
        x, y = r.gauss(S * .5, S * .14) % S, r.random() * S
        d.line((x, y, x + r.random() * 50 - 25, y + r.random() * 16 - 8), fill=(190, 150, 120, int(20 + r.random() * 60)), width=r.randint(1, 5))
    im = Image.alpha_composite(im.convert('RGBA'), scuff.filter(ImageFilter.GaussianBlur(1))).convert('RGB')
    return wear(im, 7, 2.4, (30, 16, 8))


def mat():
    im = Image.new('RGB', (S, S), '#9c4a52')
    d = ImageDraw.Draw(im, 'RGBA')
    for y in range(0, S, 20):
        for x in range((y // 20 % 2) * 20, S, 40):
            d.rectangle((x, y, x + 19, y + 19), fill=(40, 10, 14, 80))
    d.rectangle((60, 60, S - 60, S - 60), outline='#d9a38c', width=34)
    d.rectangle((130, 130, S - 130, S - 130), outline='#e4c2a0', width=8)
    return wear(im, 53, 1.2)


def font(size):
    for f in ('C:/Windows/Fonts/mingliu.ttc', 'C:/Windows/Fonts/msjhbd.ttc', 'C:/Windows/Fonts/simsun.ttc'):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default(size)


def calendar():
    # .26 x .38 m, drawn square and stretched to the sheet by its UVs
    r = random.Random(59)
    im = Image.new('RGB', (704, S), '#e4d6c0')
    d = ImageDraw.Draw(im)
    d.rectangle((40, 40, 664, 200), fill='#a8202c')
    d.text((352, 120), ''.join(map(chr, (0x606d, 0x559c, 0x767c, 0x8ca1))), font=font(140), fill='#e8c566', anchor='mm')
    d.rectangle((60, 230, 644, 700), fill='#d9c2a4', outline='#8a3038', width=6)
    for i in range(30):
        flower(d, 120 + r.random() * 460, 300 + r.random() * 340, 14 + r.random() * 24, r.choice(['#c4475c', '#d98a92', '#b8283c']), '#e8c566')
    for j in range(4):
        for i in range(7):
            d.text((90 + i * 87, 760 + j * 62), str(j * 7 + i + 1), font=font(46), fill='#a8202c' if i == 0 else '#4a3428', anchor='mm')
    return wear(im.resize((S, S)), 59, .5)


def silk():
    # around the lantern in x, top to bottom in y
    im = Image.new('RGB', (S, S), '#d81c14')
    d = ImageDraw.Draw(im, 'RGBA')
    for y in range(S):
        k = math.sin(math.pi * y / S)
        d.line((0, y, S, y), fill=(int(150 + 92 * k), int(10 + 34 * k), int(14 + 16 * k), 255))
    for x in range(0, S, 64):
        d.rectangle((x, 0, x + 7, S), fill=(110, 6, 14, 200))
    for y in range(60, S, 96):
        d.line((0, y, S, y), fill=(110, 8, 14, 110), width=4)
    r = random.Random(5)
    for y in range(0, S, 5):  # the weave
        d.line((0, y, S, y), fill=(255, 190, 150, 24 if y % 10 else 6), width=1)
    for x in range(0, S, 5):
        d.line((x, 0, x, S), fill=(90, 0, 0, 30), width=2)
    for i in range(160):  # wrinkles between the ribs
        x, y, w = r.random() * S, r.random() * S, 14 + r.random() * 44
        d.line((x, y, x + w, y + r.random() * 16 - 8), fill=(255, 160, 130, 46) if i % 2 else (80, 0, 6, 70), width=r.randint(2, 5))
    return wear(im, 5, 1.0, (120, 60, 20))


def glass():
    # an old mirror: a soft reflection of the rose lit room, foxed at the edges
    im = Image.new('RGB', (S, S))
    d = ImageDraw.Draw(im, 'RGBA')
    for y in range(S):
        t = y / S
        d.line((0, y, S, y), fill=(int(128 - 62 * t), int(104 - 56 * t), int(112 - 54 * t), 255))
    d.polygon([(170, S), (600, 0), (700, 0), (270, S)], fill=(255, 244, 244, 34))
    d.polygon([(330, S), (720, 90), (750, 90), (370, S)], fill=(255, 244, 244, 24))
    r = random.Random(41)
    for i in range(1100):
        x, y = r.choice([r.random() * 110, S - r.random() * 110, r.random() * S]), r.random() * S
        s = 1 + r.random() * 6
        d.ellipse((x - s, y - s, x + s, y + s), fill=(60, 40, 30, 120))
    return wear(im.filter(ImageFilter.GaussianBlur(3)), 41, .4)


def ply():
    # painted board, .6 x 2.4 m: a sheet joint, nail lines, hand grime and paste left from old bills
    r = random.Random(17)
    im = Image.new('RGB', (S, S), '#8f9180')
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(160):
        x, ph = r.random() * S, r.random() * 6
        d.line([(x + math.sin(y / S * math.tau * 2 + ph) * 8, y) for y in range(0, S + 1, 32)], fill=(70, 66, 50, 22), width=r.randint(1, 4))
    d.line((2, 0, 2, S), fill=(40, 34, 24, 190), width=5)
    for x in (22, 510, S - 22):
        for y in range(30, S, 110):
            d.ellipse((x - 5, y - 2, x + 5, y + 3), fill=(52, 38, 28, 220))
            d.line((x, y + 3, x + r.random() * 4 - 2, y + 22), fill=(120, 70, 30, 80), width=3)
    for i in range(10):
        x, y, w, h = r.random() * S, 200 + r.random() * 500, 50 + r.random() * 160, 20 + r.random() * 70
        d.polygon([(x, y), (x + w, y + r.random() * 14), (x + w - r.random() * 30, y + h), (x + 8, y + h * .8)],
                  fill=r.choice([(196, 180, 148, 150), (158, 90, 80, 120), (110, 104, 88, 160)]))
    for i in range(220):
        x, y = r.gauss(S * .5, S * .2) % S, r.gauss(S * .56, S * .08)
        d.ellipse((x - 14, y - 6, x + 14, y + 6), fill=(54, 40, 24, 14))
    return wear(im, 17, 2.2)


def pane():
    # rippled rose glass, one quarter cracked
    r = random.Random(67)
    im = Image.new('RGB', (S, S), '#d8707c')
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(2600):
        x, y, q = r.random() * S, r.random() * S, 3 + r.random() * 9
        d.ellipse((x - q, y - q, x + q, y + q), fill=(255, 205, 205, 34) if i % 2 else (120, 30, 50, 30))
    for pts in ([(600, 560), (700, 660), (690, 780), (800, 900)], [(700, 660), (860, 640), (960, 560)]):
        d.line(pts, fill=(255, 236, 236, 180), width=3)
    return wear(im, 67, 1.8)


def bill():
    # a torn handbill: red heading, columns of print
    r = random.Random(31)
    im = Image.new('RGB', (S, S), '#cdbb93')
    d = ImageDraw.Draw(im)
    d.rectangle((60, 60, S - 60, 250), fill='#8f2a28')
    d.text((S / 2, 155), ''.join(map(chr, (0x62db, 0x79df, 0x623f, 0x9593))), font=font(150), fill='#e8d6a8', anchor='mm')
    for x in range(S - 150, 80, -150):
        for y in range(330, S - 120, 100):
            d.text((x, y), chr(r.choice((0x623f, 0x79df, 0x5408, 0x7406, 0x8acb, 0x5167, 0x6d3d, 0x4e00, 0x6708, 0x5927, 0x5c0f))), font=font(84), fill='#2c2420', anchor='mm')
    d.polygon([(0, S), (0, 780), (220, S)], fill='#8a8478')
    d.polygon([(S, 0), (S - 260, 0), (S, 190)], fill='#8a8478')
    return wear(im, 31, 1.6)


def plain(seed, base, amount=1.0):
    return wear(Image.new('RGB', (S, S), base), seed, amount)


def main():
    os.makedirs(OUT, exist_ok=True)
    made = dict(rosewood=timber(91, '#6d2c28'), shadow=timber(92, '#401714'), iron=pinkiron(), iron_worn=wornpink(), ticking=ticking(),
                sheeta=cloth(11, '#d9a0a4', '#a8485a', '#e9c9b0', 18), sheetb=cloth(13, '#cfa6a8', '#8a4a6a', '#f0d9d0', 22),
                quilta=cloth(17, '#8f1f33', '#d9786a', '#e6b34a', 27, '#3f6a55'), quiltb=cloth(19, '#a83a2c', '#e0a0a0', '#3f6a55', 25, '#35543f'),
                pillow=cloth(29, '#e8d3c4', '#b5485a', '#e6b34a', 13, '#7a8c62'), towel=cloth(47, '#d6c6b8', '#a8485a', '#d6c6b8', 14),
                robe=cloth(73, '#7d2a4a', '#d98a92', '#e8c566', 20), curtain=cloth(79, '#6e2c3e', '#a86670', '#a88858', 17, '#5c4a44'),
                paper=paper(), boards=boards(), mat=mat(), calendar=calendar(), silk=silk(), enamel=plain(61, '#d9d3c4', 1.1), glass=glass(), ply=ply(), pane=pane(), bill=bill())
    for name, im in made.items():
        # Small size: these ship inside one GLB.
        side = 1024 if name in ('paper', 'boards', 'quilta', 'quiltb', 'sheeta', 'sheetb', 'ply') else 512
        im.resize((side, side), Image.LANCZOS).save(os.path.join(OUT, f'br-{name}_flat.png'), optimize=True)


main()
