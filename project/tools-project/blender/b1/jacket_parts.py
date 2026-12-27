# What makes the cloth over the rail a work jacket (shirt.py): a sleeve hanging with its buttoned cuff, the collar
# folded over at one end, a buttoned flap pocket and the front band with its horn buttons.
import bpy, math
import common
from mathutils import Vector


def tailor(coat, on, cloth, stain):
    """coat is the draped mesh, on(v, drop, lift) a point on its front, stain(point) the dirt at a point."""
    horn = common.material('b1-jacket-button', '#3a2a1a', .4)
    parts = []

    def grid(rows, finish, closed=False):
        n = len(rows[0])
        verts = [tuple(p) for row in rows for p in row]
        faces, uvs = [], []
        for j in range(len(rows) - 1):
            for i in range(n if closed else n - 1):
                k = (i + 1) % n
                faces.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
                uvs.append([(.3 + .4 * c / n, .2 + .5 * r / len(rows)) for r, c in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))])
        o = common.mesh('jacket-part', verts, faces, uvs, finish)
        colour = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, p in enumerate(verts):
            colour.data[i].color = stain(p) if finish == cloth else (1, 1, 1, 1)
        parts.append(o)
        return o

    def cord(pts, radius, finish=cloth, sides=5):
        rows = []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.orthogonal().normalized()
            b = d.cross(a)
            rows.append([p + (a * math.cos(math.tau * k / sides) + b * math.sin(math.tau * k / sides)) * radius for k in range(sides)])
        grid(rows, finish, True)

    def button(v, drop, lift):
        """A flat horn button facing out of the cloth."""
        at = on(v, drop, lift)
        out = (on(v, drop, lift + .01) - at).normalized()
        a = out.orthogonal().normalized()
        b = out.cross(a)
        rows = [[at + out * h + (a * math.cos(math.tau * k / 12) + b * math.sin(math.tau * k / 12)) * r for k in range(12)]
                for h, r in ((0, .0085), (.0035, .0085), (.0045, .006), (.0028, .001))]
        grid(rows, horn, True)

    # The sleeve: a flattened tube hanging from the shoulder, lying on the folds of the back panel of cloth.
    rows = []
    for j in range(27):
        t = j / 26
        drop = .012 + .43 * t
        v = -.34 - .07 * math.sin(t * 2.4)
        mid = on(min(.48, max(-.48, v)), min(drop, .25), .024 + .012 * math.sin(t * math.pi))
        if drop > .25:
            mid = mid - Vector((0, drop - .25, 0))
        along = on(v + .04, min(drop, .25)) - on(v - .04, min(drop, .25))
        along.y = 0
        along.normalize()
        out = along.cross(Vector((0, 1, 0))).normalized()
        if out.dot(on(v, .05, .02) - on(v, .05)) < 0:
            out = -out
        # The head of the sleeve runs into the shoulder, so its top closes flat against the body.
        head = min(1, t / .2) ** .7
        wide = (.037 - .012 * t + .004 * math.sin(t * 19)) * (.45 + .55 * head)
        deep = (.016 - .004 * t) * (.1 + .9 * head)
        mid = mid - out * (.02 * (1 - head))
        row = []
        for k in range(14):
            q = math.tau * k / 14
            crease = .005 * math.sin(q * 2 + t * 31) * math.exp(-((t - .48) / .16) ** 2)
            row.append(mid + along * math.cos(q) * wide + out * math.sin(q) * (deep + crease))
        rows.append(row)
    grid(rows, cloth, True)
    for j, r in ((-1, .0042), (-4, .0028)):
        cord(rows[j] + [rows[j][0]], r)
    cord([row[3] for row in rows], .0022)
    cuff = sum(rows[-3], Vector()) / 14
    for face in (rows[-3][3], rows[-3][10]):
        spot = face + (face - cuff).normalized() * .002
        cord([spot, spot + (face - cuff).normalized() * .004], .0075, horn, 10)

    # The collar, folded down from the crown, its point toward the open end.
    flap = []
    for j in range(9):
        w = j / 8
        flap.append([on(v, .004 + w * (.028 + .075 * ((v - .02) / .42) ** 1.5), .007 + .009 * math.sin(w * math.pi * .9))
                     for v in [.02 + .42 * i / 16 for i in range(17)]])
    grid(flap, cloth)
    cord(flap[-1], .0036)
    cord([row[-1] for row in flap], .0036)
    cord(flap[0], .0048)

    # The breast pocket and its buttoned flap.
    for top, bottom, lift, point in ((.175, .262, .0045, .0), (.15, .182, .0075, .02)):
        piece = [[on(-.16 + .3 * i / 12, top + (bottom - top + point * (1 - abs(i / 6 - 1))) * j / 6, lift) for i in range(13)] for j in range(7)]
        grid(piece, cloth)
        for edge in (piece[0], piece[-1], [r[0] for r in piece], [r[-1] for r in piece]):
            cord(edge, .0024)
    button(-.01, .178, .009)

    # The front band with three buttons, one buttonhole edge turned a little open.
    band = [[on(.26 + .06 * i / 3, .075 + .31 * j / 24, .004 + .003 * i / 3) for i in range(4)] for j in range(25)]
    grid(band, cloth)
    for i in (0, -1):
        cord([row[i] for row in band], .0026)
    for drop in (.11, .22, .33):
        button(.29, drop, .0075)

    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    coat.select_set(True)
    bpy.context.view_layer.objects.active = coat
    bpy.ops.object.join()
