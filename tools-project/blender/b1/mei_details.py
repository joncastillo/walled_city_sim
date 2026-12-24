# Tailoring of the hung washing, laid on the panels mei-wash.py draws. A panel is f(s, v) -> (x, y, z) in the
# garment's frame: s across it (-1..1), v down it.
import math
import garments


def patch(hung, f, lift, s0, s1, v0, v1, finish, stitch, flap=False, button=False, point=0.0, flip=None):
    """A piece stitched on a panel. lift is the signed distance it stands proud; point drops the middle of its foot."""
    flip = lift > 0 if flip is None else flip
    def g(u, v):
        s = s0 + (s1 - s0) * (u + 1) / 2
        x, y, z = f(s, v0 + (v1 - v0 + point * (1 - abs(u))) * v)
        return x, y, z + lift
    hung.grid(g, 10, 8, finish, flip)
    edge = [g(-1, i / 8) for i in range(9)] + [g(i / 5 - 1, 1) for i in range(1, 11)] + [g(1, 1 - i / 8) for i in range(1, 9)]
    hung.line(edge, finish, .0028)
    hung.line([g(i / 5 - 1, 0) for i in range(11)], finish, .0032)
    hung.line([(x, y, z + lift * .25) for x, y, z in [g(u * .86, v) for u, v in ((-1, .12), (-1, .9), (0, .9), (1, .9), (1, .12))]], stitch, .0011)
    if flap:
        def lid(u, v):
            x, y, z = g(u * 1.06, .3 * v * (1.45 - .45 * abs(u)) - .04)
            return x, y, z + lift * .8
        hung.grid(lid, 10, 3, finish, flip)
        hung.line([lid(i / 5 - 1, 1) for i in range(11)], finish, .003)
    if button:
        x, y, z = g(0, .25 if flap else .1)
        hung.button(x, y, z + lift * 1.2, .0065, 1 if lift > 0 else -1)


def trouser_leg(hung, front, back, side, body, style):
    """Back pockets and yoke, the slanted front pocket's lip, and what tells the two pairs apart."""
    hung.line([(x, y, z - .0016) for x, y, z in [back(-.99 + 1.98 * i / 12, .07 + .045 * ((i / 12) if side > 0 else (i / 12))) for i in range(13)]], body, .0028)
    if style == 'chino':
        # Welted back pockets with a buttoned flap.
        patch(hung, back, -.0042, -.5, .42, .15, .25, body, body, flap=True, button=True, flip=side < 0)
    else:
        patch(hung, back, -.0045, -.52, .48, .14, .31, body, body, point=.035, flip=side < 0)
    # The front pocket opens on the slant: a turned lip standing off the panel, dark beneath it.
    def lip(u, v):
        x, y, z = front(.3 + .68 * u + (v - .5) * .09, .002 + .17 * u ** 1.15)
        return x, y - (v - .5) * .012, z + .0016 + .0042 * math.sin(math.pi * u) * v
    hung.grid(lambda u, v: lip((u + 1) / 2, v), 10, 2, body, side > 0)
    hung.line([lip(i / 10, 1) for i in range(11)], body, .0027)
    if style == 'work' and side < 0:
        # A square of newer cloth mending the knee.
        patch(hung, front, .0042, -.68, .6, .5, .67, body, garments.plain("mg-button", "#e4dcc6", .35), flip=side > 0)


def fly(hung, front, body):
    """The fly: a flap of doubled cloth from the waistband to where the legs part."""
    def flap(u, v):
        x, y, z = front(-1, v * .23)
        u = (u + 1) / 2
        return x + .024 * u * (1 - v ** 4 * .8), y, z + .0042 + .0012 * u
    hung.grid(flap, 4, 14, body, True)
    hung.line([flap(1, i / 14) for i in range(15)], body, .0026)


def skirt(hung, body, rows, y0, half):
    """The side placket with its two buttons, and the two rows of stitching of a deep hem."""
    n = len(rows[0])
    for j in (-2, -3):
        hung_ring = rows[j] + [rows[j][0]]
        garments.tube(hung_ring, .0009, body, 3, .3)
    # The placket follows the pleat it is sewn to, a hair in front of it.
    for face in (1, -1):
        k = round(face * 48 / 360 * n) % n
        lift = garments.Vector((0, 0, 0))
        out = garments.Vector(hung.p(0, 0, face * .0032)) - garments.Vector(hung.p(0, 0, 0))
        strip = [[tuple(garments.Vector(rows[j][(k + d) % n]) + out) for d in (-3, -1, 1, 3)] for j in range(11)]
        garments.sheet(strip, body, .3)
        for edge in ([r[0] for r in strip], [r[-1] for r in strip], strip[-1]):
            garments.tube(edge, .0017, body, 3, .3)
        for j in (1, 6):
            x, y, z = hung.local(garments.common.at(strip[j][1]))
            hung.button(x, y, z + face * .002, .0048, face)


def fringe(hung, at_, d, finish):
    """Knotted tassels of loose warp threads along one end of a towel, no two the same length or lie."""
    for i in range(22):
        x, y, z = at_(i / 10.5 - 1, d)
        hung.line([(x, y + .001, z), (x, y - .005, z)], finish, .0042, 5)
        for k in (-1, 1):
            end = (x + k * .0028 + .004 * hung.n(i, k), y - .024 - .009 * hung.n(i * 2, k), z + .004 * hung.n(i, 3 + k))
            hung.line([(x, y - .005, z), ((x + end[0]) / 2 + k * .001, (y - .005 + end[1]) / 2, end[2]), end], finish, .0018)


def lettering(hung, at_):
    """The red greeting woven into the front drop, laid on the folds. UVs run 0..1 across it, v from its head."""
    nu, nv = 36, 8
    verts, uvs = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            x, y, z = at_(-.82 + 1.64 * i / nu, .175 + .06 * j / nv)
            verts.append(hung.p(x, y, z + .0014))
    n = nu + 1
    faces = [((j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1, j * n + i) for j in range(nv) for i in range(nu)]
    uvs = [[((k % n) / nu, (k // n) / nv) for k in f] for f in faces]
    garments.common.mesh('cloth', verts, faces, uvs, garments.plain('mg-towelword', '#a02c22', .95))


def cuff(hung, end, finish):
    """A buttoned cuff sewn to the foot of a long sleeve. end is the sleeve's last ring of points."""
    pts = [garments.Vector(p) for p in end]
    mid = sum(pts, garments.Vector()) / len(pts)

    def ring(drop, grow):
        # game coordinates: y is up
        return [tuple(mid + (p - mid) * grow - garments.Vector((0, drop, 0))) for p in pts]
    rows = [ring(-.006, 1.07), ring(.014, 1.05), ring(.034, 1.02), ring(.046, 1.0)]
    garments.sheet(rows, finish, .3, closed=True)
    for k, r in ((0, .0028), (1, .001), (2, .001), (3, .0028)):
        garments.tube(rows[k] + [rows[k][0]], r, finish, 3, .3)
    # One button on each face of the cuff's middle row.
    for face in (1, -1):
        local = [hung.local(garments.common.at(p)) for p in rows[1]]
        x, y, z = max(local, key=lambda q: face * q[2])
        hung.button(x, y - .004, z + face * .002, .0055, face)


def yoke(hung, front, back, finish):
    """The double row of stitching where the yoke joins the back, and the two shoulder seams on the front."""
    for v, r in ((.15, .0026), (.166, .001)):
        hung.line([(x, y, z - .0014) for x, y, z in [back(i / 14 * 1.9 - .95, v) for i in range(15)]], finish, r)
    for s in (-1, 1):
        hung.line([(x, y, z + .0014) for x, y, z in [front(s * (.3 + .65 * i / 8), .035 + .03 * i / 8) for i in range(9)]], finish, .0022)


def pen(hung, half):
    """A ball pen clipped in the chest pocket: a clear barrel, a blue cap and its clip over the pocket's edge."""
    cap = garments.plain('mg-pen', '#2d4f9e', .35)
    x, y = .5 * half, -.198
    z = .031
    hung_pts = lambda ys: [hung.p(x, y + d, z) for d in ys]
    garments.tube(hung_pts((-.035, .012)), .0042, garments.plain('mg-button', '#e4dcc6', .35), 8, .3)
    garments.tube(hung_pts((.012, .038, .042)), lambda t: .0052 if t < .9 else .002, cap, 8, .3)
    hung.line([(x, y + .036, z + .005), (x, y + .03, z + .0085), (x, y - .004, z + .0085)], cap, .0028, 5)


def sleeve_cloth(rows, finish, uv):
    """A sleeve with the weave hanging true: the rings of an empty sleeve sit steeply aslant, so the weft takes each
    point's own height and the warp runs round it. (Following the rings skews checks into diamonds.)"""
    n = len(rows[0])
    pts = [p for row in rows for p in row]
    around = sum(sum((garments.Vector(r[(i + 1) % n]) - garments.Vector(r[i])).length for i in range(n)) for r in rows) / len(rows)
    faces, uvs = [], []
    for j in range(len(rows) - 1):
        for i in range(n):
            k = (i + 1) % n
            face = (j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i)
            faces.append(face)
            uvs.append([(around * (i + c) / n / uv, pts[v][1] / uv) for v, c in zip(face, (0, 1, 1, 0))])
    garments.common.mesh('cloth', pts, faces, uvs, finish)


def label(hung):
    """A tailor's woven label inside the back of the neck, and the laundry tab at the side seam."""
    tape = garments.plain('mg-collar', '#d4cbb4', .9)
    hung.grid(lambda u, v: (u * .014, -.082 - .018 * v, -.0095), 4, 2, tape, True)
