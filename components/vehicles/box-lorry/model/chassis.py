# Everything under the body: ladder frame, axles and leaf springs, shaft, tank, batteries, exhaust, under-run
# rails, mud flaps, spare wheel carrier, rear bar with the lamp clusters and the yellow plate.
import math
import kit
from kit import face, rbox, tube, lathe
from cab import AXLE, WHEEL_Y

REAR, REAR_AXLE = -2.95, -1.5


def build():
    for s in (-1, 1):
        rbox('chassis', (-0.3, 0.67, s * 0.4), (5.2, 0.17, 0.07), 0, 1)
        for axle, half in ((AXLE, 0.55), (REAR_AXLE, 0.62)):
            for k, drop in ((1.0, 0), (0.55, 0.022)):
                pts = [(axle + half * k * t, 0.47 - drop + 0.11 * (t * k) ** 2, s * 0.43) for t in (-1, -0.5, 0, 0.5, 1)]
                tube('chassis', pts, 0.012, 4, caps=False)
            for end in (-half, half):
                rbox('chassis', (axle + end, 0.6, s * 0.43), (0.06, 0.09, 0.07), 0, 1)
    for x in (-2.75, -2.0, -0.8, 0.3, 1.2, 2.45):
        rbox('chassis', (x, 0.66, 0), (0.09, 0.11, 0.74), 0, 1)
    tube('chassis', [(AXLE, 0.39, -0.72), (AXLE, 0.39, 0.72)], 0.055, 10)
    tube('chassis', [(REAR_AXLE, 0.385, -0.62), (REAR_AXLE, 0.385, 0.62)], 0.075, 10)
    lathe('chassis', (REAR_AXLE, 0.385, -0.17), (0, 0, 1),
          [(0.075, 0), (0.16, 0.07), (0.175, 0.17), (0.16, 0.27), (0.075, 0.34)], 16)
    tube('chassis', [(REAR_AXLE + 0.17, 0.4, 0), (-0.2, 0.53, 0), (1.55, 0.55, 0)], 0.038, 8)
    # Engine sump and gearbox under the cab.
    rbox('underside', (2.2, 0.62, 0), (0.6, 0.24, 0.5), 0.07)
    rbox('underside', (1.65, 0.62, 0), (0.42, 0.22, 0.32), 0.09)
    # Fuel tank on the driver's side with two straps and a cap; battery box and air tank opposite.
    rbox('tank', (0.45, 0.6, 0.7), (0.8, 0.36, 0.4), 0.075, 3)
    for x in (0.22, 0.68):
        rbox('chassis', (x, 0.6, 0.7), (0.045, 0.372, 0.412), 0.078, 3)
    lathe('chrome', (0.75, 0.66, 0.9), (0, 0.25, 1), [(0.04, 0), (0.04, 0.035), (0.03, 0.045), (0.001, 0.048)], 12)
    rbox('chassis', (0.6, 0.58, -0.7), (0.52, 0.3, 0.36), 0.035)
    for x in (0.45, 0.75):
        rbox('black', (x, 0.58, -0.884), (0.04, 0.31, 0.012), 0, 1)
    tube('tank', [(-0.45, 0.58, -0.66), (0.05, 0.58, -0.66)], 0.12, 14)
    # Exhaust: down from the engine, silencer, tail pipe turned out before the rear wheels and out behind.
    tube('rust', [(1.75, 0.55, -0.25), (1.3, 0.48, -0.28), (0.3, 0.47, -0.28), (-0.35, 0.47, -0.28)], 0.033, 8)
    tube('rust', [(-0.35, 0.47, -0.28), (-1.0, 0.47, -0.28)], 0.1, 14)
    tube('rust', [(-1.0, 0.49, -0.28), (-1.35, 0.6, -0.24), (-1.75, 0.55, -0.3), (-2.4, 0.46, -0.5), (-2.97, 0.45, -0.56)], 0.033, 8)
    tube('black', [(-2.955, 0.45, -0.558), (-2.975, 0.45, -0.561)], 0.026, 8)
    # Under-run rails between the axles.
    for s in (-1, 1):
        for y in (0.5, 0.7):
            tube('alu', [(-0.85, y, s * 0.955), (1.05 if s < 0 else -0.05, y, s * 0.955)], 0.022, 6)
        for x in (-0.75, -0.15 if s > 0 else 0.95):
            tube('chassis', [(x, 0.47, s * 0.93), (x, 0.74, s * 0.93), (x, 0.76, s * 0.45)], 0.018, 5)
        # Rear guard over the twin wheels and the flap behind them.
        rbox('black', (REAR_AXLE, 0.83, s * 0.75), (0.98, 0.025, 0.45), 0, 1)
        for dx, turn in ((-0.56, 1), (0.56, -1)):
            rbox('black', (REAR_AXLE + dx, 0.755, s * 0.75), (0.03, 0.17, 0.45), 0, 1)
        rbox('rubber', (REAR_AXLE - 0.585, 0.47, s * 0.75), (0.022, 0.42, 0.45), 0, 1)
        rbox('chrome', (REAR_AXLE - 0.6, 0.3, s * 0.75), (0.006, 0.04, 0.44), 0.002, 1)
    # Spare wheel slung behind the axle.
    lathe('tyre', (-2.4, 0.5, 0), (0, 1, 0), [(0.2, -0.09), (0.32, -0.1), (0.37, -0.06), (0.375, 0.04), (0.33, 0.095), (0.2, 0.09)], 24)
    # Rear bar, lamp clusters in their boxes, plate and tow hook.
    rbox('chassis', (REAR + 0.1, 0.52, 0), (0.1, 0.1, 1.95), 0, 1)
    for s in (-1, 1):
        rbox('chassis', (REAR + 0.14, 0.62, s * 0.4), (0.07, 0.14, 0.07), 0, 1)
        rbox('black', (REAR + 0.035, 0.53, s * 0.76), (0.07, 0.145, 0.4), 0.014)
        for mat, dz in (('red', 0.12), ('amber', 0.0), ('white', -0.12)):
            z = s * (0.76 + dz)
            rbox(mat, (REAR - 0.003, 0.53, z), (0.02, 0.11, 0.108), 0.012)
            for k in (-0.03, 0.0, 0.03):
                tube(mat, [(REAR - 0.0135, 0.53 + k, z - 0.046), (REAR - 0.0135, 0.53 + k, z + 0.046)], 0.005, 4)
        rbox('red', (REAR - 0.005, 0.76, s * 0.93), (0.02, 0.06, 0.1), 0.01)
    q = [(REAR - 0.006, 0.46, -0.215), (REAR - 0.006, 0.46, 0.215), (REAR - 0.006, 0.575, 0.215), (REAR - 0.006, 0.575, -0.215)]
    face('plate_r', q, [(0, 0), (1, 0), (1, 1), (0, 1)])
    rbox('black', (REAR + 0.012, 0.5175, 0), (0.028, 0.135, 0.45), 0, 1)
