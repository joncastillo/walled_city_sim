# The store's printed goods: Krea artwork (art/) laid out with real type. python labels_store.py  (writes surfaces/shop/atlas.*)
import os, json, random, math
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter, ImageChops
data = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '.local', 'wah-sing')
out = os.path.join(data, 'surfaces', 'shop'); art = os.path.join(data, 'art'); os.makedirs(out, exist_ok=True)
rng = random.Random(9)
F = lambda f, s: ImageFont.truetype('C:/Windows/Fonts/' + f, s)
ZH, ZHS, EN, SER = 'msjhbd.ttc', 'msjhbd.ttc', 'arialbd.ttf', 'timesbd.ttf'
def text(d, x, y, s, size, fill, f=ZH, anchor='mm', **k): d.text((x, y), s, font=F(f, size), fill=fill, anchor=anchor, **k)
def pic(name, w, h, inset=.0, focus=(.5, .5)):
    im = Image.open(os.path.join(art, name + '.png')).convert('RGB'); W_, H_ = im.size
    im = im.crop((int(W_ * inset), int(H_ * inset), int(W_ * (1 - inset)), int(H_ * (1 - inset))))
    k = max(w / im.width, h / im.height); im = im.resize((math.ceil(im.width * k), math.ceil(im.height * k)), Image.LANCZOS)
    x = int((im.width - w) * focus[0]); y = int((im.height - h) * focus[1])
    return im.crop((x, y, x + w, y + h))
def disc(name, d_, inset=.04):
    im = pic(name, d_, d_, inset); m = Image.new('L', (d_ * 4, d_ * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, d_ * 4 - 1, d_ * 4 - 1), fill=255)
    return im, m.resize((d_, d_), Image.LANCZOS)

atlas = Image.new('RGB', (2048, 2048), '#8a8478'); rects = {}
def put(name, x, y, im):
    atlas.paste(im, (x, y)); rects[name] = [(x + 2) / 2, (y + 2) / 2, (x + im.width - 2) / 2, (y + im.height - 2) / 2]

# Carton and packet ends.
crests = Image.open(os.path.join(art, 'emblem_pack.png')).convert('RGB')
def crest(i, size):
    cx, cy = [(65, 92), (193, 92), (321, 92), (65, 278), (193, 278), (321, 278)][i]; k = crests.width / 384
    return crests.crop((int((cx - 46) * k), int((cy - 50) * k), int((cx + 46) * k), int((cy + 50) * k))).resize((size, size), Image.LANCZOS)
def packet(name, i, bg, ink, second, brand, zh, sub):
    im = Image.new('RGB', (512, 256), bg); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 512, 34), fill=ink); d.rectangle((0, 40, 512, 46), fill=second)
    d.rectangle((0, 214, 512, 256), fill=ink); d.rectangle((0, 204, 512, 209), fill=second)
    c = crest(i % 6, 128)
    d.ellipse((14, 54, 158, 198), fill='#ece6d4', outline=second, width=6)
    m = Image.new('L', c.size, 0); ImageDraw.Draw(m).ellipse((4, 4, 123, 123), fill=255)
    im.paste(ImageChops.multiply(c, Image.new('RGB', c.size, '#fbf6e8')), (22, 62), m)
    size = 74
    while F(SER, size).getlength(brand) > 310: size -= 3
    text(d, 334, 104, brand, size, ink, SER); text(d, 334, 164, zh, 40, second, ZH)
    text(d, 256, 17, sub, 19, bg, EN); text(d, 256, 235, 'MADE IN HONG KONG   香港製造   20', 18, bg, ZH)
    put(name, (i % 4) * 512, (i // 4) * 256, im)
for i, a in enumerate([('pk_red', '#ece7d8', '#a3241c', '#b08a3c', 'Golden Cup', '金杯牌', 'SPECIAL FILTER BLEND'),
    ('pk_green', '#1c5f4a', '#e3dcc0', '#d9b860', 'Minta', '薄荷皇', 'COOL MENTHOL'), ('pk_white', '#efede3', '#24386e', '#a3241c', 'Kenso', '健牌王', 'FINE TOBACCOS'),
    ('pk_gold', '#c6a453', '#4a1d16', '#7a1f14', 'Pearl', '珍珠牌', 'SUPERIOR QUALITY'), ('pk_blue', '#2b4a80', '#e8e2cc', '#d9b860', 'Harbour', '海港牌', 'SAFETY MATCHES'),
    ('pk_soap', '#e8e4d2', '#3f6b42', '#b0432e', 'Lucky', '幸福梘', 'PURE LAUNDRY SOAP'), ('pk_maroon', '#e6ddca', '#701b2a', '#b08a3c', 'Crown', '皇冠牌', 'KING SIZE'),
    ('pk_purple', '#54376f', '#ead9a0', '#d9b860', 'Royal', '御用牌', 'INCENSE  &  JOSS')]): packet(a[0], i, *a[1:])

# Tin and bottle wraps. Drawn at the label's true shape, then fitted to the cell; the middle half faces the buyer.
def wrap(name, i, bg, ink, second, emblem, zh, en, note):
    im = Image.new('RGB', (820, 256), bg); d = ImageDraw.Draw(im)
    for y, h, c in ((0, 16, ink), (20, 4, second), (232, 4, second), (240, 16, ink)): d.rectangle((0, y, 820, y + h), fill=c)
    e, m = disc(emblem, 178); d.ellipse((410 - 196, 38, 410 - 6, 228), fill=second); im.paste(e, (410 - 190, 44), m)
    cx = 410 + 98
    text(d, cx, 92, zh, 62 if len(zh) < 4 else 48, ink, ZHS, stroke_width=1, stroke_fill=ink); text(d, cx, 156, en, 22, ink, SER); d.line((cx - 80, 178, cx + 80, 178), fill=second, width=4); text(d, cx, 200, note, 22, second, ZH)
    for x in (100, 720):
        for k, s in enumerate(['淨重 397 克', '原料 嚴選上乘', '香港九龍', '華南食品公司', '請存放陰涼處']): text(d, x, 60 + k * 34, s, 20, ink)
    put(name, (i % 4) * 512, 512 + (i // 4) * 256, im.resize((512, 256), Image.LANCZOS))
for i, a in enumerate([('tin_milk', '#eee6ca', '#1d3f7f', '#a8261c', 'emblem_milk', '壽星公', 'CONDENSED MILK', '煉奶'),
    ('tin_fish', '#c23a24', '#f6e6b0', '#f0c04a', 'emblem_fish', '鷹金錢', 'FRIED DACE', '豆豉鯪魚'), ('tin_malt', '#a92c1b', '#f6efe0', '#e6b84a', 'emblem_milk', '阿華麥', 'MALTED DRINK', '營養麥乳'),
    ('tin_oil', '#e0ab2e', '#6e1a10', '#8c2318', 'emblem_bisc', '金獅嘜', 'PEANUT OIL', '純正花生油'), ('bot_sauce', '#efe5c4', '#8c2318', '#3d2a18', 'emblem_tea', '生抽王', 'SOY SAUCE', '古法曬製'),
    ('bot_soda', '#b0261c', '#f6efe2', '#f0a637', 'emblem_drink', '橙寶', 'ORANGE SODA', '汽水'), ('tin_tea', '#1f5c41', '#f2e8c0', '#c9a23f', 'emblem_tea', '香片王', 'JASMINE TEA', '特級茶葉'),
    ('tin_bisc', '#d3ae5c', '#4f2414', '#8c2318', 'emblem_bisc', '嘉華牌', 'ASSORTED BISCUITS', '什錦餅乾')]): wrap(a[0], i, *a[1:])

# Snack bags: the painted front, lettering in the space the artwork left for it.
def snack(name, i, src, zh, en, fill, edge, at=(.5, .13)):
    im = pic(src, 384, 512, .035); d = ImageDraw.Draw(im)
    x, y = int(at[0] * 384), int(at[1] * 512)
    text(d, x, y, zh, 82 if len(zh) < 3 else 70, fill, ZHS, stroke_width=7, stroke_fill=edge); text(d, x, y + 56, en, 22, fill, EN, stroke_width=3, stroke_fill=edge)
    put(name, i * 384, 1024, im)
snack('snack_a', 0, 'snack_prawn', '蝦片', 'PRAWN CRACKERS', '#fff3c4', '#a3161a', (.55, .13))
snack('snack_b', 1, 'snack_plum', '話梅', 'PRESERVED PLUM', '#8c1d24', '#fdf3df', (.32, .11))
snack('snack_c', 2, 'snack_peanut', '花生', 'ROAST PEANUTS', '#fdf0c8', '#5c2a10', (.5, .14))
snack('snack_d', 3, 'snack_cuttle', '魷魚絲', 'DRIED SQUID', '#c4231c', '#ffffff')
put('kraft', 1536, 1024, pic('paper_wrap', 512, 256, .02))

# Cards on the drinks cabinet, a folded newspaper, a bill and the thermos flask's painted body.
def cell0(w, h, bg): im = Image.new('RGB', (w, h), bg); return im, ImageDraw.Draw(im)
im, d = cell0(512, 128, '#a8231c'); d.rectangle((6, 6, 506, 122), outline='#f0d27a', width=4); text(d, 256, 66, '冰凍汽水  啤酒', 62, '#f6ecd0'); put('drinks', 1536, 1280, im)
im, d = cell0(512, 128, '#e8ddb6'); text(d, 256, 40, '汽水 $1.5   鮮奶 $2   啤酒 $4', 34, '#8c2318'); text(d, 256, 94, '樽按金 五毫  請交還', 34, '#1d2f5f'); put('prices', 1536, 1408, im)
im, d = cell0(512, 384, '#d3ccb8'); text(d, 256, 36, '華僑日報', 56, '#1c1a17'); d.line((14, 70, 498, 70), fill='#1c1a17', width=4); text(d, 256, 110, '九龍城寨清拆賠償談判', 40, '#1c1a17')
for c in range(4):
    for r in range(22):
        x, y = 18 + c * 122, 146 + r * 10
        if c < 2 and r < 9: continue
        d.line((x, y, x + rng.randint(70, 108), y), fill='#4f4a42', width=4)
d.rectangle((18, 144, 244, 232), fill='#6f6a60'); put('news', 1300, 1536, im)
im, d = cell0(200, 384, '#e9c9bf'); text(d, 100, 30, '華星士多', 34, '#7a2030'); text(d, 100, 64, '收 據', 24, '#7a2030')
for r in range(10): d.line((14, 100 + r * 26, 186, 100 + r * 26), fill='#a5707c', width=2); d.line((20, 94 + r * 26, 20 + rng.randint(30, 140), 92 + r * 26 + rng.randint(-3, 3)), fill='#2a3566', width=3)
put('bill', 1830, 1536, im)
put('thermos', 1300, 1920, pic('emblem_peony', 512, 128))

im, d = cell0(512, 100, '#a5825a'); d.rectangle((14, 8, 498, 92), outline='#4a2a18', width=3); text(d, 256, 36, '嘉華梳打餅  24包', 40, '#5a2012'); text(d, 256, 74, 'SODA CRACKERS  -  KOWLOON', 22, '#3a2414', EN); d.rectangle((244, 0, 268, 100), outline='#c3a57a', width=2); put('carton', 420, 1940, im)

# Wall papers: calendar, scroll, clock and switches.
def cell(w, h, bg): im = Image.new('RGB', (w, h), bg); return im, ImageDraw.Draw(im)
im, d = cell(400, 512, '#efe9d6'); d.rectangle((0, 0, 400, 104), fill='#a8231c'); text(d, 200, 42, '新 企 業', 58, '#f0d27a'); text(d, 200, 86, '石油氣  電話 3-827 046', 22, '#f0d27a')
text(d, 200, 130, '三月   MARCH   1989', 28, '#1f5b33'); text(d, 200, 276, '10', 250, '#1f6a3c', SER); d.rectangle((28, 406, 372, 456), fill='#1f6a3c'); text(d, 200, 431, 'FRIDAY  星期五', 32, '#efe9d6'); text(d, 200, 486, '初 三 日', 34, '#1f5b33', ZHS)
put('calendar', 0, 1536, im)
im, d = cell(172, 512, '#a5201a'); d.rectangle((6, 6, 166, 506), outline='#d9b154', width=3); text(d, 86, 70, '壽', 104, '#dcb45a', ZHS); d.rectangle((18, 138, 154, 480), fill='#e9e1c8')
for c, s in enumerate(['福如東海長流水', '壽比南山不老松', '生意興隆通四海', '財源廣進達三江']):
    for r, ch in enumerate(s): text(d, 137 - c * 34, 168 + r * 46, ch, 27, '#8e2a22', ZHS)
put('scroll', 420, 1536, im)
im, d = cell(400, 400, '#1d1410'); d.ellipse((24, 24, 376, 376), fill='#b99b55'); d.ellipse((34, 34, 366, 366), outline='#6e5420', width=4); d.ellipse((58, 58, 342, 342), fill='#d8ccaa')
for k, n in enumerate(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']):
    a = k * math.pi / 6; text(d, 200 + 118 * math.sin(a), 200 - 118 * math.cos(a), n, 32, '#1b1712', SER)
for k in range(60):
    a = k * math.pi / 30; d.line((200 + 139 * math.sin(a), 200 - 139 * math.cos(a), 200 + 133 * math.sin(a), 200 - 133 * math.cos(a)), fill='#2a2218', width=2)
text(d, 200, 250, 'SEAGULL', 20, '#4a3c22', SER)
d.line((200, 200, 268, 152), fill='#111', width=10); d.line((200, 200, 192, 82), fill='#111', width=6); d.ellipse((188, 188, 212, 212), fill='#7a5a20')
put('clock', 640, 1536, im)
im, d = cell(208, 400, '#b9b19a')
for r in range(3):
    d.rounded_rectangle((26, 26 + r * 124, 182, 126 + r * 124), 8, fill='#e4dfcd', outline='#6a6455', width=3)
    for k in range(3): d.rounded_rectangle((46 + k * 42, 44 + r * 124, 76 + k * 42, 108 + r * 124), 4, fill='#cdc7b3', outline='#7f796a', width=2); d.rectangle((50 + k * 42, 46 + r * 124, 72 + k * 42, 62 + r * 124), fill='#f1eddf')
    for x in (34, 170): d.ellipse((x - 5, 71 + r * 124, x + 5, 81 + r * 124), fill='#77705f')
put('switches', 1080, 1536, im)

# Handling wear over everything: soft blots, fading and paper grain.
d = ImageDraw.Draw(atlas, 'RGBA')
for _ in range(2600):
    x, y, r = rng.random() * 2048, rng.random() * 2048, rng.random() ** 4 * 14 + 1
    d.ellipse((x - r, y - r, x + r, y + r), fill=(96, 70, 36, rng.randint(6, 26)))
atlas = ImageEnhance.Color(atlas).enhance(.86)
atlas = Image.blend(atlas, Image.effect_noise(atlas.size, 20).convert('RGB'), .06)
atlas = Image.blend(atlas, Image.new('RGB', atlas.size, '#b09a70'), .08)
atlas.save(os.path.join(out, 'atlas.png'))
json.dump(rects, open(os.path.join(out, 'atlas.json'), 'w'))

# The painted sign, the faded floral paper and the printed dado tiles.
def age(im, amt=14, blot=60):
    d = ImageDraw.Draw(im, 'RGBA'); w, h = im.size
    for _ in range(blot):
        x, y, r = rng.random() * w, rng.random() * h, rng.random() * w * .03 + 1
        d.ellipse((x - r, y - r, x + r, y + r), fill=(90, 66, 36, rng.randint(8, amt * 2)))
    return Image.blend(im, Image.effect_noise(im.size, 18).convert('RGB'), .07)
def label(d, x, y, s, size, fill, zh=False): text(d, x, y, s, size, fill, ZH if zh else EN)
def board(name, w, h, bg, ink, big, small):
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); d.rectangle((10, 10, w - 10, h - 10), outline=ink, width=8)
    label(d, w / 2, h * .38, big, int(h * .42), ink, True); label(d, w / 2, h * .76, small, int(h * .2), ink)
    # thirty wet summers: tide marks from the painted plaster, chipped enamel and rust running from the screws
    g = pic('grime', w, h); g = g.point(lambda v: min(255, int(v * 1.16)))
    im = Image.blend(im, ImageChops.multiply(im, g), .55)
    d = ImageDraw.Draw(im, 'RGBA')
    spots = [(26, 26), (w - 26, 26), (26, h - 26), (w - 26, h - 26)] + [(rng.choice([6, w - 6, rng.random() * w]), rng.choice([4, h - 4])) for _ in range(34)]
    for x, y in spots:
        for _ in range(rng.randint(12, 40)):
            a, b, r = x + rng.gauss(0, 9), y + rng.gauss(0, 7), rng.random() ** 2 * 8 + 1
            d.ellipse((a - r, b - r, a + r, b + r), fill=rng.choice([(104, 52, 20, 190), (60, 30, 14, 220), (150, 84, 34, 120)]))
        for k in range(rng.randint(30, 130)): d.line((x + rng.gauss(0, 1.5), y + k, x + rng.gauss(0, 1.5), y + k + 1), fill=(122, 66, 28, max(0, 120 - k)), width=4)
        d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=(48, 34, 24, 255))
    age(im, 9, 120).save(os.path.join(out, name + '.png'))
board('sign_store', 1024, 256, '#d9d0ae', '#15523a', '華 星 士 多', 'WAH SING STORE')

print('ok', len(rects))
