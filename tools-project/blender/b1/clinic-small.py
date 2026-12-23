# The clinic's small things: needle cart, needles, cabinet jars, desk bottles, tear-off calendar, framed pictures and
# the doctor's coat. No photo evidences them, so all are inferred. Each is built about the origin of the furnishing
# item it belongs to (x right, y up, z out from the wall) and exported as its own part.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/clinic-small.py [-- part ...]
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
import common

M = 'tools-project/blender/b1/maps/small-'
TAU = math.tau


def mats():
    m = {}
    for name in ('labels', 'bottles', 'calendar', 'certificate', 'portrait', 'group', 'cotton', 'enamel', 'indigo', 'flask', 'tin'):
        rough = {'enamel': .14, 'cotton': .92, 'indigo': .95, 'portrait': .25, 'group': .25, 'certificate': .3, 'flask': .15}.get(name, .7)
        m[name] = common.material('small-' + name, roughness=rough, image=M + name + '.png')
    for name, colour, rough, metal in (
            ('steel', '#c6cac6', .16, .9), ('silver', '#f2f4f2', .25, .35), ('maroon', '#571a1c', .95, 0), ('copper', '#b4683a', .3, .8), ('amber', '#7a3a0e', .06, 0), ('mount', '#d9d0b8', .8, 0), ('brass', '#b08a3a', .35, .85), ('rust', '#6b4024', .85, 0),
            ('rubber', '#1f1d1b', .7, 0), ('white', '#d8d5ca', .4, 0), ('linen', '#d8d3c2', .93, 0), ('brown', '#4a2410', .12, 0),
            ('green', '#4a6355', .07, 0), ('rouge', '#6b452e', .07, 0), ('cream', '#c5bda4', .08, 0), ('navy', '#35475e', .07, 0), ('gleam', '#dcdfd6', .05, 0), ('dust', '#8f877a', .97, 0), ('biscuit', '#9c8262', .85, 0), ('cork', '#8a6a45', .9, 0),
            ('red', '#8c2a20', .35, 0), ('thermos', '#97301f', .22, .25), ('wood', '#4a2a18', .3, 0), ('gilt', '#9a7a35', .35, .7),
            ('black', '#171513', .5, 0), ('pink', '#b98a80', .93, 0), ('cord', '#c9b98e', .9, 0)):
        m[name] = common.material('small-' + name, colour, roughness=rough, metalness=metal)
    glass = common.material('small-glass', '#b9d0c8', roughness=.05)
    glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .28
    glass.blend_method = 'BLEND'
    m['glass'] = glass
    glint = common.material('small-glint', '#ffffff', roughness=.05)
    glint.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .07
    glint.blend_method = 'BLEND'
    m['glint'] = glint
    return m


def solid(name, verts, faces, mat, uvs=None, smooth=True):
    o = common.mesh(name, verts, faces, uvs, mat, smooth)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    return o


def outward(o):
    """An open tube can come out of the normal recalculation inside out, which the light bake paints black."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    bm.normal_update()
    centre = sum((f.calc_center_median() for f in bm.faces), Vector()) / len(bm.faces)
    if sum((f.calc_center_median() - centre).dot(f.normal) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(o.data); bm.free()


def box(at, size, mat, bevel=.002, turn=0):
    x, y, z = at
    a, b, c = size[0] / 2, size[1] / 2, size[2] / 2
    cs, sn = math.cos(turn), math.sin(turn)
    pts = [(x + i * a * cs + k * c * sn, y + j * b, z - i * a * sn + k * c * cs) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    local = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    uvs = []
    for f in faces:
        span = [max(local[i][n] for i in f) - min(local[i][n] for i in f) for n in range(3)]
        flat = span.index(0)
        u, v = [(2, 1), (0, 2), (0, 1)][flat]
        uvs.append([(local[i][u], local[i][v]) for i in f])
    o = solid('box', pts, faces, mat, uvs, False)
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments = min(bevel, min(size) * .4), 2
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return o


def card(x, y, z, w, h, mat, lift=0, curl=0):
    """A printed face toward +z, centred."""
    n = 8
    verts = [(x + (i / n - .5) * w, y + (j / n - .5) * h, z + curl * max(0, i / n - j / n - .45) ** 2) for j in range(n + 1) for i in range(n + 1)]
    faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    uvs = [[((k % (n + 1)) / n, (k // (n + 1)) / n) for k in f] for f in faces]
    common.mesh('card', verts, faces, uvs, mat)


def lathe(x, y, z, profile, mat, sides=24, u0=0.0, u1=1.0, turn=0.0):
    """profile is (radius, height) pairs from the foot. u0..u1 is the strip of the map that goes once round."""
    wide = max(r for r, h in profile)
    sides = max(sides, 64 if wide > .1 else 40 if wide > .025 else sides)
    n = len(profile)
    verts = [(x + r * math.sin(turn + k * TAU / sides), y + h, z + r * math.cos(turn + k * TAU / sides)) for r, h in profile for k in range(sides + 1)]
    faces, uvs = [], []
    low, high = profile[0][1], profile[-1][1]
    top = max(h for r, h in profile)
    for j in range(n - 1):
        for k in range(sides):
            a = j * (sides + 1) + k
            faces.append((a, a + 1, a + sides + 2, a + sides + 1))
            v = lambda i: (profile[i][1] - low) / (top - low or 1)
            uvs.append([(u0 + (u1 - u0) * k / sides, v(j)), (u0 + (u1 - u0) * (k + 1) / sides, v(j)), (u0 + (u1 - u0) * (k + 1) / sides, v(j + 1)), (u0 + (u1 - u0) * k / sides, v(j + 1))])
    common.mesh('lathe', verts, faces, uvs, mat)


def band(x, y, z, radius, low, high, mat, u0, u1, span=2.4):
    """A label wrapped part of the way round, centred on +z."""
    n = 12
    verts = [(x + radius * math.sin((k / n - .5) * span), y + h, z + radius * math.cos((k / n - .5) * span)) for h in (low, high) for k in range(n + 1)]
    faces = [(k, k + 1, k + n + 2, k + n + 1) for k in range(n)]
    uvs = [[(u0 + (u1 - u0) * k / n, 0), (u0 + (u1 - u0) * (k + 1) / n, 0), (u0 + (u1 - u0) * (k + 1) / n, 1), (u0 + (u1 - u0) * k / n, 1)] for k in range(n)]
    common.mesh('band', verts, faces, uvs, mat)


def rod(a, b, radius, mat, sides=8, end=None):
    sides = max(sides, 24 if radius > .018 else 16 if radius > .007 else sides)
    p, q = Vector(a), Vector(b)
    axis = (q - p).normalized()
    side = axis.orthogonal().normalized()
    other = axis.cross(side)
    verts = [tuple(c + (side * math.cos(k * TAU / sides) + other * math.sin(k * TAU / sides)) * r) for c, r in ((p, radius), (q, radius if end is None else end)) for k in range(sides)]
    faces = [(k, (k + 1) % sides, (k + 1) % sides + sides, k + sides) for k in range(sides)] + [tuple(range(sides))[::-1], tuple(range(sides, sides * 2))]
    solid('rod', verts, faces, mat)


def needle(base, tip, m, handle=.024):
    """An acupuncture needle, thicker than life so that it reads from a step away: bright shaft, fine wound handle and loop."""
    p, q = Vector(base), Vector(tip)
    d = (q - p).normalized()
    top = p + d * handle
    rod(tuple(top), tuple(q), .0014, m['silver'], 6, .0004)
    rod(tuple(p), tuple(top), .0016, m['copper'], 6)
    for k in range(9):
        c = p + d * (handle * (k + .5) / 9)
        rod(tuple(c - d * .001), tuple(c + d * .001), .0024, m['copper'], 6)
    side = d.orthogonal().normalized()
    ring = [p - d * .004 + side * (math.cos(k * TAU / 8) * .004) + d * (math.sin(k * TAU / 8) * .004) for k in range(8)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        rod(tuple(a), tuple(b), .0009, m['copper'], 4)


def needlecart(m):
    for x in (-.2, .2):
        for z in (-.15, .15):
            rod((x, .055, z), (x, .80, z), .011, m['steel'], 10)
            rod((x - .016, .028, z), (x + .016, .028, z), .006, m['steel'], 8)
            for dx in (-.008, .008):
                rod((x + dx, .05, z), (x + dx, .028, z), .004, m['steel'])
            rod((x - .007, .027, z), (x + .007, .027, z), .029, m['rubber'], 18)
            rod((x - .009, .027, z), (x + .009, .027, z), .009, m['steel'], 12)
            box((x, .056, z), (.028, .012, .028), m['steel'], .003)
            lathe(x, .80, z, [(.012, 0), (.012, .008), (.001, .014)], m['steel'], 10)
            lathe(x, .058, z, [(.0125, 0), (.0118, .022)], m['rust'], 10)
    for y in (.3, .77):
        box((0, y, 0), (.43, .012, .33), m['enamel'], .003)
        # A rolled lip, chipped dark along its crown.
        for z in (-.166, .166):
            box((0, y + .012, z), (.43, .024, .006), m['enamel'], .002)
            rod((-.213, y + .025, z), (.213, y + .025, z), .0038, m['rubber'] if y > .5 else m['rust'])
        for x in (-.213, .213):
            box((x, y + .012, 0), (.006, .024, .33), m['enamel'], .002)
            rod((x, y + .025, -.166), (x, y + .025, .166), .0038, m['rubber'])
        for x in (-.2, .2):
            for z in (-.15, .15):
                lathe(x, y - .02, z, [(.0125, 0), (.0165, .004), (.0165, .016), (.0125, .02)], m['steel'], 14)
                rod((x, y - .01, z), (x * 1.11, y - .01, z), .0035, m['rust'], 8)
    rod((-.235, .82, -.14), (-.235, .82, .14), .008, m['steel'])
    top = .777
    # Cotton jar with its lid, iodine bottle, spirit bottle.
    lathe(.14, top, -.085, [(.01, .004), (.045, .004), (.047, .02), (.047, .095), (.043, .1)], m['glass'])
    for h in (.006, .098):
        lathe(.14, top + h, -.085, [(.046, 0), (.0495, .003), (.046, .006)], m['silver'])
    for i in range(26):
        random.seed(i)
        c = (.14 + random.uniform(-.025, .025), top + .018 + random.random() * .05, -.085 + random.uniform(-.025, .025))
        lathe(c[0], c[1], c[2], [(.001, -.014), (.012, -.007), (.014, .002), (.009, .01), (.001, .013)], m['linen'], 7)
    lathe(.14, top + .1, -.085, [(.049, 0), (.05, .01), (.02, .016), (.012, .02), (.016, .03), (.001, .034)], m['steel'])
    for x, z, r, h, u, body in ((.165, .05, .026, .1, .25, 'brown'), (.095, .1, .03, .12, .75, 'glass')):
        lathe(x, top, z, [(.001, .002), (r, .002), (r, h * .72), (r * .4, h * .88), (r * .4, h)], m[body])
        lathe(x, top + h, z, [(r * .48, 0), (r * .48, .018), (.001, .02)], m['rubber' if body == 'brown' else 'white'])
        band(x, top, z, r + .0008, h * .16, h * .62, m['bottles'], u, u + .25)
    # Lower shelf: basin, folded towel, cupping glasses, moxa box.
    low = .307
    lathe(-.11, low, 0, [(.001, .002), (.075, .002), (.11, .06), (.118, .066), (.112, .07), (.104, .062), (.07, .012), (.001, .012)], m['enamel'])
    for k in range(3):
        box((.11, low + .016 + k * .017, -.01), (.15, .018, .19 - k * .006), m['linen'], .008, .06 * k)
    for x, z in ((-.02, .11), (.055, .12), (.13, .115)):
        lathe(x, low, z, [(.022, 0), (.026, .006), (.022, .012), (.033, .035), (.03, .055), (.001, .065)], m['glass'], 16)
    box((.14, low + .025, -.12), (.13, .045, .07), m['wood'], .005)


def needles(m):
    top = .777
    # A dark red cloth roll, hemmed, its end still rolled and tied; the needles pass under one stitched band.
    random.seed(3)
    n = 24
    verts = [(-.2 + i / n * .255, top + .006 + .0016 * math.sin(i * 1.3 + j * .9) + (.004 if i == n else 0), -.112 + j / n * .234) for j in range(n + 1) for i in range(n + 1)]
    faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    common.mesh('cloth', verts, faces, [[((k % (n + 1)) / n, (k // (n + 1)) / n) for k in f] for f in faces], m['maroon'])
    for z in (-.109, .119):
        rod((-.198, top + .0085, z), (.053, top + .0085, z), .0022, m['maroon'])
    rod((-.213, top + .017, -.112), (-.213, top + .017, .122), .0145, m['maroon'], 16)
    for z in (-.06, .07):
        rod((-.213, top + .017, z - .004), (-.213, top + .017, z + .004), .016, m['cord'], 16)
    rod((-.213, top + .032, .07), (-.245, top + .004, .13), .0016, m['cord'])
    for i in range(12):
        x = -.175 + i * .019 + random.uniform(-.002, .002)
        length = (.092, .14)[i // 6] + random.uniform(-.006, .008)
        start = .086 + random.uniform(-.007, .007)
        needle((x, top + .012, start), (x + random.uniform(-.011, .011), top + .012, start - length), m, (.022, .03)[i // 6])
    # A stitched band, raised in a loop over every needle.
    for i in range(12):
        x = -.175 + i * .019
        for a, b in (((x - .0095, top + .0085, .036), (x - .004, top + .0158, .036)), ((x - .004, top + .0158, .036), (x + .004, top + .0158, .036)), ((x + .004, top + .0158, .036), (x + .0095, top + .0085, .036))):
            rod(a, b, .0026, m['cord'], 5)
    lathe(.035, top, -.095, [(.001, .002), (.026, .002), (.031, .012), (.027, .044), (.031, .05)], m['cream'])
    lathe(.035, top + .044, -.095, [(.028, 0), (.001, .002)], m['cork'])
    for i in range(9):
        a, r = i * 2.4, .004 + (i % 4) * .005
        foot = Vector((.035 + r * math.cos(a), top + .035, -.095 + r * math.sin(a)))
        head = foot + Vector((math.cos(a) * r * 2.6, .125 + (i % 4) * .012, math.sin(a) * r * 2.6))
        needle(tuple(head), tuple(foot), m)


def cabinet_jars(m):
    top = 1.214
    for i, (x, glaze) in enumerate(zip((-.31, -.14, .03, .2), ('green', 'rouge', 'cream', 'navy'))):
        tall = (.15, .19, .13, .175)[i]
        lathe(x, top, -.02, [(.001, .002), (.044, .002), (.046, .012)], m['biscuit'], 40)
        profile = [(.046, .012), (.058, .026), (.069, .056), (.073, tall * .56), (.07, tall * .74), (.06, tall * .87), (.045, tall * .93), (.038, tall * .96), (.038, tall + .004), (.044, tall + .012)]
        lathe(x, top, -.02, profile, m[glaze], 40)
        if i % 2:
            # Red cloth over a cork, tied.
            lathe(x, top + tall, -.02, [(.054, -.012), (.047, .006), (.049, .018), (.042, .03), (.022, .036), (.001, .037)], m['red'], 24)
            lathe(x, top + tall, -.02, [(.048, .001), (.051, .005), (.048, .009)], m['cord'], 24)
        else:
            lathe(x, top + tall + .008, -.02, [(.046, 0), (.05, .008), (.046, .016), (.028, .024), (.008, .027), (.012, .04), (.001, .046)], m[glaze], 40)
        lathe(x, top + tall * .875, -.02, [(.061, 0), (.053, tall * .028), (.046, tall * .052)], m['dust'], 40)
        z = -.02
        if i % 2:
            # The tie's knot and two loose ends hang down the front.
            rod((x - .006, top + tall + .005, z + .051), (x + .006, top + tall + .005, z + .051), .006, m['cord'], 8)
            for end in ((x - .019, top + tall - .03, z + .063), (x + .012, top + tall - .045, z + .066)):
                rod((x, top + tall + .004, z + .054), end, .0022, m['cord'], 6)
                rod(end, (end[0], end[1] - .008, end[2]), .0034, m['cord'], 6, .0015)
        else:
            # A red paper strip seals the lid to the neck, a little askew.
            for a, b in (((x - .004, top + tall - .014, z + .0475), (x, top + tall + .016, z + .0505)), ((x, top + tall + .016, z + .0505), (x + .002, top + tall + .033, z + .029))):
                verts = [(a[0] - .009, a[1], a[2]), (a[0] + .009, a[1], a[2]), (b[0] + .009, b[1], b[2]), (b[0] - .009, b[1], b[2])]
                common.mesh('seal', verts, [(0, 1, 2, 3)], finish=m['red'])
        for a0, wide, lo, hi in ((-.82, .055, .34, .7), (-.68, .022, .3, .74)):
            glint = []
            for h in (tall * lo, tall * (lo + hi) / 2, tall * hi):
                r = next((r0 + (r1 - r0) * (h - h0) / (h1 - h0) for (r0, h0), (r1, h1) in zip(profile, profile[1:]) if h0 <= h <= h1), .069)
                glint += [(x + (r + .0008) * math.sin(a), top + h, -.02 + (r + .0008) * math.cos(a)) for a in (a0, a0 + wide)]
            common.mesh('gleam', glint, [(0, 1, 3, 2), (2, 3, 5, 4)], finish=m['gleam'])
        n = 12
        def surface(h, a):
            r = next((r0 + (r1 - r0) * (h - h0) / (h1 - h0) for (r0, h0), (r1, h1) in zip(profile, profile[1:]) if h0 <= h <= h1), .069)
            return (x + (r + .0012) * math.sin(a), top + h, -.02 + (r + .0012) * math.cos(a))
        turn = (-.12, .08, .02, -.06)[i]
        verts = [surface(.032 + j / 6 * tall * .5 + (k / n - .5) * turn * .06, (k / n - .5) * 1.15 + turn) for j in range(7) for k in range(n + 1)]
        faces = [(j * (n + 1) + k, j * (n + 1) + k + 1, (j + 1) * (n + 1) + k + 1, (j + 1) * (n + 1) + k) for j in range(6) for k in range(n)]
        uvs = [[(i * .25 + (v % (n + 1)) / n * .25, (v // (n + 1)) / 6) for v in f] for f in faces]
        common.mesh('label', verts, faces, uvs, m['labels'])
    # A paper of sliced root left open in front of the jars, its corners turned up.
    random.seed(31)
    px, pz = -.055, .108
    pts = [(-.07, .006, -.055), (.0, .001, -.058), (.068, .012, -.05), (-.072, .001, .0), (0, .001, 0), (.07, .002, .004), (-.064, .01, .052), (.004, .001, .056), (.072, .005, .05)]
    common.mesh('paper', [(px + a, top + .001 + b, pz + c) for a, b, c in pts], [(0, 3, 4, 1), (1, 4, 5, 2), (3, 6, 7, 4), (4, 7, 8, 5)], finish=m['mount'])
    for k in range(46):
        a, r = random.uniform(0, TAU), .046 * math.sqrt(random.random())
        cx, cz = px + r * math.cos(a) * 1.1, pz + r * math.sin(a) * .8
        high = top + .003 + .011 * max(0, 1 - r / .046) * random.random()
        rad = random.uniform(.006, .011)
        lean = random.uniform(-.004, .004)
        rod((cx, high, cz), (cx + lean, high + .0028, cz + lean), rad, m[('biscuit', 'biscuit', 'cork', 'rouge', 'linen')[k % 5]], 9)
    # A few slices have strayed on to the lacquer.
    for cx, cz in ((.045, .13), (.062, .085), (-.15, .14)):
        rod((cx, top + .001, cz), (cx, top + .0035, cz), .008, m['cork'], 9)
    # The tin: rolled seams, a recessed lid, a red and gilt face.
    box((.355, top + .085, -.03), (.11, .168, .11), m['red'], .012)
    for h in (.006, .164):
        box((.355, top + h, -.03), (.117, .009, .117), m['steel'], .004)
    box((.355, top + .176, -.03), (.096, .012, .096), m['gilt'], .004)
    box((.355, top + .186, -.03), (.022, .01, .022), m['gilt'], .004)
    box((.355, top + .085, .0257), (.084, .126, .001), m['gilt'], 0)
    box((.355, top + .085, .0264), (.072, .114, .001), m['maroon'], 0)
    n = 1
    verts = [(.338, top + .035, .0272), (.372, top + .035, .0272), (.372, top + .135, .0272), (.338, top + .135, .0272)]
    common.mesh('tinlabel', verts, [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], m['tin'])


def desk_bottles(m):
    top = .783
    # The thermos: enamelled body with its label, steel shoulder, cup lid and a handle.
    x, z = -.27, -.16
    lathe(x, top, z, [(.001, .002), (.056, .002), (.059, .02), (.059, .2), (.046, .228), (.033, .238)], m['flask'], 40)
    for h in (.002, .016, .192):
        lathe(x, top + h, z, [(.0595, 0), (.0625, .007), (.0595, .014)], m['steel'], 40)
    lathe(x, top + .238, z, [(.04, 0), (.042, .044), (.038, .052), (.001, .054)], m['steel'], 32)
    for a, b in (((x - .057, top + .19, z), (x - .092, top + .176, z)), ((x - .092, top + .176, z), (x - .092, top + .07, z)), ((x - .092, top + .07, z), (x - .057, top + .056, z))):
        rod(a, b, .008, m['steel'], 12)
    # The lidded tea mug: white enamel, blue rims, a red flower.
    x, z = .3, .12
    lathe(x, top, z, [(.001, .002), (.037, .002), (.04, .01), (.042, .095), (.039, .097), (.036, .012)], m['enamel'], 40)
    lathe(x, top + .09, z, [(.0428, 0), (.0445, .004), (.0428, .009)], m['navy'], 40)
    lathe(x, top + .098, z, [(.043, 0), (.032, .012), (.01, .018)], m['enamel'], 40)
    lathe(x, top + .114, z, [(.008, 0), (.013, .01), (.001, .016)], m['navy'], 20)
    for k in range(6):
        a = k * TAU / 6
        rod((x + .011 * math.cos(a), top + .052 + .011 * math.sin(a), z + .0405), (x + .011 * math.cos(a), top + .052 + .011 * math.sin(a), z + .0425), .0065, m['red'], 10)
    rod((x, top + .052, z + .0405), (x, top + .052, z + .0432), .0055, m['gilt'], 10)
    strap = [(x + .04 + .03 * math.sin(k * math.pi / 14), top + .05 + .028 * math.cos(k * math.pi / 14), z) for k in range(15)]
    verts = [(px, py, pz + side * .007) for px, py, pz in strap for side in (-1, 1)]
    o = common.mesh('strap', verts, [(k * 2, k * 2 + 1, k * 2 + 3, k * 2 + 2) for k in range(14)], finish=m['enamel'])
    mod = o.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness = .005
    mod.offset = 0
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)
    random.seed(21)
    for k in range(7):
        a = random.uniform(-1.6, 1.6)
        r = .0448
        rod((x + r * math.sin(a), top + .097, z + r * math.cos(a)), (x + r * math.sin(a + .09), top + .0955, z + r * math.cos(a + .09)), .0022, m['black'], 6)
    # A jar of medicinal wine with roots and berries steeping in it, stoppered with a cloth-tied cork.
    x, z = -.125, -.175
    def veil(name, colour, alpha):
        v = common.material(name, colour, roughness=.06)
        v.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = alpha
        v.surface_render_method = 'BLENDED'
        return v
    wine, glass = veil('small-wine', '#e8941c', .6), veil('small-wineglass', '#d8e0d4', .16)
    lathe(x, top, z, [(.001, .006), (.05, .006), (.053, .016), (.053, .128), (.001, .128)], wine, 36)
    lathe(x, top, z, [(.001, .002), (.052, .002), (.057, .014), (.057, .15), (.05, .172), (.032, .186), (.03, .205), (.035, .21)], glass, 40)
    lathe(x, top + .205, z, [(.034, 0), (.036, .006), (.034, .012)], m['gleam'], 32)
    random.seed(44)
    # The root: a knotted body with trailing whiskers, standing in the wine.
    spine = [(x + .004, top + .025, z), (x - .006, top + .055, z + .006), (x + .008, top + .085, z), (x, top + .112, z - .004)]
    for k, (a, b) in enumerate(zip(spine, spine[1:])):
        rod(a, b, .014 - k * .002, m['biscuit'], 10, .012 - k * .002)
    for k in range(16):
        a = spine[k % 3]
        mid = (a[0] + random.uniform(-.03, .03), a[1] + random.uniform(-.022, .01), a[2] + random.uniform(-.03, .03))
        rod(a, mid, .0034, m['biscuit'], 6, .002)
        rod(mid, (mid[0] + random.uniform(-.012, .012), max(top + .01, mid[1] - random.uniform(.008, .03)), mid[2] + random.uniform(-.012, .012)), .002, m['cork'], 5, .0006)
    for k in range(26):
        a, r = random.uniform(0, TAU), random.uniform(.018, .044)
        lathe(x + r * math.cos(a), top + .009 + random.uniform(0, .02), z + r * math.sin(a), [(.001, 0), (.0062, .004), (.001, .009)], m['red' if k % 3 else 'rouge'], 8)
    lathe(x, top + .206, z, [(.001, 0), (.03, 0), (.033, .026), (.001, .028)], m['cork'], 24)
    lathe(x, top + .214, z, [(.038, -.012), (.035, .014), (.022, .024), (.001, .025)], m['red'], 24)
    lathe(x, top + .207, z, [(.0365, 0), (.0395, .004), (.0365, .008)], m['cord'], 24)
    band(x, top, z, .0578, .052, .118, m['bottles'], .27, .48, span=1.5)
    # Three physic bottles of amber and clear glass, their liquid showing.
    for x, z, r, h, u, body, cap in ((-.41, .02, .028, .13, .25, 'amber', 'white'), (-.39, .12, .022, .085, .5, 'glass', 'red'), (.4, -.14, .03, .15, 0, 'amber', 'rubber')):
        lathe(x, top, z, [(.001, .002), (r * .9, .002), (r, .01), (r, h * .7), (r * .8, h * .78), (r * .42, h * .84), (r * .42, h)], m[body], 32)
        if body == 'glass':
            lathe(x, top, z, [(.001, .005), (r * .86, .005), (r * .86, h * .55), (.001, h * .55)], m['red'], 24)
        lathe(x, top + h * .9, z, [(r * .42, 0), (r * .5, .003), (r * .42, .006)], m[body], 24)
        lathe(x, top + h, z, [(r * .52, 0), (r * .52, .018), (.001, .02)], m[cap], 24)
        band(x, top, z, r + .0008, h * .14, h * .6, m['bottles'], u + .02, u + .23)


def calendar(m):
    # A card backer on a nail, the thick pad of days, its torn stubs and the top sheet curling up.
    x = .02
    box((x, 1.66, .008), (.215, .36, .008), m['red'], .002)
    box((x, 1.64, .022), (.176, .292, .022), m['white'], .002)
    random.seed(8)
    for k in range(14):
        box((x + random.uniform(-.002, .002), 1.64 - .147 - (13 - k) * .0014, .012 + k * .0018), (.174 + random.uniform(-.003, .003), .01, .0012), m['linen' if k % 3 else 'biscuit'], 0)
    # Stubs of the days already torn off, ragged under the clamp.
    for i in range(16):
        h = random.uniform(.006, .028)
        box((x - .08 + i * .0107, 1.786 - h / 2, .0352), (.0108, h, .0008), m['linen'], 0)
    card(x, 1.64, .037, .172, .292, m['calendar'], curl=.3)
    box((x, 1.79, .039), (.182, .016, .012), m['steel'], .003)
    for dx in (-.05, .05):
        rod((x + dx * 1.5, 1.79, .044), (x + dx * 1.5, 1.79, .049), .005, m['brass'], 10)
    # A pencil hangs on its string from the clamp, for marking the days.
    hang = [(x - .092, 1.792, .046), (x - .118, 1.74, .045), (x - .124, 1.66, .03), (x - .122, 1.585, .026), (x - .121, 1.55, .022)]
    for a, b in zip(hang, hang[1:]):
        rod(a, b, .0018, m['cord'], 6)
    foot = hang[-1]
    rod(foot, (x - .119, 1.456, .022), .0062, m['thermos'], 8)
    rod((x - .119, 1.456, .022), (x - .1186, 1.436, .022), .0062, m['biscuit'], 8, .0016)
    rod((x - .1186, 1.436, .022), (x - .1185, 1.429, .022), .0016, m['black'], 8, .0002)
    rod((foot[0], foot[1] - .004, foot[2]), (foot[0], foot[1] + .008, foot[2]), .0068, m['steel'], 8)
    # Yesterday's leaf, torn off and tucked behind the card.
    for a, b, c, d in [((x + .088, 1.55, .006), (x + .158, 1.535, .012), (x + .172, 1.64, .02), (x + .098, 1.655, .006))]:
        common.mesh('leaf', [a, b, c, d], [(0, 1, 2, 3)], finish=m['mount'])
        for k in range(3):
            t = .25 + k * .22
            lerp = lambda p, q, f: tuple(p[n] + (q[n] - p[n]) * f for n in range(3))
            left, right = lerp(a, d, t), lerp(b, c, t)
            rod(tuple(v + (.0012 if n == 2 else 0) for n, v in enumerate(lerp(left, right, .2))), tuple(v + (.0012 if n == 2 else 0) for n, v in enumerate(lerp(left, right, .8 - k * .15))), .0022 if k == 1 else .0012, m['red' if k == 1 else 'black'], 5)
    rod((x - .05, 1.82, .006), (x, 1.87, .008), .0016, m['cord'])
    rod((x + .05, 1.82, .006), (x, 1.87, .008), .0016, m['cord'])
    rod((x, 1.87, .0), (x, 1.87, .02), .004, m['rust'])


def framed(m, x, y, w, h, picture, wood, tilt):
    before = set(bpy.context.scene.collection.objects)
    random.seed(int(w * 1000))
    b = .018
    # A mitred moulding: each side a sloped strip from the outer edge down to the gilt inner one.
    for (ox, oy), (ix, iy) in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))):
        outer = [(x + ox * w / 2, y + oy * h / 2), (x + ix * w / 2, y + iy * h / 2)]
        inner = [(x + ix * (w / 2 - b), y + iy * (h / 2 - b)), (x + ox * (w / 2 - b), y + oy * (h / 2 - b))]
        crest = [(x + ox * (w / 2 - b * .4), y + oy * (h / 2 - b * .4)), (x + ix * (w / 2 - b * .4), y + iy * (h / 2 - b * .4))]
        for loop, mat in (([(*outer[0], .004), (*outer[1], .004), (*crest[1], .026), (*crest[0], .026)], m[wood]),
                          ([(*crest[0], .026), (*crest[1], .026), (*inner[0], .016), (*inner[1], .016)], m[wood]),
                          ([(inner[1][0], inner[1][1], .016), (inner[0][0], inner[0][1], .016), (inner[0][0], inner[0][1], .012), (inner[1][0], inner[1][1], .012)], m['gilt'])):
            common.mesh('mould', loop, [(0, 1, 2, 3)], finish=mat, smooth=False)
    # The print sits back behind a cream mount.
    card(x, y, .0118, w - b * 2, h - b * 2, m['mount'])
    margin = .014
    card(x, y, .0123, w - b * 2 - margin, h - b * 2 - margin, m[picture])
    # A faint reflection across the glass.
    common.mesh('glint', [(x - w * .3, y - h / 2 + b, .0145), (x - w * .14, y - h / 2 + b, .0145), (x + w * .24, y + h / 2 - b, .0145), (x + w * .08, y + h / 2 - b, .0145)], [(0, 1, 2, 3)], finish=m['glint'], smooth=False)
    for dx in (-w * .3, w * .3):
        rod((x + dx, y + h / 2 - .006, .006), (x, y + h / 2 + .04, .006), .0012, m['cord'])
    rod((x, y + h / 2 + .04, 0), (x, y + h / 2 + .04, .014), .0035, m['rust'])
    from mathutils import Matrix
    pivot = common.at((x, y + h / 2 + .04, 0))
    turn = Matrix.Translation(pivot) @ Matrix.Rotation(tilt, 4, 'Y') @ Matrix.Translation(-pivot)
    for o in set(bpy.context.scene.collection.objects) - before:
        o.data.transform(turn)


def portraits(m):
    framed(m, .3, 1.86, .2, .25, 'portrait', 'black', .026)
    framed(m, .34, 1.55, .25, .175, 'group', 'wood', -.018)
    framed(m, -.27, 1.6, .23, .185, 'certificate', 'wood', .012)


def coat(m):
    """A white cotton coat hung by its collar on a peg, built the way the bed curtain is: a fine grid with deep folds."""
    random.seed(9)
    cx, peak, hem = -.18, 1.842, .83
    for x in (-.18, .2):
        rod((x, 1.83, 0), (x, 1.845, .085), .011, m['wood'])
        lathe(x, 1.845, .085, [(.001, -.016), (.017, -.008), (.017, .008), (.001, .016)], m['wood'], 10)

    def ease(a, b, v):
        t = min(1, max(0, (v - a) / (b - a)))
        return t * t * (3 - 2 * t)

    def half(v):  # half width: gathered at the collar, out to the shoulders, in under the arms, flared at the hem
        return .045 + .165 * ease(0, .15, v) - .028 * ease(.17, .42, v) + .05 * ease(.45, 1, v)

    def surface(s, v, lift=0.0):
        """s -1..1 across the front, v 0 at the collar to 1 at the hem."""
        side = max(0, 1 - abs(s) ** 2.4) ** .5
        top = peak - .14 * abs(s) ** 1.25
        y = top - v * (top - hem + .016 * math.sin(s * 5.3 + 1) + .008 * math.sin(s * 13))
        x = cx + s * half(v) + .012 * math.sin(v * 7 + s * 2) * v
        # Long folds that deepen as they fall, and short creases that run into the peg.
        fold = math.sin(s * 9.2 + 1.5 * math.sin(s * 3 + v * 2) + 1.1) * (.006 + .024 * ease(.1, .9, v))
        fold += .007 * math.sin(s * 23 + v * 5) * ease(.3, 1, v)
        fold += .011 * math.sin(math.atan2(s * half(v), peak - y + .06) * 13) * (1 - ease(.05, .42, v)) * ease(0, .06, v)
        fold += .0035 * math.sin(v * 31 + s * 4) * math.exp(-((v - .48) / .12) ** 2)
        z = .022 + side * (.05 + .022 * (1 - ease(0, .3, v))) + fold * (.35 + .65 * side)
        return (x, y, max(.012, z) + lift)

    def panel(name, a, b, nu, nv, lift, mat, v0=0.0, v1=1.0, inner=None, thick=.004):
        verts, uvs, faces = [], [], []
        for j in range(nv + 1):
            v = v0 + (v1 - v0) * j / nv
            lo, hi = a, b
            if inner:
                lo, hi = inner(v, a, b)
            for i in range(nu + 1):
                s = lo + (hi - lo) * i / nu
                verts.append(surface(s, v, lift(s, v) if callable(lift) else lift))
        for j in range(nv):
            for i in range(nu):
                k = j * (nu + 1) + i
                faces.append((k, k + nu + 1, k + nu + 2, k + 1))
        for f in faces:
            uvs.append([((verts[k][0] - cx) * 1.6 + .5, (verts[k][1] - hem) / (peak - hem)) for k in f])
        o = common.mesh(name, verts, faces, uvs, mat)
        if thick:
            mod = o.modifiers.new('thick', 'SOLIDIFY')
            mod.thickness = thick
            mod.offset = 0
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)
        return o

    # The neck opening: the two fronts part in a V down to the first button, over the lining.
    def gap(v):
        return .42 * max(0, 1 - v / .36) if v < .36 else 0

    made = [panel('lining', -.62, .62, 12, 18, -.016, m['linen'], 0, .5, thick=0)]
    made.append(panel('left', -1, .06, 20, 46, 0, m['cotton'], inner=lambda v, a, b: (a, .06 * ease(.3, .4, v) - gap(v))))
    made.append(panel('right', -.04, 1, 20, 46, lambda s, v: .007 * (1 - ease(.02, .3, s)), m['cotton'],
                      inner=lambda v, a, b: (-.04 * ease(.3, .4, v) + gap(v), b)))
    # Turned-back lapels and the collar standing round the peg.
    for side in (-1, 1):
        def lapel(v, a, b, side=side):
            edge = side * gap(v) + (.0 if side < 0 else .0)
            wide = .18 * math.sin(math.pi * min(1, v / .34) ** .8) + (.1 if .07 < v < .13 else 0) * 0
            if .085 < v < .12:
                wide *= .55  # the notch
            return (edge - wide, edge) if side < 0 else (edge, edge + wide)
        made.append(panel('lapel', -1, 1, 5, 24, lambda s, v, side=side: .009 + .011 * math.sin(math.pi * min(1, v / .36)),
                          m['cotton'], .005, .352, inner=lapel, thick=.003))
    # Set-in sleeves hanging from the shoulders, creased at the elbow, with a turned cuff.
    for side in (-1, 1):
        n, rows = 28, 44

        def arm(j, k, grow=0.0, side=side):
            t = j / rows
            a = k * TAU / n
            y = 1.665 - .6 * t - .012 * math.cos(a) * side * max(0, 1 - t / .2)
            r = (.047 - .012 * t) * (.1 + .9 * ease(0, .3, t)) + grow
            crease = 1 + .09 * math.sin(t * 46 + math.sin(a * 2) * 2.5) * math.exp(-((t - .47) / .13) ** 2)
            crease += .04 * math.sin(a * 4 + t * 7 + side) * ease(.05, .3, t)
            x = cx + side * (.108 + .089 * ease(0, .45, t) - .012 * ease(.6, 1, t)) + math.cos(a) * r * crease
            z = .038 + .012 * ease(0, .2, t) + .018 * ease(.4, 1, t) + math.sin(a) * r * .55 * crease
            return (x, y, z)
        for name, first, last, grow in (('sleeve', 0, rows, 0.0), ('cuff', rows - 4, rows, .0035)):
            verts = [arm(j, k, grow) for j in range(first, last + 1) for k in range(n)]
            faces = [(j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n) for j in range(last - first) for k in range(n)]
            uvs = [[(v % n / n * .5, 1 - (v // n) / rows) for v in f] for f in faces]
            o = solid(name, verts, faces, m['cotton'], uvs)
            outward(o)
            made.append(o)
        pass

    # Stitched hem and front edge, patch pockets that follow the folds, buttons and the doctor's pen.
    def seam(points, radius, mat):
        for a, b in zip(points, points[1:]):
            rod(a, b, radius, mat, 4)
    seam([surface(s / 20 * 2 - 1, .975, .004) for s in range(21)], .0022, m['linen'])
    seam([surface(.03, .36 + .63 * i / 24, .01) for i in range(25)], .0026, m['linen'])
    for s0, s1, v0, v1 in ((-.78, -.24, .64, .8), (.24, .78, .64, .8), (.28, .68, .24, .34)):
        made.append(panel('pocket', s0, s1, 7, 6, .011, m['cotton'], v0, v1, thick=.003))
        seam([surface(s0 + (s1 - s0) * i / 8, v0, .015) for i in range(9)], .0028, m['linen'])
    for v in (.39, .5, .61, .72):
        x, y, z = surface(-.01, v, .012)
        rod((x, y, z - .004), (x, y, z + .002), .0095, m['brown'], 20)
    x, y, z = surface(.42, .235, .02)
    rod((x, y - .03, z), (x - .003, y + .03, z), .005, m['navy'])

    # A folded newspaper stands up out of the right-hand pocket.
    def leaf(s0, s1, low, high, lift, lean):
        a, b = surface(s0, low, lift), surface(s1, low, lift)
        verts = [a, b, (b[0] + lean, b[1] + high, b[2] + .006), (a[0] + lean, a[1] + high * .93, a[2] + .006)]
        common.mesh('paper', verts, [(0, 1, 2, 3)], finish=m['mount'])
        for k in range(5):
            f = .2 + k * .16
            l = tuple(verts[0][n] + (verts[3][n] - verts[0][n]) * f + (.0012 if n == 2 else 0) for n in range(3))
            r = tuple(verts[1][n] + (verts[2][n] - verts[1][n]) * f + (.0012 if n == 2 else 0) for n in range(3))
            end = tuple(l[n] + (r[n] - l[n]) * (.88 if k % 2 else .7) for n in range(3))
            rod(tuple(l[n] + (r[n] - l[n]) * .1 for n in range(3)), end, .0028 if k == 4 else .0011, m['black'], 4)
    leaf(.33, .62, .66, .085, .008, .012)
    leaf(.45, .72, .66, .06, .007, .024)
    # Both pegs are screwed to a varnished rail on the wall, and the coat's hanging loop goes over its peg.
    box((.015, 1.832, .009), (.52, .062, .018), m['wood'], .005)
    for x in (-.225, -.08, .12, .255):
        rod((x, 1.832, .018), (x, 1.832, .021), .0055, m['brass'], 12)
    loop = [(-.2, peak - .01, .075), (-.192, 1.875, .078), (-.18, 1.884, .08), (-.168, 1.875, .078), (-.16, peak - .01, .075)]
    seam(loop, .0035, m['linen'])
    # The pink towel on the second peg, folded over once.
    def towel(u, v, lift):
        fold = .013 * math.sin(u * 10 + 1.2 * math.sin(v * 4)) * (.25 + v) + .004 * math.sin(u * 23 + v * 9)
        wide = .022 + .08 * ease(0, .22, v)
        return (.2 + (u - .5) * 2 * wide, 1.838 - v * (.5 - lift) - .012 * abs(u - .5) * (1 - v) * 4, .07 + lift * .5 + .035 * math.sin(u * math.pi) + fold)
    for lift in (0, .03):
        verts = [towel(i / 18, j / 26, lift) for j in range(27) for i in range(19)]
        faces = [(j * 19 + i, (j + 1) * 19 + i, (j + 1) * 19 + i + 1, j * 19 + i + 1) for j in range(26) for i in range(18)]
        o = common.mesh('towel', verts, faces, None, m['pink'])
        mod = o.modifiers.new('thick', 'SOLIDIFY')
        mod.thickness = .006
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    seam([towel(i / 12, .86, .036) for i in range(13)], .004, m['red'])


PARTS = {'needlecart': needlecart, 'needles': needles, 'cabinet-jars': cabinet_jars, 'desk-bottles': desk_bottles,
         'calendar': calendar, 'portraits': portraits, 'coat': coat}
def build(parts, finishes, soft={}):
    """soft: part name -> edge radius to round by; see common.soften."""
    for name in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else parts):
        common.reset()
        parts[name](finishes())
        bpy.ops.object.select_all(action='SELECT')
        bpy.context.view_layer.objects.active = bpy.context.scene.collection.objects[0]
        bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = o.data.name = name
        common.export(name, soft.get(name, 0), textured=True)


if __name__ == '__main__':
    build(PARTS, mats, {'needlecart': .003})
