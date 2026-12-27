# Cloth for the 3/F sewing workshop: printed and woven fabrics with weave, creases' shading and wear, tiling at 30 cm.
#   python tools-project/blender/b1/sewing-maps.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
N = 512
rng = np.random.default_rng(1983)


def noise(cells_x, cells_y):
    """Tiling value noise 0..1."""
    g = rng.random((cells_y, cells_x))
    def axis(n, c):
        f = np.arange(n) * c / n
        i = f.astype(int)
        t = f - i
        return i % c, (i + 1) % c, t * t * (3 - 2 * t)
    x0, x1, tx = axis(N, cells_x)
    y0, y1, ty = axis(N, cells_y)
    top = g[np.ix_(y0, x0)] * (1 - tx) + g[np.ix_(y0, x1)] * tx
    low = g[np.ix_(y1, x0)] * (1 - tx) + g[np.ix_(y1, x1)] * tx
    return top * (1 - ty[:, None]) + low * ty[:, None]


def solid(color):
    return np.zeros((N, N, 3)) + np.array(color, float)


def finish(a, name, twill=False, slub=1.0):
    y, x = np.mgrid[0:N, 0:N]
    if twill:
        weave = np.sin((x + y * 1.0) * 2 * np.pi * 128 / N) * 9
    else:
        warp, weft = np.sin(x * 2 * np.pi * 128 / N), np.sin(y * 2 * np.pi * 128 / N)
        weave = warp * weft * 10
    a = a + weave[..., None]
    a += ((noise(128, 5) - .5) * 20 + (noise(5, 128) - .5) * 20)[..., None] * slub
    a += ((noise(256, 256) - .5) * 16)[..., None]
    # Washing has faded it unevenly and hands have left a little grime.
    a *= (.9 + noise(3, 3) * .12 + noise(11, 11) * .08)[..., None]
    grime = np.clip(noise(6, 6) * noise(17, 17) * 2.2 - .7, 0, 1)
    a = a * (1 - .25 * grime[..., None]) + np.array((74, 60, 40)) * .25 * grime[..., None]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'sw-%s.png' % name))


def printed(ground, draw):
    """draw(d, x, y) paints one motif; motifs near an edge are repeated across it, so the tile has no seam."""
    im = Image.new('RGB', (N, N), ground)
    d = ImageDraw.Draw(im)
    draw(d)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), float)


def flowers(petals, leaf, heart, size, count):
    def draw(d):
        side = int(count ** .5)
        for i in range(side):
            for j in range(side):
                cx = (i + .5 * (j % 2)) * N / side + rng.uniform(-14, 14)
                cy = j * N / side + rng.uniform(-14, 14)
                r = size * rng.uniform(.8, 1.2)
                turn = rng.uniform(0, 6.3)
                petal = petals[(i + j) % len(petals)]
                for ox in (-N, 0, N):
                    for oy in (-N, 0, N):
                        x, y = cx + ox, cy + oy
                        for k, a in enumerate((turn + 2.4, turn + 3.9)):
                            lx, ly = x + np.cos(a) * r * 1.7, y + np.sin(a) * r * 1.7
                            d.ellipse((lx - r * .7, ly - r * .35, lx + r * .7, ly + r * .35), fill=leaf)
                        for k in range(5):
                            a = turn + k * 1.2566
                            px, py = x + np.cos(a) * r * .72, y + np.sin(a) * r * .72
                            d.ellipse((px - r * .55, py - r * .55, px + r * .55, py + r * .55), fill=petal)
                        d.ellipse((x - r * .36, y - r * .36, x + r * .36, y + r * .36), fill=heart)
    return draw


finish(printed((226, 214, 188), flowers([(166, 52, 44), (196, 98, 80)], (96, 116, 78), (214, 170, 74), 22, 49)), 'floral')
finish(printed((52, 74, 96), flowers([(216, 206, 190), (178, 120, 128)], (98, 124, 112), (190, 150, 82), 15, 81)), 'floralblue')
x = np.arange(N)
a = solid((214, 208, 194))
for start, wide, col in ((0, 14, (70, 98, 136)), (22, 3, (70, 98, 136)), (40, 3, (150, 74, 62))):
    a[:, (x % 64 >= start) & (x % 64 < start + wide)] = col
finish(a, 'stripe')
a = solid((210, 204, 186))
band = (x % 48) < 24
a[:, band] = a[:, band] * .5 + np.array((74, 112, 84)) * .5
a[band, :] = a[band, :] * .5 + np.array((74, 112, 84)) * .5
finish(a, 'check')
def dots(d):
    for i in range(12):
        for j in range(12):
            cx, cy = (i + .5 * (j % 2)) * N / 12, (j + .5) * N / 12
            for ox in (-N, 0, N):
                d.ellipse((cx + ox - 8, cy - 8, cx + ox + 8, cy + 8), fill=(216, 208, 192))
finish(printed((126, 44, 40), dots), 'dots')
finish(solid((216, 210, 196)), 'white', slub=.7)
finish(solid((150, 130, 96)), 'khaki', twill=True)
finish(solid((66, 86, 114)), 'denim', twill=True, slub=1.6)
finish(solid((190, 134, 128)), 'rose')
finish(solid((110, 138, 112)), 'sage')
finish(solid((176, 144, 82)), 'ochre')
finish(solid((132, 106, 72)), 'burlap', slub=2.6)
card = solid((138, 108, 74)) + ((noise(64, 4) - .5) * 14)[..., None] + ((noise(200, 200) - .5) * 22)[..., None]
card *= (.86 + noise(4, 4) * .2 + noise(13, 13) * .08)[..., None]
damp = np.clip(noise(3, 5) * noise(9, 9) * 3 - 1.1, 0, 1)
card = card * (1 - .4 * damp[..., None]) + np.array((80, 58, 36)) * .4 * damp[..., None]
Image.fromarray(np.clip(card, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'sw-cardboard.png'))
a = solid((206, 200, 186))
a[:, (x % 256) < 128] = (62, 96, 130)
finish(a, 'awning', slub=1.3)
print('ok')
