"""The load: a canvas sheet roped over crates and drums, with a drum, a sack and a coil left bare at the tail."""
import math
from mathutils import noise
from geo import V, add, box, rod, tube, lathe, grid
from dims import TAIL, BED_FRONT, DECK
from bed import plank

X0, X1 = TAIL + .66, BED_FRONT - .09
ROPES = (.14, .5, .85)
# Under the sheet: along, across, half length, half width and height above the deck.
LOAD = ((.13, -.36, .24, .28, .30), (.31, .30, .34, .36, .46), (.52, -.2, .26, .40, .60), (.68, .34, .30, .24, .34), (.84, -.18, .30, .44, .50))


def height(u, z):
    long = X1 - X0
    h = .64
    for hu, hz, hl, hw, hh in LOAD:
        out = math.hypot(max(0, abs(u - hu) * long - hl * .8), max(0, abs(z - hz) - hw * .8))
        h = max(h, .64 + hh - out * .95)
    tight = max(math.exp(-(((u - k) * long / .06) ** 2)) for k in ROPES)
    pull = max(math.exp(-(((u - k) * long / .32) ** 2)) for k in ROPES)
    folds = (.009 * math.sin(u * 47 + z * 11) * math.sin(z * 8 - u * 23) + .03 * pull * math.sin(z * 25 + u * 19 + 2 * math.sin(u * 40))
             + .022 * noise.noise((u * 9, z * 4, 0)))
    return h - tight * .065 + folds * (1 - tight)


def across(u, t):
    """t runs from the hem on the left, over the top, to the hem on the right."""
    s, a, edge = (-1 if t < 0 else 1), abs(t), .83
    end = min(1, min(u, 1 - u) / .055)
    drop = (1 - math.sin(end * math.pi / 2)) * .42
    x = X0 + u * (X1 - X0)
    if a <= .72:
        z = s * a / .72 * edge
        return V(x, DECK + height(u, z) - drop * .8, z)
    k = (a - .72) / .28
    fold = math.sin(u * 53 + s) * .018 + math.sin(u * 21) * .016
    top = DECK + height(u, s * edge) - drop * .8
    hem = 1.27 + .065 * math.sin(u * 17 + s * 2) + .02 * math.sin(u * 61)
    # Out over the top board, then down outside it.
    out = edge + .235 * math.sin(min(1, k * 1.7) * math.pi / 2) + fold * min(1, k * 2)
    y = top + (hem - top) * k
    if y < 1.58:
        out = max(out, 1.043)
    return V(x, y, s * out)


def tarp(phone):
    nx, nz = (30, 20) if phone else (48, 28)
    rows = [[across(i / nx, j / nz * 2 - 1) for j in range(nz + 1)] for i in range(nx + 1)]
    uvs = [[(i / nx, j / nz) for j in range(nz + 1)] for i in range(nx + 1)]
    grid('tarp', rows, uvs, flip=True)
    for u in ROPES:
        line = [across(u, j / 14 - 1) + V(0, .013, 0) for j in range(29)]
        for p in line:
            p.z *= 1.01
        tube('rope', line, .0115, 5)
        for end, s in ((line[0], -1), (line[-1], 1)):
            hook = V(end.x + .07, .80, s * 1.058)
            tube('rope', [end, V(end.x + .02, 1.06, s * 1.052), hook], .0105, 5)
            tube('rope', [hook + V(-.02, 0, 0), hook + V(.0, -.02, s * .006), hook + V(.025, .0, 0), hook + V(.01, -.16, s * .004)], .009, 5)


def crates():
    for x, z, y in ((X0 + .24, -.45, 0), (X0 + .26, .42, 0), (X1 - .26, -.2, 0), (X1 - .26, .46, 0)):
        for i in range(3):
            for dz in (-.25, .25):
                plank((x, DECK + .07 + i * .125, z + dz * 1.0), (.42, .09, .018), 40 + i)
            for dx in (-.2, .2):
                plank((x + dx, DECK + .07 + i * .125, z), (.018, .09, .48), 43 + i, along=2)
        for dx in (-.2, .2):
            for dz in (-.23, .23):
                box('wood', (x + dx * .9, DECK + .19, z + dz * .95), (.03, .38, .03), .004)


def tail_load():
    x, z = TAIL + .34, -.50
    body = [(.001, 0), (.22, .004), (.236, .012), (.248, .03), (.236, .045), (.236, .235), (.248, .25), (.236, .265), (.236, .475),
            (.248, .49), (.236, .505), (.236, .69), (.248, .705), (.236, .72), (.22, .725), (.215, .71), (.001, .712)]
    lathe('drum', (x, DECK, z), (0, 1, 0), body, 28)
    rod('satin', (x + .09, DECK + .71, z), (x + .09, DECK + .735, z), .032, 12)
    # A tied sack of rice, slumped on the boards.
    n, m = 14, 20
    rows = []
    for i in range(n + 1):
        t = i / n
        y = .52 * t
        r = math.sin(math.pi * min(.93, .13 + t * .82)) ** .55 if t < .82 else .12 + (t - .9) ** 2 * 6
        row = []
        for j in range(m + 1):
            a = 2 * math.pi * j / m
            k = 1 + .11 * noise.noise((math.cos(a) * 1.7, math.sin(a) * 1.7, t * 4))
            row.append(V(x + .03 + math.cos(a) * .22 * r * k, DECK + y * (1 - .1 * math.cos(a)) + .004, .44 + math.sin(a) * .29 * r * k))
        rows.append(row)
    grid('sack', rows, [[(j / m * 2, i / n) for j in range(m + 1)] for i in range(n + 1)])
    add('sack', rows[0][:-1], [list(range(m))])
    add('sack', rows[n][:-1], [list(range(m))[::-1]])
    tube('rope', [V(x + .03 + math.cos(a) * .04, DECK + .43, .44 + math.sin(a) * .05) for a in [2 * math.pi * i / 12 for i in range(12)]], .009, 5, True)
    # A coil of spare rope.
    for i in range(5):
        r = .15 - i * .008
        tube('rope', [V(x + .06 + math.cos(a) * r, DECK + .02 + i * .022 + .006 * math.sin(a * 2 + i), -.06 + math.sin(a) * r)
                      for a in [2 * math.pi * k / 24 for k in range(24)]], .013, 5, True)


def load(phone):
    tarp(phone)
    crates()
    tail_load()
