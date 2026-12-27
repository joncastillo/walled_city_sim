"""The Honda Super Cub C90 of the 1980s (C70 is the same pressing): step-through frame, cream leg shields,
pressed leading-link forks, square headlamp in a handlebar cowl, flat engine and enclosed chain. Placed by eye from
side photographs named in README.md. An open-face helmet lies on the carrier."""
import math
from kit import V, bezier, body, box, lathe, loft, low, plate, quad, ring, rod, seg, sheet, spline, steered, tube, unlean
from running import controls, fender, headlamp, lamp_round, number_plate, pedal, shock, tail_lamp, wheel

FRONT, REAR, R = .615, -.57, .277
HEAD_LOW, HEAD_TOP = V(.43, .68), V(.34, .91)
Z = V(0, 0, 1)


def front_end():
    with steered(HEAD_LOW, HEAD_TOP):
        wheel(FRONT, R, .033, .214, .066, -1)
        axle = V(FRONT, R)
        for s in (-1, 1):
            # Pressed fork blades, the short link ahead of each and its small spring leg.
            blade = bezier([V(.44, .65, s * .045), V(.47, .56, s * .062), V(.515, .455, s * .065), V(.565, .345, s * .066)], 6)
            tube('paint', blade, [.031] * (len(blade) - 3) + [.028, .025, .02], 12)
            tube('steel', [V(.555, .315, s * .08), V(FRONT, R, s * .075)], .014, 8)
            lathe('black', V(.555, .315, s * .083), Z * s, [(.001, .012), (.016, .01), (.02, -.004)], 10)
            rod('black', V(.595, .295, s * .074), V(.525, .43, s * .07), .014, 8)
        # The deep painted mudguard, broad over the wheel.
        fender('paint', axle, R + .032, .072, 24, 152, .045)
        fender('rubber', axle, R + .03, .03, 152, 168, .012)
        column()
        cowl()
        tube('cable', bezier([V(.33, .97, .2), V(.47, .9, .07), V(.5, .72, .085), V(.55, .46, .1), V(FRONT, R + .08, -.04)]), .0045, 5)


def column():
    """The broad pressed cover of the steering column, with the maker's badge down its front."""
    stations = [(.585, .472, .042, .066), (.65, .452, .046, .072), (.73, .42, .042, .058), (.82, .39, .04, .052), (.89, .365, .042, .056)]
    fore = V(.93, .36).normalized()
    loft('paint', [ring(V(x, y), fore, Z, deep, wide, seg(24), 3.0) for y, x, deep, wide in stations])
    box('black', V(.466, .72, 0), (.006, .06, .04), .0025, pitch=.32)
    box('steel', V(.4695, .721, 0), (.003, .044, .026), .001, pitch=.32)


def cowl():
    """The one-piece handlebar cover with the lamp let into it, the dial on top and the indicators at its ears."""
    n = seg(28)

    def section(z, x0, x1, y0, y1):
        return ring(V((x0 + x1) / 2, (y0 + y1) / 2, z), V(1, 0, 0), V(0, 1, 0), (x1 - x0) / 2, (y1 - y0) / 2, n, 3.0)
    half = [(0, .28, .414, .852, 1.012), (.055, .28, .414, .852, 1.012), (.095, .282, .42, .87, 1.008),
            (.125, .288, .385, .925, 1.0), (.17, .296, .362, .95, .993), (.2, .31, .345, .958, .985)]
    rows = [section(-z, *rest) for z, *rest in reversed(half[1:])] + [section(z, *rest) for z, *rest in half[1:]]
    loft('paint', rows)
    headlamp(V(.442, .93), .152, .108, 'paint')
    top = V(.355, 1.012)
    tilt = V(-.25, .97).normalized()
    lathe('black', top, tilt, [(.001, .012), (.048, .012), (.056, .006), (.058, -.02)], 24)
    lathe('steel', top, tilt, [(.045, .016), (.052, .016), (.053, .01)], 24)
    face = ring(top + tilt * .0135, Z, tilt.cross(Z).normalized(), .046, .046, seg(24))
    for k in range(len(face)):
        quad('dial', top + tilt * .0135, face[k], face[(k + 1) % len(face)], top + tilt * .0135, tilt)
    cover = ring(top + tilt * .018, Z, tilt.cross(Z).normalized(), .046, .046, seg(24))
    for k in range(len(cover)):
        quad('lens', top + tilt * .022, cover[k], cover[(k + 1) % len(cover)], top + tilt * .022, tilt)
    for s in (-1, 1):
        rod('black', V(.355, .945, s * .1), V(.385, .932, s * .155), .011, 7)
        lamp_round('black', V(.4, .93, s * .172), V(1, 0, s * .18), .037)
        rod('chrome', V(.32, .975, s * .18), V(.3, .98, s * .335), .0112, 10)
        controls(V(.3, .98, s * .335), s, V(.28, 1.14, .29))


def leg_shields():
    """The cream shields: a broad curved apron round the front of the frame, narrowing to the footboards."""
    heights = [.29, .31, .34, .41, .49, .57, .65, .72, .77, .805]
    nose = [(.29, .225), (.41, .305), (.57, .385), (.72, .42), (.805, .413)]
    wide = [(.29, .17), (.33, .21), (.41, .238), (.55, .252), (.66, .235), (.73, .17), (.805, .075)]
    sweep = [(.29, .045), (.45, .12), (.65, .135), (.805, .045)]
    across = [-1, -.93, -.8, -.62, -.42, -.22, -.08, .08, .22, .42, .62, .8, .93, 1]
    if low():
        heights, across = heights[::2] + [.805], [-1, -.8, -.42, -.1, .1, .42, .8, 1]
    grid = []
    for y in heights:
        x0, w, back = spline(nose, y), spline(wide, y), spline(sweep, y)
        row = []
        for u in across:
            # A raised middle over the steering column, wings swept back to a rolled edge.
            ridge = .04 * max(0, 1 - (abs(u) / .42) ** 2)
            row.append(V(x0 + ridge - back * abs(u) ** 2.2, y, w * u))
        grid.append(row)
    sheet('shield', grid, .006)
    for j in (0, -1):
        tube('shield', [row[j] for row in grid], .007, 7)
    tube('shield', grid[-1], .006, 6)
    # Mounting screws.
    for y in (.45, .6):
        for s in (-1, 1):
            z = s * .075
            x = spline(nose, y) + .04 * max(0, 1 - (abs(z / spline(wide, y)) / .42) ** 2)
            lathe('steel', V(x, y, z), V(1, -.3), [(.001, .006), (.008, .004), (.009, -.002)], 8)


def frame_body():
    """The pressed spine from the head down to the engine and up into the deep tail that holds the tank."""
    spine = [V(.39, .81), V(.345, .66), V(.27, .5), V(.17, .4), V(.02, .41), V(-.08, .5)]
    path = bezier(spine, 7)
    tube('paint', path, [.042] * (len(path) - 8) + [.05] * 8, 14)
    xs = [-.73, -.7, -.62, -.52, -.42, -.32, -.22, -.14, -.085, -.05]
    top = [(-.73, .668), (-.6, .708), (-.4, .712), (-.2, .712), (-.1, .69), (-.05, .62)]
    bottom = [(-.73, .612), (-.62, .57), (-.5, .53), (-.36, .42), (-.2, .385), (-.1, .41), (-.05, .5)]
    half = [(-.73, .045), (-.66, .085), (-.45, .105), (-.25, .112), (-.11, .095), (-.05, .05)]
    body('paint', xs, top, bottom, half, 3.2, 36)
    # The joint between the two pressings, and the side covers with their knobs.
    for s in (-1, 1):
        tube('black', [V(x, spline(top, x) - .045, s * spline(half, x) * .968) for x in xs[1:-1]], .0028, 5)
        outline = [(-.14, .6), (-.33, .61), (-.4, .53), (-.33, .44), (-.19, .425), (-.12, .5)]
        z0, z1 = sorted((s * .095, s * .128))
        plate('paint', outline, z0, z1, .012)
        lathe('black', V(-.19, .55, s * .128), Z * s, [(.001, .012), (.014, .01), (.017, 0)], 12)
    lathe('black', V(-.14, .712, 0), V(0, 1, 0), [(.001, .016), (.026, .013), (.03, 0)], 16)
    # The painted rear mudguard grows out of the tail.
    fender('paint', V(REAR, R), R + .036, .074, 45, 150, .05)
    fender('rubber', V(REAR, R), R + .034, .034, 150, 165, .012)


def seat():
    xs = [-.585, -.57, -.53, -.44, -.34, -.24, -.16, -.11, -.09]
    top = [(-.585, .765), (-.53, .806), (-.38, .795), (-.24, .778), (-.14, .786), (-.09, .748)]
    bottom = [(-.585, .71), (-.54, .694), (-.14, .694), (-.09, .715)]
    half = [(-.585, .06), (-.53, .118), (-.4, .126), (-.24, .1), (-.13, .072), (-.09, .04)]
    body('seat', xs, top, bottom, half, 3.0, 28)
    for s in (-1, 1):
        tube('steel', [V(x, spline(bottom, x) + .01, s * spline(half, x) * .99) for x in xs[1:-1]], .004, 5)


def engine():
    body('engine', [-.11, -.08, .0, .07, .105], [(-.11, .35), (-.05, .4), (.05, .39), (.105, .35)],
         [(-.11, .29), (-.05, .24), (.05, .245), (.105, .29)], [(-.11, .055), (-.05, .08), (.08, .075), (.105, .045)], 2.8, 24)
    lathe('alloy', V(-.005, .315, .075), Z, [(.001, .05), (.026, .048), (.034, .04), (.064, .035), (.078, .018), (.082, 0)], 30)
    lathe('alloy', V(.02, .318, -.075), -Z, [(.001, .046), (.03, .044), (.06, .032), (.074, 0)], 30)
    lathe('black', V(-.005, .315, .127), Z, [(.001, .002), (.015, .001), (.017, -.002)], 14)
    for k in range(0 if low() else 6):
        a = k / 6 * math.tau + .2
        lathe('steel', V(-.005 + math.cos(a) * .07, .315 + math.sin(a) * .07, .105), Z, [(.001, .008), (.006, .006), (.007, 0)], 6)
    # The cylinder lies forward, nearly flat.
    up = V(1, .14).normalized()
    side = V(-up.y, up.x)
    foot = V(.09, .31)
    rod('engine', foot, foot + up * .14, .04, 18)
    for k in range(9):
        h = .016 + k * .0135
        wide = .058 + .01 * math.sin(math.pi * k / 8)
        loft('fin', [ring(foot + up * (h - .0026), side, Z, wide, wide, seg(22), 3.2),
                     ring(foot + up * (h + .0026), side, Z, wide, wide, seg(22), 3.2)])
    head = foot + up * .152
    lathe('alloy', head, up, [(.001, .03), (.03, .028), (.048, .016), (.052, -.012), (.045, -.016)], 20)
    rod('black', head + Z * .045, head + Z * .085, .007, 6)
    tube('cable', bezier([head + Z * .085, V(.24, .39, .075), V(.23, .46, .02)], 6), .004, 5)
    tube('alloy', bezier([V(.2, .35, .02), V(.16, .42, .035), V(.04, .45, .04)], 7), .016, 10)
    lathe('alloy', V(.015, .43, .05), V(0, 1, 0), [(.001, .044), (.02, .04), (.028, .004), (.026, -.026), (.001, -.03)], 14)


def drive():
    """Exhaust on the right, the enclosed chain case on the left, swing arm and rear legs."""
    path = bezier([V(.22, .285, .03), V(.2, .235, .08), V(.09, .215, .115), V(-.08, .222, .13), V(-.24, .235, .135)], 8)
    tube('exhaust', path, .0165, 12)
    a, b = V(-.23, .235, .135), V(-.79, .298, .15)
    d = (b - a).normalized()
    length = (b - a).length
    lathe('exhaust', a, d, [(.016, length), (.03, length), (.043, length - .022), (.042, .28), (.034, .09), (.017, 0)], 26)
    lathe('black', b, d, [(.001, -.004), (.016, .001), (.017, .003)], 14)
    rod('black', b - d * .01, b + d * .025, .011, 10)
    rod('steel', b - d * .17, V(-.6, .37, .11), .007, 6)
    # Chain case: two runs that swell into the drums at both ends.
    case = [(-.66, .275), (-.645, .32), (-.57, .348), (-.5, .325), (-.3, .338), (-.12, .372), (-.03, .355), (-.02, .31),
            (-.07, .265), (-.3, .248), (-.5, .235), (-.58, .205), (-.645, .23)]
    plate('paint', case, -.108, -.07, .014)
    for x, y in ((-.57, .277), (-.09, .317)):
        lathe('black', V(x, y, -.108), -Z, [(.001, .005), (.018, .004), (.022, -.002)], 14)
    for s in (-1, 1):
        rod('frame', V(-.11, .34, s * .08), V(REAR, R, s * .09), .019, 10)
        shock(V(-.545, .295, s * .12), V(-.475, .66, s * .128), 'paint')
    rod('frame', V(-.11, .34, -.095), V(-.11, .34, .095), .016, 9)


def fittings():
    for s in (-1, 1):
        pedal(V(-.01, .245, s * .06), V(-.01, .245, s * .165))
    tube('steel', bezier([V(-.06, .22, .09), V(.08, .2, .14), V(.17, .28, .145)], 5), .0075, 7)
    box('rubber', V(.175, .287, .145), (.038, .016, .032), .005)
    tube('chrome', bezier([V(.02, .32, -.13), V(.1, .34, -.16), V(.14, .36, -.165)], 4), .0075, 7)
    tube('steel', [V(.02, .32, -.14), V(-.11, .34, -.15)], .007, 7)
    tube('chrome', bezier([V(-.075, .33, .13), V(-.12, .43, .175), V(-.19, .47, .18)], 5), .009, 8)
    rod('rubber', V(-.19, .47, .175), V(-.19, .47, .232), .013, 10)
    # Tail lamp, indicators, plate and the carrier.
    tail_lamp(V(-.79, .63))
    box('paint', V(-.735, .63), (.08, .06, .09), .016)
    for s in (-1, 1):
        rod('black', V(-.71, .63, s * .04), V(-.712, .627, s * .135), .008, 7)
        lamp_round('black', V(-.725, .627, s * .15), V(-1, 0, s * .1), .033)
    number_plate(V(-.826, .495), tilt=.16)
    rod('black', V(-.8, .59, 0), V(-.82, .53, 0), .012, 7)
    for s in (-1, 1):
        tube('steel', bezier([V(-.55, .7, s * .09), V(-.62, .752, s * .112), V(-.78, .758, s * .115), V(-.878, .758, s * .09)], 5), .01, 8)
        rod('steel', V(-.7, .66, s * .075), V(-.72, .752, s * .112), .008, 7)
    rod('steel', V(-.878, .758, -.09), V(-.878, .758, .09), .01, 8)
    for x in (-.64, -.70, -.76, -.82):
        rod('steel', V(x, .758, -.112), V(x, .758, .112), .0065, 7)
    lathe('black', V(.34, .6, -.075), V(1, -.2), [(.001, .025), (.033, .022), (.04, .008), (.038, -.01)], 18)


def helmet():
    """An off-white open-face helmet lying on the carrier, strapped down with a rubber cord."""
    c = V(-.755, .862, 0)
    n, rows = seg(32), seg(12)

    def shell(mat, r, down, flip=False):
        rings = []
        for i in range(rows + 1):
            polar = .04 + (down - .04) * i / rows
            line = []
            for k in range(n):
                a = k / n * math.tau
                face = max(0, math.cos(a)) ** 8
                p = polar * (1 - face * .3 * (i / rows) ** 3)
                line.append(c + V(math.sin(p) * math.cos(a) * r * 1.08, math.cos(p) * r * .98, math.sin(p) * math.sin(a) * r * .95))
            rings.append(line)
        for a, b in zip(rings, rings[1:]):
            for k in range(n):
                j = (k + 1) % n
                out = (a[k] + b[j]) / 2 - c
                quad(mat, a[k], a[j], b[j], b[k], -out if flip else out)
        tip = c + V(0, r * .98)
        for k in range(n):
            quad(mat, tip, rings[0][k], rings[0][(k + 1) % n], tip, V(0, -1 if flip else 1))
        return rings[-1]
    edge = shell('helmet', .128, 1.9)
    inner = shell('black', .113, 1.9, True)
    for k in range(n):
        j = (k + 1) % n
        quad('black', edge[k], edge[j], inner[j], inner[k], V(0, -1))
    tube('grip', edge + [edge[0]], .006, 6, False)
    for s in (-1, 1):
        lathe('steel', c + V(.03, -.005, s * .122), Z * s, [(.001, .006), (.006, .004), (.008, -.002)], 8)
        tube('grip', bezier([c + V(.01, -.035, s * .12), c + V(-.02, -.09, s * .12), V(-.74, .765, s * .116)], 5), .004, 5)
    cord = [V(-.64, .75, .112), c + V(.05, .085, .085), c + V(.04, .126, 0), c + V(.05, .085, -.085), V(-.64, .75, -.112)]
    tube('cord', bezier(cord, 6), .006, 6)


def stands():
    z = -.25
    foot = V(-.13, unlean(.007, z), z)
    tube('frame', [V(-.09, .27, -.095), foot], .012, 8)
    box('frame', foot, (.07, .012, .048), .004)
    tube('steel', [V(-.11, .2, -.145), V(-.21, .28, -.095)], .008, 6)
    for s in (-1, 1):
        tube('frame', [V(-.07, .23, s * .085), V(-.2, .18, s * .11), V(-.33, .17, s * .1)], .012, 7)
    rod('frame', V(-.2, .18, -.11), V(-.2, .18, .11), .012, 7)


def build():
    front_end()
    wheel(REAR, R, .036, .214, .066, -1)
    leg_shields()
    frame_body()
    seat()
    engine()
    drive()
    fittings()
    stands()
    helmet()
