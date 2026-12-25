"""The ladder frame and what hangs from it."""
import math
from geo import V, box, rod, tube, grid
from dims import FRONT_AXLE, REAR_AXLE, WHEEL_R, TAIL, NOSE


def chassis(phone):
    for s in (1, -1):
        box('chassis', ((TAIL + 2.5) / 2 + .06, .69, s * .40), (2.5 - TAIL - .12, .15, .065), .008)
    for x in (TAIL + .2, -2.15, -1.05, -.1, .85, 2.3):
        box('chassis', (x, .665, 0), (.07, .1, .736), .006)
    for x in (FRONT_AXLE, REAR_AXLE):
        rod('chassis', (x, WHEEL_R, -.80), (x, WHEEL_R, .80), .048, 10)
        for s in (1, -1):
            # Leaf springs: three leaves, each shorter than the one over it.
            for i, reach in enumerate((.62, .48, .32)):
                path = [V(x + reach * u, .47 - i * .021 + .12 * u * u * (reach / .62) ** 2, s * .43) for u in (-1, -.66, -.33, 0, .33, .66, 1)]
                for a, b in zip(path, path[1:]):
                    mid = (a + b) / 2
                    d = b - a
                    from mathutils import Matrix
                    box('chassis', mid, (d.length + .006, .018, .07), 0, 1, Matrix.Rotation(math.atan2(d.y, d.x), 3, 'Z'))
            box('chassis', (x, .44, s * .43), (.11, .13, .085), .01)
            for u in (-.62, .62):
                box('chassis', (x + u, .61, s * .43), (.06, .09, .08), .008)
    # Differential and the shaft that drives it.
    rod('chassis', (REAR_AXLE, WHEEL_R, -.13), (REAR_AXLE, WHEEL_R, .13), .14, 14)
    rod('chassis', (REAR_AXLE, WHEEL_R, 0), (REAR_AXLE + .22, WHEEL_R, 0), .085, 12, True, .045)
    rod('chassis', (REAR_AXLE + .2, WHEEL_R + .01, 0), (1.1, .60, 0), .04, 10)
    # Sump and gearbox under the cab.
    box('chassis', (2.02, .56, 0), (.5, .2, .36), .06)
    box('chassis', (1.42, .59, 0), (.56, .2, .24), .08)
    # Fuel tank with its straps and cap, on the right.
    rod('tank', (-.16, .56, .70), (.66, .56, .70), .19, 20)
    for x in (.0, .5):
        rod('chassis', (x - .022, .56, .70), (x + .022, .56, .70), .198, 20)
        rod('chassis', (x, .66, .45), (x, .71, .70), .012, 6)
    rod('satin', (.55, .72, .80), (.55, .775, .83), .032, 12)
    # Battery box and air cleaner can on the left.
    box('chassis', (.42, .55, -.70), (.52, .30, .36), .035)
    box('rubber', (.42, .71, -.70), (.46, .02, .30), .008)
    rod('chassis', (-.55, .56, -.66), (-.12, .56, -.66), .13, 14)
    # Spare wheel slung behind the rear axle.
    rod('tyre', (TAIL + .62, .47, 0), (TAIL + .62, .65, 0), .37, 28)
    rod('rim', (TAIL + .62, .462, 0), (TAIL + .62, .47, 0), .2, 20)
    # Exhaust: from the manifold to a silencer and out under the tail.
    tube('exhaust', [V(1.9, .55, -.27), V(1.4, .44, -.28), V(.3, .46, -.29), V(-.4, .50, -.29), V(-1.2, .57, -.28),
                     V(-1.62, .60, -.28), V(-1.86, .52, -.43), V(-2.1, .45, -.48), V(-2.45, .43, -.48), V(-2.86, .41, -.52)], .033, 8)
    rod('exhaust', (-.55, .495, -.29), (.35, .46, -.29), .095, 16)
    rod('gap', (-2.853, .4101, -.5192), (-2.866, .4088, -.5231), .026, 10)
    # Mud flaps behind each wheel.
    for s in (1, -1):
        box('rubber', (REAR_AXLE - .55, .47, s * .74), (.022, .46, .44), .006)
        box('rubber', (FRONT_AXLE - .515, .52, s * .84), (.022, .32, .24), .006)
        box('chassis', (REAR_AXLE - .55, .72, s * .74), (.04, .05, .46), .006)
