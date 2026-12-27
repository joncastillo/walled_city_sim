# Builds saloon.glb and saloon-low.glb: the two private cars of the saloon component.
#   blender --background --factory-startup --python components/vehicles/saloon/build.py
# Coordinates here are the game's (x nose, y up, z right-hand side). They are turned to Blender's on the way out.
# One mesh per material and car; index.ts gives each material its surface by name.
import bpy, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
V = Vector


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def curve(points, x):
    """A smooth curve through (x, y) points, x rising. Catmull-Rom."""
    if x <= points[0][0]:
        return points[0][1]
    if x >= points[-1][0]:
        return points[-1][1]
    for i in range(len(points) - 1):
        (x1, y1), (x2, y2) = points[i], points[i + 1]
        if x1 <= x <= x2:
            y0 = points[i - 1][1] if i else y1
            y3 = points[i + 2][1] if i + 2 < len(points) else y2
            x0 = points[i - 1][0] if i else x1 - (x2 - x1)
            x3 = points[i + 2][0] if i + 2 < len(points) else x2 + (x2 - x1)
            t, h = (x - x1) / (x2 - x1), x2 - x1
            m1, m2 = (y2 - y0) / (x2 - x0) * h, (y3 - y1) / (x3 - x1) * h
            t2, t3 = t * t, t * t * t
            return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * y2 + (t3 - t2) * m2


class Parts:
    """Faces gathered by material."""

    def __init__(self, low=False):
        self.mats, self.low = {}, low

    def face(self, mat, pts, out=None):
        clean = []
        for p in pts:
            p = V(p)
            if not clean or (p - clean[-1]).length > 1e-5:
                clean.append(p)
        if len(clean) > 2 and (clean[0] - clean[-1]).length < 1e-5:
            clean.pop()
        if len(clean) < 3:
            return
        n = V((0, 0, 0))
        for i in range(len(clean)):
            a, b = clean[i], clean[(i + 1) % len(clean)]
            n += V(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
        if n.length < 1e-9:
            return
        if out is not None and n.dot(V(out)) < 0:
            clean.reverse()
        self.mats.setdefault(mat, []).append(clean)

    def grid(self, mat, rows, out):
        """Quads between rows of points. out is a direction, or a function of the quad's middle."""
        for i in range(len(rows) - 1):
            a, b = rows[i], rows[i + 1]
            for j in range(len(a) - 1):
                quad = [a[j], a[j + 1], b[j + 1], b[j]]
                mid = sum((V(p) for p in quad), V((0, 0, 0))) / 4
                self.face(mat, quad, out(mid) if callable(out) else out)

    def tube(self, mat, path, r, sides=6, closed=False, ends=True, flat=1.0):
        """A round bar along a path. flat squashes the section."""
        path = [V(p) for p in path]
        if self.low:
            sides = max(3, sides // 2)
            if len(path) > 10:
                path = path[:-1:2] + [path[-1]]
        rings, n = [], len(path)
        up = V((0, 1, 0))
        for i, p in enumerate(path):
            d = (path[(i + 1) % n] - path[i - 1 if closed or i else 0]) if closed else \
                (path[min(i + 1, n - 1)] - path[max(i - 1, 0)])
            d.normalize()
            a = d.cross(up if abs(d.y) < .95 else V((1, 0, 0))).normalized()
            b = a.cross(d).normalized()
            rings.append([p + a * math.cos(t) * r + b * math.sin(t) * r * flat
                          for t in [k / sides * 2 * math.pi for k in range(sides)]])
        for i in range(n if closed else n - 1):
            p, q = rings[i], rings[(i + 1) % n]
            mid = (path[i] + path[(i + 1) % n]) / 2
            for k in range(sides):
                quad = [p[k], p[(k + 1) % sides], q[(k + 1) % sides], q[k]]
                self.face(mat, quad, (quad[0] + quad[1] + quad[2] + quad[3]) / 4 - mid)
        if not closed and ends:
            self.face(mat, rings[0], path[0] - path[1])
            self.face(mat, rings[-1], path[-1] - path[-2])

    def block(self, mat, centre, size, round=0.0, turn=0.0, seg=0):
        """A box with rounded edges, turned about z (nose up positive)."""
        c, s = V(centre), [v / 2 for v in size]
        r = min(round, *s)
        seg = seg or (2 if r >= .05 and not self.low else 1)
        if r < (.03 if self.low else .0075):
            r = 0
        def line(h):
            if r <= 0:
                return [-h, h]
            arc = [-h + r - r * math.cos(k / seg * math.pi / 2) for k in range(seg + 1)]
            return sorted(set([round_(v) for v in arc] + [round_(-v) for v in arc]))
        def round_(v):
            return float('%.6f' % v)
        rows = [line(h) for h in s]
        cs, sn = math.cos(turn), math.sin(turn)
        def shape(p):
            core = V([max(-(s[i] - r), min(s[i] - r, p[i])) for i in range(3)])
            d = V(p) - core
            q = core + d.normalized() * r if r > 0 and d.length > 1e-9 else V(p)
            return V((q.x * cs - q.y * sn, q.x * sn + q.y * cs, q.z))
        for axis in range(3):
            u, w = (axis + 1) % 3, (axis + 2) % 3
            for sign in (-1, 1):
                grid = []
                for a in rows[u]:
                    row = []
                    for b in rows[w]:
                        p = [0, 0, 0]
                        p[axis], p[u], p[w] = sign * s[axis], a, b
                        row.append(shape(p))
                    grid.append(row)
                out = [0, 0, 0]
                out[axis] = sign
                out = V((out[0] * cs - out[1] * sn, out[0] * sn + out[1] * cs, out[2]))
                self.grid(mat, [[c + p for p in row] for row in grid], out)

    def lathe(self, mat, centre, profile, seg, axis=(0, 0, 1), out=None):
        """profile: (radius, depth along axis). Normals face away from the axis, or toward +axis on flat parts."""
        c, a = V(centre), V(axis).normalized()
        u = a.orthogonal().normalized()
        w = a.cross(u)
        rings = [[c + a * d + (u * math.cos(t) + w * math.sin(t)) * r for t in
                  [k / seg * 2 * math.pi for k in range(seg + 1)]] for r, d in profile]
        for i in range(len(rings) - 1):
            (r0, d0), (r1, d1) = profile[i], profile[i + 1]
            # Outward in the profile plane: the profile is walked from the back, over the top, to the front.
            nr, nd = d1 - d0, r0 - r1
            for k in range(seg):
                quad = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]]
                t = (k + .5) / seg * 2 * math.pi
                radial = u * math.cos(t) + w * math.sin(t)
                self.face(mat, quad, radial * nr + a * nd)

    def make(self, name, parent):
        for mat, faces in self.mats.items():
            verts, index, polys = [], {}, []
            for f in faces:
                poly = []
                for p in f:
                    key = (round(p.x, 5), round(p.y, 5), round(p.z, 5))
                    if key not in index:
                        index[key] = len(verts)
                        verts.append((p.x, -p.z, p.y))
                    poly.append(index[key])
                if len(set(poly)) == len(poly):
                    polys.append(poly)
            me = bpy.data.meshes.new(name + '_' + mat)
            me.from_pydata(verts, [], polys)
            me.validate()
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
            me.set_sharp_from_angle(angle=math.radians(38))
            me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
            ob = bpy.data.objects.new(name + '_' + mat, me)
            ob.parent = parent
            bpy.context.collection.objects.link(ob)


# ---------------------------------------------------------------------------------------------- the two bodies
# Side lines in metres. SALOON follows the Nissan Bluebird 910 four-door, HATCH the third Honda Civic three-door.
SALOON = dict(
    name='saloon', length=4.30, half=.825, face=2.06, tail=-2.06, axles=(-1.165, 1.36), tyre=.292,
    # shoulder height along the car
    deck=[(-2.09, .925), (-1.95, .955), (-1.35, .955), (-.5, .93), (.6, .915), (1.0, .905), (1.6, .845), (2.06, .775)],
    sill=[(-2.09, .40), (-1.62, .33), (-1.0, .215), (1.1, .215), (1.75, .28), (2.06, .34)],
    screen=((1.00, .925), (.36, 1.33)), rear=((-1.40, .975), (-.88, 1.33)), roof=1.398,
    # side windows: foot and head of each, front to back
    windows=[[(.86, .965), (-.10, .955), (-.10, 1.282), (.38, 1.286)],
             [(-.18, .955), (-.82, .96), (-.82, 1.281), (-.18, 1.282)],
             [(-.88, .96), (-1.13, .972), (-.91, 1.262), (-.88, 1.276)]],
    pillar_b=-.14, doors=[.92, -.14, -1.02], handles=[.02, -.86],
)
HATCH = dict(
    name='hatch', length=3.80, half=.822, face=1.813, tail=-1.81, axles=(-1.215, 1.165), tyre=.284,
    deck=[(-1.84, .93), (-1.6, .935), (-.9, .91), (.2, .89), (.92, .875), (1.45, .79), (1.813, .69)],
    sill=[(-1.84, .40), (-1.62, .33), (-1.0, .22), (.9, .22), (1.5, .26), (1.813, .31)],
    screen=((.94, .895), (.22, 1.282)), rear=((-1.77, .955), (-1.30, 1.286)), roof=1.348,
    windows=[[(.77, .935), (-.36, .925), (-.30, 1.234), (.23, 1.237)],
             [(-.46, .928), (-1.46, .955), (-1.19, 1.228), (-.42, 1.235)]],
    pillar_b=-.41, doors=[.84, -.41], handles=[-.24],
)

ARCH = .055  # the gap between tyre and arch


class Car:
    def __init__(self, spec, low):
        self.s, self.low, self.p = spec, low, Parts(low)
        self.face, self.tail = spec['face'], spec['tail']
        self.front_cab = spec['screen'][0][0] + .02
        self.rear_cab = spec['rear'][0][0] - .02
        self.arch = spec['tyre'] + ARCH

    # ---- the pressed lower body as a function of x
    def width(self, x):
        h = self.s['half'] - .012
        h -= .045 * smooth(.9, self.face, x) + .040 * smooth(1.0, -self.tail, -x)
        r = .15
        for d in (self.face - x, x - self.tail):
            if d < r:
                h -= (r - math.sqrt(max(0, r * r - (r - max(d, 0)) ** 2))) * .75
        return h

    def arch_y(self, x):
        for a in self.s['axles']:
            d = x - a
            if abs(d) < self.arch:
                return self.s['tyre'] + math.sqrt(self.arch ** 2 - d * d)
        return 0

    def shoulder(self, x):
        y = curve(self.s['deck'], x)
        for d in (self.face - x, x - self.tail):
            if d < .06:
                y -= .022 * (1 - max(d, 0) / .06) ** 2
        return y

    def section(self, x):
        """The side from the sill to the shoulder, as (y, z) pairs."""
        w, top, bot = self.width(x), self.shoulder(x), curve(self.s['sill'], x)
        pts = [(bot, w - .11), (bot + .012, w - .05), (bot + .075, w - .018), (.46, w - .002), (.56, w + .004),
               (.66, w + .006), (top - .165, w), (top - .112, w - .004), (top - .100, w + .006), (top - .074, w - .001),
               (top - .03, w - .022), (top - .007, w - .044), (top, w - .072)]
        cut = self.arch_y(x)
        return [(max(y, min(cut, top - .08)), z) if y < top - .09 else (max(y, min(cut, top - .08) if cut > y else y), z) for y, z in pts]

    def side_z(self, x, y):
        sec = self.section(x)
        if y <= sec[0][0]:
            return sec[0][1]
        for (y0, z0), (y1, z1) in zip(sec, sec[1:]):
            if y0 <= y <= y1 and y1 > y0:
                return z0 + (z1 - z0) * (y - y0) / (y1 - y0)
        return sec[-1][1]

    def top_y(self, x, z):
        w = self.width(x) - .072
        t = min(1, abs(z) / w)
        # A crowned panel, with the two shallow creases pressed along the bonnet and lid.
        return self.shoulder(x) + .042 * (1 - t ** 2.4)

    def stations(self):
        step = .16 if self.low else .068
        xs = {self.tail, self.face, self.front_cab, self.rear_cab}
        for d in (0, .008, .025, .05, .09, .15):
            xs |= {self.face - d, self.tail + d}
        n = int((self.face - self.tail) / step)
        xs |= {self.tail + (self.face - self.tail) * i / n for i in range(n + 1)}
        for a in self.s['axles']:
            m = 6 if self.low else 14
            xs |= {a + self.arch * math.cos(math.pi * i / m) for i in range(m + 1)}
            xs |= {a - self.arch - .004, a + self.arch + .004}
        out = []
        for x in sorted(xs):
            if self.tail <= x <= self.face and (not out or x - out[-1] > .0025):
                out.append(x)
        out[-1] = self.face
        return out

    def body(self):
        p, xs = self.p, self.stations()
        tops = [-1, -.82, -.55, -.3, 0, .3, .55, .82, 1] if self.low else [-1, -.93, -.82, -.68, -.6, -.55, -.5, -.3, 0, .3, .5, .55, .6, .68, .82, .93, 1]
        for side in (1, -1):
            rows = [[V((x, y, z * side)) for y, z in self.section(x)] for x in xs]
            p.grid('paint', rows, (0, 0, side))
            # The underside of the flank turns in as a dark sill.
        def top(x):
            w = self.width(x) - .072
            return [V((x, self.top_y(x, t * w), t * w)) for t in tops]
        for lo, hi in ((self.tail, self.rear_cab), (self.front_cab, self.face)):
            rows = [top(x) for x in xs if lo <= x <= hi]
            p.grid('paint', rows, (0, 1, 0))
        # Round the cabin: a painted ledge, a rubber weather strip, the door cards down to the floor.
        cab = [x for x in xs if self.rear_cab <= x <= self.front_cab]
        for side in (1, -1):
            def at(x, dz, y):
                return V((x, y, side * (self.width(x) - dz)))
            p.grid('paint', [[at(x, .072, self.shoulder(x)), at(x, .112, self.shoulder(x) + .004)] for x in cab], (0, 1, 0))
            p.tube('rubber', [at(x, .114, self.shoulder(x) + .008) for x in cab], .009, 5)
            p.grid('card', [[at(x, .118, self.shoulder(x)), at(x, .125, .66), at(x, .17, .60), at(x, .17, .36)] for x in cab], (0, 0, -side))
            p.tube('dash', [at(x, .185, .70) for x in cab[2:-4]], .028, 6, flat=.5)
        # The two end panels.
        for x, out in ((self.face, 1), (self.tail, -1)):
            sec = self.section(x)
            w = self.width(x) - .072
            ring = [V((x, y, z)) for y, z in sec[:-1]] + [V((x, self.top_y(x, t * w), t * w)) for t in reversed(tops)] \
                + [V((x, y, -z)) for y, z in reversed(sec[:-1])]
            p.face('paint', ring, (out, 0, 0))
        # Firewall and the panel behind the rear seat.
        for x, out in ((self.front_cab, -1), (self.rear_cab, 1)):
            w = self.width(x) - .072
            top_line = [V((x, self.top_y(x, t * w), t * w)) for t in tops]
            p.grid('dash', [top_line, [V((x, .36, v.z)) for v in top_line]], (out, 0, 0))

    # ---- panel gaps, strips and arches lie just proud of the pressed surface
    def seam(self, pts, side, wide=.0048, lift=.0022, mat='gap'):
        fine = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(2, int(math.hypot(x1 - x0, y1 - y0) / (.11 if self.low else .07)))
            fine += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
        fine.append(pts[-1])
        rows = []
        for i, (x, y) in enumerate(fine):
            a, b = fine[max(0, i - 1)], fine[min(len(fine) - 1, i + 1)]
            tx, ty = b[0] - a[0], b[1] - a[1]
            d = math.hypot(tx, ty) or 1
            nx, ny = -ty / d * wide / 2, tx / d * wide / 2
            rows.append([V((x + k * nx, y + k * ny, side * (self.side_z(x + k * nx, y + k * ny) + lift))) for k in (1, -1)])
        self.p.grid(mat, rows, (0, 0, side))

    def top_seam(self, pts, wide=.005):
        fine = []
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            n = max(2, int(math.hypot(x1 - x0, z1 - z0) / .06))
            fine += [(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) for i in range(n)]
        fine.append(pts[-1])
        rows = []
        for i, (x, z) in enumerate(fine):
            a, b = fine[max(0, i - 1)], fine[min(len(fine) - 1, i + 1)]
            tx, tz = b[0] - a[0], b[1] - a[1]
            d = math.hypot(tx, tz) or 1
            nx, nz = -tz / d * wide / 2, tx / d * wide / 2
            rows.append([V((x + k * nx, self.top_y(x + k * nx, z + k * nz) + .0042, z + k * nz)) for k in (1, -1)])
        self.p.grid('gap', rows, (0, 1, 0))

    def panels(self):
        s, p = self.s, self.p
        ax0, ax1 = s['axles']
        doors = s['doors']
        foot = lambda x: curve(s['sill'], x) + .085
        for side in (1, -1):
            head = lambda x: self.shoulder(x) - .012
            for x in doors:
                if x < ax0 + self.arch + .08:  # the rear door bends round the arch
                    self.seam([(x - .02, head(x)), (x - .02, .66), (x + .03, .56), (x + .15, .42), (x + .2, foot(x))], side)
                else:
                    self.seam([(x, head(x)), (x + .008, .6), (x - .02, foot(x))], side)
            last = doors[-1] + (.2 if doors[-1] < ax0 + self.arch + .08 else 0)
            self.seam([(doors[0] - .02, foot(doors[0])), (last, foot(last))], side)
            # front wing to bumper and the rear quarter to lid
            self.seam([(self.face - .2, self.shoulder(self.face - .2) - .008), (self.face - .2, .56)], side)
            # arch lips
            for a in s['axles']:
                m = 10 if self.low else 20
                start, stop = [math.asin(max(-1, (curve(s['sill'], a + e * self.arch) + .022 - s['tyre']) / self.arch)) for e in (1, -1)]
                arc = [(a + self.arch * math.cos(t), s['tyre'] + self.arch * math.sin(t))
                       for t in [start + (math.pi - start - stop) * i / m for i in range(m + 1)]]
                p.tube('paint', [V((x, y + .004, side * (self.width(x) + .002))) for x, y in arc], .014, 6)
                # the wheel housing behind, and the liner's rubber edge
                p.grid('under', [[V((a + (self.arch - .006) * math.cos(t), s['tyre'] + (self.arch - .006) * math.sin(t),
                                    side * z)) for z in (self.width(a) - .035, .42)]
                                 for t in [math.pi * i / m for i in range(m + 1)]],
                       lambda c, a=a: V((a - c.x, s['tyre'] - c.y, 0)))
                p.face('under', [V((a + self.arch * math.cos(math.pi * i / 10), s['tyre'] + self.arch * math.sin(math.pi * i / 10), side * .42))
                                 for i in range(11)], (0, 0, side))
                p.block('rubber', (a - self.arch - .015, .2, side * (self.width(a) - .09)), (.014, .2, .17), .004)
            # the rubbing strip between the arches and on to the bumpers
            y = .545 if s['name'] == 'saloon' else .52
            for lo, hi in ((ax0 + self.arch + .03, ax1 - self.arch - .03), (ax1 + self.arch + .03, self.face - .16),
                           (self.tail + .14, ax0 - self.arch - .03)):
                if hi - lo < .06:
                    continue
                n = max(2, int((hi - lo) / .1))
                line = [lo + (hi - lo) * i / n for i in range(n + 1)]
                rows = [[V((x, y + dy, side * (self.side_z(x, y + dy) + dz))) for dy, dz in
                         ((-.034, .001), (-.027, .014), (.027, .014), (.034, .001))] for x in line]
                p.grid('trim', rows, (0, 0, side))
                for x, row, way in ((lo, rows[0], -1), (hi, rows[-1], 1)):
                    p.face('trim', row, (way, 0, 0))
                p.grid('chrome', [[V((x, y + dy, side * (self.side_z(x, y + dy) + .0158))) for dy in (-.004, .004)] for x in line], (0, 0, side))
            # handles, lock and the pressed shoulder line's pinstripe
            for x in s['handles']:
                y = self.shoulder(x) - .15
                z = side * self.side_z(x + .07, y)
                p.block('gap', (x + .075, y, z - side * .004), (.17, .062, .012), .012)
                p.block('trim', (x + .075, y + .008, z + side * .012), (.14, .028, .018), .009)
            x = s['handles'][0] + .2
            y = self.shoulder(x) - .165
            p.lathe('chrome', (x, y, side * self.side_z(x, y)), [(.013, -.004), (.012, .004), (.004, .005), (.0005, .005)], 8, (0, 0, side))
        # fuel flap on the left rear quarter
        fx = (self.tail + ax0 - self.arch) / 2 + .24
        self.seam([(fx - .07, .72), (fx + .07, .72), (fx + .07, .83), (fx - .07, .83), (fx - .07, .72)], -1, .005)
        # bonnet and boot lid
        w = lambda x: self.width(x) - .13
        for side in (1, -1):
            self.top_seam([(self.front_cab + .10, side * w(self.front_cab)), (self.face - .055, side * w(self.face - .055))])
        self.top_seam([(self.face - .055, -w(self.face - .055)), (self.face - .055, w(self.face - .055))])
        if s['name'] == 'saloon':
            for side in (1, -1):
                self.top_seam([(self.tail + .035, side * w(self.tail + .035)), (self.rear_cab - .09, side * w(self.rear_cab))])
            self.top_seam([(self.rear_cab - .09, -w(self.rear_cab)), (self.rear_cab - .09, w(self.rear_cab))])

    # ---- the glass house
    def lean(self, y):
        """Half width of the cabin at a height: it draws in toward the roof."""
        belt, roof = .93, self.s['roof']
        return self.s['half'] - .105 - .14 * max(0, min(1, (y - belt) / (roof - belt)))

    def screen_point(self, which, u, v, lift=0.0):
        """u across -1..1, v foot to head. Both screens are bowed in plan and a little in height."""
        (x0, y0), (x1, y1) = self.s[which]
        way = 1 if which == 'screen' else -1
        bow = (.085 - .025 * v) * (1 - u * u) * way
        y = y0 + (y1 - y0) * v + (.042 * v + .012) * (1 - u * u)
        x = x0 + (x1 - x0) * v + bow + way * .012 * math.sin(math.pi * v)
        z = u * self.lean(y0 + (y1 - y0) * v)
        return V((x + way * lift * .55, y + lift * .83, z))

    def glasshouse(self):
        s, p = self.s, self.p
        m, k = (8, 5) if self.low else (14, 7)
        us = [-1 + 2 * i / m for i in range(m + 1)]
        for which, way in (('screen', 1), ('rear', -1)):
            rows = [[self.screen_point(which, u * .965, .035 + .93 * j / k) for u in us] for j in range(k + 1)]
            p.grid('glass', rows, (way, .7, 0))
            ring = [self.screen_point(which, u * .972, .03, .003) for u in us] \
                + [self.screen_point(which, .972, .03 + .945 * j / k, .003) for j in range(1, k)] \
                + [self.screen_point(which, u * .972, .975, .003) for u in reversed(us)] \
                + [self.screen_point(which, -.972, .975 - .945 * j / k, .003) for j in range(1, k)]
            p.tube('rubber', ring, .016, 4, closed=True)
            p.tube('chrome', [q + V((way * .006, .014, 0)) for q in ring], .0035, 3, closed=True)
            # pillars at the screen's corners
            for u in (-1, 1):
                head = self.screen_point(which, u, 1.0)
                end = V((head.x, head.y - .024, u * (self.lean(head.y - .024) + .002)))
                p.tube('paint', [self.screen_point(which, u, -.04 + .96 * j / k) - V((0, .008, 0)) for j in range(k + 1)] + [end],
                       .030 if which == 'screen' else .032, 8)
        # the dust the wipers leave, just proud of the windscreen
        p.grid('dust', [[self.screen_point('screen', u * .95, .05 + .90 * j / k, .0045) for u in us] for j in range(k + 1)], (1, .7, 0))
        # The cowl between bonnet and screen, with its slots.
        cowl = [[self.screen_point('screen', u * .99, -.01, -.004), V((self.front_cab + .10, self.top_y(self.front_cab + .10, u * (self.width(self.front_cab) - .1)) - .004, u * (self.width(self.front_cab) - .1)))] for u in us]
        p.grid('trim', cowl, (0, 1, 0))
        end = max(self.rear_cab - .09, self.tail + .012)
        shelf = [[self.screen_point('rear', u * .99, -.01, -.004), V((end, self.top_y(end, u * (self.width(self.rear_cab) - .1)) - .004, u * (self.width(self.rear_cab) - .1)))] for u in us]
        p.grid('paint', shelf, (0, 1, 0))
        for u in [i / 10 for i in range(-7, 8, 1)]:
            z = u * .72
            a = self.screen_point('screen', u * .9, -.01).lerp(V((self.front_cab + .10, self.top_y(self.front_cab + .10, z), z)), .5)
            p.block('gap', a + V((0, .003, 0)), (.014, .003, .028), 0)
        # roof: a crowned pressing from screen head to rear window head, turned down into the rails
        (fx, fy), (rx, ry) = s['screen'][1], s['rear'][1]
        cols = [-1, -.985, -.95, -.86, -.7, -.45, -.2, 0, .2, .45, .7, .86, .95, .985, 1]
        n = 6 if self.low else 14
        rows = []
        for j in range(n + 1):
            t = j / n
            row = []
            for c in cols:
                front = self.screen_point('screen', c, 1.0)
                back = self.screen_point('rear', c, 1.0)
                base = front.lerp(back, t)
                base.z = c * (self.lean(fy) + (.004 if j in (0, n) else .022))
                base.y += (s['roof'] - fy - .054) * math.sin(math.pi * t) * (1 - c * c) + .004
                row.append(base)
            rows.append(row)
        p.grid('paint', rows, (0, 1, 0))
        p.grid('lining', [[q - V((0, .03, 0)) for q in row[2:-2]] for row in rows], (0, -1, 0))
        for side in (1, -1):
            edge = [V((row[0].x, row[0].y - .024, side * (self.lean(row[0].y) + .002))) for row in rows]
            p.tube('paint', edge, .030, 8)
            p.tube('chrome', [q + V((0, .004, side * .031)) for q in edge], .006, 4)
            self.side_glass(side)

    def side_glass(self, side):
        s, p = self.s, self.p
        at = lambda x, y, out=0.0: V((x, y, side * (self.lean(y) + out)))
        for quad in s['windows']:
            a, b, c, d = [V((x, y, 0)) for x, y in quad]  # front foot, rear foot, rear head, front head
            n = 4 if self.low else 6
            rows = []
            for j in range(n + 1):
                v = j / n
                front, rear = a.lerp(d, v), b.lerp(c, v)
                rows.append([at(front.lerp(rear, i / n).x, front.lerp(rear, i / n).y, -.004) for i in range(n + 1)])
            p.grid('glass', rows, (0, 0, side))
            ring = [at(q.x, q.y, .002) for q in rows[0]] + [at(r[-1].x, r[-1].y, .002) for r in rows[1:-1]] \
                + [at(q.x, q.y, .002) for q in reversed(rows[-1])] + [at(r[0].x, r[0].y, .002) for r in reversed(rows[1:-1])]
            p.tube('rubber', ring, .0125, 4, closed=True)
        # painted panels around the panes: the sail behind the last window, the sill strip and the head
        wins = s['windows']
        belt = lambda x: self.shoulder(x) + .006
        first_foot, first_head = wins[0][0], wins[0][3]
        last_foot, last_head = wins[-1][1], wins[-1][2]
        r0, r1 = self.screen_point('rear', side, 0), self.screen_point('rear', side, 1)
        n = 6
        sail = []
        for j in range(n + 1):
            v = j / n
            back = r0.lerp(r1, v)
            x = last_foot[0] + (last_head[0] - last_foot[0]) * v - .012
            y = last_foot[1] + (last_head[1] - last_foot[1]) * v
            yb = belt(back.x) + (s['rear'][1][1] - belt(back.x)) * v
            sail.append([at(x, y, -.001), at((x + back.x) / 2, (y + yb) / 2, .004), at(back.x, yb, -.002)])
        p.grid('paint', sail, (0, 0, side))
        # header above the windows, under the roof rail
        heads = [(first_head[0], first_head[1])] + [pt for w in wins for pt in (w[3], w[2])][1:]
        heads = sorted(set(heads), reverse=True)
        rows = [[at(x, y + .012, -.001), at(x, s['rear'][1][1] + .016 + (.002 if x < 0 else 0), -.001)] for x, y in heads]
        p.grid('trim', rows, (0, 0, side))
        # belt strip under the windows
        xs = [first_foot[0] + (last_foot[0] - first_foot[0]) * i / 16 for i in range(17)]
        p.grid('trim', [[at(x, belt(x) - .004, .001), at(x, curve([(last_foot[0], last_foot[1] - .012), (wins[0][1][0], wins[0][1][1] - .012), (first_foot[0], first_foot[1] - .012)], x), .001)] for x in xs], (0, 0, side))
        p.tube('chrome', [at(x, belt(x) + .004, .012) for x in xs], .006, 5)
        # B pillar, black on both cars
        x = s['pillar_b']
        p.tube('trim', [at(x, belt(x), -.012), at(x + .005, s['rear'][1][1] - .022, -.012)], .036, 8, flat=.45)
        # front quarter: the triangle ahead of the first window up to the screen pillar
        s0, s1 = self.screen_point('screen', side, 0), self.screen_point('screen', side, 1)
        p.grid('trim', [[at(first_foot[0], first_foot[1], -.002), at(s0.x, s0.y, -.002)], [at(first_head[0], first_head[1], -.002), at(s1.x, s1.y - .02, -.002)]], (0, 0, side))
        # a door mirror on its sail
        mx, my = first_foot[0] - .05, first_foot[1] + .035
        base = at(mx, my, .012)
        head = base + V((-.015, .045, side * .14))
        p.tube('trim', [base, head], .018, 8, flat=.55)
        p.block('trim', head + V((-.005, .008, side * .035)), (.085, .105, .17), .034)
        p.block('mirror', head + V((-.0495, .008, side * .035)), (.004, .08, .142), .0018)

    # ---- the face, the tail and what hangs underneath
    def lamp(self, z, y, w, h):
        """A headlamp: a black bezel, a bowl reflector with its bulb, and a ribbed lens in front."""
        p, x = self.p, self.face
        p.block('trim', (x + .004, y, z), (.016, h + .03, w + .03), .006)
        n, k = 8, 5
        rows = [[V((x + .013 + .016 * max(abs(i / n * 2 - 1) ** 2, abs(j / k * 2 - 1) ** 2), y + (j / k - .5) * h, z + (i / n - .5) * w)) for i in range(n + 1)] for j in range(k + 1)]
        p.grid('reflector', rows, (1, 0, 0))
        for d in (-.24, .24) if w > .3 else (0,):
            p.lathe('bulb', (x + .018, y, z + d * w), [(.015, 0), (.011, .007), (.0005, .01)], 10, (1, 0, 0))
        front = x + .038
        p.grid('lens', [[V((front + .004 * (1 - abs(i / n * 2 - 1) ** 4), y + (j / k - .5) * h, z + (i / n - .5) * w)) for i in range(n + 1)] for j in range(k + 1)], (1, 0, 0))
        ring = [V((front, y + dy * h / 2, z + dz * w / 2)) for dy, dz in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
        p.tube('chrome', ring, .006, 6, closed=True)

    def cluster(self, mat, x, y, z, h, w, depth=.026):
        """A tail or marker lens with its moulded ribs."""
        p = self.p
        out = 1 if x > 0 else -1
        p.block(mat, (x + out * depth / 2, y, z), (depth, h, w), .008)
        for j in range(int(h / .022) - 1):
            p.block(mat, (x + out * (depth + .0006), y - h / 2 + .024 + j * .022, z), (.0036, .007, w - .022), 0)

    def bumper(self, x, out, y, h):
        """A wrap-round bumper: a swept section following the plan of the body."""
        p = self.p
        w = self.width(x - out * .15)
        line = []
        for i in range(0, 9):  # corner, face, corner
            line.append((x - out * (.36 - .36 * i / 8), self.width(x - out * (.36 - .36 * i / 8)) + .03))
        m = 8
        path = [V((bx, y, z)) for bx, z in line[:-3]]
        r = .12
        end = x + out * .045
        cx, cz = end - out * r, w - .09
        path = [V((x - out * .34, y, self.width(x - out * .34) + .012)), V((x - out * .2, y, self.width(x - out * .2) + .02))]
        path += [V((cx + out * r * math.sin(t), y, cz + r * math.cos(t))) for t in [math.pi / 2 * i / 6 for i in range(7)]]
        path += [V((end + out * .012, y, cz * (1 - 2 * i / m))) for i in range(1, m)]
        path += [V((q.x, q.y, -q.z)) for q in reversed(path[:9])]
        rows = []
        for i, q in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            t = (b - a).normalized()
            n = V((t.z, 0, -t.x)) * out
            if n.dot(q - V((x - out * .5, y, 0))) < 0:
                n = -n
            rows.append([q + n * d + V((0, dy, 0)) for d, dy in
                         ((-.045, -h / 2), (.004, -h / 2), (.026, -h / 2 + .025), (.028, -.012), (.040, -.01), (.040, .018), (.028, .02), (.022, h / 2 - .014), (-.002, h / 2), (-.045, h / 2))])
        for j in range(9):
            mat = 'rubber' if j in (3, 4, 5) else 'bumper'
            for i in range(len(rows) - 1):
                quad = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
                mid = sum(quad, V((0, 0, 0))) / 4
                core = (path[i] + path[i + 1]) / 2
                d = mid - V((core.x, y, core.z))
                p.face(mat, quad, d if d.length > .004 else (out, 0, 0))
        p.face('bumper', rows[0], (-out, 0, 0))
        p.face('bumper', rows[-1], (-out, 0, 0))

    def front(self):
        s, p, x = self.s, self.p, self.face
        if s['name'] == 'saloon':
            # black grille between two wide lamps, the parking lamp wrapping each corner
            p.block('gap', (x + .003, .665, 0), (.012, .16, .70), .004)
            for i in range(5):
                p.block('trim', (x + .016, .606 + i * .030, 0), (.012, .011, .69), .004)
            p.tube('chrome', [V((x + .025, yy, zz)) for yy, zz in ((.588, -.355), (.588, .355), (.742, .355), (.742, -.355))], .006, 6, closed=True)
            p.lathe('chrome', (x + .02, .666, 0), [(.035, 0), (.033, .008), (.012, .012), (.0005, .012)], 18, (1, 0, 0))
            for side in (1, -1):
                self.lamp(side * .505, .665, .25, .132)
                self.cluster('lamp_amber', x - .012, .665, side * .69, .13, .07, .045)
                self.cluster('lamp_amber', x + .09, .425, side * .46, .05, .15, .008)
            self.bumper(x, 1, .465, .15)
        else:
            # a slim slot grille and low lamps under the sloping bonnet
            p.block('gap', (x + .003, .605, 0), (.012, .085, .72), .004)
            for i in range(3):
                p.block('trim', (x + .016, .580 + i * .025, 0), (.012, .008, .70), .003)
            p.lathe('chrome', (x + .02, .605, 0), [(.028, 0), (.027, .008), (.01, .011), (.0005, .011)], 16, (1, 0, 0))
            for side in (1, -1):
                self.lamp(side * .52, .605, .27, .10)
                self.cluster('lamp_amber', x - .016, .605, side * .70, .10, .055, .045)
                self.cluster('lamp_amber', x + .09, .41, side * .49, .045, .13, .008)
            self.bumper(x, 1, .44, .17)
        for i in range(3):  # air slots under the bumper
            p.block('gap', (x + .004, .350 + i * .012, 0), (.008, .006, .62), 0)

    def back(self):
        s, p, x = self.s, self.p, self.tail
        if s['name'] == 'saloon':
            for side in (1, -1):
                p.block('trim', (x - .002, .72, side * .48), (.014, .175, .50), .005)
                self.cluster('lamp_amber', x - .008, .72, side * .665, .145, .11)
                self.cluster('lamp_red', x - .008, .72, side * .48, .145, .245)
                self.cluster('lamp_white', x - .008, .72, side * .302, .145, .095)
            p.block('gap', (x - .001, .72, 0), (.01, .165, .44), .003)
            self.bumper(x, -1, .485, .15)
            p.lathe('chrome', (x - .001, .86, 0), [(.016, 0), (.014, .006), (.0005, .007)], 12, (-1, 0, 0))
            p.block('chrome', (x - .006, .855, -.55), (.008, .03, .2), .003)
        else:
            p.block('trim', (x - .002, .745, 0), (.014, .175, 1.42), .005)
            for side in (1, -1):
                self.cluster('lamp_amber', x - .008, .745, side * .65, .14, .09)
                self.cluster('lamp_red', x - .008, .745, side * .47, .14, .255)
                self.cluster('lamp_white', x - .008, .745, side * .29, .14, .09)
            self.bumper(x, -1, .50, .2)
            p.block('chrome', (x - .006, .875, -.45), (.008, .025, .15), .003)
            # the roof lip over the hatch, its wiper and the high hinge line
            a, b = self.screen_point('rear', 0, .08, .02), self.screen_point('rear', .45, .2, .02)
            p.tube('trim', [a, b], .008, 5)
            p.lathe('trim', a, [(.022, -.01), (.018, .01), (.0005, .012)], 10, (-.6, .8, 0))

    def underneath(self):
        s, p = self.s, self.p
        ax0, ax1 = s['axles']
        r = s['tyre']
        p.block('under', ((ax0 + ax1) / 2, .345, 0), (ax1 - ax0 - 2 * self.arch - .02, .05, 1.34), .01)
        for x in (self.face - .25, self.tail + .25):
            p.block('under', (x, .385, 0), (.34, .09, 1.25), .02)
        p.block('under', (ax1 - .02, .30, 0), (.52, .17, .46), .05)  # sump and gearbox
        p.block('under', (ax0 + .55, .29, -.22), (.5, .13, .55), .04)  # tank
        for a in (ax0, ax1):
            p.tube('under', [V((a, r, -.68)), V((a, r, .68))], .028, 8)
        pipe = [V((ax1 - .2, .24, .24)), V((ax0 + .34, .235, .24)), V((ax0 + .28, .24, -.1)), V((ax0 - .2, .29, -.42)), V((self.tail - .05, .285, -.47))]
        p.tube('rust', pipe, .027, 10, ends=False)
        p.tube('rust', [pipe[-1], pipe[-1] + V((-.004, 0, 0))], .031, 10, ends=False)
        p.lathe('gap', pipe[-1] + V((.004, 0, 0)), [(.025, 0), (.0005, .001)], 10, (-1, 0, 0))
        p.block('rust', (ax0 - .42, .27, -.33), (.34, .09, .2), .04)

    def interior(self):
        s, p = self.s, self.p
        fc = self.front_cab
        p.block('carpet', ((fc + self.rear_cab) / 2, .376, 0), (fc - self.rear_cab - .04, .03, 1.32), .005)
        p.block('carpet', (0, .41, 0), (fc - self.rear_cab - .5, .09, .2), .03)  # tunnel
        seat_x = -.06 if s['name'] == 'saloon' else -.14
        for z in (-.34, .34):
            p.block('seat', (seat_x + .12, .53, z), (.48, .13, .48), .05)
            p.block('seat', (seat_x - .17, .80, z), (.13, .52, .48), .055, .2)
            for dz in (-.205, .205):
                p.block('seat', (seat_x - .13, .78, z + dz), (.14, .44, .09), .04, .2)
            for dz in (-.06, .06):
                p.tube('chrome', [V((seat_x - .22, 1.03, z + dz)), V((seat_x - .235, 1.11, z + dz))], .008, 6)
            p.block('seat', (seat_x - .245, 1.15, z), (.09, .12, .25), .038, .15)
        back = self.rear_cab + .26
        p.block('seat', (back + .22, .54, 0), (.42, .15, 1.32), .06)
        p.block('seat', (back - .03, .79, 0), (.15, .46, 1.32), .065, .27)
        p.block('card', (self.rear_cab + .09, .935, 0), (.2, .02, 1.34), .005)
        # dashboard, binnacle, wheel on the right, column, lever and hand brake
        p.block('dash', (fc - .19, .84, 0), (.30, .16, 1.38), .06)
        p.block('dash', (fc - .25, .65, 0), (.18, .2, .3), .03)
        p.block('dash', (fc - .28, .925, .34), (.17, .08, .36), .035)
        for dz in (-.075, .075):
            p.lathe('chrome', (fc - .368, .915, .34 + dz), [(.038, 0), (.034, .006), (.03, .002), (.0005, .002)], 16, (-1, .25, 0))
        hub = V((fc - .47, .87, .34))
        axis = V((-1, .42, 0)).normalized()
        up = V((.42, 1, 0)).normalized()
        right = V((0, 0, 1))
        n = 14 if self.low else 24
        p.tube('wheel', [hub + up * math.sin(2 * math.pi * i / n) * .185 + right * math.cos(2 * math.pi * i / n) * .185 for i in range(n)], .014, 6, closed=True)
        for t in (0, math.pi, -math.pi / 2):
            p.tube('wheel', [hub, hub + up * math.sin(t) * .18 + right * math.cos(t) * .18], .016, 6, flat=.6)
        p.block('wheel', hub, (.045, .075, .14), .022, -.4)
        p.tube('wheel', [hub - axis * .02, hub - axis * .2 + V((0, -.02, 0))], .028, 8)
        p.tube('chrome', [V((fc - .45, .44, .03)), V((fc - .50, .62, .02))], .009, 6)
        p.lathe('wheel', (fc - .502, .627, .02), [(.012, -.02), (.026, 0), (.02, .022), (.0005, .028)], 12, (-.25, 1, 0))
        p.tube('dash', [V((fc - .72, .45, .08)), V((fc - .58, .54, .08))], .014, 8)
        # mirror, visors
        top = self.screen_point('screen', 0, .93, -.02)
        p.block('dash', top + V((-.06, -.055, 0)), (.03, .055, .20), .014)
        p.tube('dash', [top + V((-.05, -.04, 0)), top + V((-.01, -.005, 0))], .007, 6)
        for z in (-.36, .36):
            p.block('lining', (s['screen'][1][0] - .06, s['rear'][1][1] + .006, z), (.17, .022, .44), .009)
        # the box of tissues on the back shelf, which half the city's cars carried
        p.block('tissue', (self.rear_cab + .09, .975, -.28), (.12, .058, .23), .012)

    def wipers(self):
        p = self.p
        for u0, u1 in ((.55, -.02), (-.10, -.68)):
            pivot = self.screen_point('screen', u0, .0, .02)
            elbow = self.screen_point('screen', (u0 + u1) / 2 + .03, .085, .026)
            a, b = self.screen_point('screen', u1 - .05, .075, .014), self.screen_point('screen', u1 + .48, .115, .014)
            p.lathe('trim', pivot, [(.019, -.02), (.016, .006), (.0005, .01)], 10, (.55, .83, 0))
            p.tube('trim', [pivot, elbow, a.lerp(b, .55) + V((.006, .008, 0))], .0062, 6)
            p.tube('rubber', [a.lerp(b, i / 5) for i in range(6)], .0058, 5)

    def wheel(self, x, side):
        s, p = self.s, self.p
        r, w = s['tyre'], .165
        seg = 24 if self.low else 32
        c = V((x, r, side * (s['half'] - .122)))
        a = (0, 0, side)
        half = w / 2
        # walked from the back wall over the tread to the outer wall with its raised ring
        tyre = [(.182, -half * .72), (.230, -half * 1.02), (r - .022, -half), (r - .004, -half * .78), (r, -half * .40),
                (r - .008, -half * .33), (r, -half * .26), (r, -half * .08), (r - .008, 0), (r, half * .08), (r, half * .26),
                (r - .008, half * .33), (r, half * .40), (r - .004, half * .78), (r - .022, half), (.245, half * 1.03),
                (.238, half * 1.10), (.230, half * 1.02), (.200, half * .96), (.182, half * .78)]
        if self.low:
            tyre = [tyre[i] for i in (0, 1, 2, 4, 13, 15, 16, 19)]
        p.lathe('tyre', c, tyre, seg if not self.low else 20, a)
        # cross cuts in the shoulders of the tread
        for k in range(0 if self.low else 46):
            t = k / 46 * 2 * math.pi
            for dz, lag in ((-.30, 0), (.30, .03)):
                d = V((math.cos(t + lag), math.sin(t + lag), 0))
                n = V((-d.y, d.x, 0))
                q = c + d * (r + .0004) + V((0, 0, dz * w))
                p.face('gap', [q + n * .0035 + V((0, 0, -.017)), q - n * .0035 + V((0, 0, -.017)), q - n * .0035 + V((0, 0, .014)), q + n * .0035 + V((0, 0, .014))], d)
        # pressed steel rim
        rim = [(.182, half * .6), (.184, half * .96), (.172, half * .96), (.166, half * .72), (.150, half * .50), (.138, half * .30),
               (.120, half * .42), (.098, half * .56), (.070, half * .60), (.0005, half * .60)]
        p.lathe('rim', c, rim, seg * 3 // 4, a)
        holes = 8 if s['name'] == 'saloon' else 12
        for k in range(holes):
            t = (k + .5) / holes * 2 * math.pi
            d = V((math.cos(t), math.sin(t), 0))
            n = V((-d.y, d.x, 0))
            q = c + V((0, 0, side * (half * .50 + .004)))
            size = (.019, .026) if holes == 8 else (.014, .014)
            oval = [q + d * (.146 + size[0] * .6 * math.cos(u)) + n * size[1] * math.sin(u) * .8 + V((0, 0, side * (.006 * -math.cos(u) * .6))) for u in [2 * math.pi * i / 10 for i in range(8)]]
            p.face('gap', oval, a)
        cap = [(.082, half * .60), (.080, half * .80), (.060, half * .94), (.030, half * 1.02), (.0005, half * 1.05)] if s['name'] == 'saloon' \
            else [(.055, half * .60), (.052, half * .92), (.030, half * 1.02), (.0005, half * 1.04)]
        p.tube('rubber', [c + V((.150, .09, side * half * .62)), c + V((.146, .088, side * half * 1.2))], .006, 6)
        if s['name'] == 'saloon':
            # the pressed full wheel cover with its ring of slots
            p.lathe('chrome', c, [(.170, half * .9), (.162, half * 1.04), (.135, half * 1.02), (.095, half * 1.10), (.042, half * 1.10),
                                  (.036, half * 1.20), (.0005, half * 1.22)], seg * 3 // 4, a)
            for k in range(12):
                t = k / 12 * 2 * math.pi
                d, n = V((math.cos(t), math.sin(t), 0)), V((-math.sin(t), math.cos(t), 0))
                q = lambda rad, w, depth: c + d * rad + n * w + V((0, 0, side * half * depth))
                p.face('gap', [q(.099, -.009, 1.115), q(.130, -.015, 1.065), q(.130, .015, 1.065), q(.099, .009, 1.115)], a)
            return
        p.lathe('chrome', c, cap, seg // 2, a)
        for k in range(4):
            t = k / 4 * 2 * math.pi + .4
            q = c + V((math.cos(t) * .100, math.sin(t) * .100, side * half * .55))
            p.lathe('chrome', q, [(.012, 0), (.008, .019), (.0005, .022)], 6, a)


    def build(self):
        self.body()
        self.panels()
        self.glasshouse()
        self.interior()
        self.wipers()
        self.front()
        self.back()
        self.underneath()
        for x in self.s['axles']:
            for side in (1, -1):
                self.wheel(x, side)
        # aerial on the front wing
        if self.s['name'] == 'saloon':
            x, z = self.front_cab + .16, -(self.width(self.front_cab) - .13)
            y = self.top_y(x, z)
            self.p.lathe('chrome', (x, y, z), [(.014, 0), (.008, .018), (.0005, .02)], 10, (0, 1, 0))
            self.p.tube('chrome', [V((x, y, z)), V((x - .26, y + .62, z - .02))], .0028, 5)
        return self


def export(low):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for spec in (SALOON, HATCH):
        root = bpy.data.objects.new(spec['name'], None)
        bpy.context.collection.objects.link(root)
        Car(spec, low).build().p.make(spec['name'], root)
        tris = sum(sum(len(q.vertices) - 2 for q in o.data.polygons) for o in root.children)
        print('TRIANGLES', spec['name'], 'low' if low else 'full', tris)
        print({o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in root.children})
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, 'saloon-low.glb' if low else 'saloon.glb'), export_format='GLB',
                              export_yup=True, export_normals=True, export_texcoords=False, export_materials='EXPORT')


export(False)
export(True)
