# 7.00-16 tyres on six-stud pressed steel wheels. Front hubs stand out; rear wheels are twins with a deep dish.
import math
from mathutils import Vector
import kit
from kit import face, grid, lathe, disc, tube, stud
from cab import AXLE, WHEEL_Y
from chassis import REAR_AXLE

R = 0.385


def tyre(x, z, s, width, sides, tread):
    w = width / 2
    # Section from the inner bead over the crown to the outer bead, with three grooves and wall ribs.
    half = [(0.245, w * 0.72), (0.262, w * 0.9), (0.295, w * 1.0), (0.3, w * 1.045), (0.305, w * 1.0), (0.338, w * 1.02),
            (0.343, w * 1.055), (0.348, w * 1.01), (0.368, w * 0.93), (0.381, w * 0.82), (R, w * 0.68)]
    crown = [(R, w * 0.4), (R - 0.011, w * 0.36), (R - 0.011, w * 0.28), (R, w * 0.24), (R, w * 0.07),
             (R - 0.011, w * 0.04), (R - 0.011, -w * 0.04), (R, -w * 0.07), (R, -w * 0.24), (R - 0.011, -w * 0.28),
             (R - 0.011, -w * 0.36), (R, -w * 0.4)]
    if not tread:
        half, crown = half[::2] + [(R, w * 0.68)], []
    half = [p for k, p in enumerate(half) if k not in (2, 6)] if tread else half
    profile = [(r, -h) for r, h in half] + [(r, -h) for r, h in crown] + [(r, h) for r, h in reversed(half)]
    shoulder = {len(half) - 2, len(half) - 1, len(half), len(profile) - len(half) - 1, len(profile) - len(half),
                len(profile) - len(half) + 1}

    def notch(k, i):
        # Cross cuts round both shoulders.
        return -0.005 if tread and not kit.low and k in shoulder and i % 3 == 0 else 0
    lathe('tyre', (x, WHEEL_Y, z), (0, 0, 1), profile, sides, notch)


def wheel(x, z, s, dish, sides=24):
    # s points outwards. dish is how far the nave stands out (front) or sinks (rear outer).
    c = (x, WHEEL_Y, z)
    out = (0, 0, s)
    rim = [(0.247, 0.07), (0.262, 0.085), (0.248, 0.092), (0.228, 0.075), (0.214, 0.05), (0.205, dish * 0.4 + 0.02),
           (0.182, dish * 0.75 + 0.01), (0.168, dish), (0.105, dish + 0.008), (0.095, dish + 0.006)]
    lathe('steel', c, out, rim, sides)
    # Six hand holes: dark ovals lying on the cone of the disc.
    for k in range(6):
        a = (k + 0.5) / 6 * 6.28319
        pts = []
        for i in range(10):
            t = i / 10 * 6.28319
            r = 0.193 + 0.015 * math.cos(t)
            b = a + 0.17 * math.sin(t)
            depth = dish * (0.4 + (0.205 - r) / 0.023 * 0.35) + 0.018 - (0.205 - r) / 0.023 * 0.01
            pts.append((x + math.cos(b) * r, WHEEL_Y + math.sin(b) * r, z + s * (depth + 0.0035)))
        face('cavity', pts if s > 0 else pts[::-1])
    for k in range(6):
        a = k / 6 * 6.28319
        at = (x + math.cos(a) * 0.132, WHEEL_Y + math.sin(a) * 0.132, z + s * (dish + 0.004))
        stud('nut', at, out, 0.022, 0.034, 6)
    front = dish > 0
    cap = [(0.095, dish + 0.006), (0.082, dish + (0.055 if front else 0.075)), (0.062, dish + (0.085 if front else 0.12)),
           (0.052, dish + (0.09 if front else 0.128)), (0.001, dish + (0.102 if front else 0.138))]
    lathe('hub', c, out, cap, 16)
    # Valve stem.
    tube('black', [(x, WHEEL_Y - 0.235, z + s * 0.06), (x, WHEEL_Y - 0.215, z + s * 0.1)], 0.007, 4)


def build():
    for s in (-1, 1):
        tyre(AXLE, s * 0.835, s, 0.215, 36, True)
        wheel(AXLE, s * 0.835, s, 0.028)
        tyre(REAR_AXLE, s * 0.86, s, 0.2, 36, True)
        wheel(REAR_AXLE, s * 0.86, s, -0.055)
        tyre(REAR_AXLE, s * 0.63, s, 0.2, 14, False)
        disc('underside', (REAR_AXLE, WHEEL_Y, s * 0.6), (0, 0, -s), 0.26, 16)
