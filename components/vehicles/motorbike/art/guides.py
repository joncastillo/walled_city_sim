"""Draws the flat guides for the motorbikes' painted markings: light marks on black, which finishes.ts lifts off
the black and lays on the paint. A painted picture of the same size may replace each file.

    python3 -I components/vehicles/motorbike/art/guides.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))


def font(size):
    for path in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf',
                 '/usr/share/fonts/truetype/liberation/LiberationSans-BoldItalic.ttf'):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default(size)


def words(draw, text, box, fill, size):
    """Lettering stretched to fill its box."""
    f = font(size)
    l, t, r, b = draw.textbbox((0, 0), text, font=f)
    tile = Image.new('RGB', (r - l + 4, b - t + 4), 'black')
    ImageDraw.Draw(tile).text((2 - l, 2 - t), text, font=f, fill=fill)
    tile = tile.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS)
    draw._image.paste(tile, box[:2], tile.convert('L').point(lambda v: 255 if v > 20 else 0))


def save(name, size, paint):
    image = Image.new('RGB', size, 'black')
    paint(ImageDraw.Draw(image))
    image.save(os.path.join(HERE, name), optimize=True)


def tank(d):
    # Two swept bands, nose to the right, with the maker's name over them.
    d.polygon([(40, 250), (250, 120), (600, 96), (760, 112), (600, 150), (290, 170), (150, 252)], fill=(198, 200, 204))
    d.polygon([(175, 254), (310, 184), (600, 164), (720, 140), (640, 205), (380, 228), (330, 256)], fill=(92, 112, 170))
    words(d, 'HONDA', (330, 34, 650, 90), (238, 236, 228), 90)


def cg_cover(d):
    d.rounded_rectangle((8, 8, 504, 184), 22, outline=(206, 186, 110), width=7)
    words(d, 'CG125', (48, 40, 464, 154), (232, 210, 128), 110)


def cub_cover(d):
    d.line([(10, 150), (502, 150)], fill=(200, 200, 204), width=10)
    d.line([(60, 176), (502, 176)], fill=(170, 60, 50), width=10)
    words(d, 'HONDA 90', (30, 36, 480, 126), (232, 232, 228), 100)


save('tank-marks.png', (800, 290), tank)
save('cg-cover.png', (512, 192), cg_cover)
save('cub-cover.png', (512, 192), cub_cover)
