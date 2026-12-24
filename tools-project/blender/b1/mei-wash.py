# The washing on the two bamboo poles in Mei's home: shirts, a blouse, trousers, a pleated skirt and a towel.
# Each garment is a closed front and back that meet at thin edges, with its hems, seams and buttons standing
# proud. Colours here are only for preview: world/kowloon/interiors/meis-things.ts gives each 'mg-' material the
# same woven print the curtain and blankets use. UVs are in metres / UV.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/mei-wash.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import garments
import mei_shade
import mei_details
from garments import along, TAU
import bpy
from mathutils import Vector, noise

UV = .3
HIGH, BAR = 2.2, .014   # the pole, as meis-things.ts draws it
SEAM = .0016


def made():
    return set(o for o in bpy.context.scene.collection.objects if o.type == 'MESH')


def shaded(hung, build, **worn):
    """Build one garment, then bake the shade of its folds and its wear into it."""
    before = made()
    build()
    own = sorted(made() - before, key=lambda o: o.name)
    half, foot = worn.pop('half', .2), worn.pop('foot')
    mei_shade.bake(own, hung.local, mei_shade.wear(hung.seed, -.07, foot, half, **worn))


def cloth(name, colour):
    return garments.plain('mg-' + name, colour, .92)


class Hung:
    """A garment's own frame: x across it, y below the pole's centre line, z out of its front."""
    def __init__(self, x, turn, seed, high=HIGH, z=0.0, bar=BAR):
        self.o = Vector((x, high, z))
        self.bar = bar
        self.c, self.s = math.cos(turn + math.pi), math.sin(turn + math.pi)
        self.phase = random.Random(seed).uniform(0, TAU)
        self.seed = seed

    def p(self, x, y, z):
        return (self.o.x + x * self.c + z * self.s, self.o.y + y, self.o.z - x * self.s + z * self.c)

    def local(self, p):
        """A Blender point back in the garment's own frame."""
        dx, dy, dz = p.x - self.o.x, p.z - self.o.y, -p.y - self.o.z
        return dx * self.c - dz * self.s, dy, dx * self.s + dz * self.c

    def n(self, a, b, k=0):
        return noise.noise(Vector((a, b, self.phase + k * 3.7)))

    def grid(self, f, nu, nv, finish, flip=False):
        """f(s, v) with s across (-1..1) and v down. flip for a face that looks out along +z."""
        rows = [[self.p(*f(i / nu * 2 - 1, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
        if flip:
            rows = [r[::-1] for r in rows]
        # UVs laid flat on the garment's front, so stripes and checks hang straight.
        back = [(x * self.c - z * self.s, y) for x, y, z in [(p[0] - self.o.x, p[1] - self.o.y, p[2] - self.o.z) for row in rows for p in row]]
        n = nu + 1
        faces = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(nv) for i in range(nu)]
        common.mesh('cloth', [p for row in rows for p in row], faces, [[(back[k][0] / UV, back[k][1] / UV) for k in f] for f in faces], finish)

    def line(self, pts, finish, radius=SEAM, sides=3):
        garments.tube([self.p(*q) for q in pts], radius * .58, finish, sides, UV)

    def seam(self, f, s, t0, t1, finish, radius=SEAM, lift=.0012, steps=18, front=1):
        """A stitched ridge on a panel: s and t are functions of 0..1 or constants."""
        pts = []
        for i in range(steps + 1):
            k = t0 + (t1 - t0) * i / steps
            x, y, z = f(s(k) if callable(s) else s, k)
            pts.append((x, y, z + front * lift))
        self.line(pts, finish, radius)

    def button(self, x, y, z, r=.0058, face=1):
        b = garments.plain('mg-button', '#e4dcc6', .35)
        garments.tube([self.p(x, y, z - .001 * face), self.p(x, y, z + .0018 * face)], lambda t: r * (1 - .2 * t), b, 12, UV)
        garments.tube([self.p(x, y, z + .0017 * face), self.p(x, y, z + .0024 * face)], lambda t: r * .8 * (1 - t) + .0004, b, 12, UV)

    # ------------------------------------------------------------------ hanger and pegs
    def hook(self, neck_y):
        steel = garments.plain('steel', '#9a9c96', .35, .7)
        r = self.bar + .0034
        pts = [(0, neck_y, 0), (0, -.042, 0)]
        pts += [(0, math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r) for a in range(180, -110, -20)]
        garments.tube([self.p(*q) for q in pts], .0028, steel, 6, UV)

    def hanger(self, half, neck_y, drop):
        """A shaped wooden hanger: its two arms run down under the shoulder seams."""
        wood = garments.plain('wood-hanger', '#9a6a3c', .45)
        pts = [(s * half, neck_y - .006 - drop * abs(s) ** 1.4, 0) for s in [i / 6 - 1 for i in range(13)]]
        garments.tube([self.p(*q) for q in pts], lambda t: .0085 - .002 * abs(t * 2 - 1), wood, 8, UV)
        self.hook(neck_y - .006)

    # ------------------------------------------------------------------ shirt and blouse
    def shirt(self, body, trim, long=.64, sleeve=.5, half=.185, waist=.158, collar=True, pocket=True, tail=.035, neck=.052, folds=1.0, band_neck=False, drag=1.0, tailored=False):
        top, shoulder = -.075, .085   # neck height; half neck width; fall of the shoulder
        self.hanger(half - .036, top + .002, shoulder - .006)

        def outline(s, v):
            # half width down the body, and the top edge: a shoulder slope from the neck, then the side seam.
            w = along([(0, half), (.16, half - .004), (.3, half - .022), (.62, waist), (1, waist + .016)], v)
            x = s * w
            slope = max(0, min(1, (abs(x) - neck) / (half - neck)))
            upper = top - shoulder * slope ** 1.15 - .022 * max(0, (slope - .7) / .3) ** 2
            lower = top - long - tail * (1 - s * s) + tail * .25 * math.cos(s * math.pi * 2)
            y = upper + (lower - upper) * v
            return x, y

        def panel(side):
            def f(s, v):
                x, y = outline(s, v)
                round_ = max(0, 1 - abs(s) ** 2.4)
                full = (.011 + .012 * min(1, v * 4)) * (1 - .3 * v) * round_ ** .55 + .0016
                # Folds fall from the shoulders and open toward the hem; short creases at the side.
                fall = min(1, max(0, v - .08) * 1.7)
                fold = (math.sin(s * 7.5 + self.phase + v * 1.6 + self.n(s * 1.5, v * 2) * 2.2) * .014 * fall
                        + self.n(s * 4 + v * 5, v * 7 - s * 2, 1) * .006
                        + math.sin(v * 26 + s * 6) * .0035 * max(0, abs(s) - .45) * math.exp(-((v - .45) / .2) ** 2))
                # Creases dragged down and inward from the two ends of the hanger.
                for end in (-1, 1):
                    dx, dy = -end * (x - end * (half - .04)), (top - shoulder) - y
                    far = math.hypot(dx, dy)
                    fan = math.atan2(dx, dy + .02)
                    fold += (.0075 * drag * math.sin(fan * 13 + self.phase + end * 2) * math.exp(-((far - .13) / .085) ** 2)
                             * mei_shade.smooth(-.5, .1, fan))
                if side > 0:
                    full -= .02 * math.exp(-(s / .34) ** 2) * math.exp(-(v / .07) ** 2)   # open neck
                return x + .004 * self.n(v * 6, s, 2) * fall, y + .006 * self.n(s * 3, v * 4, 3) * v, fold * folds * (1 if side > 0 else .8) + side * full
            return f
        front, back = panel(1), panel(-1)
        self.grid(front, 44, 52, body, True)
        self.grid(back, 44, 52, body)
        for s in (-1, 1):
            self.seam(front, s * .995, 0, 1, body, .0028, 0, 26)                         # side seam
            self.seam(front, lambda k: s * (neck + (half - neck) * k) / half, 0, 0, body) if False else None
            self.line([(s * (neck + (half - neck) * k), top - shoulder * k ** 1.15 - .022 * max(0, (k - .7) / .3) ** 2 + .002, 0) for k in [i / 8 for i in range(9)]], body, .0042)
        for f in (front, back):                                                           # hem
            self.line([f(i / 14 - 1, 1) for i in range(23)], body, .0036)

        # Sleeves: each starts on the armhole itself, from the shoulder point to the underarm, so no gap shows,
        # then hangs beside the body and ends in a cuff.
        for side in (-1, 1):
            shoulder_y = top - shoulder
            a = Vector((side * (half - (.052 if tailored else .038)), shoulder_y + (.018 if tailored else .003)))
            b = Vector((side * (half - .03), shoulder_y - .135))          # inner edge, under the arm
            wy = shoulder_y - sleeve
            oa, ob = Vector((side * (half + .058), wy + .004)), Vector((side * (half - .004), wy - .006))
            bulge = Vector((side * (half + (.028 if tailored else .036)), shoulder_y - (.022 if tailored else .034)))
            rows, steps = [], 36 if tailored else 18
            for j in range(steps + 1):
                t = j / steps
                outer = a * (1 - t) ** 2 + bulge * 2 * t * (1 - t) + oa * t * t
                inner = b.lerp(ob, t) + Vector((side * .012 * math.sin(math.pi * t), 0))
                mid, ax = (outer + inner) / 2, (outer - inner) / 2
                deep = .012 + .008 * math.sin(math.pi * min(1, t * 1.6)) - .005 * t
                row = []
                for k in range(14):
                    q = TAU * k / 14 * side
                    crease = (.006 * math.sin(q * 2 + t * 21 + self.phase) * math.exp(-((t - .5) / .15) ** 2)
                              + .0028 * self.n(q, t * 8, side + 5))
                    if tailored:   # creases stacked in the crook of the elbow and above the cuff
                        crease += (.0046 * math.sin(t * 84 + q * 1.3 + side) * math.exp(-((t - .52) / .09) ** 2)
                                   + .0036 * math.sin(t * 70 - q * 2) * math.exp(-((t - .85) / .07) ** 2))
                    c = math.cos(q)
                    p = mid + ax * c * (1 + .08 * self.n(t * 7, side))
                    row.append(self.p(p.x, p.y, math.sin(q) * (deep + crease) + .006 * t))
                rows.append(row)
            if tailored:
                mei_details.sleeve_cloth(rows, body, UV)
            else:
                garments.sheet(rows, body, UV, closed=True)
            garments.tube(rows[0] + [rows[0][0]], .0024, body, 3, UV)     # armhole seam
            end = rows[-1]
            garments.tube(end + [end[0]], .0022, trim, 3, UV)
            if tailored:
                mei_details.cuff(self, end, trim)
            elif sleeve > .3:                                               # a buttoned cuff band
                up = rows[-3]
                garments.sheet([up, end], trim, UV, closed=True)
                garments.tube(up + [up[0]], .0022, trim, 3, UV)

        if collar:
            for s in (-1, 1):
                # A pointed collar folded down over the neckline.
                def flap(u, v, s=s):
                    u = (u + 1) / 2
                    inner = Vector((s * (.012 + neck * u), top - .018 * (1 - u) + .006 * u, .016 * (1 - u) + .005))
                    k = min(1, half / .17)
                    outer = Vector((s * (.022 + .07 * u * k), top - (.082 - .05 * u ** 1.6) * k, .034 - .022 * u ** 2))
                    q = inner.lerp(outer, v)
                    return q.x, q.y, q.z + .006 * math.sin(v * math.pi)
                self.grid(flap, 8, 4, trim, s > 0)
                self.line([flap(i / 4 - 1, 1) for i in range(9)], trim, .0028)
                self.line([flap(-1, i / 4) for i in range(5)], trim, .0028)
            self.line([(x, top + .004 - .012 * (1 - abs(x) / neck), -.012 * (1 - (x / neck) ** 2) - .006) for x in [neck * (i / 6 - 1) for i in range(13)]], trim, .007, 6)
        elif band_neck:
            # A grandad collar: a low stand round the neck, open at the front, its two ends rounded.
            def stand(u, v):
                a = math.pi * u * .94
                c, s_ = math.cos(a), math.sin(a)
                x = neck * 1.06 * s_
                y = top + .004 - .03 * max(0, c) ** 1.6
                z = .019 * c if c > 0 else .013 * c
                rise = .022 * (1 - .55 * max(0, abs(u) - .8) / .2)
                return x * (1 - .06 * v), y + rise * v, z * (1 - .2 * v) + .004
            self.grid(stand, 40, 4, trim, True)
            for v in (0, .82, 1):
                self.line([stand(i / 20 - 1, v) for i in range(41)], trim, .0024 if v != .82 else .0012)
            for u in (-1, 1):
                self.line([stand(u, i / 4) for i in range(5)], trim, .0024)
            # The woven label inside the back of the neck, seen through the opening.
            label = garments.plain('mg-collar', '#d4cbb4', .9)
            self.grid(lambda u, v: (u * .013, top - .004 - .016 * v, -.0085), 4, 2, label, True)
        else:
            self.line([(neck * 1.15 * math.sin(a), top + .002 - .052 * math.cos(a) ** 1.0, .006 + .016 * math.cos(a)) for a in [math.pi * (i / 12 - .5) for i in range(13)]], trim, .0042, 6)

        if tailored:
            mei_details.yoke(self, front, back, body)
        # Button band down the front, with its two rows of stitching.
        depth = long + tail - .03
        def band(u, v):
            x, y, z = front(u * .015 / half, .1 + .89 * v)
            return u * .015, y, z + .0042
        self.grid(band, 2, 26, trim, True)
        for u in (-1, 1):
            self.line([band(u, i / 26) for i in range(27)], trim, .0014)
        for i in range(6 if long > .55 else 4):
            x, y, z = band(0, .05 + .86 * i / (5 if long > .55 else 3))
            self.button(0, y, z + .001)
        if pocket:
            def patch(u, v):
                s = .42 + .2 * u
                x, y, z = front(s, .24 + (.2 + .03 * (1 - abs(u))) * v)
                return x, y, z + .0032
            self.grid(patch, 8, 8, body, True)
            self.line([patch(-1, i / 8) for i in range(9)] + [patch(i / 4 - 1, 1) for i in range(1, 9)] + [patch(1, 1 - i / 8) for i in range(1, 9)], trim, .0017)
            self.line([patch(i / 4 - 1, 0) for i in range(9)], trim, .0028)

    # ------------------------------------------------------------------ a cloth bunched over a nail
    def rag(self, body, stripe, long=.238, wide=.084):
        """A square hand towel caught up by the loop at its middle: two layers of different length, each with a
        corner hanging low, gathered hard under the loop and opening as it falls."""
        def layer(back):
            corner = -.55 if back else .5

            def f(s, v):
                w = .011 + (wide - .011) * min(1, v * 1.6) ** .75
                drop = long * (1 if back else .9) * (.9 + .2 * max(0, 1 - abs(s - corner) / .75) ** 1.3 + .02 * self.n(s * 3, back))
                open_ = mei_shade.smooth(0, .45, v)
                gather = (math.sin(s * 9.2 + self.phase + v * 1.4 + 2.6 * back) * (.019 - .007 * v)
                          + math.sin(s * 17 - self.phase + v * 4) * .004 * (1 - v)) * min(1, v * 7)
                x = s * w * (1 + .1 * self.n(v * 5, s + back)) + (-.011 if back else .007) * open_
                y = -.022 - v * drop - .016 * s * v * (1 if back else -.3)
                z = gather - .009 * back + .004 * self.n(s * 4, v * 6) + (0 if back else .004 * open_)
                return x, y, z
            return f
        front, rear = layer(0), layer(1)
        self.grid(front, 48, 44, body, True)
        self.grid(rear, 48, 44, body)
        for f in (front, rear):
            self.line([f(i / 24 - 1, 1) for i in range(49)], body, .0042)                      # the hem
            for s in (-1, 1):
                self.line([f(s, i / 30) for i in range(31)], body, .0034)
            # The woven border: a flat band with its two ribbed edges, then one thin stripe below it.
            for v0, v1 in ((.76, .835), (.875, .89)):
                for face in (1, -1):
                    def border(u, v, f=f, v0=v0, v1=v1, face=face):
                        x, y, z = f(u, v0 + (v1 - v0) * v)
                        return x, y, z + face * .0012
                    self.grid(border, 48, 2, stripe, face > 0)
            for v in (.76, .835):
                self.line([(x, y, z + .0016) for x, y, z in [f(i / 24 - 1, v) for i in range(49)]], body, .0022)
        # The knot of cloth under the loop, the tape loop itself and the head of the nail it hangs from.
        garments.tube([self.p(0, -.016, 0), self.p(0, -.026, 0), self.p(0, -.04, 0)], lambda t: .007 + .006 * t, body, 10, UV)
        for dz in (-.0035, -.0075):
            self.line([(.0105 * math.sin(a), -.0095 + .0165 * math.cos(a), dz) for a in [TAU * i / 20 for i in range(21)]], stripe, .0032, 6)
        steel = garments.plain('steel', '#9a9c96', .35, .7)
        garments.tube([self.p(0, 0, z) for z in (-.004, .0015, .004)], lambda t: .0068 if t < .9 else .003, steel, 12, UV)

    # ------------------------------------------------------------------ clips for waistbands
    def clip_bar(self, half, y):
        """A trouser hanger: hook, two wire arms to a flat bar and a pair of clips that bite the waistband."""
        steel = garments.plain('steel', '#9a9c96', .35, .7)
        self.hook(-.052)
        for pts in ([(-half, y + .034, 0), (0, -.052, 0), (half, y + .034, 0)], [(-half - .006, y + .034, 0), (half + .006, y + .034, 0)]):
            garments.tube([self.p(*q) for q in pts], .0032, steel, 6, UV)
        clip = garments.plain('wood-clip', '#b23b2c', .45)
        for x in (-half + .012, half - .012):
            for z in (-.014, .014):
                garments.tube([self.p(x, y + .036, z * .4), self.p(x, y + .012, z), self.p(x, y - .02, z * .8)], .0085, clip, 8, UV)
            garments.tube([self.p(x - .011, y + .016, 0), self.p(x + .011, y + .016, 0)], .004, steel, 6, UV)

    def waistband(self, half, y, body, trim, deep=.04, loops=True):
        def band(side):
            def f(s, v):
                z = side * (.013 * max(0, 1 - abs(s) ** 4) ** .5 + .0035) + .0025 * math.sin(s * 9 + self.phase)
                return s * (half + .002 * v), y - deep * v - .007 * (1 - s * s) * (1 - v * .4), z
            return f
        front, back = band(1), band(-1)
        self.grid(front, 24, 4, trim, True)
        self.grid(back, 24, 4, trim)
        for f in (front, back):
            for v in (0, 1):
                self.line([f(i / 12 - 1, v) for i in range(25)], trim, .003)
        for s in (-1, 1):
            self.line([front(s, i / 3) for i in range(4)], trim, .004)
        if loops:
            for s in (-.82, -.34, .34, .82):
                self.line([(x, yy, z + .006) for x, yy, z in [front(s, v) for v in (-.08, .5, 1.12)]], trim, .0052, 5)
        x, yy, z = front(0, .5)
        self.button(0, yy, z + .002, .009)

    # ------------------------------------------------------------------ trousers
    def trousers(self, body, long=.68, half=.135, style=None):
        y0 = -.135
        self.clip_bar(half, y0)
        self.waistband(half, y0, body, body)
        top, crotch, foot = y0 - .038, y0 - .235, y0 - long
        hip = half + .016

        def smooth(a, b, x):
            k = max(0, min(1, (x - a) / (b - a)))
            return k * k * (3 - 2 * k)

        def leg(face, side, sway):
            def f(s, v):
                # s runs from the inside seam (-1) to the outside (1); v from the waist to the hem.
                y = top + (foot - top) * v
                below = max(0, (crotch - y) / (crotch - foot))
                inner = .044 * below ** .7 if y < crotch else 0
                outer = (half + (hip - half) * math.sin(min(1, (top - y) / .12) * math.pi / 2)) - .014 * below
                u = (s + 1) / 2
                x = side * (inner + (outer - inner) * u) + sway * below ** 2
                # One flat bag of cloth above the crotch, two below it.
                split = smooth(crotch + .06, crotch - .05, y)
                whole = .017 * max(0, 1 - ((inner + (outer - inner) * u) / (hip + .002)) ** 4) ** .5
                own = (.022 - .01 * below) * max(0, 1 - abs(s) ** 3) ** .5
                z = face * (whole * (1 - split) + own * split + .0032)
                z += face * .0075 * math.exp(-(s / .09) ** 2) * split                       # the pressed crease
                z += face * -.008 * math.exp(-(u / .07) ** 2) * (1 - split) * smooth(top - .02, top - .1, y)  # the fly
                z += (.0075 * math.sin((y - crotch) * 70 + u * 4 + self.phase) * math.exp(-((y - crotch + .03 - .05 * u) / .05) ** 2)
                      + .007 * math.sin(v * 31 + s * 2 + self.phase + side) * math.exp(-((v - .66) / .09) ** 2)
                      + .006 * self.n(x * 9, v * 5, 4) + .012 * math.sin(v * 3.3 + side) * below)
                if style:
                    knee = math.exp(-((v - .6) / .11) ** 2) * split
                    z += face * (.008 * knee * (1 - s * s) if face > 0 else -.004 * knee)
                    z += .0042 * math.sin(v * 92 + s * 3.5 + side) * math.exp(-((v - .72) / .06) ** 2) * split
                    z += .0035 * math.sin(v * 80 - s * 5 + self.phase) * math.exp(-((v - .86) / .04) ** 2)
                return x, y, z
            return f

        for side in (-1, 1):
            sway = .014 * self.n(side, 2)
            lf, lb = leg(1, side, sway), leg(-1, side, sway)
            self.grid(lf, 28 if style else 12, 64 if style else 34, body, side > 0)
            self.grid(lb, 28 if style else 12, 64 if style else 34, body, side < 0)
            self.seam(lf, .995, 0, 1, body, .0028, 0, 34)                                    # outside seam
            self.seam(lf, -.995, .25, 1, body, .0026, 0, 26)                                 # inside seam
            self.seam(lf, lambda k: -.99 + .0 * k, 0, .24, body, .0016, .001)
            self.seam(lf, lambda k: .25 + .7 * k, 0, .15, body, .0028, .0024, 10)            # slanted pocket
            self.seam(lf, 0, .42, .9, body, .0017, .0008, 24)                                # crease
            # turned-up hem
            for face, f in ((1, lf), (-1, lb)):
                def cuff(u, v, f=f, face=face):
                    x, y, z = f(u * 1.04, .91 + .09 * v)
                    return x, y, z + face * .0045
                self.grid(cuff, 14, 3, body, (face > 0) == (side > 0))
                for v in (0, 1):
                    self.line([cuff(i / 7 - 1, v) for i in range(15)], body, .0032)
            if style:
                mei_details.trouser_leg(self, lf, lb, side, body, style)
        fly = leg(1, 1, .014 * self.n(1, 2))
        if style:
            mei_details.fly(self, fly, body)
        self.line([(x + .022 * math.cos(k * math.pi / 2) ** .3, y, z + .003) for k, (x, y, z) in [(i / 12, fly(-1, i / 12 * .22)) for i in range(13)]], body, .0018)

    # ------------------------------------------------------------------ pleated skirt
    def skirt(self, body, long=.52, half=.118, hem=.235, pleats=16):
        y0 = -.135
        self.clip_bar(half, y0)
        self.waistband(half, y0, body, body, .046, False)
        top = y0 - .042

        # No two pleats hang alike: each has its own depth, and some have opened more than others in the wash.
        vary = random.Random(self.seed * 7)
        deeps = [vary.uniform(.7, 1.3) for _ in range(pleats)]
        drops = [vary.uniform(-.006, .006) for _ in range(pleats)]

        def ring(v, n=pleats * 14):
            w = half + .002 + (hem - half) * (v ** .8) * (1 + .05 * math.sin(v * 3))
            deep = .016 + .05 * v ** 1.1
            row = []
            for k in range(n):
                a = TAU * k / n
                c, s = math.cos(a), math.sin(a)
                # Knife pleats: each rises slowly and folds sharply back, deeper toward the hem.
                at = a / TAU * pleats + .12 * math.sin(a * 3 + self.phase) + .1 * v * self.n(a * 2, v)
                i, q = int(math.floor(at)) % pleats, at % 1
                pleat = (q / .8 if q < .8 else (1 - q) / .2) - .5
                grow = (.12 + .88 * min(1, v * 2.2)) * (1 + (deeps[i] - 1) * min(1, v * 1.5))
                x = w * math.copysign(abs(c) ** .85, c) + c * pleat * .018 * grow
                z = deep * math.copysign(abs(s) ** .8, s) + math.copysign(1, s) * pleat * (.007 + .038 * grow * v ** .4) * min(1, abs(s) * 2.2)
                z += .009 * math.sin(a * 5 + self.phase * 2) * v ** 2 * abs(s)
                # The hem rolls gently, lower at the sides where the clips do not hold it.
                sway = math.sin(q * math.pi)
                y = (top - v * (long - .046) + .012 * math.sin(a * 2 + self.phase) * v ** 3
                     + (drops[i] * sway - .004 * pleat - .012 * c * c) * v ** 4)
                row.append(self.p(x, y, z))
            return row
        rows = [ring(j / 36) for j in range(37)]
        garments.sheet(rows, body, UV, closed=True)
        garments.tube(rows[-1] + [rows[-1][0]], .0036, body, 3, UV)
        garments.tube(rows[-4] + [rows[-4][0]], .0016, body, 3, UV)
        garments.tube(rows[0] + [rows[0][0]], .0028, body, 3, UV)
        for k in range(0, len(rows[0]), 14):       # the fold of every pleat, stitched down at the top
            garments.tube([rows[j][(k + 11) % len(rows[0])] for j in range(0, 21, 2)], lambda t: .0022 * (1 - .7 * t), body, 3, UV)
        mei_details.skirt(self, body, rows, y0, half)

    # ------------------------------------------------------------------ towel folded over the pole
    def towel(self, body, stripe, wide=.24, front=.56, back=.42, thick=False, word=True, fine=(44, 2)):
        total = front + back
        r = self.bar + .009

        def at_(s, d):
            # d runs along the cloth: negative down the front, positive down the back.
            turn = r * math.pi / 2
            if abs(d) <= turn:
                a = d / r
                y, z = r * math.cos(a), -r * math.sin(a)
                low = 0
            else:
                low = abs(d) - turn
                y, z = -low, -math.copysign(r + .012 * min(1, low / .2), d)
            grow = min(1, low / .16)
            fold = math.sin(s * 6.2 + self.phase + low * 3) * .022 * grow + self.n(s * 3, d * 5) * .006 * grow
            x = s * wide / 2 * (1 - .07 * grow + .05 * math.sin(low * 9 + self.phase) * grow) + .006 * self.n(d * 4, 1) * grow
            y -= .012 * grow * (1 - s * s) * (low / front)
            if thick:
                # Wet terry drags into a waist under the pole, opens again below, and hangs a little askew.
                x *= 1 - .13 * math.exp(-((low - .09) / .075) ** 2)
                fold += (math.sin(s * 11.5 - self.phase + low * 7) * .0085 * grow
                         + .012 * math.sin(s * 3 + low * 16) * math.exp(-((low - .24) / .13) ** 2) * grow)
                fold *= 1 - .72 * math.exp(-((low - .2) / .08) ** 2)      # the greeting lies fairly flat
                y -= .022 * s * (low / front) ** 2 * (1 if d < 0 else -1)
                x += .012 * (low / front) ** 2 * math.sin(self.phase)
            return x, y, z + fold

        def cut(d0, d1, finish, lift=0.0, nv=24):
            def f(s, v):
                d = d0 + (d1 - d0) * v
                x, y, z = at_(s, d)
                return x, y, z - math.copysign(1, d) * lift       # negative lift goes toward the pole side
            self.grid(f, fine[0] if thick else 16, nv * fine[1] if thick else nv, finish)
        turn = r * math.pi / 2
        cut(-front - turn, back + turn, body, 0, 44)
        if thick:
            cut(-front - turn, back + turn, body, -.006, 44)                  # the second thickness of the fold
        for d in (-front - turn, back + turn) if thick else ():
            mei_details.fringe(self, at_, d, body)
        for d0 in (-front - turn + .045, -front - turn + .082, back + turn - .07):
            # Stripes on a coarser cloth stand a little higher, so its folds do not poke through them.
            cut(d0, d0 + .022, stripe, .0016 if fine[0] > 40 else .0028, 3 if fine[0] > 40 else 6)
        for d in (-front - turn, back + turn):
            self.line([at_(i / 8 - 1, d) for i in range(17)], body, .0042)
        for s in (-1, 1):
            self.line([at_(s, -front - turn + (total + 2 * turn) * i / 60) for i in range(61)], body, .0048 if thick else .0034)
        if thick and word:
            mei_details.lettering(self, lambda s, low: at_(s, -turn - low))


def finish_set(name, items):
    """Join by material, hang everything under one empty of the part's name and export it."""
    common.reset()
    garments.mats.clear()
    items()
    groups = {}
    for o in list(bpy.context.scene.collection.objects):
        if o.type == 'MESH':
            groups.setdefault(o.data.materials[0].name, []).append(o)
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    for key, group in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in group:
            o.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        if len(group) > 1:
            bpy.ops.object.join()
        group[0].name = name + '-' + key
        group[0].parent = root
    common.export(name)


def first():
    stripe, white = cloth('stripe', '#8ea6b8'), cloth('white', '#d8d3c4')
    h = Hung(-.19, .26, 3)

    def striped():
        h.shirt(stripe, stripe, long=.55, sleeve=.45, tailored=True, drag=1.2)
        mei_details.pen(h, half=.185)
    shaded(h, striped, foot=-.66, fade=.08, damp=.14, soil=.15, collar=(-.075, .056))
    h = Hung(-.5, 0, 5)
    shaded(h, lambda: h.towel(cloth('towel', '#d6cdb4'), cloth('towelstripe', '#a5503c'), front=.46, back=.34, thick=True), foot=-.46, half=.12)
    h = Hung(.17, .2, 8)
    shaded(h, lambda: h.trousers(cloth('navy', '#33415c'), long=.62, style='work'), foot=-.62, half=.14,
           fade=.2, damp=.14, soil=.1)
    h = Hung(.565, -.34, 11)
    shaded(h, lambda: h.shirt(cloth('floral', '#a86a62'), cloth('collar', '#d4cbb4'), long=.48, sleeve=.17, half=.162, waist=.13,
                              pocket=False, tail=.012), foot=-.55)


def second():
    h = Hung(-.09, .2, 21)
    shaded(h, lambda: h.skirt(cloth('plaid', '#7a3b36'), long=.49), foot=-.63, half=.24,
           fade=.14, damp=.2, soil=.08)
    h = Hung(-.49, -.2, 23)
    white = cloth('white', '#d8d3c4')

    def checked():
        h.shirt(white, white, long=.45, sleeve=.36, half=.164, waist=.14, neck=.042, tailored=True, drag=.9, tail=.02)
        mei_details.label(h)
    shaded(h, checked, foot=-.55, fade=.04, damp=.1, soil=.17, collar=(-.075, .048))
    h = Hung(.3, .16, 27)
    shaded(h, lambda: h.trousers(cloth('khaki', '#8a7a58'), long=.6, half=.126, style='chino'), foot=-.6, half=.13,
           fade=.08, damp=.18, soil=.2)
    h = Hung(.64, -.3, 29)
    shaded(h, lambda: h.shirt(cloth('green', '#6f8272'), cloth('green', '#6f8272'), long=.5, sleeve=.2, half=.17, waist=.146,
                              collar=False, pocket=True, tail=.028, neck=.047, band_neck=True, drag=1.0),
           foot=-.58, fade=.16, damp=.2, soil=.16, collar=(-.075, .052))


def cage():
    """Three towels on the line in the caged balcony, pegged: the pole runs at y 1.94, z -.48."""
    for x, turn, name, colour, wide, front, back, seed in (
            (-.94, .0, 'red', '#a45347', .31, .5, .24, 41), (-.56, .0, 'towel', '#d6cdb4', .3, .34, .22, 43),
            (.99, .0, 'blue', '#5e8991', .31, .6, .2, 47)):
        h = Hung(x, turn, seed, 1.94, -.48)
        # Doubled terry with knotted ends; only the white one carries the woven greeting.
        # Plain bands: a striped print would cut across them in wedges where the cloth sags.
        band = cloth('towelband', '#a5503c') if name == 'towel' else cloth('collar', '#d4cbb4')
        shaded(h, lambda: h.towel(cloth(name, colour), band, wide, front, back,
                                  thick=True, word=name == 'towel', fine=(28, 1)), foot=-front, half=wide / 2)
        for dx in (-.11, .11):
            garments.peg(x + dx, 1.94 + .006, -.48)


def nail():
    """Mei's own small shirt on a hanger, on a nail in the crowded wall. The origin is the nail."""
    garments.tube([(0, 0, -.06), (0, 0, .004), (0, .009, .009)], .0048, garments.plain('steel', '#9a9c96', .35, .7), 8, UV)
    h = Hung(0, math.pi + .24, 51, 0, 0, .004)
    shaded(h, lambda: h.shirt(cloth('floral', '#a86a62'), cloth('collar', '#d4cbb4'), long=.31, sleeve=.13, half=.118, waist=.108,
                              pocket=True, tail=.016, neck=.036, folds=1.7), foot=-.4, half=.12)


def rag():
    h = Hung(0, 0, 53, 0, -.016, .004)
    shaded(h, lambda: h.rag(cloth('towel', '#d6cdb4'), cloth('towelstripe', '#a5503c')), foot=-.3, half=.084, fade=0, damp=.16, soil=.1)


finish_set('mei-wash-cage', cage)
finish_set('mei-wash-nail', nail)
finish_set('mei-wash-rag', rag)
finish_set('mei-wash-a', first)
finish_set('mei-wash-b', second)
