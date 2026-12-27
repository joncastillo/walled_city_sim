"""Tyres with grooved tread and ringed sidewalls on painted steel rims."""
import math
from geo import V, add, box, rod, lathe
from dims import WHEEL_R as R, FRONT_AXLE, REAR_AXLE


def tyre(x, z, s, phone, sides):
    c, axis = V(x, R, z), V(0, 0, s)
    g = R - .013
    profile = [(.213, -.072), (.262, -.097), (.318, -.1025), (.362, -.097), (.381, -.086), (R, -.072),
               (R, -.047), (g, -.043), (g, -.034), (R, -.030),
               (R, -.006), (g, -.002), (g, .007), (R, .011),
               (R, .034), (g, .038), (g, .047), (R, .051),
               (R, .072), (.381, .086), (.362, .097), (.347, .104), (.338, .0985), (.303, .1035), (.296, .0975),
               (.262, .097), (.232, .084), (.224, .092), (.213, .072)]
    if phone or sides < 20:
        profile = [profile[i] for i in (0, 2, 3, 5, 18, 20, 23, 28)]

    def blocks(k, i):
        # Notches across the two outer ribs.
        h = profile[i][1]
        return .968 if not phone and abs(abs(h) - .06) < .016 and profile[i][0] == R and k % 3 == 0 else 1
    lathe('tyre', c, axis, profile, sides, blocks)


def rim(x, z, s, phone, sides, rear, outer):
    c, axis = V(x, R, z), V(0, 0, s)
    if rear:
        dish = [(.218, .07), (.228, .088), (.206, .086), (.196, -.01), (.178, -.04), (.12, -.048), (.105, -.02),
                (.094, .012), (.052, .02), (.045, .055), (.001, .06)]
        face, hub = -.045, .055
    else:
        dish = [(.218, .07), (.228, .09), (.206, .09), (.194, .055), (.165, .038), (.115, .05), (.095, .078),
                (.062, .085), (.052, .125), (.03, .138), (.001, .14)]
        face, hub = .046, .09
    lathe('rim', c, axis, dish, sides)
    if not outer:
        return
    for k in range(6):
        a = math.pi * (k + .5) / 3
        p = c + V(math.cos(a), math.sin(a), 0) * .148
        # The hand holes pressed through the disc.
        rod('gap', p + axis * (face - .012), p + axis * (face + .004), .025, 8 if phone else 12)
        q = c + V(math.cos(a + .52), math.sin(a + .52), 0) * .078
        rod('rimdark', q + axis * (hub - .03), q + axis * (hub + .012), .014, 6)
        rod('rimdark', q + axis * (hub + .012), q + axis * (hub + .028), .007, 6)
    # Tyre valve.
    rod('rubber', c + V(0, -.19, 0) + axis * face, c + V(0, -.185, 0) + axis * (face + .045), .006, 6)


def wheels(phone):
    sides = 18 if phone else 26
    for s in (1, -1):
        for x, z, rear, outer in ((FRONT_AXLE, .862, False, True), (REAR_AXLE, .848, True, True), (REAR_AXLE, .628, True, False)):
            n = sides if outer else sides // 2
            tyre(x, s * z, s, phone, n)
            rim(x, s * z, s, phone, n, rear, outer)
