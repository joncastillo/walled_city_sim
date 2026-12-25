"""The Honda CG125 of the early to middle 1980s: flat-topped tank, upright pushrod single, long bench seat,
rectangular headlamp, chromed mudguards. Placed by eye from side photographs named in README.md."""
import math
from kit import V, bezier, body, box, lathe, loft, low, plate, quad, ring, rod, seg, sheet, spline, steered, tube, unlean
from running import chain_run, controls, fender, headlamp, lamp_round, number_plate, pedal, shock, tail_lamp, wheel

FRONT, REAR, RF, RR = .615, -.6, .295, .3
HEAD_LOW, HEAD_TOP = V(.385, .74), V(.3, .93)
Z = V(0, 0, 1)


def front_end():
    with steered(HEAD_LOW, HEAD_TOP):
        wheel(FRONT, RF, .037, .228, .074, -1)
        axle = V(FRONT, RF)
        up = (HEAD_TOP - HEAD_LOW).normalized()
        for s in (-1, 1):
            foot = axle + Z * s * .082
            top = V(.325, .935, s * .082)
            d = (top - foot).normalized()
            # Alloy slider, the chromed stanchion, the dust boot and the painted ears that hold the lamp.
            tube('alloy', [foot - d * .03, foot + d * .03, foot + d * .24], [.02, .025, .021], 14)
            rod('black', foot + d * .24, foot + d * .265, .026, 14)
            rod('chrome', foot + d * .26, top, .0155, 12)
            rod('black', foot + d * .45, foot + d * .61, .021, 14)
            lathe('steel', top, d, [(.001, .016), (.012, .013), (.02, .004), (.02, -.008)], 8)
            lamp_round('black', V(.405, .83, s * .158), V(1, 0, s * .12), .036)
            rod('steel', V(.39, .83, s * .09), V(.39, .83, s * .14), .0075, 7)
            rod('steel', axle + V(.02, .02, s * .085), V(.55, .53, s * .075), .006, 6)
        for y in (.75, .895):
            x = FRONT + (y - RF) * -((FRONT - .325) / (.935 - RF))
            box('black', V(x - .012, y), (.07, .028, .2), .01)
        rod('black', HEAD_LOW, HEAD_TOP, .022, 12)
        # Mudguard with its chromed stays.
        fender('chrome', axle, RF + .026, .066, 34, 160, .034)
        for s in (-1, 1):
            tube('steel', [V(FRONT + .25, .43, s * .058), axle + V(.015, .045, s * .08), V(FRONT - .26, .45, s * .058)], .005, 6)
        headlamp(V(.445, .862), .18, .125, 'black')
        for s in (-1, 1):
            rod('black', V(.39, .86, s * .085), V(.42, .86, s * .098), .012, 8)
        instruments()
        bars()
        # Brake and clutch cables, and the speedometer drive.
        tube('cable', bezier([V(.33, 1.02, .2), V(.46, .98, .09), V(.47, .76, .09), V(.52, .5, .085), V(FRONT - .005, RF + .09, -.04)]), .0045, 5)
        tube('cable', bezier([V(.36, .965, .03), V(.44, .76, .075), V(.55, .46, .11), V(FRONT + .01, RF + .03, .075)]), .004, 5)


def instruments():
    """The speedometer in its black pod with the key switch behind it."""
    base = V(.37, .975)
    tilt = V(-.55, .83).normalized()
    lathe('black', base, tilt, [(.001, .04), (.05, .04), (.062, .032), (.062, .0), (.04, -.035)], 24)
    lathe('steel', base, tilt, [(.05, .043), (.057, .044), (.058, .038)], 24)
    u, w = Z, tilt.cross(Z).normalized()
    face = ring(base + tilt * .042, u, w, .05, .05, seg(24))
    for k in range(len(face)):
        quad('dial', base + tilt * .042, face[k], face[(k + 1) % len(face)], base + tilt * .042, tilt)
    cover = ring(base + tilt * .046, u, w, .05, .05, seg(24))
    for k in range(len(cover)):
        quad('lens', base + tilt * .052, cover[k], cover[(k + 1) % len(cover)], base + tilt * .052, tilt)
    lathe('steel', V(.315, .958, .0), V(-.5, .86), [(.001, .012), (.015, .009), (.018, 0)], 12)


def bars():
    pts = [V(.27, 1.045, -.345), V(.288, 1.042, -.22), V(.33, 1.025, -.13), V(.335, .97, -.055), V(.335, .97, .055),
           V(.33, 1.025, .13), V(.288, 1.042, .22), V(.27, 1.045, .345)]
    tube('chrome', bezier(pts, 6), .0112, 10)
    for s in (-1, 1):
        box('black', V(.332, .955, s * .045), (.042, .05, .036), .012)
        controls(V(.27, 1.045, s * .345), s, V(.265, 1.2, .285))


def tank():
    xs = [-.14, -.12, -.08, -.02, .05, .12, .19, .245, .28, .3]
    if low():
        xs = xs[::2] + [.3]
    top = [(-.14, .752), (-.08, .79), (.0, .83), (.1, .853), (.22, .855), (.27, .835), (.3, .79)]
    bottom = [(-.14, .715), (-.05, .685), (.08, .7), (.18, .735), (.26, .765), (.3, .765)]
    half = [(-.14, .05), (-.09, .085), (.0, .115), (.11, .138), (.21, .128), (.27, .085), (.3, .035)]
    body('paint', xs, top, bottom, half, 2.7, 36)
    # The pressed seam along the foot of the tank and the filler cap with its hinge.
    for s in (-1, 1):
        tube('black', [V(x, spline(bottom, x) + .012, s * spline(half, x) * .86) for x in xs[1:-1]], .0035, 5)
    lathe('chrome', V(.13, .852), V(0, 1, 0), [(.001, .022), (.026, .02), (.034, .013), (.034, .006), (.041, .004), (.042, -.006)], 24)
    box('black', V(.13, .875), (.02, .006, .012), .002)


def seat():
    xs = [-.66, -.645, -.6, -.5, -.4, -.3, -.22, -.15, -.115, -.1]
    top = [(-.66, .79), (-.6, .818), (-.45, .808), (-.3, .793), (-.2, .787), (-.14, .796), (-.1, .772)]
    bottom = [(-.66, .73), (-.6, .708), (-.15, .708), (-.1, .735)]
    half = [(-.66, .05), (-.62, .098), (-.5, .112), (-.3, .102), (-.15, .08), (-.1, .045)]
    body('seat', xs, top, bottom, half, 3.2, 28)
    for s in (-1, 1):
        tube('steel', [V(x, spline(bottom, x) + .008, s * spline(half, x) * .99) for x in xs[1:-1]], .0035, 5)
    # The passenger strap.
    strap = [V(-.37, spline(top, -.37) + .004, k / 6 * spline(half, -.37) * .93) for k in range(-6, 7)]
    for p in (strap[0], strap[-1]):
        p.y -= .04
    tube('grip', strap, .0075, 5)


def side_covers():
    outline = [(-.115, .71), (-.3, .712), (-.43, .69), (-.4, .62), (-.3, .545), (-.17, .535), (-.11, .6)]
    for s in (-1, 1):
        z0, z1 = sorted((s * .072, s * .122))
        plate('paint', outline, z0, z1, .016)
        for k in range(4):
            y = .635 - k * .017
            box('black', V(-.36 + k * .016, y, s * .1225), (.055, .007, .004), .0015, pitch=-.5)
        lathe('steel', V(-.15, .575, s * .123), V(0, 0, s), [(.001, .006), (.007, .004), (.008, 0)], 8)


def frame():
    tube('frame', bezier([V(.335, .86), V(.16, .755), V(-.06, .69), V(-.14, .6), V(-.15, .42)]), .022, 9)
    tube('frame', bezier([V(.375, .77), V(.3, .63), V(.215, .45), V(.17, .29), V(.05, .25), V(-.14, .29)]), .019, 9)
    for s in (-1, 1):
        tube('frame', bezier([V(-.07, .68, s * .045), V(-.2, .7, s * .075), V(-.52, .705, s * .095), V(-.72, .715, s * .09)]), .014, 8)
        tube('frame', [V(-.15, .44, s * .06), V(-.5, .69, s * .095)], .012, 8)
        rod('frame', V(-.14, .36, s * .085), V(REAR, RR, s * .092), .018, 10)
        shock(V(-.56, .325, s * .128), V(-.49, .69, s * .125), 'chrome')
        rod('frame', V(-.5, .69, s * .095), V(-.49, .69, s * .125), .01, 6)
    rod('frame', V(-.14, .36, -.1), V(-.14, .36, .1), .018, 10)


def engine():
    # Crankcase, the clutch cover on the right and the generator cover on the left.
    body('engine', [-.14, -.115, -.05, .04, .12, .155], [(-.14, .37), (-.08, .43), (.05, .445), (.155, .39)],
         [(-.14, .34), (-.07, .27), (.08, .27), (.155, .33)], [(-.14, .06), (-.08, .085), (.1, .085), (.155, .05)], 3.0, 24)
    lathe('alloy', V(.015, .352, .085), Z, [(.001, .048), (.03, .048), (.036, .04), (.07, .038), (.09, .026), (.098, 0)], 32)
    lathe('alloy', V(-.07, .345, .085), Z, [(.001, .036), (.032, .034), (.052, .02), (.058, 0)], 24)
    lathe('alloy', V(.0, .352, -.085), -Z, [(.001, .042), (.034, .042), (.04, .032), (.072, .028), (.085, 0)], 32)
    lathe('black', V(.015, .352, .133), Z, [(.001, .003), (.016, .002), (.018, -.002)], 16)
    screws = 0 if low() else 7
    for k in range(screws):
        a = k / screws * math.tau + .3
        lathe('steel', V(.015 + math.cos(a) * .085, .352 + math.sin(a) * .085, .112), Z, [(.001, .008), (.006, .006), (.007, 0)], 6)
    # The finned barrel and head, leaning forward a little.
    lean = -.2
    up, fore = V(-math.sin(lean), math.cos(lean)), V(math.cos(lean), math.sin(lean))
    foot = V(.055, .43)
    rod('engine', foot, foot + up * .2, .045, 20)
    fins = 11
    for k in range(fins):
        h = .016 + k * .0155
        wide = .066 + .012 * math.sin(math.pi * k / (fins - 1)) + (.008 if k > 6 else 0)
        c = foot + up * h
        loft('fin', [ring(c - up * .0028, fore, Z, wide * 1.04, wide, seg(24), 3.4),
                     ring(c + up * .0028, fore, Z, wide * 1.04, wide, seg(24), 3.4)])
    head = foot + up * .2
    box('engine', head, (.11, .05, .11), .018, pitch=lean)
    lathe('alloy', head + up * .02, up, [(.001, .03), (.024, .029), (.036, .022), (.044, .004), (.044, -.008)], 16)
    for s in (-1, 1):
        box('alloy', head + fore * s * .03 + up * .026, (.03, .016, .08), .007, pitch=lean)
    rod('black', head + Z * .052, head + Z * .09, .007, 6)
    tube('cable', bezier([head + Z * .09, V(.14, .68, .08), V(.2, .72, .03)], 6), .004, 5)
    # Carburettor, its float bowl, intake and the air box behind.
    tube('alloy', bezier([V(.045, .6, .03), V(-.01, .575, .045), V(-.06, .55, .04)], 6), .019, 10)
    lathe('alloy', V(-.06, .52, .045), V(0, 1, 0), [(.001, .05), (.022, .048), (.024, .01), (.032, .006), (.03, -.028), (.001, -.032)], 16)
    tube('cable', bezier([V(-.06, .52, .07), V(-.04, .42, .1), V(.0, .25, .075)], 6), .004, 5)
    body('black', [-.26, -.22, -.14, -.1], [(-.26, .66), (-.2, .69), (-.1, .66)], [(-.26, .5), (-.18, .45), (-.1, .52)],
         [(-.26, .045), (-.2, .065), (-.1, .045)], 3.0, 16)


def exhaust():
    path = bezier([V(.12, .59, .035), V(.21, .555, .085), V(.235, .43, .125), V(.17, .3, .13), V(.02, .262, .135),
                   V(-.2, .278, .145)], 8)
    tube('exhaust', path, .0175, 12)
    lathe('steel', V(.128, .59, .04), V(.8, -.3, .5), [(.02, .012), (.03, .008), (.032, -.006)], 12)
    a, b = V(-.19, .277, .146), V(-.82, .345, .17)
    d = (b - a).normalized()
    length = (b - a).length
    lathe('exhaust', a, d, [(.018, length + .002), (.034, length + .002), (.049, length - .018), (.048, .34), (.043, .12),
                            (.028, .04), (.018, 0)], 28)
    lathe('black', b, d, [(.001, -.004), (.018, .002), (.019, .004)], 16)
    rod('black', b - d * .01, b + d * .03, .013, 10)
    rod('steel', b - d * .2, V(-.6, .42, .13), .007, 6)


def fittings():
    for s in (-1, 1):
        pedal(V(-.06, .275, s * .08), V(-.06, .275, s * .17))
    # Brake pedal on the right, gear lever on the left, kick start on the right.
    tube('steel', bezier([V(-.1, .25, .1), V(.04, .235, .14), V(.15, .27, .15)], 5), .008, 7)
    box('steel', V(.16, .275, .15), (.04, .016, .034), .005)
    tube('steel', [V(-.05, .32, -.13), V(.08, .3, -.15)], .007, 7)
    rod('rubber', V(.08, .3, -.14), V(.08, .3, -.19), .012, 8)
    tube('chrome', bezier([V(-.075, .345, .135), V(-.13, .43, .175), V(-.19, .475, .18)], 5), .009, 8)
    rod('rubber', V(-.19, .475, .175), V(-.19, .475, .235), .014, 10)
    chain_run(V(-.085, .34), V(REAR, RR), .034, .082, -.078)
    box('black', V(-.34, .405, -.082), (.44, .02, .032), .008, pitch=.09)
    # Rear mudguard, tail lamp, indicators, plate and carrier.
    fender('chrome', V(REAR, RR), RR + .032, .07, 58, 168, .036)
    body('black', [-.74, -.62, -.45, -.3], [(-.74, .712), (-.3, .7)], [(-.74, .66), (-.55, .65), (-.3, .57)],
         [(-.74, .055), (-.3, .07)], 4.0, 16)
    tail_lamp(V(-.852, .665))
    box('black', V(-.79, .66), (.085, .04, .1), .012)
    for s in (-1, 1):
        rod('black', V(-.76, .66, s * .05), V(-.76, .655, s * .135), .008, 7)
        lamp_round('black', V(-.775, .655, s * .15), V(-1, 0, s * .1), .034)
    number_plate(V(-.878, .53), tilt=.14)
    rod('black', V(-.855, .625, 0), V(-.872, .57, 0), .012, 7)
    # Passenger grab rail and carrier.
    rail = [V(-.46, .72, .122), V(-.55, .785, .128), V(-.7, .8, .125), V(-.855, .805, .085), V(-.875, .805, 0),
            V(-.855, .805, -.085), V(-.7, .8, -.125), V(-.55, .785, -.128), V(-.46, .72, -.122)]
    tube('chrome', bezier(rail, 5), .011, 9)
    for x in (-.72, -.775, -.83):
        rod('chrome', V(x, .801, -.11), V(x, .801, .11), .0065, 7)
    for s in (-1, 1):
        rod('chrome', V(-.72, .715, s * .09), V(-.72, .8, s * .124), .008, 7)
        # Pillion rests.
        rod('steel', V(-.3, .37, s * .09), V(-.3, .37, s * .14), .009, 7)
        rod('rubber', V(-.3, .37, s * .14), V(-.3, .37, s * .2), .015, 10)
    # Horn.
    lathe('black', V(.31, .7, -.03), V(1, -.2), [(.001, .03), (.04, .028), (.048, .012), (.046, -.012)], 20)


def stands():
    z = -.27
    foot = V(-.17, unlean(.007, z), z)
    tube('frame', [V(-.13, .3, -.1), foot], .013, 8)
    box('frame', foot, (.075, .012, .05), .004)
    spring = [V(-.15, .22, -.155), V(-.26, .3, -.1)]
    tube('steel', spring, .008, 6)
    # The centre stand folded up under the engine.
    for s in (-1, 1):
        tube('frame', [V(-.1, .26, s * .09), V(-.22, .2, s * .11), V(-.36, .19, s * .1)], .012, 7)
    rod('frame', V(-.22, .2, -.11), V(-.22, .2, .11), .012, 7)


def build():
    front_end()
    wheel(REAR, RR, .044, .228, .078, -1)
    tank()
    seat()
    side_covers()
    frame()
    engine()
    exhaust()
    fittings()
    stands()
