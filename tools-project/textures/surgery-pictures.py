# Flat guides for the printed things in the 7/F clinic of Mei's building (components/household/surgery-things).
# Each is drawn to the final shape, layout and words so the game shows it now; P-H3-Image repaints it on the owner's PC.
#   python tools-project/textures/surgery-pictures.py
# The medicine names and makers are invented generic ones, not real brands.
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = 'components/household/surgery-things/pictures/'
SERIF = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
font = lambda size, face=SERIF: ImageFont.truetype(face, size, index=3)  # index 3: Traditional Chinese, Hong Kong


def aged(im, seed, amount=1.0):
    r = random.Random(seed)
    w, h = im.size
    stain = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(stain)
    for _ in range(int(w * h / 9000)):
        x, y, s = r.random() * w, r.random() * h, 4 + r.random() ** 2 * 40
        d.ellipse((x - s, y - s * .7, x + s, y + s * .7), fill=int((14 + r.random() * 40) * amount))
    stain = stain.filter(ImageFilter.GaussianBlur(9))
    im = Image.composite(Image.new('RGB', (w, h), (128, 96, 52)), im, stain)
    d = ImageDraw.Draw(im)
    for _ in range(int(w * h / 500 * amount)):
        x, y = r.random() * w, r.random() * h
        d.point((x, y), fill=(92, 66, 38) if r.random() < .7 else (246, 238, 212))
    return im


# name, small line, paper, ink, band
LABELS = [
    ('止咳藥水', '每服一湯匙', '#e8ddbc', '#7a1c14', '#7a1c14'), ('安寧藥片', '每服兩粒', '#dfe3d4', '#1d3a66', '#1d3a66'),
    ('維他命B', '一百粒裝', '#ecdca4', '#5a2a10', '#b4661c'), ('消炎藥膏', '外用', '#e6e1d0', '#1f5238', '#1f5238'),
    ('胃藥散', '飯後服用', '#e4d2b4', '#8a1e1e', '#2c5a46'), ('紗布繃帶', '已消毒', '#e9e6da', '#1d3a66', '#3f6c8c'),
    ('葡萄糖', '注射液 5%', '#e6e4da', '#1f2a2a', '#3f6c8c'), ('蒸餾水', '注射用', '#ded9c6', '#24211d', '#8c2a1c'),
    ('消毒酒精', '切勿內服', '#e8e0c8', '#a81e14', '#a81e14'), ('紅藥水', '外用消毒', '#e9d7c2', '#8a1420', '#8a1420'),
    ('退熱丸', '兒童減半', '#e2ddc0', '#23502e', '#8c2a1c'), ('眼藥水', '每日三次', '#dde4e2', '#1d3a66', '#1f5238'),
    ('藥棉', '淨重一百克', '#e6e6de', '#2c3c6a', '#2c3c6a'), ('喉片', '清涼潤喉', '#ead9ae', '#1f5238', '#8c2a1c'),
    ('肚痛散', '開水送服', '#e3d5b8', '#4a2410', '#6e3a1a'), ('藥膠布', '十碼裝', '#e8e2cc', '#8c2a1c', '#1d3a66'),
]


def labels():
    sheet = Image.new('RGB', (1024, 1024), '#e6dcc0')
    for n, (name, small, paper, ink, band) in enumerate(LABELS):
        cell = Image.new('RGB', (256, 256), paper)
        d = ImageDraw.Draw(cell)
        d.rectangle((8, 8, 247, 247), outline=band, width=6)
        d.rectangle((14, 14, 241, 58), fill=band)
        d.text((128, 36), '和安藥行', font=font(28), fill=paper, anchor='mm')
        size = min(76, 220 // len(name))
        d.text((128, 122), name, font=font(size), fill=ink, anchor='mm')
        d.line((44, 176, 212, 176), fill=band, width=3)
        d.text((128, 201), small, font=font(26, SANS), fill=ink, anchor='mm')
        d.text((128, 229), '香港九龍製', font=font(17, SANS), fill=band, anchor='mm')
        sheet.paste(aged(cell, 40 + n, .8), (n % 4 * 256, n // 4 * 256))
    sheet.save(OUT + 'labels.webp', quality=92)


def curve(points, steps=10):
    """A smooth closed outline through the points (Catmull-Rom)."""
    out = []
    n = len(points)
    for i in range(n):
        p0, p1, p2, p3 = (points[(i + k - 1) % n] for k in range(4))
        for j in range(steps):
            t = j / steps
            out.append(tuple(.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
                                   + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    return out


def chart():
    """The body chart: the trunk opened to show the organs, each named, on a printed sheet for hanging."""
    W, H, s = 640, 1024, 2
    im = Image.new('RGB', (W * s, H * s), '#e4d6ac')
    d = ImageDraw.Draw(im)
    P = lambda pts: [(x * s, y * s) for x, y in pts]

    def shape(points, fill, line='#4a2a18', width=2):
        c = P(curve(points))
        d.polygon(c, fill=fill)
        d.line(c + c[:1], fill=line, width=width * s, joint='curve')

    def stroke(points, fill, width):
        d.line(P(points), fill=fill, width=width * s, joint='curve')

    def text(x, y, words, size, fill='#2a1a10', face=SERIF, anchor='mm'):
        d.text((x * s, y * s), words, font=font(size * s, face), fill=fill, anchor=anchor)

    d.rectangle(P([(16, 16), (624, 1008)]), outline='#7a1c14', width=5 * s)
    d.rectangle(P([(26, 26), (614, 998)]), outline='#7a1c14', width=2 * s)
    text(320, 66, '人體內臟解剖圖', 52, '#7a1c14')
    text(320, 112, '正面觀  衛生教育掛圖', 22, '#2a1a10', SANS)
    skin, edge = '#d9a07a', '#6a3218'
    # Head and neck, trunk with the arms held a little away, and the upper legs.
    shape([(320, 140), (356, 152), (368, 192), (358, 234), (340, 256), (320, 262), (300, 256), (282, 234), (272, 192), (284, 152)], skin, edge)
    shape([(296, 246), (344, 246), (348, 284), (404, 300), (444, 320), (466, 372), (482, 470), (508, 560), (524, 640), (512, 668), (490, 652), (470, 580),
           (442, 500), (424, 424), (414, 470), (404, 556), (418, 640), (424, 720), (416, 820), (402, 906), (398, 956), (356, 956), (346, 860), (334, 760), (320, 712),
           (306, 760), (294, 860), (284, 956), (242, 956), (238, 906), (224, 820), (216, 720), (222, 640), (236, 556), (226, 470), (216, 424), (198, 500), (170, 580),
           (150, 652), (128, 668), (116, 640), (132, 560), (158, 470), (174, 372), (196, 320), (236, 300), (292, 284)], skin, edge)
    for x, y, rx in ((303, 196, 9), (337, 196, 9)):
        d.ellipse(P([(x - rx, y - 4), (x + rx, y + 4)]), outline=edge, width=2 * s)
    stroke([(320, 200), (315, 222), (324, 224)], edge, 2)
    stroke([(304, 238), (320, 242), (336, 238)], edge, 2)
    # The opened trunk.
    shape([(320, 292), (384, 306), (410, 352), (404, 440), (392, 520), (398, 600), (380, 672), (320, 696), (260, 672), (242, 600), (248, 520), (236, 440), (230, 352), (256, 306)], '#f0ddb8', edge, 3)
    # Windpipe, lungs and heart.
    stroke([(320, 246), (320, 352)], '#c9c0a0', 14)
    for y in range(254, 350, 9):
        stroke([(313, y), (327, y)], '#6a5a40', 2)
    shape([(306, 324), (312, 372), (312, 440), (284, 448), (250, 462), (244, 420), (252, 362), (274, 324), (294, 312)], '#d98a86')
    shape([(334, 324), (346, 312), (366, 324), (388, 362), (396, 420), (390, 462), (366, 452), (356, 430), (362, 398), (336, 380)], '#d98a86')
    for a, b in (((312, 350), (270, 380)), ((300, 362), (276, 424)), ((328, 350), (370, 380)), ((344, 362), (366, 420))):
        stroke([a, ((a[0] + b[0]) / 2, a[1] + 8), b], '#8a3a3a', 3)
    shape([(322, 368), (344, 372), (366, 398), (372, 436), (356, 456), (330, 440), (310, 414), (308, 386)], '#a8241c')
    stroke([(322, 374), (320, 344), (338, 334), (350, 350), (348, 372)], '#a8241c', 9)
    stroke([(312, 378), (306, 340), (296, 318)], '#2c4a80', 8)
    stroke([(334, 380), (340, 420), (358, 444)], '#d96a50', 3)
    # Diaphragm, liver, stomach, spleen.
    stroke([(246, 478), (284, 458), (320, 468), (360, 460), (394, 478)], '#8a4a30', 5)
    shape([(244, 492), (284, 470), (340, 478), (356, 494), (322, 512), (290, 534), (254, 540), (242, 520)], '#7a3420')
    shape([(338, 488), (368, 482), (388, 500), (388, 532), (366, 558), (330, 566), (306, 554), (312, 538), (340, 534), (350, 514)], '#e0b060')
    shape([(386, 490), (400, 506), (396, 534), (384, 522)], '#6a2a48')
    d.ellipse(P([(286, 524), (302, 548)]), fill='#5a7a30', outline=edge, width=2 * s)
    # Large bowel round the coils of the small one, then the bladder.
    colon = [(264, 648), (260, 610), (258, 576), (272, 562), (304, 570), (336, 572), (368, 564), (384, 578), (382, 616), (372, 646), (346, 652), (330, 664)]
    stroke(colon, edge, 30)
    stroke(colon, '#d99a68', 25)
    for x, y in colon[:-1]:
        d.ellipse(P([(x - 3, y - 3), (x + 3, y + 3)]), fill='#a86838')
    r = random.Random(8)
    coil = [(282 + (k % 6) * 15.5 if (k // 6) % 2 == 0 else 360 - (k % 6) * 15.5, 586 + (k // 6) * 17 + r.uniform(-6, 6)) for k in range(24)]
    stroke(coil, edge, 16)
    stroke(coil, '#e8b088', 12)
    stroke([(330, 664), (322, 680)], '#d99a68', 14)
    shape([(304, 668), (320, 662), (336, 668), (332, 686), (320, 692), (308, 686)], '#e6c860')

    # Names with leader lines, left and right.
    def name(words, at, side, y):
        x = 92 if side < 0 else 548
        text(x, y, words, 30)
        stroke([(x - side * (len(words) * 17 + 6), y), (x - side * (len(words) * 17 + 26), y), at], '#2a1a10', 2)
        d.ellipse(P([(at[0] - 3, at[1] - 3), (at[0] + 3, at[1] + 3)]), fill='#2a1a10')

    name('氣管', (320, 300), -1, 270)
    name('肺', (266, 390), -1, 364)
    name('心臟', (348, 410), 1, 376)
    name('橫膈膜', (262, 470), -1, 452)
    name('肝臟', (272, 508), -1, 526)
    name('膽囊', (294, 538), -1, 590)
    name('胃', (372, 512), 1, 462)
    name('脾臟', (394, 510), 1, 544)
    name('大腸', (381, 596), 1, 620)
    name('小腸', (306, 620), -1, 668)
    name('盲腸', (264, 646), -1, 740)
    name('膀胱', (326, 678), 1, 708)
    text(320, 976, '九龍衛生圖書社印行', 20, '#4a2a18', SANS)
    im = im.resize((W, H), Image.LANCZOS)
    # Damp rising from the foot, an old tide line, foxing and two strips of yellowed tape over tears.
    over = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    o = ImageDraw.Draw(over)
    r = random.Random(21)
    line = [(x, 940 - 34 * abs(((x / 97) % 2) - 1) - r.random() * 7) for x in range(0, W + 16, 16)]
    o.polygon(line + [(W, H), (0, H)], fill=(140, 100, 50, 46))
    o.line(line, fill=(120, 80, 38, 110), width=4)
    for x, y, w, h in ((600, 214, 62, 22), (40, 800, 56, 20)):
        o.polygon([(x - w / 2, y - h / 2 + 5), (x + w / 2, y - h / 2 - 5), (x + w / 2 + 3, y + h / 2 - 5), (x - w / 2 + 3, y + h / 2 + 5)], fill=(214, 170, 82, 130))
    im = Image.alpha_composite(im.convert('RGBA'), over.filter(ImageFilter.GaussianBlur(1))).convert('RGB')
    aged(im, 77, 1.1).save(OUT + 'body-chart.webp', quality=92)


if __name__ == '__main__':
    labels()
    chart()
