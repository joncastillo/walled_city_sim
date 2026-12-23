# The room shell of the 2/F brothel and the corner room behind the stair: wall, floor and ceiling skins, casement
# windows and the corner door. A variation on the 1/F home's shell and openings (acupuncturist-finish.ts,
# acu-openings.py). No photo shows these rooms; the pink walls follow public/references/arranz.jpg.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/shell2f.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, bpy
from common import mesh

common.reset()
rnd = random.Random(22)
# Surface materials carry only a name; brothel-finish.ts gives them the project's scanned maps (public/surfaces), so
# no picture travels in the GLB. SPAN is the width in metres one copy of each scan covers: the UVs are divided by it.
# Joinery and ironmongery are 'library' materials instead (components/architecture/b1-parts/materials.ts): a colour,
# and UVs in metres with u along each piece.
SPAN = dict(door=1.8, paint=1.8, cpaint=1.8, wall=1.8, cwall=2.2, floor=2.26, cfloor=1.4, ceil=2.4, cceil=2.4, glass=.6, cloth=.3)


def tex(name):
    return common.material('sh2-' + name)


def span(finish):
    return SPAN.get(finish.name[4:], 1.0)


def library(name, color, rough=.6, metal=0.0):
    m = common.material('sh2-' + name, color, rough, metal)
    m['library'] = 1
    return m


wall, cwall = tex('wall'), tex('cwall')
floor, cfloor = tex('floor'), tex('cfloor')
ceil, cceil = tex('ceil'), tex('cceil')
door, paint, cpaint = tex('door'), tex('paint'), tex('cpaint')
glass, cloth = tex('glass'), tex('cloth')
steel = library('steel', '#77736a', .5, .6)
brass = library('brass', '#97793c', .45, .7)
iron = library('rust', '#80604a', .75, .3)
pipe = library('tin', '#7f7d70', .6, .3)
bakelite = common.material('sh2-switch', '#c2b99c', .5)
stone = common.material('sh2-sill', '#7d786c', .85)
dark = common.material('sh2-gap', '#1c130c', .9)
scar = common.material('sh2-scar', '#a99c86', .9)
# The lifted paint itself: the wall's finish a shade lighter, as it catches the light.
LIFTED = {wall: common.material('sh2-flakewall', '#d29894', .7), cwall: common.material('sh2-flakecwall', '#cbc8b6', .7)}

# World numbers from world/kowloon/buildings/mei-building for 2/F.
Y, TOP = 5.6, 8.12
W, E, N, S = -8.35, -1.6, -2.03, 3.05                    # the brothel
CW, CE, CN, CS = -8.35, -6.07, -4.15, -2.15              # the corner behind the stair
TW, TE, TN = -6.25, -3.75, 1.8                           # the two toilets standing in the south wall
EAST_WINDOWS, SOUTH_WINDOWS = ((-1.68, -.88), (.47, 2.17)), ((-7.5, -6.3), (-3.75, -2.55))
CORNER_WINDOW, CORNER_DOOR, STAIR_DOOR = (-7.45, -6.45), (-7.65, -6.8), (-2.65, -1.75)
TOILET_DOORS = ((-6.01, -5.29), (-4.71, -3.99))
LIFT = .004

parts = []


def flat_quad(points, uvs, finish):
    parts.append(mesh('q', points, [(0, 1, 2, 3)], [uvs], finish, smooth=False))


def box(size, centre, finish, fit=None, bevel=.007, turn=None, **_):
    faces = [((1, 0, 0), 2, 1), ((-1, 0, 0), 2, 1), ((0, 1, 0), 0, 2), ((0, -1, 0), 0, 2), ((0, 0, 1), 0, 1), ((0, 0, -1), 0, 1)]
    su = sv = span(finish)
    verts, polys, uvs = [], [], []
    for normal, u, v in faces:
        n = next(i for i in range(3) if normal[i])
        corners = []
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = [0, 0, 0]
            p[n] = normal[n] * size[n] / 2; p[u] = a * size[u] / 2; p[v] = b * size[v] / 2
            corners.append(p)
        e1 = [corners[1][i] - corners[0][i] for i in range(3)]; e2 = [corners[2][i] - corners[0][i] for i in range(3)]
        cross = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
        if cross[n] * normal[n] < 0:
            corners.reverse()
        base, off, coords = len(verts), (rnd.random(), rnd.random()), []
        for p in corners:
            if fit:
                fu, fv = fit
                coords.append((p[fu] / size[fu] * (-1 if (fu == 0 and normal[2] < 0) or (fu == 2 and normal[0] > 0) else 1) + .5, p[fv] / size[fv] + .5))
            else:
                long = u if size[u] > size[v] else v
                short = v if long == u else u
                # The scans' grain and boards run along u, so along the member.
                coords.append((p[long] / su + off[0], p[short] / sv + off[1]))
            verts.append([p[i] + centre[i] for i in range(3)])
        polys.append(tuple(range(base, base + 4)))
        uvs.append(coords)
    o = mesh('b', verts, polys, uvs, finish, smooth=False)
    if bevel and min(size) > bevel * 3:
        mod = o.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
    parts.append(o)


def rod(a, b, r, finish, n=8):
    a, b = common.Vector(a), common.Vector(b)
    d = (b - a).normalized()
    s = d.orthogonal().normalized(); t = d.cross(s)
    verts = [tuple(p + (s * math.cos(i / n * math.tau) + t * math.sin(i / n * math.tau)) * r) for p in (a, b) for i in range(n)]
    polys = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    uvs = [[(i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1)] for i in range(n)] + [[(.5, .5)] * n, [(.5, .5)] * n]
    parts.append(mesh('r', verts, polys, uvs, finish))


def node(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)
        o.select_set(False)
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    parts[0].name = parts[0].data.name = name
    parts.clear()


def flake(at, s, y, r, turn, stand, n, finish, shift):
    size, count = span(finish), 15
    # A torn outline, longer one way than the other, with sharp bites out of it.
    long, lean = rnd.uniform(1.0, 2.1), rnd.uniform(-.7, .7)
    edge = []
    for k in range(count):
        ang = (k + rnd.uniform(-.3, .3)) / count * math.tau
        stretch = 1 / math.hypot(math.cos(ang - lean) * long ** .5, math.sin(ang - lean) / long ** .5)
        edge.append((ang, r * stretch * (rnd.uniform(.4, .65) if rnd.random() < .18 else rnd.uniform(.72, 1.15))))

    def point(ang, q, grow=0):
        u, v = math.cos(ang) * q, math.sin(ang) * q
        # Fast on the far side of 'turn', curling up faster towards the free edge.
        free = max(0, (u * math.cos(turn) + v * math.sin(turn)) / r + .35) / 1.35
        return s + u * (1 + grow), y + v * (1 + grow), stand * min(1, free) ** 2

    def add(points, mat_, flip=True, name='f'):
        verts = [at(su, yy, out) for su, yy, out in points]
        uv = [(su / size + shift, yy / size) for su, yy, _ in points]
        order = list(range(len(points)))
        if flip:
            order.reverse()
        parts.append(mesh(name, [verts[i] for i in order], [tuple(range(len(order)))], [[uv[i] for i in order]], mat_, smooth=False))

    base = LIFT + .0012 + n * .0002
    # The shadow the lifted paint throws on the render, out past the free edge and mostly below it.
    add([(su + math.cos(turn) * r * .12, yy + math.sin(turn) * r * .1 - r * .16, LIFT + .0004 + n * .0001)
         for su, yy, _ in (point(a, q, rnd.uniform(-.04, .06)) for a, q in edge)], scar)
    mid = [point(a, q * .55) for a, q in edge]
    rim = [point(a, q) for a, q in edge]
    up = lambda p, d=0: (p[0], p[1], base + p[2] - d)
    heart = point(0, 0)
    for k in range(count):
        j = (k + 1) % count
        add([up(heart), up(mid[k]), up(mid[j])], LIFTED[finish])
        add([up(mid[k]), up(rim[k]), up(rim[j])], LIFTED[finish])
        add([up(mid[k]), up(rim[j]), up(mid[j])], LIFTED[finish])
        add([up(rim[k]), up(rim[k], .0009), up(rim[j], .0009), up(rim[j])], scar)


# One wall face from a to b (x, z), clockwise seen from above so it looks into the room. Holes are (from, to, sill,
# head) measured from a. The picture covers 3.84 m along and 2.56 m up; 'shift' moves it so walls differ.
def face(a, b, finish, holes=(), shift=0.0, skirt=None):
    length = math.dist(a, b)
    dx, dz = (b[0] - a[0]) / length, (b[1] - a[1]) / length
    high = TOP - Y

    def at(s, y, out=LIFT):
        return (a[0] + dx * s + dz * out, Y + y, a[1] + dz * s - dx * out)

    def piece(f, t, low, up):
        if t - f < .001 or up - low < .001:
            return
        flat_quad([at(t, low), at(f, low), at(f, up), at(t, up)],
                  [(s / span(finish) + shift, y / span(finish)) for s, y in ((t, low), (f, low), (f, up), (t, up))], finish)

    def skirting(f, t):
        if skirt and t - f > .03:
            size = (t - f, .07, .016) if dz == 0 else (.016, .07, t - f)
            x, _, z = at((f + t) / 2, 0, .012)
            box(size, (x, Y + .035, z), skirt, bevel=.003)

    # Flakes lifted off the worst patches. Each is still fast along one side, curls away over its own scar of bare
    # render and shows a pale broken edge. They come in clusters, as paint fails.
    for _ in range(int(length * 1.6) if finish in (wall, cwall) else 0):
        cs, cy = rnd.uniform(.1, length - .1), rnd.uniform(.14, 1.04)
        hinge = rnd.uniform(0, math.tau)
        for n in range(rnd.randint(1, 4)):
            s = cs + (rnd.uniform(-.07, .07) if n else 0)
            y = cy + (rnd.uniform(-.06, .06) if n else 0)
            r = rnd.uniform(.012, .034) * (1 if n == 0 else .65)
            if s - r < .02 or s + r > length - .02 or any(f - .07 < s < t + .07 for f, t, _, _ in holes):
                continue
            flake(at, s, y, r, hinge + rnd.uniform(-.6, .6), rnd.uniform(.004, .01), n, finish, shift)

    start = foot = 0
    for f, t, sill, head in sorted(holes):
        piece(start, f, 0, high)
        piece(f, t, 0, min(high, sill))
        piece(f, t, head, high)
        start = t
        if sill == 0:
            skirting(foot, f)
            foot = t
    piece(start, length, 0, high)
    skirting(foot, length)


def level(rects, finish, y, up):
    size = span(finish)
    for a, b, c, d in rects:
        points = [(a, d), (b, d), (b, c), (a, c)] if up else [(a, c), (b, c), (b, d), (a, d)]
        flat_quad([(x, y, z) for x, z in points], [(x / size, -z / size) for x, z in points], finish)


def run(points, r, finish):
    for a, b in zip(points, points[1:]):
        rod(a, b, r, finish)


# North wall: the stair's wall with its open doorway, and the corner room's door.
face((E, N), (W, N), wall, [(E - STAIR_DOOR[1], E - STAIR_DOOR[0], 0, 2.05), (E - CORNER_DOOR[1], E - CORNER_DOOR[0], 0, 2.05)], .13, paint)
high = TOP - .14
run([(E - .06, high, N + .02), (CORNER_DOOR[0] - .12, high, N + .02), (CORNER_DOOR[0] - .12, Y + 1.36, N + .02)], .011, pipe)
# An old tumbler switch: wooden block, domed bakelite cover with a collar, brass lever and fixing screws.
sx, sy = CORNER_DOOR[0] - .12, Y + 1.31
box((.096, .112, .018), (sx, sy, N + .013), paint, bevel=.004)
for r_, z0, z1 in ((.037, .022, .029), (.033, .029, .037), (.025, .037, .044), (.011, .044, .049)):
    rod((sx, sy, N + z0), (sx, sy, N + z1), r_, bakelite, 24)
rod((sx, sy, N + .049), (sx, sy + .016, N + .066), .0042, brass, 10)
rod((sx, sy + .0145, N + .0645), (sx, sy + .0185, N + .0685), .0064, brass, 12)
for dy in (-.047, .047):
    rod((sx, sy + dy, N + .022), (sx, sy + dy, N + .025), .0052, steel, 12)
    box((.008, .0014, .001), (sx, sy + dy, N + .0255), dark, bevel=0)
for x in (-2.1, -3.6, -5.1, -6.6):
    box((.018, .034, .02), (x, high, N + .02), steel, bevel=.002)
node('sh2-wall-north')

face((W, N), (W, S), wall, shift=.41, skirt=paint)
node('sh2-wall-west')

# South wall, either side of the toilets, and the toilet block's three faces to the room.
window = lambda a, b: (a, b, .9, 2.15)
face((W, S), (TW, S), wall, [window(SOUTH_WINDOWS[0][0] - W, SOUTH_WINDOWS[0][1] - W)], .66, paint)
face((TE, S), (E, S), wall, [window(SOUTH_WINDOWS[1][0] - TE, SOUTH_WINDOWS[1][1] - TE)], .09, paint)
face((TW, S), (TW, TN), wall, shift=.27, skirt=paint)
face((TW, TN), (TE, TN), wall, [(a - TW, b - TW, 0, 2.05) for a, b in TOILET_DOORS], .52, paint)
face((TE, TN), (TE, S), wall, shift=.8, skirt=paint)
node('sh2-wall-south')

face((E, S), (E, N), wall, [window(S - b, S - a) for a, b in EAST_WINDOWS], .73, paint)
node('sh2-wall-east')

ROOM = [(W, E, N, TN), (W, TW, TN, S), (TE, E, TN, S)]
level(ROOM, floor, Y + LIFT, True)
node('sh2-floor')

level(ROOM, ceil, TOP - LIFT, False)
# Two concrete beams under the slab, clear of the lamp, the fan and the lanterns.
for z in (-.62, 1.72):
    box((E - W, .1, .15), ((W + E) / 2, TOP - .05, z), ceil, scale=2.4, bevel=.022)
node('sh2-ceiling')


def casement(x0, x1, y0, y1, depth, at, out, finish, hinge_left):
    """One closed light: stiles, rails, a bar, glass, latch and two hinges. at(x, y, d) gives game coordinates."""
    w, h, mx = x1 - x0, y1 - y0, (x0 + x1) / 2
    def part(sx, sy, sd, x, y, d, f, **kw):
        c = at(x, y, d)
        along_x = abs(at(1, 0, 0)[0] - at(0, 0, 0)[0]) > .5
        box((sx, sy, sd) if along_x else (sd, sy, sx), c, f, **kw)
    for x in (x0 + .022, x1 - .022):
        part(.044, h, .028, x, (y0 + y1) / 2, depth, finish)
    for y, t in ((y0 + .03, .06), (y1 - .022, .044), (y0 + h * .55, .024)):
        part(w - .086, t, .024, mx, y, depth, finish)
    along_x = abs(at(1, 0, 0)[0] - at(0, 0, 0)[0]) > .5
    part(w - .08, h - .09, .004, mx, (y0 + y1) / 2, depth + .006, glass, fit=(0 if along_x else 2, 1), bevel=0)
    lx = x1 - .028 if hinge_left else x0 + .028
    part(.013, .1, .012, lx, y0 + h * .4, depth - .02, steel, bevel=.002)
    part(.012, .012, .028, lx, y0 + h * .4 - .045, depth - .032, steel, bevel=.002)
    hx = x0 + .006 if hinge_left else x1 - .006
    for y in (y0 + .13, y1 - .13):
        part(.014, .085, .016, hx, y, depth - .016, steel, bevel=.002)
    return part


def casement_window(along, a0, a1, sill, head, face_at, out, finish, curtain, lights=2):
    """along is 'x' or 'z', the wall's run; face_at its room face; out the direction from the room into the wall.
    The frame stands inside the reveal; the game's iron bars are 8 cm in, behind it."""
    at = (lambda x, y, d: (x, y, face_at + out * d)) if along == 'x' else (lambda x, y, d: (face_at + out * d, y, x))
    y0, y1 = Y + sill, Y + head
    w, mid = a1 - a0, (a0 + a1) / 2
    top = y1 - (y1 - y0) * .25
    def part(sx, sy, sd, x, y, d, f, **kw):
        box((sx, sy, sd) if along == 'x' else (sd, sy, sx), at(x, y, d), f, **kw)
    for x in (a0 + .025, a1 - .025):
        part(.05, y1 - y0, .048, x, (y0 + y1) / 2, .03, finish)
    for y in (y0 + .025, y1 - .025, top):
        part(w - .098, .05, .044, mid, y, .03, finish)
    part(.042, y1 - y0 - .098, .042, mid, (y0 + y1) / 2, .03, finish)
    fit = (0 if along == 'x' else 2, 1)
    for a, b in ((a0 + .05, mid - .021), (mid + .021, a1 - .05)):
        h = y1 - .05 - top - .025
        part(b - a, h, .004, (a + b) / 2, top + .025 + h / 2, .04, glass, fit=fit, bevel=0)
        part(.02, h, .018, (a + b) / 2, top + .025 + h / 2, .03, finish)
    casement(a0 + .05, mid - .022, y0 + .05, top - .027, .036, at, out, finish, True)
    casement(mid + .022, a1 - .05, y0 + .05, top - .027, .036, at, out, finish, False)
    # The worn sill, proud of the wall, and two flat rails through the bars with their lugs.
    part(w + .08, .035, .06, mid, y0 - .0175, -.012, stone, bevel=.008)
    for y in (y0 + (y1 - y0) * .3, y0 + (y1 - y0) * .72):
        part(w - .02, .018, .008, mid, y, .08, iron, bevel=.002)
        for x in (a0 + .02, a1 - .02):
            part(.035, .05, .03, x, y, .08, iron, bevel=.003)
    if curtain:
        # A half curtain gathered on a wire, stopped above the bed heads.
        low, up, n = y0 + .1, y0 + (y1 - y0) * .52, 144
        verts, faces, uvs = [], [], []
        for j in range(9):
            for i in range(n + 1):
                t, k = i / n, j / 8
                x = a0 + .03 + t * (w - .06) * (1 - .03 * k)
                fold = (.026 * math.sin(t * 36 + math.sin(t * 9) * 2.2 + math.sin(t * 23 + k * 2) * 1.4 + k * 1.3)
                        * (.65 + .35 * math.sin(t * 13 + 2 + k)) * (.3 + .7 * k ** .6) + .005 * math.sin(t * 91 + k * 5) * math.sin(t * 29))
                sag = (.02 * math.sin(t * 17) + .012 * math.sin(t * 37 + 1)) * k + .016 * math.sin(t * math.pi * 7) ** 2 * (1 - k)
                verts.append(at(x, up - (up - low) * k - sag, -.03 + fold))
        flip = (along == 'x') == (out > 0)
        for j in range(8):
            for i in range(n):
                q = (j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1)
                q = q if flip else q[::-1]
                faces.append(q)
                uvs.append([((v % (n + 1)) / n * w / .3, 1 - (v // (n + 1)) / 8 * (up - low) / .3) for v in q])
        parts.append(mesh('c', verts, faces, uvs, curtain))
        rod(at(a0, up + .008, -.028), at(a1, up + .008, -.028), .0035, steel, 6)
        # Screwed eye brackets at the ends and the loops the cloth hangs by.
        axis = lambda x, y, d: at(x, y, d)
        def loop(x, y, d, r, thick, finish_):
            pts = [axis(x, y + math.cos(i / 10 * math.tau) * r, d + math.sin(i / 10 * math.tau) * r) for i in range(11)]
            run(pts, thick, finish_)
        for x in (a0 + .012, a1 - .012):
            rod(at(x, up + .008, 0), at(x, up + .008, -.004), .017, brass, 18)
            rod(at(x, up + .008, -.004), at(x, up + .008, -.02), .0045, brass, 10)
            loop(x, up + .008, -.028, .0085, .0028, brass)
            for dy in (-.01, .01):
                rod(at(x, up + .008 + dy, -.004), at(x, up + .008 + dy, -.0058), .0032, steel, 8)
        for k in range(12):
            loop(a0 + .05 + (w - .1) * k / 11 + rnd.uniform(-.008, .008), up + .006, -.029, .0075, .0015, steel)


for a, b in EAST_WINDOWS:
    casement_window('z', a, b, .9, 2.15, E, 1, paint, cloth)
node('sh2-window-east')
for a, b in SOUTH_WINDOWS:
    casement_window('x', a, b, .9, 2.15, S, 1, paint, cloth)
node('sh2-window-south')

face((CW, CN), (CW, CS), cwall, shift=.2, skirt=cpaint)
face((CW, CS), (CE, CS), cwall, [(CORNER_DOOR[0] - CW, CORNER_DOOR[1] - CW, 0, 2.05)], .55, cpaint)
face((CE, CS), (CE, CN), cwall, shift=.71, skirt=cpaint)
face((CE, CN), (CW, CN), cwall, [(CE - CORNER_WINDOW[1], CE - CORNER_WINDOW[0], 1.2, 2.1)], .04, cpaint)
node('sh2-corner-walls')
CORNER = [(CW, CE, CN, CS)]
level(CORNER, cfloor, Y + LIFT, True)
node('sh2-corner-floor')
level(CORNER, cceil, TOP - LIFT, False)
box((CE - CW, .1, .14), ((CW + CE) / 2, TOP - .05, CN + .5), cceil, scale=2.4, bevel=.022)
node('sh2-corner-ceiling')
casement_window('x', CORNER_WINDOW[0], CORNER_WINDOW[1], 1.2, 2.1, CN, -1, cpaint, None)
node('sh2-corner-window')

# The corner door: a frame lining the opening with casings on both faces, and the panelled leaf standing open into
# the corner on three butt hinges at the west jamb.
a, b = CORNER_DOOR
mid_z, deep = (CS + N) / 2, N - CS
for x in (a + .016, b - .016):
    box((.032, 2.05, deep + .01), (x, Y + 1.025, mid_z), paint, bevel=.004)
box((b - a - .064, .032, deep + .01), ((a + b) / 2, Y + 2.034, mid_z), paint, bevel=.004)
for z, side in ((N, 1), (CS, -1)):
    for x in (a - .022, b + .022):
        box((.056, 2.1, .016), (x, Y + 1.05, z + side * .012), paint, bevel=.005)
    box((b - a + .1, .056, .018), ((a + b) / 2, Y + 2.078, z + side * .012), paint, bevel=.005)
box((b - a - .064, .012, deep + .02), ((a + b) / 2, Y + .008, mid_z), stone, bevel=.003)
x, hinge, wide, thick = a + .052, CS - .012, .78, .036
z = hinge - wide / 2
box((thick, 1.99, wide), (x, Y + .02 + 1.99 / 2, z), door, bevel=.003)
for side in (1, -1):
    skin = x + side * thick / 2
    for low, up in ((.155, .92), (1.09, 1.84)):
        w0, w1 = -wide * .36, wide * .36
        for y in (low, up):
            box((.014, .03, w1 - w0 + .03), (skin + side * .005, Y + y, z), door, scale=.5, bevel=.005)
        for dz in (w0, w1):
            box((.014, up - low - .03, .03), (skin + side * .005, Y + (low + up) / 2, z + dz), door, scale=.5, bevel=.005)
    knob = hinge - wide + .07
    box((.008, .17, .045), (skin + side * .004, Y + .99, knob), brass, bevel=.002)
    rod((skin, Y + 1.02, knob), (skin + side * .05, Y + 1.02, knob), .009, brass)
    for half, wide_ in ((.012, .05), (.022, .036)):
        rod((skin + side * (.05 + half - .012), Y + 1.02, knob), (skin + side * (.05 + half), Y + 1.02, knob), wide_ / 2, brass, 16)
    box((.004, .022, .012), (skin + side * .009, Y + .945, knob), dark, bevel=0)
for y in (.24, 1.02, 1.8):
    # Leaf plate, jamb plate and the knuckled pin between them.
    box((.03, .11, .003), (x, Y + y, hinge + .0015), steel, bevel=0)
    for k in range(3):
        rod((a + .036, Y + y - .052 + k * .035, hinge + .006), (a + .036, Y + y - .02 + k * .035, hinge + .006), .0075, steel)
node('sh2-corner-door')
common.export('shell2f')
