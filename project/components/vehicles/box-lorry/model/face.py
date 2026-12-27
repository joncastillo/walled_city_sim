# The front of the 1987 Elf: black name band with the maker's letters, corner indicators, four rectangular lamps with
# reflector and fluted lens, two grille openings, the grey steel bumper, plates, and the two mirrors on their stalks.
import math
import bpy
from mathutils import Vector
import kit
from kit import face, grid, rbox, tube, lathe, disc
from cab import front_x, taper, on_front, side_z, HALF

FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def plate_on_front(mat, z0, z1, y0, y1, out, n=10):
    # A thin raised panel following the bow of the front, with its edges turned in.
    zs = [z0 + (z1 - z0) * k / n for k in range(n + 1)]
    top = [on_front(z, y1, out) for z in zs]
    bot = [on_front(z, y0, out) for z in zs]
    grid(mat, [bot, top], flip=True)
    grid(mat, [[on_front(z, y1, -0.004) for z in zs], top])
    grid(mat, [bot, [on_front(z, y0, -0.004) for z in zs]])
    for z, turn in ((z0, 1), (z1, -1)):
        q = [on_front(z, y0, -0.004), on_front(z, y0, out), on_front(z, y1, out), on_front(z, y1, -0.004)]
        face(mat, q[::turn])


def letters(text, height, centre_z, y, out, mat, spread=1.0):
    # Raised letters cut from a bold sans and laid on the front.
    curve = bpy.data.curves.new('t', 'FONT')
    curve.body = text
    curve.font = bpy.data.fonts.load(FONT, check_existing=True)
    curve.size = height / 0.73
    curve.align_x = 'CENTER'
    curve.space_character = spread
    curve.resolution_u = 2 if kit.low else 3
    obj = bpy.data.objects.new('t', curve)
    bpy.context.scene.collection.objects.link(obj)
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        pts = []
        for i in tri.vertices:
            v = mesh.vertices[i].co
            z = centre_z - v.x
            pts.append(on_front(z, y + v.y, out))
        face(mat, pts)
    bpy.data.objects.remove(obj)


def headlamp(z):
    y, w, h = 0.815, 0.2, 0.135
    # The whole lamp stands clear of the bowed skin, which would otherwise show through the dish.
    x = on_front(z, y)[0] + 0.012
    zz = z * taper(y)
    # Black bezel: a rounded frame standing off the skin.
    ring = kit.round_rect(y, zz, h + 0.024, w + 0.024, 0.022)
    tube('black', [(x + 0.022, a, b) for a, b in ring], 0.014, 6, closed=True)
    # Reflector: a dish from the rim down to the bulb.
    rows = []
    for depth, k in ((0.024, 1.0), (0.015, 0.9), (0.006, 0.74), (0.0, 0.52), (-0.004, 0.14)):
        loop = kit.round_rect(y, zz, h * k, w * k, min(0.02, h * k / 2.2))
        rows.append([(x + depth, a, b) for a, b in loop + loop[:1]])
    grid('reflector', rows, flip=True)
    disc('reflector', (x - 0.0035, y, zz), (1, 0, 0), 0.02, 10)
    lathe('bulb', (x, y, zz), (1, 0, 0), [(0.01, 0), (0.008, 0.01), (0.001, 0.013)], 10)
    # Fluted lens, a little domed.
    cols = 6 if kit.low else 24
    lens = []
    for j in range(5):
        t = j / 4
        row = []
        for i in range(cols + 1):
            s = i / cols
            dome = 0.012 * math.sin(math.pi * (0.12 + 0.76 * t)) * math.sin(math.pi * (0.12 + 0.76 * s))
            flute = 0 if kit.low else 0.0018 * (i % 2)
            row.append((x + 0.026 + dome + flute, y - h / 2 + h * t, zz + w / 2 - w * s))
        lens.append(row)
    grid('lens', lens)


def corner_lamp(s):
    # Amber indicator wrapping the corner at the height of the band.
    y0, y1 = 1.015, 1.145
    cz = HALF - 0.15
    pts = []
    for k in range(6):
        a = math.radians(8 + 80 * k / 5)
        pts.append((2.875 - 0.15 + 0.172 * math.cos(a), s * (cz + 0.172 * math.sin(a))))
    back = front_x(cz, 1.08) - 2.875
    rows = [[(x + back * (1 - i / 5), y, z * taper(y)) for i, (x, z) in enumerate(pts)] for y in (y0, y0 + 0.012, y1 - 0.012, y1)]
    for k in (0, 3):
        rows[k] = [(2.725 + (p[0] - 2.725) * 0.9, p[1], s * cz + (p[2] - s * cz) * 0.9) for p in rows[k]]
    grid('amber', rows, flip=s > 0)
    for y in (1.05, 1.08, 1.11):
        tube('amber', [(p[0] + 0.001, y, p[2]) for p in rows[1]], 0.004, 4)


def band_and_grille():
    plate_on_front('black', -0.83, 0.83, 1.01, 1.15, 0.008, 20)
    # Fine louvres either side of the name.
    for z0, z1 in ((-0.79, -0.44), (0.44, 0.79)):
        for y in (1.05, 1.1) if kit.low else (1.04, 1.062, 1.084, 1.106):
            tube('plastic', [on_front(z0, y, 0.013), on_front(z1, y, 0.013)], 0.006, 5)
    letters('ISUZU', 0.108, 0.0, 1.027, 0.0125, 'badge', 1.12)
    letters('ELF', 0.06, -0.6, 1.18, 0.006, 'badge', 1.05)
    # Small red maker's crest.
    plate_on_front('red', -0.032, 0.032, 0.9, 0.955, 0.01, 2)
    letters('M', 0.03, 0, 0.912, 0.012, 'badge')
    # Two dark openings with slats.
    for z0, z1 in ((-0.34, -0.025), (0.025, 0.34)):
        plate_on_front('cavity', z0, z1, 0.745, 0.88, 0.003, 4)
        for y in (0.79, 0.84) if kit.low else (0.77, 0.8, 0.83, 0.857):
            tube('black', [on_front(z0, y, 0.01), on_front((z0 + z1) / 2, y, 0.01), on_front(z1, y, 0.01)], 0.006, 5)
        for k in range(1, 4):
            z = z0 + (z1 - z0) * k / 4
            tube('black', [on_front(z, 0.75, 0.012), on_front(z, 0.875, 0.012)], 0.004, 4)


def bumper():
    # A pressed steel bar, curved back at its ends, with a lip top and bottom.
    zs = [-0.985, -0.97, -0.93, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 0.93, 0.97, 0.985]
    face_x = lambda z: 2.95 - 0.02 * (z / 0.85) ** 2 - max(0, abs(z) - 0.85) ** 1.5 * 3.2
    profile = [(-0.19, 0.45), (-0.05, 0.445), (-0.008, 0.465), (0, 0.5), (-0.001, 0.62), (-0.012, 0.66), (-0.05, 0.685), (-0.13, 0.69)]
    rows = [[(face_x(z) + dx, y, z) for z in zs] for dx, y in profile]
    grid('bumper', rows, flip=True)
    for z, turn in ((zs[0], -1), (zs[-1], 1)):
        face('bumper', [(face_x(z) + dx, y, z) for dx, y in profile][::turn])
    for z in (-0.3, 0.3):
        rbox('cavity', (face_x(z) - 0.012, 0.545, z), (0.03, 0.055, 0.14), 0.012)
    for z in (-0.68, 0.68):
        x = face_x(z)
        rbox('black', (x - 0.008, 0.545, z), (0.03, 0.085, 0.235), 0.012)
        rbox('fog', (x + 0.006, 0.545, z), (0.022, 0.065, 0.21), 0.009)
    q = [(2.958, 0.49, 0.215), (2.958, 0.49, -0.215), (2.958, 0.605, -0.215), (2.958, 0.605, 0.215)]
    face('plate_f', q, [(0, 0), (1, 0), (1, 1), (0, 1)])
    rbox('black', (2.951, 0.5475, 0), (0.01, 0.135, 0.45), 0.004, 1)
    # Valance and towing eye under the bar.
    rbox('underside', (2.74, 0.47, 0), (0.06, 0.12, 1.6), 0.02, 1)
    tube('chassis', [(2.77, 0.44, 0.47), (2.89, 0.42, 0.47), (2.89, 0.42, 0.55), (2.77, 0.44, 0.55)], 0.013, 6)


def mirrors():
    for s in (-1, 1):
        foot = (2.74 - 0.03, 1.38, s * 0.985)
        head = (2.9, 1.56, s * 1.15)
        tube('black', [foot, (2.83, 1.385, s * 1.06), (2.9, 1.45, s * 1.14), head, (2.9, 1.9, s * 1.16), (2.82, 1.99, s * 1.08),
                       (2.62, 2.0, s * 0.95)], 0.013, 7)
        rbox('black', (2.725, 1.37, s * 0.985), (0.07, 0.1, 0.03), 0.01)
        rbox('plastic', (2.9, 1.72, s * 1.19), (0.075, 0.33, 0.175), 0.035, 3)
        x = 2.9 - 0.039
        face('mirror', [(x, 1.575, s * 1.19 - 0.072), (x, 1.575, s * 1.19 + 0.072), (x, 1.865, s * 1.19 + 0.072),
                        (x, 1.865, s * 1.19 - 0.072)])
    # The small round kerb mirror low on the passenger side.
    tube('black', [(2.82, 1.45, -1.1), (2.97, 1.43, -1.15)], 0.009, 5)
    lathe('black', (2.99, 1.43, -1.16), (-0.8, 0, 0.6), [(0.001, -0.035), (0.05, -0.025), (0.082, 0), (0.076, 0.008)], 20)
    disc('mirror', Vector((2.99, 1.43, -1.16)) + Vector((-0.8, 0, 0.6)) * 0.006, (-0.8, 0, 0.6), 0.076, 20)


def extras():
    # Marker lamps over the screen and a whip aerial.
    for z in (-0.55, 0, 0.55):
        x = front_x(z, 2.16) - 0.02
        rbox('amber', (x - 0.02, 2.215, z), (0.07, 0.035, 0.11), 0.016)
    tube('chrome', [(2.6, 2.16, -0.92), (2.56, 2.42, -0.95), (2.42, 2.75, -0.96)], 0.0035, 4)


def build():
    band_and_grille()
    for z in (-0.79, -0.56, 0.56, 0.79):
        headlamp(z)
    for s in (-1, 1):
        corner_lamp(s)
    bumper()
    mirrors()
    extras()
