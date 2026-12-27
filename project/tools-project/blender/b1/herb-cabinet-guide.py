# Draws the drawer-front layout of the clinic's herb cabinet for P-H3-Image, and lays the exact gilt lettering back
# over the painting, so the characters stay as written.
#   python tools-project/blender/b1/herb-cabinet-guide.py guide.png
#   python tools-project/blender/b1/herb-cabinet-guide.py front.png --over painted.png
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

SIZE = (832, 1024)
HERBS = '當歸 黃芪 甘草 白朮 川芎 茯苓 熟地 白芍 黨參 杜仲 桂枝 陳皮 半夏 柴胡 牛膝 紅花 丹參 防風 薄荷 枸杞'.split()


def px(x, y):
    """Cabinet metres, x from the middle and y from the floor, to picture pixels."""
    return ((x + .42) / .84 * SIZE[0], (1.18 - y) / 1.03 * SIZE[1])


def drawers():
    for i in range(4):
        for j in range(4):
            yield -.297 + i * .198, .46 + j * .198, .184, .184, HERBS[(i * 5 + j) % 20], HERBS[(i * 3 + j * 7 + 9) % 20]
    for n, x in enumerate((-.198, .198)):
        yield x, .275, .382, .145, HERBS[14 + n], HERBS[16 + n]


def lettering(size, inset, lines):
    """One character in each corner, read right to left, leaving the lacquer round the pull open."""
    face = ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', size)
    mask = Image.new('L', SIZE, 0)
    ink = ImageDraw.Draw(mask)
    for x, y, w, h, first, second in drawers():
        l, t = px(x - w / 2, y + h / 2)
        r, b = px(x + w / 2, y - h / 2)
        if lines:
            ink.rectangle((l + 11, t + 11, r - 11, b - 11), outline=150, width=2)
        for words, at in ((first, r - inset), (second, l + inset)):
            for ch, down in zip(words, (t + inset, b - inset)):
                ink.text((at, down), ch, font=face, fill=255, anchor='mm', stroke_width=0)
    return mask


gilt = lettering(30, 35, True)
painted = lettering(23, 31, False)

if '--plain' in sys.argv:
    # Procedural lacquer for the unpainted comparison: mottled black brown, rubbed to red brown near edges and where
    # hands pull, with chips, scratches and settled dust. No characters; those are geometry there.
    import numpy as np
    rng = np.random.default_rng(5)

    def noise(w, h, cell):
        small = rng.random((h // cell + 2, w // cell + 2)) * 255
        return np.asarray(Image.fromarray(small.astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255

    def lacquer(size, rubbed):
        w, h = size
        base = np.array((27, 19, 16), np.float32) + (noise(w, h, 48) - .5)[..., None] * (14, 9, 7) + (noise(w, h, 3) - .5)[..., None] * 8
        rub = np.clip((rubbed * (.45 + noise(w, h, 22)) - .3) * 1.6, 0, 1)[..., None]
        base = base * (1 - rub) + np.array((92, 44, 28), np.float32) * rub
        chips = (noise(w, h, 4) > .88) & (rubbed > .6)
        base[chips] = (112, 68, 42)
        dust = np.clip((noise(w, h, 30) - .6) * 2, 0, 1)[..., None]
        base += dust * (20, 17, 13)
        out = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
        scratch = ImageDraw.Draw(out)
        for _ in range(260):
            x, y = rng.integers(0, w), rng.integers(0, h)
            scratch.line((x, y, x + rng.integers(-22, 23), y + rng.integers(-6, 7)), fill=(62, 48, 40), width=1)
        return out

    rubbed = np.zeros((SIZE[1], SIZE[0]), np.float32)
    yy, xx = np.mgrid[0:SIZE[1], 0:SIZE[0]]
    for x, y, w, h, *_ in drawers():
        l, t = px(x - w / 2, y + h / 2)
        r, b = px(x + w / 2, y - h / 2)
        inside = (xx >= l) & (xx <= r) & (yy >= t) & (yy <= b)
        edge = np.minimum(np.minimum(xx - l, r - xx), np.minimum(yy - t, b - yy))
        cx, cy = px(x, y)
        pull = np.exp(-(((xx - cx) / 34) ** 2 + ((yy - cy - 8) / 26) ** 2))
        rubbed[inside] = np.maximum(np.exp(-np.maximum(edge, 0) / 7), pull * .55)[inside]
    at = sys.argv.index('--plain')
    lacquer(SIZE, rubbed).save(sys.argv[at + 1])
    grain = noise(512, 512, 90)
    lacquer((512, 512), np.clip((grain - .55) * 1.5, 0, 1)).save(sys.argv[at + 2])
elif '--over' in sys.argv:
    base = Image.open(sys.argv[sys.argv.index('--over') + 1]).convert('RGB').resize(SIZE, Image.LANCZOS)
    # The painting blurs small characters into other shapes, so paint them out with the lacquer around them first.
    under = ImageChops.lighter(painted, gilt).point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(9))
    base.paste(base.filter(ImageFilter.MedianFilter(25)), (0, 0), under.filter(ImageFilter.GaussianBlur(2)))
    # The gold wears thin in patches.
    wear = Image.effect_noise((104, 128), 70).resize(SIZE, Image.BICUBIC).point(lambda v: max(150, min(255, int((v - 40) * 2.6))))
    gold = Image.merge('RGB', [Image.effect_noise(SIZE, 14).point(lambda v, c=c: max(0, min(255, v - 128 + c))) for c in (206, 168, 90)])
    base.paste(gold, (0, 0), ImageChops.multiply(gilt, wear))
    rub = Image.new('L', SIZE, 0)
    line = ImageDraw.Draw(rub)
    for x, y, w, h, *_ in drawers():
        l, t = px(x - w / 2, y + h / 2)
        r, b = px(x + w / 2, y - h / 2)
        line.rectangle((l + 2, t + 2, r - 2, b - 2), outline=200, width=2)
    broken = Image.effect_noise((208, 256), 90).resize(SIZE, Image.BICUBIC).point(lambda v: max(0, min(230, int((v - 80) * 3))))
    base.paste((138, 80, 40), (0, 0), ImageChops.multiply(rub, broken))
    base.save(sys.argv[1])
else:
    out = Image.new('RGB', SIZE, (30, 22, 18))
    draw = ImageDraw.Draw(out)
    for x, y, w, h, *_ in drawers():
        l, t = px(x - w / 2, y + h / 2)
        r, b = px(x + w / 2, y - h / 2)
        draw.rectangle((l - 5, t - 5, r + 5, b + 5), fill=(8, 6, 5))
        draw.rectangle((l, t, r, b), fill=(34, 24, 19), outline=(92, 52, 30), width=3)
    out.paste((186, 146, 76), (0, 0), gilt)
    out.save(sys.argv[1])
