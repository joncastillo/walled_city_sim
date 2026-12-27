# Draws the bus's pictures into ../paint/: the livery with its wear, and flat guides of the lettering.
#   python3 components/vehicles/double-decker/model/paint.py
# The lettering sheets (bus-letters, bus-advert) are guides until the owner's PC paints them; see ../README.md.
# Positions are in the model's metres (see build.py), so wear sits under the windows and behind the wheels.
import os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'paint')
rng = np.random.default_rng(1985)
random.seed(1985)

CREAM, RED = (226, 214, 172), (150, 34, 26)
GROUND, AXLES, ARCH = -.07, (-3.12, 3.31), .66
CJK = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
LATIN = '/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf'


def noise(w, h, cell, octaves=3):
    """Soft value noise in 0..1."""
    total, amp, out = 0, 1, np.zeros((h, w), np.float32)
    for o in range(octaves):
        c = max(1, cell >> o)
        small = rng.random((h // c + 2, w // c + 2)).astype(np.float32)
        big = np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w + c * 2, h + c * 2), Image.BICUBIC), np.float32) / 255
        out += big[:h, :w] * amp
        total += amp
        amp *= .55
    return out / total


def mix(base, colour, alpha):
    a = np.clip(alpha, 0, 1)[..., None]
    return base * (1 - a) + np.array(colour, np.float32) * a


class Sheet:
    """A patch of skin: u runs over [u0, u1] metres, v over [.25, 4.45] metres up."""

    def __init__(self, w, h, u0, u1):
        self.w, self.h, self.u0, self.u1 = w, h, u0, u1
        xs = np.linspace(u0, u1, w, dtype=np.float32)
        ys = np.linspace(4.45, .25, h, dtype=np.float32)
        self.X, self.Y = np.meshgrid(xs, ys)
        self.rgb = np.zeros((h, w, 3), np.float32) + CREAM
        self.rough = np.zeros((h, w), np.float32) + .30
        self.bump = Image.new('L', (w, h), 128)
        self.draw = ImageDraw.Draw(self.bump)

    def px(self, u):
        return (u - self.u0) / (self.u1 - self.u0) * self.w

    def py(self, y):
        return (4.45 - y) / 4.2 * self.h

    def stain(self, colour, alpha, rough=None):
        self.rgb = mix(self.rgb, colour, alpha)
        if rough is not None:
            a = np.clip(alpha, 0, 1)
            self.rough = self.rough * (1 - a) + rough * a

    def seams(self, us, ys, spans=((.3, 4.0),)):
        """Panel joints with a row of rivets on each side, cut into the bump and lightly soiled."""
        line = Image.new('L', (self.w, self.h), 0)
        d = ImageDraw.Draw(line)
        for u in us:
            for a, b in spans:
                x = self.px(u)
                self.draw.line([(x, self.py(b)), (x, self.py(a))], fill=60, width=2)
                d.line([(x, self.py(b)), (x, self.py(a))], fill=255, width=3)
                for y in np.arange(a + .05, b, .085):
                    for off in (-7, 7):
                        cx, cy = x + off, self.py(y)
                        self.draw.ellipse([cx - 2.4, cy - 2.4, cx + 2.4, cy + 2.4], fill=215)
                        d.point((cx, cy + 3), fill=190)
        for y in ys:
            yy = self.py(y)
            self.draw.line([(0, yy), (self.w, yy)], fill=65, width=2)
            d.line([(0, yy + 1), (self.w, yy + 1)], fill=255, width=2)
            for x in np.arange(self.u0 + .04, self.u1, .085):
                cx = self.px(x)
                self.draw.ellipse([cx - 2.2, yy - 8.2, cx + 2.2, yy - 3.8], fill=210)
        soil = np.asarray(line.filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255
        self.stain((86, 70, 48), soil * (.25 + .5 * noise(self.w, self.h, 40)))
        return soil

    def weather(self, windows=(), wheels=()):
        w, h, X, Y = self.w, self.h, self.X, self.Y
        broad, mid, fine = noise(w, h, 220), noise(w, h, 48), noise(w, h, 8, 2)
        # Uneven repainting and chalking; more sun fade toward the roof.
        self.rgb *= (1 + (broad - .5) * .07 + (fine - .5) * .035)[..., None]
        fade = np.clip((Y - 2.6) / 1.6, 0, 1)
        self.stain((222, 200, 176), fade * (.08 + .22 * mid) * (.5 + broad), rough=.55)
        # Grime washed down from the gutter, the window sills and the mouldings.
        streak = Image.new('L', (w, h), 0)
        d = ImageDraw.Draw(streak)
        starts = [(random.uniform(self.u0, self.u1), y, random.uniform(.08, .45)) for y in (3.96, 3.0, 2.40, 1.43, .92) for _ in range(int((self.u1 - self.u0) * 9))]
        for a, b, sill in windows:
            for u in (a, b):
                starts += [(u + random.uniform(-.02, .02), sill, random.uniform(.2, .6)) for _ in range(3)]
        for u, y, ln in starts:
            x, top = self.px(u), self.py(y)
            n = int(ln * h / 4.2)
            for i in range(0, n, 3):
                d.line([(x, top + i), (x + random.uniform(-.6, .6), top + i + 3)], fill=int(150 * (1 - i / n)), width=random.choice((1, 2, 2, 3)))
        s = np.asarray(streak.filter(ImageFilter.GaussianBlur(1.1)), np.float32) / 255
        self.stain((92, 78, 54), s * (.25 + .6 * mid), rough=.6)
        # Road film: thick on the skirt, thinning by the waist, spattered behind each wheel.
        low = np.clip((1.45 - Y) / 1.1, 0, 1)
        self.stain((112, 98, 74), low ** 1.6 * (.25 + .75 * mid) * .72, rough=.85)
        behind = np.zeros((h, w), np.float32)
        for u, back in wheels:
            du = (X - u) * back
            behind += np.exp(-((du - 1.0) / .55) ** 2) * np.clip((1.7 - Y) / 1.3, 0, 1)
        spots = np.clip((noise(w, h, 5, 1) - .55) * 5, 0, 1)
        self.stain((98, 82, 58), behind * (.2 + .8 * spots) * .6, rough=.9)
        self.stain((150, 134, 104), np.clip((noise(w, h, 3, 1) - .72) * 5, 0, 1) * low * .7, rough=.9)

    def chips(self, places, n):
        """Flaked paint down to primer and rust, with a brown run below the bigger ones."""
        layer = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for _ in range(n):
            u, y = random.choice(places)()
            x, yy = self.px(u), self.py(y)
            size = random.choice((1.2, 1.8, 2.5, 3, 4, 6.5))
            pts = [(x + size * random.uniform(.4, 1.5) * np.cos(t), yy + size * random.uniform(.3, 1.0) * np.sin(t)) for t in np.linspace(0, 6.28, 9)]
            d.polygon(pts, fill=(176, 168, 146, 255))
            inner = [(x + (p[0] - x) * .65, yy + (p[1] - yy) * .65 + .6) for p in pts]
            d.polygon(inner, fill=random.choice(((110, 58, 28, 255), (78, 44, 26, 255), (132, 80, 40, 255))))
            self.draw.polygon(pts, fill=92)
            if size > 3:
                for i in range(int(size * 5)):
                    d.point((x + random.uniform(-1, 1), yy + size * .5 + i), fill=(120, 70, 32, max(0, 120 - i * 5)))
        a = np.asarray(layer, np.float32)
        self.stain((0, 0, 0), np.zeros((self.h, self.w)))
        al = a[..., 3:] / 255
        self.rgb = self.rgb * (1 - al) + a[..., :3] * al
        self.rough = self.rough * (1 - al[..., 0]) + .7 * al[..., 0]

    def images(self):
        grain = noise(self.w, self.h, 4, 2)
        bump = np.asarray(self.bump.filter(ImageFilter.GaussianBlur(.8)), np.float32) + (grain - .5) * 7
        return (Image.fromarray(np.clip(self.rgb, 0, 255).astype(np.uint8)),
                Image.fromarray(np.clip(self.rough * 255, 0, 255).astype(np.uint8)),
                Image.fromarray(np.clip(bump, 0, 255).astype(np.uint8)))


def paint_red(s):
    red = (s.Y < .935) | (s.Y > 3.975)
    s.rgb[red] = RED
    # The roof edge has had the most sun.
    s.rgb = mix(s.rgb, (188, 92, 70), np.where(s.Y > 3.975, .2 + .35 * noise(s.w, s.h, 90), 0))


def windows_of(side):
    """(from, to, sill) in each side picture's own u (which runs to the viewer's right)."""
    out = [(-4.735 + i * 9.62 / 9, -4.735 + (i + 1) * 9.62 / 9 - .11, 3.02) for i in range(9)]
    low = [(-4.74, -3.78), (-3.68, -2.55), (-2.45, -1.47), (-1.37, -.47), (1.07, 1.96), (2.06, 2.95), (3.05, 3.86)] if side == 'L' \
        else [(-4.74, -3.66), (-3.56, -2.50), (-2.40, -1.38), (-1.28, -.28), (-.18, .84), (.94, 1.95), (2.05, 3.05), (3.15, 3.88)]
    out += [(a, b, 1.44) for a, b in low]
    return [(-b, -a, y) if side == 'L' else (a, b, y) for a, b, y in out]


def flank(side):
    # u = -x on the kerb side, x on the offside; both pictures run to the viewer's right.
    k = -1 if side == 'L' else 1
    s = Sheet(2048, 1024, -5.2, 5.2)
    paint_red(s)
    wheels = [(k * a, -k) for a in AXLES]
    pillars = [k * (-4.79 + i * 9.62 / 9) for i in range(10)]
    s.seams(pillars, (.62, 2.42), spans=((.31, .92), (.95, 1.40), (2.44, 2.98), (3.9, 3.96)))
    s.weather(windows=windows_of(side), wheels=wheels)
    arch = lambda: (lambda u, t: (u + ARCH * np.cos(t), GROUND + .525 + ARCH * np.sin(t)))(k * random.choice(AXLES), random.uniform(.05, 3.09))
    skirt = lambda: (random.uniform(-5.1, 5.1), .31 + random.random() ** 2 * .2)
    joint = lambda: (random.choice(pillars) + random.uniform(-.03, .03), random.uniform(.35, 2.9))
    gutter = lambda: (random.uniform(-5.1, 5.1), random.choice((.93, 2.42, 3.97)) + random.uniform(-.03, .03))
    s.chips([arch, arch, skirt, skirt, joint, gutter], 260)
    # A few scrapes from kerbs and barrows along the skirt.
    im = Image.fromarray(np.clip(s.rgb, 0, 255).astype(np.uint8)).convert('RGBA')
    over = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    for _ in range(26):
        u, y = random.uniform(-5, 5), random.uniform(.36, .8)
        x, yy, ln = s.px(u), s.py(y), random.uniform(20, 140)
        for j in range(random.randint(2, 5)):
            d.line([(x, yy + j * 3), (x + ln * random.uniform(.5, 1), yy + j * 3 + random.uniform(-4, 4))], fill=random.choice(((208, 196, 170, 110), (60, 40, 30, 90))), width=1)
    s.rgb = np.asarray(Image.alpha_composite(im, over).convert('RGB'), np.float32)
    return s.images()


def end(front):
    s = Sheet(512, 1024, -1.25, 1.25)
    paint_red(s)
    s.seams((-.99, 0, .99) if not front else (-1.0, 1.0), (.62, 2.42), spans=((.95, 1.40), (2.9, 3.0)))
    s.weather(windows=[(-.985, -.045, 3.02), (.045, .985, 3.02), (-.9, .9, 1.42)])
    if not front:
        # The tail drags up the most dust.
        s.stain((104, 90, 66), np.clip((2.1 - s.Y) / 1.6, 0, 1) * (.15 + .55 * noise(s.w, s.h, 40)), rough=.85)
    low = lambda: (random.uniform(-1.2, 1.2), .3 + random.random() ** 2 * .5)
    edge = lambda: (random.choice((-1, 1)) * random.uniform(1.02, 1.2), random.uniform(.4, 3.9))
    s.chips([low, low, edge], 130)
    return s.images()


def roof():
    w, h = 1024, 256
    broad, mid, fine = noise(w, h, 110), noise(w, h, 24), noise(w, h, 5, 2)
    rgb = np.zeros((h, w, 3), np.float32) + (160, 52, 40)
    rgb = mix(rgb, (200, 122, 100), np.clip(broad * 1.5 - .35, 0, .8))      # chalked by the sun
    rgb = mix(rgb, (92, 70, 54), np.clip((mid - .55) * 3, 0, .7))           # soot and dried rain
    rgb *= (1 + (fine - .5) * .16)[..., None]
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for i in range(10):
        x = (.04 + i * .1) * w
        d.line([(x, 0), (x, h)], fill=(108, 40, 32), width=2)
        for y in range(5, h, 9):
            d.ellipse([x + 3, y, x + 6, y + 3], fill=(176, 92, 74))
    return im


def font(path, size):
    return ImageFont.truetype(path, size, index=4 if path == CJK else 0) if path == CJK else ImageFont.truetype(path, size)


def centred(d, box, text, f, fill):
    l, t, r, b = d.textbbox((0, 0), text, font=f)
    x0, y0, x1, y1 = box
    d.text(((x0 + x1 - (r - l)) / 2 - l, (y0 + y1 - (b - t)) / 2 - t), text, font=f, fill=fill)


def letters():
    im = Image.new('RGB', (1024, 512), (20, 19, 16))
    d = ImageDraw.Draw(im)
    # Destination blind: Chinese over English, white on black.
    centred(d, (0, 8, 720, 128), '尖沙咀碼頭', font(CJK, 104), (232, 228, 206))
    centred(d, (0, 132, 720, 196), 'TSIM SHA TSUI FERRY', font(LATIN, 54), (232, 228, 206))
    centred(d, (736, 0, 1008, 200), '1A', font(LATIN, 180), (232, 228, 206))
    # Front plate: black on white. Rear plate: black on yellow.
    for box, ground in (((0, 256, 440, 356), (232, 232, 224)), ((0, 372, 440, 484), (226, 178, 40))):
        d.rectangle(box, fill=ground, outline=(30, 28, 24), width=5)
        centred(d, box, 'CK 2471', font(LATIN, 88), (22, 20, 16))
    # Fleet number: red on the body's cream.
    d.rectangle((440, 256, 680, 316), fill=CREAM)
    centred(d, (440, 256, 680, 316), 'G 217', font(LATIN, 52), RED)
    return im


def advert():
    w, h = 2048, 164
    im = Image.new('RGB', (w, h), (22, 88, 72))
    d = ImageDraw.Draw(im)
    d.rectangle((8, 8, w - 9, h - 9), outline=(232, 204, 128), width=5)
    centred(d, (40, 0, 880, h), '維港港式奶茶', font(CJK, 108), (244, 218, 150))
    centred(d, (900, 4, 1700, 100), 'HARBOUR MILK TEA', font(LATIN, 96), (240, 236, 218))
    centred(d, (900, 100, 1700, 154), '香滑濃郁  一啖難忘', font(CJK, 40), (240, 236, 218))
    # A cup and saucer.
    d.ellipse((1760, 108, 1990, 146), fill=(236, 232, 214))
    d.pieslice((1800, 6, 1950, 132), 0, 180, fill=(240, 236, 220))
    d.ellipse((1800, 56, 1950, 84), fill=(150, 92, 48))
    d.arc((1928, 72, 1976, 112), 260, 100, fill=(240, 236, 220), width=10)
    # Faded and weathered like the panels around it.
    a = np.asarray(im, np.float32)
    a = mix(a, (176, 168, 140), noise(w, h, 90) * .28)
    a = mix(a, (90, 76, 52), np.clip((noise(w, h, 6, 2) - .62) * 3, 0, .5))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def save(im, name, q=88):
    im.save(os.path.join(OUT, name), quality=q, method=6)


os.makedirs(OUT, exist_ok=True)
L, R = flank('L'), flank('R')
F, B = end(True), end(False)
for i, name in enumerate(('bus-side', 'bus-side-rough', 'bus-side-normal')):
    mode = L[i].mode
    both = Image.new(mode, (2048, 2048))
    both.paste(L[i], (0, 0))
    both.paste(R[i], (0, 1024))
    ends = Image.new(mode, (1024, 1024))
    ends.paste(F[i], (0, 0))
    ends.paste(B[i], (512, 0))
    stem = name.replace("-normal", "-bump")
    save(both, stem + '.webp', 86 if i == 0 else 80)
    save(ends, stem.replace('side', 'ends') + '.webp', 86 if i == 0 else 80)
save(roof(), 'bus-roof.webp')
save(letters(), 'bus-letters.webp', 92)
save(advert(), 'bus-advert.webp', 90)
