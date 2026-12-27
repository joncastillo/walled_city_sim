"""What is fixed to the outside of the cab: grille, lamps, bumper, wipers, mirrors, handles and arches."""
import math
from mathutils import Matrix
from geo import V, add, box, rod, tube, lathe, patch, cdt, grid, rounded_rect
from dims import NOSE, CAB_FOOT, FRONT_AXLE, WHEEL_R, ARCH_R
import cab
from cab import S, side, front, START, LEN


def face_x(z, y):
    return S(*front(z, y)).x


def strip(material, s0, s1, y0, y1, off, uv=False, n=0, mirror=False):
    n = n or max(2, int(abs(s1 - s0) / .09))
    """A piece laid on the body between two stations and two heights."""
    rows = [[S(s0 + (s1 - s0) * i / n, y0 + (y1 - y0) * j / 2, off) for j in range(3)] for i in range(n + 1)]
    tex = [[(1 - i / n if mirror else i / n, j / 2) for j in range(3)] for i in range(n + 1)] if uv else None
    # s grows from +z to -z across the front and toward the nose on the right-hand side.
    mid = rows[n // 2][1]
    test = (rows[n // 2 + 1][1] - mid).cross(rows[n // 2][2] - mid)
    grid(material, rows, tex, flip=test.dot(cab.normal((s0 + s1) / 2, (y0 + y1) / 2)) < 0)


def edged(material, s0, s1, y0, y1, off, depth=.02, uv=False, mirror=False):
    """A strip that stands proud of the body, with its edges turned back into it."""
    strip(material, s0, s1, y0, y1, off, uv, mirror=mirror)
    n = max(1, int(abs(s1 - s0) / .12))
    loop = [(s0 + (s1 - s0) * i / n, y0) for i in range(n + 1)] + [(s1 - (s1 - s0) * i / n, y1) for i in range(n + 1)]
    for rows in ([[S(s, y, o) for s, y in loop + [loop[0]]] for o in (off, off - depth)],):
        grid(material, rows)


def grille():
    a, b = front(.80, 1.05)[0], front(-.80, 1.05)[0]
    edged('gap', a, b, .985, 1.135, .012)
    for y in (1.0, 1.02, 1.04, 1.08, 1.10, 1.12):
        tube('satin', [S(a + (b - a) * i / 16, y, .016) for i in range(17)], .0042, 4)
    strip('badge', front(.25, 1.06)[0], front(-.25, 1.06)[0], 1.018, 1.106, .024, uv=True)
    strip('elfbadge', front(-.54, 1.2)[0], front(-.74, 1.2)[0], 1.175, 1.235, .004, uv=True)
    # Seven upright openings between the lamps.
    for i in range(7):
        z = (i - 3) * .09
        edged('gap', front(z + .026, .87)[0], front(z - .026, .87)[0], .80, .945, .003, .01)
    # Amber lamps wrapping the corners at the ends of the grille.
    for a, b in ((START[3] + LEN[3] * .42, front(.81, 1.05)[0]), (front(-.81, 1.05)[0], START[5] + LEN[5] * .58)):
        edged('amber', a, b, .992, 1.132, .022, .03, uv=True)
        rim = [(a + (b - a) * i / 6, .99) for i in range(7)] + [(b - (b - a) * i / 6, 1.134) for i in range(7)]
        tube('rubber', [S(s, y, .02) for s, y in rim], .009, 5, True)


def headlamps(phone):
    for s in (1, -1):
        for z in (.50, .71):
            z *= s
            y, w, h = .872, .178, .112
            x = face_x(z, y)
            box('gap', (x, y, z), (.03, h + .032, w + .03), .012)
            tube('satin', [V(x + .028, y + v, z + u) for u, v in rounded_rect(-w / 2 - .008, -h / 2 - .008, w / 2 + .008, h / 2 + .008, .018, 2)], .006, 5, True)
            # The reflector: a shallow faceted dish behind the glass.
            n = 4 if phone else 6
            rows, tex = [], []
            for i in range(n + 1):
                u = i / n * 2 - 1
                rows.append([V(x + .0165 + .012 * max(abs(u), abs(j / n * 2 - 1)) ** 2,
                               y + (j / n * 2 - 1) * h / 2, z - u * w / 2) for j in range(n + 1)])
                tex.append([(i / n, j / n) for j in range(n + 1)])
            grid('reflector', rows, tex)
            rod('bulb', (x + .016, y, z), (x + .028, y, z), .014, 8)
            lens = [[V(x + .031 + .007 * (1 - (i / 3 - 1) ** 2) * (1 - (j - 1) ** 2), y + (j - 1) * (h / 2 + .004),
                       z - (i / 3 - 1) * (w / 2 + .004)) for j in range(3)] for i in range(7)]
            grid('lens', lens, [[(i / 6, j / 2) for j in range(3)] for i in range(7)])


def bumper(plate_y=.585):
    """A pressed steel bar that wraps round the corners, grey paint gone dull."""
    a, b = START[3] - .14, START[5] + LEN[5] + .14
    lead = NOSE - face_x(0, .76)
    n = 16 if cab.geo.light else 30
    profile = [(-.075, .505), (-.012, .505), (0, .52), (0, .60), (-.012, .615), (-.012, .645), (0, .66), (0, .70),
               (-.02, .722), (-.075, .722), (-.075, .505)]
    rows = []
    for i in range(n + 1):
        s = a + (b - a) * i / n
        rows.append([S(s, .76, lead + o) * 1 for o, _ in profile])
        for p, (_, y) in zip(rows[-1], profile):
            p.y = y
    grid('bumper', rows)
    for i in (0, n):
        add('bumper', rows[i][:-1], [list(range(10)) if i == n else list(range(10))[::-1]])
    for z in (-.66, .66):
        x = face_x(z, .76) + lead
        box('gap', (x - .012, .575, z), (.03, .085, .23), .01)
        box('foglamp', (x + .004, .575, z), (.016, .062, .20), .008)
    for z in (-.36, .36):
        box('gap', (NOSE - .012, .57, z), (.022, .06, .13), .01)
    box('gap', (NOSE - .004, plate_y, 0), (.014, .135, .43), .004)
    add('platefront', [(NOSE + .0055, plate_y - .058, .205), (NOSE + .0055, plate_y - .058, -.205),
                       (NOSE + .0055, plate_y + .058, -.205), (NOSE + .0055, plate_y + .058, .205)],
        [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]])


def wipers():
    for pivot, rest in ((.66, .34), (-.08, -.40)):
        base = S(*front(pivot, 1.362), .014)
        middle = S(*front(rest, 1.468), .03)
        rod('rubber', S(*front(pivot, 1.362), -.01), base, .022, 10)
        tube('rubber', [base, S(*front((pivot + rest) / 2, 1.43), .036), middle], .008, 6)
        blade = [S(*front(rest + .24 - .48 * i / 8, 1.455 + .03 * i / 8), .016) for i in range(9)]
        tube('rubber', blade, .0075, 5)
        rod('rubber', middle, blade[4], .007, 5)
    # Washer jets on the panel below the screen.
    for z in (-.3, .35):
        box('rubber', S(*front(z, 1.352), .006), (.018, .012, .03), .004)


def mirrors():
    for s in (1, -1):
        root_hi = S(*side(2.64, 1.62, s))
        root_lo = S(*side(2.68, 1.30, s))
        head = V(2.80, 1.64, s * 1.17)
        tube('rubber', [root_hi, V(2.74, 1.86, s * 1.09), V(head.x, head.y + .17, head.z)], .012)
        tube('rubber', [root_lo, V(2.78, 1.36, s * 1.13), V(head.x, head.y - .17, head.z)], .012)
        for p in (root_hi, root_lo):
            box('rubber', p, (.06, .08, .035), .012)
        turn = Matrix.Rotation(math.radians(s * 12), 3, 'Y')
        box('mirrorshell', head, (.085, .38, .19), .034, 2, turn)
        face = [turn @ V(-.0445, dy, dz) + head for dy, dz in ((-.165, -.072), (-.165, .072), (.165, .072), (.165, -.072))]
        add('mirrorglass', face, [[0, 1, 2, 3]])
    # A round blind-spot mirror on the near side.
    stem = S(*side(2.66, 1.36, -1))
    tube('rubber', [stem, V(2.89, 1.34, -1.08), V(2.90, 1.30, -1.10)], .008)
    lathe('mirrorshell', (2.89, 1.30, -1.10), (1, 0, 0), [(.001, .05), (.04, .045), (.072, .01), (.078, -.012)], 18)
    lathe('mirrorglass', (2.878, 1.30, -1.10), (-1, 0, 0), [(.076, 0), (.05, .012), (.001, .018)], 18)


def handles():
    for s in (1, -1):
        p = S(*side(1.79, 1.27, s), .006)
        box('gap', p, (.165, .072, .012), .006)
        box('rubber', p + V(.004, .006, s * .012), (.12, .03, .022), .01)
        rod('satin', S(*side(1.72, 1.18, s), -.004), S(*side(1.72, 1.18, s), .006), .012, 10)
        # Side repeater and the hinge plates at the front of the door.
        box('amber', S(*side(2.62, 1.12, s), .012), (.075, .045, .024), .011)
        for y in (.98, 1.62):
            x = 2.655 if y < 1.2 else 2.59
            rod('paint', S(*side(x, y - .045, s), .006), S(*side(x, y + .045, s), .006), .01, 8)
        # The owner's name, painted on the door.
        a, b = side(1.83, 1.13, s)[0], side(2.50, 1.13, s)[0]
        strip('doorsign', min(a, b), max(a, b), .985, 1.215, .004, uv=True, n=14, mirror=s < 0)
        # Step ahead of the wheel.
        box('bumper', (2.34, .53, s * .875), (.24, .035, .18), .01)
        for x in (2.25, 2.43):
            rod('chassis', (x, .53, s * .80), (x, .70, s * .80), .014, 6)


def arches():
    """A rolled lip round each opening and the black liner behind it."""
    reach = math.acos((CAB_FOOT - WHEEL_R) / ARCH_R)
    for s in (1, -1):
        angles = [math.pi / 2 - reach + 2 * reach * i / 20 for i in range(21)]
        edge = [S(*side(FRONT_AXLE + ARCH_R * math.cos(a), WHEEL_R + ARCH_R * math.sin(a), s), .004) for a in angles]
        tube('paint', edge, .016, 6)
        rows = [[V(p.x, p.y + .004, p.z - s * d) for p in edge] for d in (.012, .16, .34)]
        for r in rows:
            grid_rows = r
        grid('liner', rows, flip=False)
        grid('liner', [r[::-1] for r in rows])
