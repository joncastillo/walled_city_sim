# The slips laid on the stored cartons by acu-stock-bits.py: waybills, stencils, a damp tide and a torn patch.
#   python tools-project/blender/b1/acu-stock-bits-maps.py
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

MAPS = 'tools-project/blender/b1/maps/'
CJK = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
r = random.Random(9)
font = lambda size: ImageFont.truetype(CJK, size)
sheet = Image.new('RGBA', (768, 512), (0, 0, 0, 0))


def cell(i, draw):
    im = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    draw(ImageDraw.Draw(im), im)
    sheet.paste(im, (i % 3 * 256, i // 3 * 256))


def speckle(d, n, colour, alpha, box=(0, 0, 256, 256)):
    for _ in range(n):
        x, y, s = r.uniform(box[0], box[2]), r.uniform(box[1], box[3]), 1 + r.random() ** 3 * 7
        d.ellipse((x - s, y - s * .6, x + s, y + s * .6), fill=(*colour, r.randint(alpha // 3, alpha)))


def waybill(title, lines, stamp):
    def draw(d, im):
        d.rectangle((6, 14, 250, 242), fill=(214, 200, 166, 255))
        d.rectangle((16, 24, 240, 232), outline=(70, 52, 38, 220), width=3)
        d.text((128, 54), title, font=font(34), fill=(40, 30, 22, 255), anchor='mm')
        for j, text in enumerate(lines):
            y = 96 + j * 36
            d.text((26, y), text, font=font(24), fill=(52, 38, 28, 235), anchor='lm')
            d.line((26, y + 17, 230, y + 17), fill=(90, 70, 50, 160), width=1)
        mark = Image.new('RGBA', (110, 110), (0, 0, 0, 0))
        m = ImageDraw.Draw(mark)
        m.ellipse((4, 4, 104, 104), outline=(156, 40, 30, 190), width=6)
        m.text((54, 54), stamp, font=font(40), fill=(156, 40, 30, 190), anchor='mm')
        im.alpha_composite(mark.rotate(r.uniform(-25, 25), resample=Image.BICUBIC), (136, 132))
        speckle(ImageDraw.Draw(im, 'RGBA'), 0, (0, 0, 0), 0)
        worn = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
        speckle(ImageDraw.Draw(worn), 70, (120, 88, 52), 130, (8, 16, 248, 240))
        im.alpha_composite(worn)
    return draw


def stencil(d, im):
    ink = (34, 24, 18, 225)
    d.text((128, 70), '藥材', font=font(84), fill=ink, anchor='mm')
    d.text((128, 156), '切勿受潮', font=font(46), fill=ink, anchor='mm')
    d.text((128, 208), 'KEEP DRY  No 37', font=font(24), fill=ink, anchor='mm')
    for _ in range(420):  # ink that missed the rough board
        x, y = r.random() * 256, r.random() * 256
        d.ellipse((x, y, x + r.random() * 6, y + r.random() * 4), fill=(0, 0, 0, 0))


def arrows(d, im):
    ink = (132, 34, 26, 220)
    for x in (70, 186):
        d.polygon([(x, 30), (x - 44, 92), (x - 17, 92), (x - 17, 168), (x + 17, 168), (x + 17, 92), (x + 44, 92)], fill=ink)
    d.rectangle((18, 184, 238, 196), fill=ink)
    d.text((128, 226), '此面向上', font=font(34), fill=ink, anchor='mm')
    for _ in range(420):
        x, y = r.random() * 256, r.random() * 256
        d.ellipse((x, y, x + r.random() * 6, y + r.random() * 4), fill=(0, 0, 0, 0))


def tide(d, im):
    edge = [(x, 90 + 34 * r.random() + 30 * abs(((x / 90) % 2) - 1)) for x in range(0, 257, 8)]
    d.polygon(edge + [(256, 256), (0, 256)], fill=(46, 30, 16, 120))
    d.line(edge, fill=(40, 24, 12, 210), width=6)
    speckle(d, 110, (30, 26, 16), 170, (0, 150, 256, 256))
    im.paste(im.filter(ImageFilter.GaussianBlur(2)))


def torn(d, im):
    pts = [(128 + (70 + r.random() * 50) * c, 128 + (55 + r.random() * 55) * s) for c, s in
           ((__import__('math').cos(k / 17 * 6.283), __import__('math').sin(k / 17 * 6.283)) for k in range(17))]
    d.polygon(pts, fill=(176, 146, 100, 255))
    for x in range(30, 230, 13):  # the flutes under the torn face
        d.line((x, 40, x + 6, 216), fill=(112, 84, 52, 255), width=5)
    mask = Image.new('L', (256, 256), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    out = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    ImageDraw.Draw(out).line(pts + pts[:1], fill=(206, 184, 142, 255), width=5)
    im.paste(out)


cell(0, waybill('託運單', ['收件　廣安堂', '貨名　黨參', '件數　三'], '驗訖'))
cell(1, waybill('南北行', ['發貨　文咸西街', '淨重　十斤', '一九七九'], '付清'))
cell(2, stencil)
cell(3, arrows)
cell(4, tide)
cell(5, torn)
sheet.save(MAPS + 'acu-slips.png', optimize=True)
