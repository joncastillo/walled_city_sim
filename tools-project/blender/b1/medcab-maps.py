# Draws the label sheet and the white-paint guide for the clinic's wall shelving. The label guide is also the flat
# version's map; 'over' lays its exact lettering back on the P-H3-Image painting.
#   python tools-project/blender/b1/medcab-maps.py guides white-guide.png
#   python tools-project/blender/b1/medcab-maps.py over painted-labels.png
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MAPS = 'tools-project/blender/b1/maps/'
# Sixteen labels, four by four: ground, border and two lines of lettering.
NAMES = [('川貝', '枇杷膏'), ('保濟丸', ''), ('跌打', '藥酒'), ('風濕', '膏藥'), ('活絡油', ''), ('白花油', ''), ('人參', '再造丸'), ('雲南', '白藥'),
         ('藥棉', ''), ('紗布', ''), ('針灸針', ''), ('艾條', ''), ('黃道益', ''), ('清涼油', ''), ('止咳散', ''), ('六味', '地黃丸')]
GROUNDS = ['#d9c79a', '#c8382c', '#e0d3ae', '#2f5c46', '#d8b13c', '#e6dfc8', '#8f2b22', '#e8e2d0',
           '#dfe2da', '#cfd8d8', '#e0d6b8', '#6f7a3c', '#c9a15a', '#d7d9cf', '#d9c28c', '#2d466b']
font = ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', 30)
small = ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', 24)


def labels():
    sheet = Image.new('RGB', (512, 512))
    ink = Image.new('L', (512, 512), 0)
    draw, mask = ImageDraw.Draw(sheet), ImageDraw.Draw(ink)
    tone = []
    for n, (words, ground) in enumerate(zip(NAMES, GROUNDS)):
        x, y = n % 4 * 128, n // 4 * 128
        rgb = tuple(int(ground[i:i + 2], 16) for i in (1, 3, 5))
        light = sum(rgb) > 420
        draw.rectangle((x, y, x + 127, y + 127), fill=ground)
        draw.rectangle((x + 8, y + 8, x + 119, y + 119), outline='#7a2018' if light else '#e8d8a0', width=3)
        a, b = words
        lines = [(a, 64 if not b else 46, font)] + ([(b, 86, small)] if b else [])
        for text, at, face in lines:
            mask.text((x + 64, y + at), text, font=face, fill=255, anchor='mm')
        tone.append((x, y, (52, 26, 18) if light else (240, 228, 188)))
    return sheet, ink, tone


def lettered(base, ink, tone):
    for x, y, colour in tone:
        base.paste(colour, (x, y), ink.crop((x, y, x + 128, y + 128)))
    return base


sheet, ink, tone = labels()
if sys.argv[1] == 'guides':
    lettered(sheet.copy(), ink, tone).save(MAPS + 'medcab-labels_flat.png')
    lettered(sheet, ink, tone).save(MAPS + 'medcab-labels-guide.png')
    # White enamel, knocked and yellowed: flat version's map.
    rng = np.random.default_rng(9)

    def noise(cell):
        s = (rng.random((512 // cell + 2, 512 // cell + 2)) * 255).astype(np.uint8)
        return np.asarray(Image.fromarray(s).resize((512, 512), Image.BICUBIC), np.float32) / 255

    a = np.zeros((512, 512, 3), np.float32) + (206, 199, 176)
    a += (noise(70) - .5)[..., None] * (26, 30, 34) + (noise(4) - .5)[..., None] * 10
    a[(noise(9) * .6 + noise(3) * .4) > .74] = (108, 82, 56)
    a[(noise(40) > .72) & (noise(5) > .6)] = (150, 128, 90)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(MAPS + 'medcab-white_flat.png')
    Image.new('RGB', (768, 768), (210, 204, 182)).save(sys.argv[2])
else:
    painted = Image.open(sys.argv[2]).convert('RGB').resize((512, 512), Image.LANCZOS)
    # The painting bends small characters, so paint them out before laying the exact ones back.
    under = ink.point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MaxFilter(11))
    painted.paste(painted.filter(ImageFilter.MedianFilter(33)), (0, 0), under.filter(ImageFilter.GaussianBlur(2)))
    lettered(painted, ink, tone).save(MAPS + 'medcab-labels.png')
