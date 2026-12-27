"""Parts both motorbikes carry: spoked wheels with drum hubs, mudguards, springs, lamps, mirrors, controls, chain."""
import math
from mathutils import Vector
from kit import V, box, bezier, lathe, loft, low, quad, ring, rod, seg, sheet, tube

Z = V(0, 0, 1)


def wheel(x, radius, section, rim_r, drum_r, drum_side):
    """A tyre with tread and moulded wall on a chromed steel rim, laced to a finned alloy drum."""
    c = V(x, radius, 0)
    s = section
    tyre = [(rim_r + .004, s * .62), (rim_r + .022, s * .86), (radius - .036, s), (radius - .027, s * .985),
            (radius - .025, s * 1.02), (radius - .022, s * .965), (radius - .012, s * .8), (radius - .004, s * .55),
            (radius, s * .3), (radius - .0035, s * .2), (radius, s * .1), (radius, -s * .1), (radius - .0035, -s * .2),
            (radius, -s * .3), (radius - .004, -s * .55), (radius - .012, -s * .8), (radius - .022, -s * .965),
            (radius - .025, -s * 1.02), (radius - .027, -s * .985), (radius - .036, -s),
            (rim_r + .022, -s * .86), (rim_r + .004, -s * .62)]
    if low():
        tyre = [(rim_r + .004, s * .62), (radius - .034, s), (radius - .006, s * .6), (radius, 0),
                (radius - .006, -s * .6), (radius - .034, -s), (rim_r + .004, -s * .62)]
    lathe('tyre', c, Z, tyre, 44)
    # Tread cuts across the shoulders.
    if not low():
        for k in range(32):
            a = k / 40 * math.tau
            u, t = V(math.cos(a), math.sin(a)), V(-math.sin(a), math.cos(a)) * .0035
            for h0, h1, r0, r1 in ((s * .12, s * .5, radius, radius - .003), (-s * .5, -s * .12, radius - .003, radius)):
                skew = V(-math.sin(a), math.cos(a)) * (.012 if h0 > 0 else -.012)
                p, q = c + u * (r0 + .0009) + Z * h0 + skew, c + u * (r1 + .0009) + Z * h1
                quad('groove', p - t, p + t, q + t, q - t, u)
        rod('rubber', c + V(0, -rim_r, s * .4), c + V(0, -rim_r + .035, s * .4), .004, 5)
    rim = [(rim_r + .012, s * .66), (rim_r + .014, s * .5), (rim_r - .004, s * .46), (rim_r - .016, s * .25),
           (rim_r - .018, 0), (rim_r - .016, -s * .25), (rim_r - .004, -s * .46), (rim_r + .014, -s * .5),
           (rim_r + .012, -s * .66)]
    lathe('rim', c, Z, rim, 36)
    lathe('rim', c, Z, [(rim_r + .003, -s * .66), (rim_r + .003, s * .66)], 36)
    # The drum: a finned casting with a brake plate on one side.
    w = .05
    drum = [(.012, w + .012), (drum_r * .5, w + .01), (drum_r * .55, w - .004), (drum_r * .86, w - .008),
            (drum_r, w - .016), (drum_r, w - .03), (drum_r * .72, w - .036), (drum_r * .66, 0),
            (drum_r * .72, -w + .02), (drum_r * .9, -w + .016), (drum_r * .9, -w + .006), (.012, -w)]
    lathe('alloy', c, Z * drum_side, drum, 28)
    rod('steel', c - Z * .085, c + Z * .085, .009, 8)
    for s_ in (-1, 1):
        lathe('steel', c + Z * s_ * .085, Z * s_, [(.001, .016), (.012, .014), (.015, 0), (.009, -.004)], 6)
    spokes = 18 if low() else 36
    for k in range(spokes):
        a = k / spokes * math.tau
        side = 1 if k % 2 else -1
        lead = a + (.95 if (k // 2) % 2 else -.95)
        hub = c + V(math.cos(lead) * drum_r * .8, math.sin(lead) * drum_r * .8, side * (w - .014))
        out = c + V(math.cos(a) * (rim_r - .016), math.sin(a) * (rim_r - .016), side * s * .12)
        rod('steel', hub, out, .0019, 4, False)
        if not low():
            rod('rim', out.lerp(hub, .12), out, .0036, 4, False)


def fender(mat, c, radius, half, start, end, drop=.035, thick=.0035, steps=18):
    """A pressed mudguard: an arched section swept round the wheel from angle start to end (degrees, 90 is up)."""
    steps = seg(steps)
    across = [-1, -.9, -.66, -.33, 0, .33, .66, .9, 1]
    if low():
        across = [-1, -.66, 0, .66, 1]
    grid = []
    for i in range(steps + 1):
        a = math.radians(start + (end - start) * i / steps)
        u = V(math.cos(a), math.sin(a))
        grid.append([c + u * (radius - drop * abs(t) ** 2.4) + Z * (half * t) for t in across])
    sheet(mat, grid, thick)
    for j in (0, -1):
        tube(mat, [row[j] for row in grid], .0035, 5)


def spring(a, b, radius, coils, wire=.0042):
    """A coil over a damper."""
    d = b - a
    u = d.orthogonal().normalized()
    v = d.normalized().cross(u)
    n = coils * (6 if low() else 12)
    pts = [a + d * (i / n) + (u * math.cos(i / n * coils * math.tau) + v * math.sin(i / n * coils * math.tau)) * radius
           for i in range(n + 1)]
    tube('steel', pts, wire, 5)


def shock(a, b, cover):
    """A rear suspension leg from the swing arm at a to the frame at b."""
    d = b - a
    rod('steel', a + d * .08, a + d * .5, .012, 10)
    rod(cover, a + d * .55, b - d * .06, .022, 12)
    spring(a + d * .12, a + d * .72, .025, 9)
    for p in (a, b):
        rod('black', p - Z * .022, p + Z * .022, .018, 10)
        rod('steel', p - Z * .03, p + Z * .03, .008, 6)


def lamp_round(mat_shell, c, facing, radius, lens='amber'):
    """A small indicator: a body, a chrome ring and a domed coloured lens."""
    f = facing.normalized()
    lathe(mat_shell, c, f, [(radius * .9, .012), (radius, .004), (radius * .95, -.018), (radius * .55, -.038), (.004, -.044)], 14)
    lathe('steel', c, f, [(radius * .84, .017), (radius * .96, .011), (radius * .9, .009)], 14)
    lathe(lens, c, f, [(.002, .034), (radius * .45, .031), (radius * .74, .024), (radius * .85, .013)], 14)


def headlamp(c, w, h, shell):
    """A rectangular headlamp: bucket, chromed reflector with its bulb, and a fluted lens over them. Faces +x."""
    n = seg(28)

    def section(x, sw, sh, p=5.0):
        return ring(c + V(x, 0), Z, V(0, 1, 0), sw / 2, sh / 2, n, p)
    loft(shell, [section(-.095, w * .42, h * .42, 2.5), section(-.07, w * .82, h * .84, 3.5), section(-.02, w * 1.04, h * 1.06),
                 section(.026, w * 1.08, h * 1.1), section(.032, w * 1.02, h * 1.03)], (True, False))
    loft('steel', [section(.032, w * 1.02, h * 1.03), section(.038, w * .97, h * .96), section(.028, w * .92, h * .9)], (False, False))
    dish = [section(.026, w * .92, h * .9), section(.002, w * .74, h * .7, 3), section(-.02, w * .36, h * .36, 2), section(-.026, .02, .02, 2)]
    for a, b in zip(dish, dish[1:]):
        for k in range(n):
            j = (k + 1) % n
            mid = (a[k] + b[j]) / 2
            quad('mirror', a[k], a[j], b[j], b[k], c + V(.08, 0) - mid)
    lathe('bulb', c + V(-.012, 0), V(1, 0, 0), [(.001, .016), (.007, .012), (.009, 0), (.006, -.012)], 8)
    rows, cols = 5 if not low() else 3, 15 if not low() else 7
    grid = []
    for i in range(rows):
        t = i / (rows - 1) * 2 - 1
        line = []
        for j in range(cols):
            u = j / (cols - 1) * 2 - 1
            flute = .0007 if j % 2 else 0
            bulge = .014 * (1 - u * u * .7) * (1 - t * t * .7)
            line.append(c + V(.03 + bulge + flute, t * h * .45 * (1 - .08 * u ** 4), u * w * .465 * (1 - .06 * t ** 4)))
        grid.append(line)
    for i in range(rows - 1):
        for j in range(cols - 1):
            quad('lens', grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j], V(1, 0, 0))


def tail_lamp(c, shell='black'):
    """The square-shouldered red tail and brake lamp with a clear window over the plate."""
    box(shell, c + V(.022, 0), (.04, .082, .13), .014)
    box('steel', c + V(-.002, 0), (.012, .078, .126), .012)
    box('red', c + V(-.022, .002), (.035, .066, .114), .016)
    for k in range(5):
        box('red', c + V(-.0405, -.02 + k * .011), (.003, .004, .092), .001)
    box('lens', c + V(-.016, -.038), (.03, .012, .07), .004)


def mirror(foot, head, side, square=True):
    """A stalk from the lever perch and a glass in a black shell, its face to the rider."""
    mid = foot.lerp(head, .5) + V(.025, -.01, side * .03)
    tube('steel', bezier([foot, foot + V(.004, .05, side * .006), mid, head + V(.02, -.045, 0)], 6), .005, 7)
    lathe('black', foot + V(0, .008), V(0, 1, 0), [(.004, .014), (.009, .01), (.011, -.008)], 8)
    n = seg(22)
    p = 4.0 if square else 2.0

    def at(x, w, h):
        return ring(head + V(x, 0), Z, V(0, 1, 0), w, h, n, p)
    loft('black', [at(.028, .018, .012), at(.022, .042, .03), at(.004, .062, .042), at(-.012, .064, .044)], (True, False))
    loft('black', [at(-.012, .064, .044), at(-.014, .06, .04), at(-.008, .056, .036)], (False, False))
    face = at(-.008, .056, .036)
    for k in range(n):
        quad('mirror', head + V(-.009, 0), face[k], face[(k + 1) % n], head + V(-.009, 0), V(-1, 0, 0))


def controls(bar, side, perch):
    """Grip, lever, switch housing and cable at one end of the handlebar. bar is the bar's end point."""
    inward = V(0, 0, -side)
    start = bar + inward * .125
    rod('grip', start, bar, .0185, 14)
    for k in range(0 if low() else 5):
        p = start.lerp(bar, .1 + k * .18)
        rod('grip', p, p + V(0, 0, side * .006), .0202, 12, False)
    rod('grip', bar, bar + V(0, 0, side * .008), .022, 12)
    rod('grip', start - V(0, 0, side * .006), start, .025, 12)
    box('black', start + inward * .032, (.045, .048, .05), .012)
    box('red' if side > 0 else 'amber', start + inward * .032 + V(-.024, .012), (.006, .008, .016), .002)
    root = start + inward * .012 + V(.028, 0)
    box('alloy', root, (.028, .026, .032), .008)
    tube('alloy', bezier([root, root + V(.03, -.002, side * .025), root + V(.034, -.006, side * .09),
                          root + V(.02, -.008, side * .15)], 6), .0062, 7)
    lathe('alloy', root + V(.02, -.008, side * .152), V(0, 0, side), [(.001, .008), (.007, .005), (.008, -.004)], 8)
    mirror_foot = root + V(-.004, .012, -side * .004)
    mirror(mirror_foot, V(perch.x, perch.y, side * perch.z), side)


def chain_run(front, rear, r_front, r_rear, z):
    """Both runs of a roller chain and the two sprockets."""
    for c, r in ((front, r_front), (rear, r_rear)):
        lathe('steel', V(c.x, c.y, z), Z, [(r - .004, .004), (r - .004, -.004)], 24)
        for s in (-.004, .004):
            lathe('steel', V(c.x, c.y, z + s), Z * (1 if s > 0 else -1), [(.006, 0), (r - .004, 0)], 24)
    for sign in (1, -1):
        a = V(front.x, front.y + sign * r_front, z)
        b = V(rear.x, rear.y + sign * r_rear, z)
        links = 14 if low() else 46
        for i in range(links):
            p, q = a.lerp(b, i / links), a.lerp(b, (i + .72) / links)
            sag = V(0, -.006 * math.sin(math.pi * (i + .36) / links)) if sign < 0 else V(0, 0)
            rod('chain', p + sag, q + sag, .0052, 4)


def number_plate(c, w=.2, h=.145, tilt=0.0):
    """The yellow rear plate on its black backing, facing back."""
    turn = math.tan(tilt)
    box('black', c + V(.006, 0), (.006, h + .016, w + .016), .002, pitch=-tilt)
    x = lambda y: c.x - .0012 + y * turn
    quad('plate', V(x(-h / 2), c.y - h / 2, -w / 2), V(x(-h / 2), c.y - h / 2, w / 2),
         V(x(h / 2), c.y + h / 2, w / 2), V(x(h / 2), c.y + h / 2, -w / 2), V(-1, 0, 0))
    for y in (h * .38, -h * .38):
        for z in (-w * .42, w * .42):
            lathe('steel', V(x(y) - .001, c.y + y, z), V(-1, 0, 0), [(.001, .004), (.005, .002), (.006, 0)], 8)


def pedal(a, b, rubbered=True):
    """A bar ending in a rubber pad."""
    rod('steel', a, b, .008, 7)
    if rubbered:
        d = Vector((0, 0, math.copysign(.075, b.z)))
        rod('rubber', b - d * .1, b + d, .017, 10)
