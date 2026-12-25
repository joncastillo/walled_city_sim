"""What shows through the glass: floor, bench seats, dash, wheel, levers and the driver's odds and ends."""
import math
from mathutils import Matrix
from geo import V, box, rod, tube, grid
from dims import CAB_BACK, NOSE


def interior(phone):
    box('lining', (1.93, 1.14, 0), (1.56, .05, 1.88), .01)
    for x0 in (CAB_BACK + .05,):
        # The engine hump between the seats.
        box('seat', (1.55, 1.24, -.02), (.78, .2, .34), .06)
    for z, wide in ((.53, .62), (-.51, .68)):
        box('seat', (1.47, 1.30, z), (.50, .16, wide), .06, 1 if phone else 2)
        back = Matrix.Rotation(math.radians(9), 3, 'Z')
        box('seat', (1.22, 1.60, z), (.13, .54, wide), .055, 1 if phone else 2, back)
        box('seat', (1.19, 1.94, z), (.10, .14, wide * .55), .045, 1, back)
        # Sewn channels down the back.
        for k in (-1, 0, 1):
            tube('rubber', [V(1.29, 1.37, z + k * wide * .2), V(1.262, 1.56, z + k * wide * .2), V(1.215, 1.83, z + k * wide * .2)], .006, 4)
    # A towel over the driver's seat back.
    rows = [[V(x, y - .02 * math.sin(j * 2.1) ** 2, .36 + j * .05) for j in range(7)]
            for x, y in ((1.34, 1.66), (1.318, 1.79), (1.285, 1.885), (1.21, 1.90), (1.13, 1.87), (1.115, 1.76))]
    grid('towel', rows)
    grid('towel', [r[::-1] for r in rows])
    # Dash: a padded top over a painted facia, deeper in front of the driver.
    box('dash', (2.57, 1.32, 0), (.24, .17, 1.82), .06, 2)
    box('dash', (2.50, 1.38, .52), (.14, .11, .46), .045, 1)
    for z in (.45, .60):
        rod('satin', (2.425, 1.395, z), (2.436, 1.395, z), .045, 14)
        rod('gap', (2.421, 1.395, z), (2.427, 1.395, z), .037, 14)
    for z in (-.75, -.2, .1, .82):
        box('gap', (2.447, 1.33, z), (.012, .05, .13), .006)
    # Steering wheel on the right, raked toward the driver.
    hub = V(2.27, 1.50, .52)
    axis = V(-.55, .83, 0).normalized()
    u, w = V(0, 0, 1), axis.cross(V(0, 0, 1))
    n = 20 if phone else 30
    tube('rubber', [hub + (u * math.cos(2 * math.pi * i / n) + w * math.sin(2 * math.pi * i / n)) * .215 for i in range(n)], .017, 6, True)
    for a in (0, math.pi, math.pi * 1.5):
        rod('rubber', hub - axis * .02, hub + (u * math.cos(a) + w * math.sin(a)) * .21, .014, 6)
    rod('rubber', hub - axis * .045, hub + axis * .02, .06, 12)
    rod('rubber', hub - axis * .03, hub - axis * .38, .028, 8)
    # Gear lever, handbrake, a flask, a folded newspaper and a tissue box on the dash.
    rod('satin', (2.12, 1.20, .12), (2.02, 1.52, .16), .011, 6)
    box('rubber', (2.017, 1.535, .162), (.05, .05, .05), .022)
    rod('satin', (1.98, 1.20, .25), (1.80, 1.40, .25), .012, 6)
    rod('flask', (2.56, 1.405, -.55), (2.56, 1.60, -.55), .047, 14)
    rod('satin', (2.56, 1.60, -.55), (2.56, 1.64, -.55), .032, 12)
    box('paper', (2.57, 1.414, -.17), (.19, .014, .27), .003, 1, Matrix.Rotation(.3, 3, 'Y'))
    box('tissue', (2.565, 1.445, .14), (.13, .075, .23), .02)
    # Inside mirror and the two sun visors.
    rod('rubber', (2.55, 2.10, 0), (2.50, 2.01, 0), .008, 5)
    box('rubber', (2.50, 1.985, 0), (.03, .065, .22), .012)
    for z in (-.48, .48):
        box('lining', (2.47, 2.075, z), (.17, .025, .58), .008)
