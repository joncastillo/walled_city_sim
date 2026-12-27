# Old green gloss on the landing doorway's lining, painted by height: v runs floor (0) to 2.1 m, so kicks at the
# foot and hands at waist height strip it hard while the head keeps most of its paint.
#   python3 tools-project/blender/b1/frame-maps.py
import math, random
from PIL import Image, ImageDraw, ImageFilter

W, H, S, TALL = 1024, 2048, 2, 2.1
rnd = random.Random(38)


def clouds(cells_x, cells_y):
    small = Image.new('L', (cells_x, cells_y))
    small.putdata([rnd.randrange(256) for _ in range(cells_x * cells_y)])
    return small.resize((W, H), Image.BICUBIC)


def wear(y):
    """How much paint has gone at y metres above the floor."""
    return .12 + .88 * math.exp(-(y / .32) ** 2) + .75 * math.exp(-((y - 1.05) / .17) ** 2)


base = Image.new('RGB', (W, H), (50, 68, 52))
# Coats of different age, and brush streaks running down them.
base = Image.composite(Image.new('RGB', (W, H), (68, 88, 68)), base, clouds(5, 10))
base = Image.composite(Image.new('RGB', (W, H), (38, 50, 38)), base, clouds(120, 14).point(lambda v: max(0, v - 120)))
layers = [Image.new('L', (W * S, H * S), 0) for _ in range(2)]
pens = [ImageDraw.Draw(m) for m in layers]
patch = clouds(7, 16).load()


def blob(x, y, rx, ry):
    n = 40
    ring = []
    raw = [rnd.uniform(.2, 1.4) for _ in range(n)]
    for k in range(n):
        t = math.tau * k / n
        # Lobes and bays, not star points: neighbours share their reach, with a fine ragged edge on top.
        r = sum(raw[(k + d) % n] for d in range(-3, 4)) / 7 * rnd.uniform(.9, 1.1)
        ring.append((x + math.cos(t) * rx * r, y + math.sin(t) * ry * r))
    pens[0].polygon([(a * S, b * S) for a, b in ring], fill=255)
    # The primer shows as a rim round the barer wood.
    pens[1].polygon([((x + (a - x) * .62) * S, (y + (b - y) * .7) * S) for a, b in ring], fill=255)


made = 0
while made < 650:
    x, y = rnd.uniform(0, W), rnd.uniform(0, H)
    metres = (1 - y / H) * TALL
    if rnd.random() > wear(metres) * (patch[int(x), int(y)] / 255) ** 2.2 * 1.8:
        continue
    made += 1
    size = 2 + 22 * rnd.random() ** 3
    tall = size * rnd.uniform(1, 3.2)
    blob(x, y, size, tall)
    for _ in range(rnd.randrange(6)):
        blob(x + rnd.gauss(0, size * 1.6), y + rnd.gauss(0, tall), size * .25, size * .5)
chip, wood = [m.resize((W, H), Image.LANCZOS) for m in layers]
base.paste((142, 130, 102), mask=chip)
base = Image.composite(Image.composite(Image.new('RGB', (W, H), (106, 80, 54)), Image.new('RGB', (W, H), (66, 46, 30)), clouds(90, 60)), base, wood)
# Scuffs at boot height and a few long scrapes where loads went through.
pen = ImageDraw.Draw(base)
for _ in range(260):
    metres = abs(rnd.gauss(0, .22)) if rnd.random() < .8 else rnd.uniform(.5, 1.3)
    x, y = rnd.uniform(0, W), (1 - metres / TALL) * H
    dx, dy = rnd.uniform(-40, 40), rnd.uniform(-14, 14)
    pen.line([(x, y), (x + dx, y + dy)], fill=rnd.choice([(24, 24, 18), (30, 28, 20), (132, 122, 100)]), width=rnd.choice((1, 1, 2, 3)))
grime = Image.new('L', (W, H))
grime.putdata([int(150 * math.exp(-((1 - (i // W) / H) * TALL / .28) ** 2)) for i in range(W * H)])
base.paste((34, 29, 20), mask=grime)
grain = Image.effect_noise((W, H), 18).convert('L')
base = Image.blend(base, Image.merge('RGB', (grain, grain, grain)), .08)
base.filter(ImageFilter.GaussianBlur(.6)).save('tools-project/blender/b1/maps/frame_flat.png', optimize=True)
