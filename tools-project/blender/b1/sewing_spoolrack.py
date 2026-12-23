# The 3/F sewing workshop's spool rack (built by sewing-furniture.py). It hangs across the east window, so it stands
# clear of the half curtain on spacers, on iron straps from coach screws in the window head.
import math, random
from mathutils import Vector
from sewing_kit import TAU, plain, card, mesh, block, tube, smooth, ring, sheet, pale, dark, iron, rust, brass, steel

OUT = .062  # how far the boards stand off the wall


def cone(x, y, z, colour, fill, size, r):
    """A thread cone wound crosswise, each one used down by its own amount and seldom wound true."""
    thread = plain('cotton-' + colour[1:], colour, .55)
    lit = plain('cotton-lit-' + colour[1:], '#%02x%02x%02x' % tuple(min(255, int(int(colour[c:c + 2], 16) * 1.25) + 16) for c in (1, 3, 5)), .45)
    low, tall = (.017 + .019 * fill) * size, .088 * size
    lean, turn = r.uniform(-.006, .006), r.uniform(0, TAU)
    tube([(x, y - .004, z), (x, y + .002, z)], low + .002, card(), 18)
    belly = r.uniform(-.16, .22)  # some bulge where the winder lingered, some are waisted

    def rad(t):
        return (low * (1 - t) + .0125 * size * t) * (1 + belly * math.sin(math.pi * t) * fill)
    steps = 16
    tube([(x + lean * k / steps, y + tall * k / steps, z) for k in range(steps + 1)],
         lambda t: rad(t) * (1 + .03 * math.sin(t * 40 + turn) + .02 * math.sin(t * 97)), thread, 18)
    tube([(x + lean, y + tall, z), (x + lean * 1.2, y + tall + .018, z)], .0085 * size, card(), 10)
    for way, turns in ((1, r.uniform(4, 7)), (-1, r.uniform(2.5, 5))):
        wound = []
        for k in range(97):
            t = k / 96 * r.uniform(.985, 1)
            a = turn + way * t * TAU * turns + .25 * math.sin(t * 23 + turn)
            wound.append((x + lean * t + rad(t) * 1.04 * math.sin(a), y + tall * t, z + rad(t) * 1.04 * math.cos(a)))
        tube(wound, .0008, lit, 3, False)
    return (x + lean + rad(.8) * math.sin(turn), y + tall * .8, z + rad(.8) * math.cos(turn)), thread


def reel(x, y, z, colour, r, lie=None):
    """A small wooden reel, standing or knocked on its side."""
    thread = plain('cotton-' + colour[1:], colour, .55)
    if lie is None:
        at = lambda h: (x, y + h, z)
    else:
        at = lambda h: (x + (h - .025) * math.cos(lie), y + .019, z + (h - .025) * math.sin(lie))
    for a, b, rad, finish in ((0, .008, .019, pale()), (.008, .042, r.uniform(.011, .017), thread), (.042, .05, .019, pale())):
        tube([at(a), at(b)], rad, finish, 14)


def spoolrack():
    r = random.Random(37)
    twine = plain('cotton-twine', '#8a7a58', .9)
    for k in range(4):
        block((-.285 + k * .19, 1.66 - r.uniform(0, .006), OUT + .012), (.186, .5 + r.uniform(-.012, .008), .022), pale(), .003)
    for y in (1.43, 1.89):  # ledger battens behind, with the spacers that hold them off the window
        block((0, y, OUT - .008), (.8, .045, .018), dark(), .003)
        for x in (-.36, .36):
            block((x, y, (OUT - .017) / 2), (.04, .04, OUT - .017), dark(), .003)
        block((0, y, OUT + .028), (.78, .032, .012), dark(), .003)
        for x in (-.36, -.12, .12, .36):
            tube([(x, y, OUT + .034), (x, y, OUT + .041)], lambda t: .008 * (1 - .4 * t), rust(), 8)
    colours = ('#8d2f28', '#2f4d78', '#d8d2c2', '#4c6a45', '#a8802f', '#262320', '#b06d70', '#6a4a68', '#7d8a8c', '#c9a27a')
    rows = ((1.5, (-.31, -.225, -.14, -.045, .04, .155, .245, .315)), (1.676, (-.3, -.19, -.09, .02, .11, .19, .3)), (1.842, (-.31, -.2, -.1, .015, .135, .225, .31)))
    ends = []
    for j, (y, xs) in enumerate(rows):
        block((0, y - .016, OUT + .06), (.75, .014, .095), dark(), .003)
        block((0, y - .004, OUT + .104), (.75, .012, .008), dark(), .002)
        for x in (-.36, .36):  # shaped end brackets under each shelf
            mesh('cheek', [(x, y - .023, OUT + .022), (x, y - .023, OUT + .095), (x, y - .075, OUT + .022)], [(0, 1, 2), (2, 1, 0)], dark())
        for i, x in enumerate(xs):
            z = OUT + .062 + r.uniform(-.014, .012)
            colour = colours[(i * 3 + j * 7 + r.randrange(2)) % len(colours)]
            if r.random() < .28:
                reel(x, y - .009, z, colour, r)
                if r.random() < .6:
                    reel(x + .006, y + .041, z, colours[r.randrange(len(colours))], r)
            elif (i, j) == (4, 0):
                reel(x, y - .009, z, colour, r, .5)
            elif (i, j) == (2, 2):  # an empty peg
                tube([(x, y - .009, z), (x, y + .06, z)], .004, pale(), 6)
            else:
                size = min(1.0, r.uniform(.72, 1.06))
                end, thread = cone(x, y - .005, z, colour, r.random() ** .6, size, r)
                if r.random() < .34:
                    ends.append((end, thread))
    for (x, y, z), thread in ends:  # loose ends over the lip and down
        drop = r.uniform(.06, .2)
        tube(smooth([(x, y, z), (x + r.uniform(-.02, .02), y - .05, OUT + .112), (x + r.uniform(-.02, .02), y - .09, OUT + .115),
                     (x + r.uniform(-.035, .035), y - .09 - drop, OUT + .09)]), .0008, thread, 3)
    for x in (-.33, .33):  # the straps: forged flat iron, eyed over coach screws driven into the window head
        top = (x * .8, 2.13, .02)
        tube([(x, 1.84, OUT + .034), (x, 1.92, OUT + .024), top], .0055, rust(), 6)
        ring((x * .8, 2.136, .02), .012, .004, rust(), 'xy', 14)
        tube([(x * .8, 2.14, 0), (x * .8, 2.14, .034)], .007, iron(), 8)
        block((x * .8, 2.14, .004), (.028, .028, .006), rust(), .001)
        block((x, 1.855, OUT + .033), (.03, .085, .005), rust(), .001)
        for y in (1.828, 1.882):
            tube([(x, y, OUT + .034), (x, y, OUT + .043)], .006, iron(), 8)
    # Shears, a tape, a bobbin tin and a pincushion bracelet hung about it.
    z = OUT + .045
    tube([(.43, 1.72, OUT + .01), (.43, 1.72, z)], .006, rust(), 8)
    block((.39, 1.72, OUT + .012), (.07, .018, .012), dark(), .002)
    for s in (-1, 1):
        ring((.43 + s * .033, 1.645, z), .028, .0062, iron(), 'xy', 20)
        tube([(.43 + s * .018, 1.668, z), (.43 - s * .004, 1.735, z), (.43 - s * .022, 1.52, z)], lambda t: .007 * (1 - .75 * t), steel(), 6)
    tape = plain('paper-tape', '#d5bc62', .7)
    path = smooth([(-.41, 1.4, z + .02), (-.395, 1.62, z), (-.385, 1.9, z + .012), (-.405, 1.93, z), (-.425, 1.88, z - .006), (-.43, 1.62, z), (-.41, 1.45, z + .01), (-.425, 1.31, z)], 8)
    n = len(path) - 1
    sheet(lambda u, v: (path[round(u * n)][0] + (v - .5) * .017 * math.cos(u * 9), path[round(u * n)][1], path[round(u * n)][2] + (v - .5) * .017 * math.sin(u * 9)), n, 1, tape)
    tube([(-.385, 1.895, OUT), (-.385, 1.895, z + .016)], .006, rust(), 8)
    tin = plain('paint-tinblue', '#3f5f74', .4, .3)
    block((.2, 1.385, OUT + .05), (.13, .05, .07), tin, .006)
    for k in range(4):
        x = .155 + k * .03
        tube([(x, 1.41, OUT + .05), (x, 1.424, OUT + .05)], .012, steel(), 10)
        tube([(x, 1.412, OUT + .05), (x, 1.422, OUT + .05)], .0128, plain('cotton-' + colours[k][1:], colours[k], .55), 10)
    for x in (.15, .25):
        tube([(x, 1.425, OUT), (x, 1.36, OUT + .03), (x, 1.36, OUT + .082), (x, 1.39, OUT + .088)], .004, rust(), 6)
