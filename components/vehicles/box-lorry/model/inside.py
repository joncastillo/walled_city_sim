# Behind the glass, right-hand drive: floor, dashboard with its instrument hood, wheel and column, gear lever,
# three-seat bench with a towel over the driver's back, and what a driver leaves lying about.
import math
import kit
from kit import face, grid, rbox, tube, lathe


def build():
    rbox('underside', (2.0, 1.02, 0), (1.55, 0.05, 1.82), 0.01, 1)
    # Lower door trim hides the skin's inner face.
    for s in (-1, 1):
        rbox('trim', (2.0, 1.25, s * 0.93), (1.3, 0.42, 0.03), 0.012, 1)
        rbox('black', (1.95, 1.34, s * 0.9), (0.42, 0.05, 0.05), 0.02)
    rbox('trim', (1.23, 1.4, 0), (0.03, 0.9, 1.84), 0.01, 1)
    # The back wall round its small window.
    rbox('liner', (1.232, 2.1, 0), (0.026, 0.1, 1.76), 0.01, 1)
    for s in (-1, 1):
        rbox('liner', (1.232, 1.95, s * 0.66), (0.026, 0.2, 0.44), 0.01, 1)
    rbox('black', (1.228, 1.95, 0), (0.012, 0.2, 0.88), 0.004, 1)
    # Dashboard: a rounded top, a face below, the cluster hood ahead of the wheel.
    rbox('dash', (2.6, 1.44, 0), (0.3, 0.14, 1.84), 0.06)
    rbox('dash', (2.56, 1.24, 0), (0.16, 0.3, 1.8), 0.04)
    rbox('black', (2.475, 1.3, -0.1), (0.02, 0.12, 0.34), 0.008)
    for z in (-0.19, -0.1, -0.01):
        lathe('chrome', (2.46, 1.3, z), (-1, 0, 0), [(0.02, 0), (0.017, 0.012), (0.001, 0.014)], 10)
    rbox('dash', (2.51, 1.52, 0.48), (0.17, 0.11, 0.42), 0.05)
    for z in (0.4, 0.56):
        lathe('black', (2.423, 1.52, z), (-1, 0, 0), [(0.055, 0), (0.05, 0.008), (0.001, 0.008)], 16)
        tube('badge', [(2.413, 1.52, z), (2.413, 1.55, z + 0.022)], 0.0025, 3)
    # Steering wheel, nearly flat as on a forward-control lorry.
    c, tilt = (2.24, 1.53, 0.48), math.radians(30)
    ring = []
    for k in range(kit.steps(28, 16)):
        a = k / kit.steps(28, 16) * 6.28319
        r = 0.215
        ring.append((c[0] + math.cos(a) * r * math.cos(tilt), c[1] + math.cos(a) * r * math.sin(tilt), c[2] + math.sin(a) * r))
    tube('black', ring, 0.016, 8, closed=True)
    for a in (0.0, 2.3, -2.3):
        end = (c[0] + math.cos(a) * 0.21 * math.cos(tilt), c[1] + math.cos(a) * 0.21 * math.sin(tilt), c[2] + math.sin(a) * 0.21)
        tube('black', [(c[0], c[1] - 0.02, c[2]), end], 0.014, 6)
    rbox('plastic', (c[0], c[1] - 0.02, c[2]), (0.1, 0.05, 0.11), 0.02)
    tube('black', [(c[0], c[1] - 0.02, c[2]), (2.52, 1.14, c[2])], 0.028, 8)
    tube('chrome', [(2.33, 1.04, 0.08), (2.27, 1.36, 0.1)], 0.011, 6)
    rbox('black', (2.27, 1.38, 0.1), (0.04, 0.05, 0.04), 0.018)
    # Bench: a squab, three backs with rounded tops and headrests.
    rbox('seat', (1.5, 1.14, 0), (0.46, 0.17, 1.8), 0.06)
    for z, w in ((0.52, 0.66), (0.0, 0.32), (-0.52, 0.66)):
        rbox('seat', (1.33, 1.46, z), (0.15, 0.54, w), 0.065, 2)
        for k in (-2, -1, 0, 1, 2) if w > 0.5 and not kit.low else ():
            tube('seat', [(1.405, 1.24, z + k * 0.1), (1.405, 1.66, z + k * 0.1)], 0.012, 4, caps=False)
    for z in (0.5, -0.52):
        rbox('seat', (1.32, 1.83, z), (0.1, 0.15, 0.26), 0.045)
        for dz in (-0.06, 0.06):
            tube('chrome', [(1.32, 1.7, z + dz), (1.32, 1.77, z + dz)], 0.008, 4)
    # A thin towel thrown over the driver's seat back, hanging in folds with an uneven hem.
    rows = []
    zs = [0.36 + 0.27 * k / 12 for k in range(13)]
    for n, (dx, y, wave) in enumerate(((1.245, 1.6, 0.006), (1.25, 1.715, 0.002), (1.3, 1.748, 0.0), (1.36, 1.748, 0.0),
                                       (1.412, 1.715, 0.003), (1.422, 1.62, 0.008), (1.424, 1.52, 0.012), (1.428, 1.43, 0.016))):
        hem = 0.035 if n == 7 else 0
        rows.append([(dx + wave * math.sin(z * 70), y + hem * math.sin(z * 23), z + 0.012 * math.sin(y * 19)) for z in zs])
    grid('towel', rows, flip=True)
    # On the dash: a folded newspaper, a flask and a box of tissues.
    rbox('paper', (2.62, 1.52, -0.28), (0.19, 0.022, 0.29), 0.004, 1)
    lathe('flask', (2.6, 1.51, -0.66), (0, 1, 0), [(0.045, 0), (0.047, 0.02), (0.047, 0.17), (0.032, 0.2), (0.001, 0.2)], 14)
    lathe('chrome', (2.6, 1.71, -0.66), (0, 1, 0), [(0.033, 0), (0.033, 0.035), (0.001, 0.038)], 12)
    rbox('paper', (2.6, 1.545, 0.02), (0.12, 0.07, 0.23), 0.012)
    # Sun visors folded up and the inside mirror.
    for z in (-0.45, 0.48):
        rbox('trim', (2.58, 2.085, z), (0.16, 0.025, 0.5), 0.01, 1)
    tube('black', [(2.62, 2.13, 0), (2.6, 2.04, 0.02)], 0.006, 4)
    rbox('black', (2.6, 2.02, 0.03), (0.025, 0.07, 0.22), 0.012)
