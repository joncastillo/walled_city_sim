# The refrigerator door (from P-H3-Image paint in .local/reviews/b1-home-obj), the counter top, badge and carrier
# print. The other maps are drawn by acu_plain.py.
#   python tools-project/blender/b1/acu_maps.py
from PIL import Image, ImageDraw, ImageFont
import os
here = os.path.dirname(__file__); src = '.local/reviews/b1-home-obj'; out = os.path.join(here, 'maps')
def open_(name, size): return Image.open(os.path.join(src, name + '.png')).convert('RGB').resize(size, Image.LANCZOS)
def save(im, name): im.save(os.path.join(out, 'acu-' + name + '.jpg'), quality=88)
from PIL import ImageEnhance, ImageFilter
import random
rng = random.Random(5)
def stain(im, spots, colour, strength, size):
    layer = Image.new('L', im.size, 0); d = ImageDraw.Draw(layer)
    for x, y in spots:
        r = rng.randint(size // 3, size)
        d.ellipse((x - r, y - r, x + r, y + r), fill=int(255 * strength * rng.uniform(.4, 1)))
    return Image.composite(Image.new('RGB', im.size, colour), im, layer.filter(ImageFilter.GaussianBlur(size / 3)))
fridge = open_('fridge', (384, 768))
# Grime where hands go by the latch, rust at the hinge side and corners.
fridge = stain(fridge, [(330 + rng.randint(-25, 25), 330 + rng.randint(-90, 90)) for _ in range(30)], (104, 88, 60), .35, 26)
fridge = stain(fridge, [(rng.choice((6, 14, 370, 378)), rng.choice((8, 40, 700, 745, 760)) + rng.randint(-8, 8)) for _ in range(36)], (120, 66, 30), .9, 12)
# A legible 福 over the painted character: lettering is set, not painted.
d = ImageDraw.Draw(fridge)
d.rectangle((143, 100, 260, 217), fill=(180, 34, 28))
d.text((201, 158), '福', font=ImageFont.truetype('C:/Windows/Fonts/kaiu.ttf' if os.path.exists('C:/Windows/Fonts/kaiu.ttf') else 'C:/Windows/Fonts/msjh.ttc', 58), fill=(222, 182, 88), anchor='mm')
save(fridge, 'fridge')
top = Image.new('RGB', (512, 384), (168, 163, 148))
top = stain(top, [(rng.randint(0, 511), rng.randint(0, 383)) for _ in range(260)], (112, 92, 58), .5, 14)
top = stain(top, [(rng.randint(40, 300), rng.randint(0, 120)) for _ in range(40)], (58, 42, 24), .7, 30)
save(top, 'top')
# The supermarket's printed panel, as on the carrier in References study-6.
shop = Image.new('RGB', (384, 192), (214, 196, 120)); d = ImageDraw.Draw(shop)
d.rectangle((150, 12, 234, 84), fill=(176, 36, 32)); d.text((192, 48), '惠康', font=ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 34), fill=(240, 222, 170), anchor='mm')
d.text((192, 122), 'WELLCOME', font=ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf', 54), fill=(176, 36, 32), anchor='mm')
d.text((192, 168), 'the Supermarket', font=ImageFont.truetype('C:/Windows/Fonts/ariali.ttf', 22), fill=(176, 36, 32), anchor='mm')
save(shop, 'wellcome')
# A label strip for the set's badge and the fridge's.
badge = Image.new('RGB', (256, 64), (176, 176, 166)); d = ImageDraw.Draw(badge)
d.text((128, 32), '樂聲牌', font=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 40), fill=(36, 34, 30), anchor='mm'); save(badge, 'badge')
