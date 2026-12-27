"""The timber stake body: plank deck, steel rails and stake posts, boards, headboard guard and tail lamps."""
import math
from mathutils import Matrix
from geo import V, add, box, rod, tube, grid
from dims import TAIL, BED_FRONT, DECK

BOARDS = (1.075, 1.275, 1.475)


def plank(centre, size, seed, along=0):
    """A board with its own stretch of the wood picture, grain running along the given axis."""
    cx, cy, cz = centre
    half = [s / 2 for s in size]
    across = [i for i in (2, 1, 0) if i != along]
    u0, v0 = (seed * .377) % 1, (seed % 8) / 8
    pts = [V(cx + sx * half[0], cy + sy * half[1], cz + sz * half[2]) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    uvs = []
    for f in faces:
        n = (pts[f[1]] - pts[f[0]]).cross(pts[f[2]] - pts[f[0]])
        axis = max(range(3), key=lambda k: abs(n[k]))
        other = next(k for k in across if k != axis) if axis != along else across[0]
        if axis == along:
            uvs.append([(u0 + pts[i][across[0]] * .2, v0 + .02 + (pts[i][across[1]] - centre[across[1]]) * .1) for i in f])
        else:
            width = size[other]
            uvs.append([(u0 + pts[i][along] / 3, v0 + .008 + (pts[i][other] - centre[other] + width / 2) / max(width, .001) * .108) for i in f])
    add('wood', pts, faces, uvs, closed=True)


def bolt(x, y, z, s):
    rod('rust', (x, y, z), (x, y, z + s * .008), .013, 7)


def bed(phone):
    length, mid = BED_FRONT - TAIL, (BED_FRONT + TAIL) / 2
    for i in range(8):
        plank((mid, DECK - .025, -.85 + i * .2428), (length - .012, .05, .234), i + 1)
    for x in (TAIL + .3, TAIL + 1.25, TAIL + 2.2, TAIL + 3.15):
        box('bedsteel', (x, .83, 0), (.08, .072, 1.94), .006)
    posts = [TAIL + .04 + (length - .09) * i / 4 for i in range(5)]
    for s in (1, -1):
        box('bedsteel', (mid, .865, s * 1.002), (length, .14, .046), .012)
        box('rust', (mid, .937, s * 1.002), (length - .04, .012, .03), .004)
        for k, x in enumerate(posts):
            box('bedsteel', (x, 1.19, s * 1.01), (.058, .70, .044), .007)
            box('rust', (x, .87, s * 1.031), (.092, .12, .014), .004)
        for j, y in enumerate(BOARDS):
            # Each tier is two boards, butted on the middle post and never quite level.
            for k, (a, b) in enumerate(((TAIL + .03, posts[2] - .004), (posts[2] + .004, BED_FRONT - .012))):
                plank(((a + b) / 2, y + .006 * math.sin(k * 3 + j + s), s * .972), (b - a, .135, .03), j * 2 + k + (s + 1) * 3 + 9)
            for x in posts:
                if not phone and y > 1.2:
                    bolt(x, y + .025, s * 1.031, s)
                    bolt(x, y - .025, s * 1.031, s)
        x = TAIL + .35
        while x < BED_FRONT - .1:
            tube('rust', [V(x, .84, s * 1.022), V(x, .80, s * 1.05), V(x + .03, .775, s * 1.055), V(x + .06, .805, s * 1.03)], .008, 5)
            x += .55
        # Amber reflector on the rail.
        box('amber', (-.45, .865, s * 1.028), (.09, .045, .008), .003)
    # Tail boards and their posts.
    for j, y in enumerate(BOARDS):
        plank((TAIL + .046, y, 0), (.03, .135, 1.912), 25 + j, along=2)
    for z in (-.5, .5):
        box('bedsteel', (TAIL + .016, 1.19, z), (.028, .70, .06), .006)
    box('bedsteel', (TAIL + .026, .865, 0), (.05, .14, 1.955), .01)
    # Headboard: a tube guard behind the cab.
    x = BED_FRONT + .045
    for z in (-.90, 0, .90):
        box('bedsteel', (x, 1.60, z), (.05, 1.50, .05), .01)
    for y in (1.55, 1.90, 2.33):
        rod('bedsteel', (x, y, -.92), (x, y, .92), .024, 8)
    for z in (-.74, -.58, -.42, -.26, -.10, .10, .26, .42, .58, .74):
        rod('bedsteel', (x, 1.55, z), (x, 2.33, z), .009, 6)
    # Tail: underrun bar, lamp clusters and the rear plate.
    box('bedsteel', (TAIL + .06, .50, 0), (.07, .10, 1.86), .016)
    for s in (1, -1):
        box('chassis', (TAIL + .10, .66, s * .50), (.05, .30, .07), .008)
        box('chassis', (TAIL + .06, .66, s * .76), (.07, .13, .30), .02)
        for z, w, kind in ((s * .815, .15, 'amber'), (s * .705, .06, 'white'), (s * .635, .06, 'red')):
            box(kind, (TAIL + .017, .66, z), (.022, .10, w - .004), .008)
    box('rubber', (TAIL + .012, .505, 0), (.012, .14, .45), .004)
    add('platerear', [(TAIL + .004, .445, -.205), (TAIL + .004, .445, .205), (TAIL + .004, .562, .205), (TAIL + .004, .562, -.205)],
        [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]])
