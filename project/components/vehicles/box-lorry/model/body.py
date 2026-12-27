# The cargo box: corrugated side walls, extruded aluminium edge rails and posts, riveted, a crowned roof and a
# rear roll-up door of curved slats in its channels.
import math
import kit
from kit import face, grid, rbox, tube, lathe, stud

FRONT, REAR, FLOOR, TOP = 1.11, -2.95, 0.87, 2.88
WALL = 0.996


def side_uv(s):
    def uv(q):
        return [(((p[0] - REAR) if s > 0 else (FRONT + 0.04 - p[0])) / 4.1, (p[1] - 0.85) / 2.1) for p in q]
    return uv


def misc_uv(q):
    # Front wall, roof and rear door share one picture: roof above, door bottom left, front bottom right.
    xs = [p[0] for p in q]
    ys = [p[1] for p in q]
    if min(ys) > TOP - 0.06:
        return [((p[0] - REAR) / 4.1, 0.5 + (p[2] + 1.05) / 4.2) for p in q]
    if max(xs) < REAR + 0.2:
        return [((p[2] + 1.05) / 4.2, (p[1] - 0.85) / 4.2) for p in q]
    return [(0.5 + (1.05 - p[2]) / 4.2, (p[1] - 0.85) / 4.2) for p in q]


def walls():
    pitch = 0.29
    xs, off = [REAR + 0.06], [0.0]
    x = REAR + 0.16
    while x + 0.13 < FRONT - 0.1:
        for dx, d in ((0, 0.0), (0.025, 0.011), (0.085, 0.011), (0.11, 0.0)):
            xs.append(x + dx)
            off.append(d)
        x += pitch
    xs.append(FRONT - 0.06)
    off.append(0.0)
    for s in (-1, 1):
        rows = [[(px, y, s * (WALL + d)) for px, d in zip(xs, off)] for y in (FLOOR + 0.05, 1.3, 1.9, 2.4, TOP - 0.06)]
        grid('boxr' if s > 0 else 'boxl', rows, side_uv(s), flip=s < 0)
    for x, turn in ((FRONT, 1), (REAR + 0.03, -1)):
        zs = [-WALL, -0.6, -0.2, 0.2, 0.6, WALL]
        if turn > 0:
            rows = [[(x, y, z) for z in zs] for y in (FLOOR, 1.9, TOP - 0.04)]
            grid('boxm', rows, misc_uv, flip=True)
    # Roof: crowned, with seams across it.
    zs = [-1.0, -0.94, -0.7, -0.35, 0, 0.35, 0.7, 0.94, 1.0]
    height = lambda z: TOP - 0.035 + 0.05 * (1 - (z / 1.0) ** 4)
    xs = [REAR + 0.02, REAR + 1.0, REAR + 2.0, REAR + 3.0, FRONT]
    grid('boxm', [[(x, height(z), z) for x in xs] for z in zs], misc_uv, flip=True)
    for x in (REAR + 1.0, REAR + 2.0, REAR + 3.0):
        tube('alu', [(x, height(z) + 0.001, z) for z in zs[1:-1]], 0.012, 4)
    face('underside', [(REAR, FLOOR, -1.0), (FRONT, FLOOR, -1.0), (FRONT, FLOOR, 1.0), (REAR, FLOOR, 1.0)])
    for x in (-2.5, -1.9, -1.3, -0.7, -0.1, 0.5):
        rbox('chassis', (x, FLOOR - 0.045, 0), (0.07, 0.085, 1.9), 0.008, 1)


def rails():
    mid, long = (FRONT + REAR) / 2, FRONT - REAR
    for s in (-1, 1):
        rbox('alu', (mid, FLOOR + 0.015, s * 1.0), (long + 0.03, 0.11, 0.055), 0.016)
        rbox('alu', (mid, TOP - 0.035, s * 0.997), (long + 0.03, 0.085, 0.055), 0.024)
        for x in (FRONT - 0.035, REAR + 0.035):
            rbox('alu', (x, (FLOOR + TOP) / 2, s * 0.994), (0.085, TOP - FLOOR - 0.03, 0.07), 0.022)
        # Rivets along the rails and up the posts.
        for y, z in ((FLOOR + 0.015, 1.0275), (TOP - 0.035, 1.0245)):
            x = REAR + 0.16
            while x < FRONT - 0.1 and not kit.low:
                stud('alu', (x, y, s * z), (0, 0, s), 0.011, 0.007)
                x += 0.29 if kit.low else 0.145
        y = FLOOR + 0.16
        while y < TOP - 0.1 and not kit.low:
            for x in (FRONT - 0.035, REAR + 0.035):
                stud('alu', (x, y, s * 1.029), (0, 0, s), 0.011, 0.007)
            y += 0.16
        # Reflectors and small marker lamps on the bottom rail.
        for k in range(6):
            x = REAR + 0.3 + k * 0.11
            rbox('red' if k % 2 else 'white', (x, FLOOR + 0.015, s * 1.031), (0.108, 0.05, 0.006), 0.001, 1)
        rbox('amber', (FRONT - 0.3, FLOOR + 0.015, s * 1.034), (0.09, 0.05, 0.022), 0.012)
    # Cross rails, set in from the faces of the posts.
    for x in (REAR + 0.026, FRONT - 0.026):
        rbox('alu', (x, TOP - 0.04, 0), (0.06, 0.09, 1.96), 0.022)
        rbox('alu', (x, FLOOR + 0.012, 0), (0.06, 0.1, 1.96), 0.018)


def roll_door():
    zs = [-0.9, -0.45, 0, 0.45, 0.9]
    y = FLOOR + 0.07
    while y < TOP - 0.2:
        profile = [(0.03, 0), (0.008, 0.012), (0.0, 0.065), (0.008, 0.118), (0.03, 0.128)]
        rows = [[(REAR + dx, y + dy, z) for z in zs] for dx, dy in profile]
        grid('boxm', rows, misc_uv, flip=False)
        y += 0.129
    for s in (-1, 1):
        rbox('alu', (REAR + 0.048, (FLOOR + TOP) / 2, s * 0.945), (0.02, TOP - FLOOR - 0.08, 0.1), 0.004)
    # Head plate over the drum, side channels, lock rod, handle, hasp and grab strap.
    rbox('alu', (REAR + 0.012, TOP - 0.135, 0), (0.035, 0.11, 1.86), 0.01)
    for s in (-1, 1):
        rbox('black', (REAR + 0.004, 1.82, s * 0.915), (0.038, 1.9, 0.04), 0.008, 1)
    rbox('black', (REAR - 0.004, 1.02, 0), (0.012, 0.09, 1.78), 0.004, 1)
    tube('chrome', [(REAR - 0.025, 1.02, -0.55), (REAR - 0.025, 1.02, 0.3)], 0.012, 6)
    rbox('chrome', (REAR - 0.028, 1.0, 0.34), (0.022, 0.13, 0.075), 0.01)
    lathe('rust', (REAR - 0.035, 0.93, 0.34), (-1, 0, 0), [(0.03, 0), (0.028, 0.012), (0.001, 0.014)], 10)
    tube('cloth', [(REAR - 0.012, 1.14, -0.3), (REAR - 0.04, 1.02, -0.31), (REAR - 0.035, 0.86, -0.29)], 0.013, 4)
    # Step under the sill.
    rbox('alu', (REAR + 0.045, 0.72, 0), (0.16, 0.03, 1.3), 0.008, 1)
    for s in (-1, 1):
        rbox('chassis', (REAR + 0.11, 0.8, s * 0.55), (0.03, 0.15, 0.05), 0.006, 1)


def build():
    walls()
    rails()
    roll_door()
