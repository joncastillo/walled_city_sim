"""Lay the P-H3-Image paintings over the print sheets of the Wah Sing, dentist and cycle shops.

python tools-project/shop-prints.py GLB_IMAGES PAINTINGS
GLB_IMAGES holds sundry/ and dentist/ texture images taken from the two shop models.
PAINTINGS holds the P-H3-Image pictures (prompts in the job list beside them).
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import random

glb, art = Path(sys.argv[1]), Path(sys.argv[2])
out = Path("world/kowloon/shops/shared/prints"); out.mkdir(parents=True, exist_ok=True)
random.seed(5)
FONTS = "C:/Windows/Fonts/"
def font(size, latin=False): return ImageFont.truetype(FONTS + ("arialbd.ttf" if latin else "msjhbd.ttc"), size)
def load(name): return Image.open(art / (name + ".png")).convert("RGB")
def fit(im, w, h):
    """Centre crop to the shape, then resize."""
    k = w / h
    iw, ih = im.size
    cw, ch = (int(ih * k), ih) if iw / ih > k else (iw, int(iw / k))
    return im.crop(((iw - cw) // 2, (ih - ch) // 2, (iw + cw) // 2, (ih + ch) // 2)).resize((w, h), Image.LANCZOS)
def foxed(im, n, size):
    """Age spots and hand grime."""
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    for _ in range(n):
        x, y, r = random.random() * im.width, random.random() * im.height, 1 + random.random() ** 3 * size
        d.ellipse((x - r, y - r, x + r, y + r), fill=(96, 68, 34, random.randint(14, 55)))
    return Image.alpha_composite(im.convert("RGBA"), layer.filter(ImageFilter.GaussianBlur(1.2))).convert("RGB")
def centred(d, x, y, text, f, fill): d.text((x, y), text, font=f, fill=fill, anchor="mm")

def month(d, box, year_line, first, days, crossed, ink=(43, 36, 28)):
    x0, y0, x1, y1 = box; w = (x1 - x0) / 7; h = (y1 - y0) / 7.2
    centred(d, (x0 + x1) / 2, y0 + h * .4, year_line, font(int(h * .62)), ink)
    red = (156, 42, 28)
    for i, c in enumerate("日一二三四五六"): centred(d, x0 + w * (i + .5), y0 + h * 1.4, c, font(int(h * .55)), ink if i else red)
    for day in range(1, days + 1):
        k = day - 1 + first; cx, cy = x0 + w * (k % 7 + .5), y0 + h * (2.4 + k // 7)
        centred(d, cx, cy, str(day), font(int(h * .62), True), ink if k % 7 else red)
        if day < crossed: d.line((cx - w * .26, cy + h * .24, cx + w * .26, cy - h * .24), fill=(46, 46, 120), width=max(2, int(h * .05)))

def calendar(picture, name, w=640, h=1024):
    page = Image.new("RGB", (w, h), (230, 221, 196)); d = ImageDraw.Draw(page)
    page.paste(picture, (24, 24))
    y = 24 + picture.height
    d.rectangle((24, y, w - 24, y + 86), fill=(150, 36, 26))
    centred(d, w / 2, y + 43, name, font(58), (242, 222, 160))
    month(d, (24, y + 96, w - 24, h - 14), "一九八九年 三月  MARCH 1989", 3, 31, 10)
    return foxed(page, 260, 14)

# Cycle shop: its own page with the painted bicycle.
cycle = load("calendar-cycle")
bike = cycle.crop((int(cycle.width * .04), int(cycle.height * .03), int(cycle.width * .96), int(cycle.height * .40)))
calendar(fit(bike, 592, 430), "合記單車行").save(out / "cycle-calendar.webp", quality=88)

# Wah Sing: snack packets, calendar and door scroll on the label sheet; the two posters on the wall sheet.
atlas = Image.open(glb / "sundry/atlas.png").convert("RGB")
for i, name in enumerate(["packet-prawn-crackers", "packet-preserved-plum", "packet-roast-peanuts", "packet-dried-squid"]):
    atlas.paste(fit(load(name), 384, 512), (i * 384, 1024))
peach = load("calendar-wahsing"); peach = peach.crop((0, 0, peach.width, int(peach.height * .30)))
atlas.paste(calendar(fit(peach, 592, 380), "華星士多").resize((400, 512), Image.LANCZOS), (0, 1536))
scroll = load("blessing-scroll")
atlas.paste(fit(scroll.crop((int(scroll.width * .11), 0, int(scroll.width * .92), scroll.height)), 172, 512), (420, 1536))
atlas.save(out / "wahsing-atlas.webp", quality=88)

walls = Image.open(glb / "sundry/walls_shaded.png").convert("RGB")
def poster(im, box, shade):
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0
    sheet = ImageEnhance.Brightness(fit(im, w, h)).enhance(shade)
    d = ImageDraw.Draw(sheet)
    for cx in (0, w):  # tape across the top corners
        d.polygon([(cx - 16, 6), (cx + 4, -10), (cx + 16, -4), (cx - 4, 14)], fill=(184, 164, 112))
    walls.paste(sheet, (x0, y0))
carp = load("poster-carp"); carp = carp.crop((int(carp.width * .07), int(carp.height * .045), int(carp.width * .93), int(carp.height * .955)))
poster(carp, (1345, 277, 1477, 520), .82)
orange = load("poster-orange"); orange = orange.crop((int(orange.width * .06), int(orange.height * .03), int(orange.width * .94), int(orange.height * .96)))
poster(orange, (732, 1308, 862, 1552), .74)
walls.save(out / "wahsing-walls.webp", quality=88)

# Dentist: the three wall charts, inside their painted wooden frames.
for i, name in enumerate(["dentist-chart-hygiene", "dentist-chart-tooth", "dentist-chart-brushing"]):
    frame = Image.open(glb / f"dentist/clinic_chart{i}.png").convert("RGB").resize((768, 1024), Image.LANCZOS)
    frame.paste(fit(load(name), 672, 928), (48, 48))
    foxed(frame, 120, 10).save(out / f"dentist-chart{i}.webp", quality=88)

# Ledger pages for the papers by the casts.
page = load("account-page")
fit(page, 512, 512).save(out / "dentist-papers.webp", quality=85)

# The clinic's small printed things, redrawn at twice the size.
sheet = Image.open(glb / "dentist/atlas.png").convert("RGB").resize((2048, 2048), Image.LANCZOS)
d = ImageDraw.Draw(sheet)
def panel(box, ground): d.rectangle(box, fill=ground)
# Medicine and material labels where the sheet held blank colour cards.
labels = [("止痛藥", "PAIN TABLETS"), ("牙粉", "TOOTH POWDER"), ("消炎水", "ANTISEPTIC"), ("藥棉", "COTTON WOOL"), ("麻醉藥", "ANAESTHETIC"), ("漱口水", "MOUTH WASH"), ("補牙粉", "CEMENT"), ("石膏粉", "PLASTER")]
inks = [(150, 40, 30), (30, 104, 82), (40, 66, 118), (96, 60, 24)]
def label(box, zh, en, ink):
    x0, y0, x1, y1 = box
    panel(box, (228, 219, 190))
    d.rectangle((x0 + 12, y0 + 12, x1 - 12, y1 - 12), outline=ink, width=8)
    centred(d, (x0 + x1) / 2, y0 + (y1 - y0) * .42, zh, font(int(min((x1 - x0) / (len(zh) + .9), (y1 - y0) * .42))), ink)
    centred(d, (x0 + x1) / 2, y0 + (y1 - y0) * .76, en, font(int(min((x1 - x0) / 13, (y1 - y0) * .15)), True), ink)
for i, (zh, en) in enumerate(labels): label((i % 4 * 512, i // 4 * 256, i % 4 * 512 + 512, i // 4 * 256 + 256), zh, en, inks[i % 4])
for i, (zh, en) in enumerate(labels): label((i % 4 * 512, 512 + i // 4 * 256, i % 4 * 512 + 512, 768 + i // 4 * 256), zh, en, inks[(i + 2) % 4])
for i, (zh, en) in enumerate(labels[:3]): label((512 + i * 256, 1024, 768 + i * 256, 1344), zh, en, inks[(i + 1) % 4])
# The false teeth card: two arches of shaded porcelain teeth on black.
panel((1280, 1024, 2048, 1344), (24, 20, 18))
centred(d, 1664, 1068, "NEW TOM - DIATORICS", font(46, True), (188, 180, 160))
for row, y in enumerate((1148, 1236)):
    for i in range(9):
        x = 1330 + i * 76; tall = 82 - abs(i - 4) * 5
        d.rounded_rectangle((x, y - 8, x + 62, y + 8), 8, fill=(150, 72, 62))
        top = y if row == 0 else y - tall
        for k in range(14):
            v = 150 + k * 7
            d.rounded_rectangle((x + k, top + k * .8, x + 62 - k * 1.7, top + tall - k * 2.2), max(6, 24 - k), fill=(v, v - 8, v - 40))
# The row of framed papers, y 1382..1920.
panel((0, 1382, 400, 1920), (222, 212, 180)); d.rectangle((18, 1400, 382, 1902), outline=(138, 108, 52), width=12)
centred(d, 200, 1470, "牙醫證書", font(66), (132, 34, 24))
for i, line in enumerate(["茲證明劉志明先生", "修畢牙科鑲補學藝", "考核成績及格", "准予行醫濟世", "特發此證以資證明"]):
    centred(d, 200, 1556 + i * 50, line, font(36), (46, 36, 28))
centred(d, 170, 1838, "一九六二年六月", font(30), (46, 36, 28))
d.ellipse((258, 1784, 358, 1884), outline=(160, 40, 30), width=9); centred(d, 308, 1834, "公會", font(32), (160, 40, 30))
panel((400, 1382, 798, 1920), (232, 226, 206))
centred(d, 598, 1446, "價目表", font(74), (132, 34, 24))
for i, (what, price) in enumerate([("脫牙", "$40"), ("補牙", "$60"), ("洗牙", "$50"), ("假牙", "$200"), ("鑲牙", "$350")]):
    y = 1556 + i * 68
    d.text((442, y), what, font=font(56), fill=(38, 30, 24), anchor="lm"); d.text((756, y), price, font=font(48, True), fill=(38, 30, 24), anchor="rm")
panel((798, 1382, 1202, 1500), (156, 42, 28)); centred(d, 1000, 1440, "新企業", font(66), (240, 214, 150))
panel((798, 1500, 1202, 2016), (232, 226, 208))
centred(d, 1000, 1536, "三月 MARCH 1989", font(36), (32, 92, 56))
centred(d, 1000, 1718, "10", font(290, True), (32, 92, 56))
panel((828, 1886, 1174, 1946), (32, 92, 56)); centred(d, 1001, 1916, "FRIDAY 星期五", font(40), (236, 230, 210))
centred(d, 1000, 1982, "初三日", font(44), (32, 92, 56))
panel((1202, 1382, 1422, 2048), (156, 42, 28)); centred(d, 1312, 1462, "壽", font(150), (236, 196, 100))
for col, line in enumerate(["福如東海長流水", "壽比南山不老松", "家和萬事興隆旺", "人壽年豐樂滿堂"]):
    for row, c in enumerate(line): centred(d, 1372 - col * 42, 1590 + row * 56, c, font(36), (240, 216, 152))
foxed(sheet, 420, 16).save(out / "dentist-atlas.webp", quality=88)
