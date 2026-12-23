# The washstand towel: the grey terry painted for the stair towel (towel.png), whitened, with the red bands and
# "good morning" wish printed on the common Hong Kong hand towel. Run: python tools-project/blender/b1/towel-map.py
import os
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageChops

W, H = 512, 1088  # 0.26 m across and 0.55 m from hem to hem over the rail
pile = ImageOps.grayscale(Image.open('tools-project/blender/b1/maps/towel.png')).resize((W, W))
mean = sum(pile.getdata()) / (W * W)
pile = pile.point(lambda v: max(0, min(255, int(232 + (v - mean) * 1.15))))
cloth = Image.new('L', (W, H))
for y in range(0, H, W):
    cloth.paste(pile if y // W % 2 == 0 else ImageOps.flip(pile), (0, y))
towel = Image.merge('RGB', (cloth, cloth.point(lambda v: int(v * .97)), cloth.point(lambda v: int(v * .93))))

# Drawn as it hangs in front: the bottom of the canvas is the front hem.
ink = Image.new('RGB', (W, H), 'white')
d = ImageDraw.Draw(ink)
red = (184, 44, 48)
for low, high in ((H - 92, H - 62), (H - 50, H - 38), (H - 372, H - 354), (H - 342, H - 336), (38, 62)):
    d.rectangle((0, low, W, high), fill=red)
font = ImageFont.truetype(next(p for p in ('C:/Windows/Fonts/' + n for n in ('kaiu.ttf', 'mingliu.ttc', 'msjhbd.ttc', 'msjh.ttc', 'simkai.ttf', 'msyhbd.ttc')) if os.path.exists(p)), 98)
for i, ch in enumerate('祝君早安'):
    d.text((W * (.14 + .24 * i), H - 215), ch, font=font, fill=red, anchor='mm', stroke_width=1, stroke_fill=red)
for i in range(9):
    d.ellipse((24 + i * 56, H - 142, 44 + i * 56, H - 122), fill=(222, 120, 128))
# Washed thin: the print has faded unevenly and the pile shows through it; damp and grime gather at the hem.
import random
from PIL import ImageFilter
random.seed(4)
fade = Image.new('L', (8, 17))
fade.putdata([random.randint(5, 70) for _ in range(8 * 17)])
ink = Image.composite(Image.new('RGB', (W, H), 'white'), ink, fade.resize((W, H), Image.BICUBIC))
towel = ImageChops.multiply(towel, ink)
shade = Image.new('L', (W, H), 255)
s = ImageDraw.Draw(shade)
for low, high, tone in ((H - 30, H, 214), (0, 26, 220), (H - 34, H - 31, 190), (27, 30, 190)):
    s.rectangle((0, low, W, high), fill=tone)
for y in range(H - 260, H):
    s.line((0, y, W, y), fill=min(shade.getpixel((0, y)), 255 - (y - H + 260) // 9))
towel = ImageChops.multiply(towel, Image.merge('RGB', (shade, shade, shade)).filter(ImageFilter.GaussianBlur(1)))
ImageOps.flip(towel).save('tools-project/blender/b1/maps/small-hand-towel.png')
