# The 3/F sewing workshop's furniture and fittings, standing in for the drawn props of the same names. Each node is in
# its own prop coordinates (y up, front +z, floor or wall heights built in).
#   python tools-project/blender/b1/sewing-maps.py
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/sewing-furniture.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
from sewing_casework import drawers, cupboard
from sewing_spoolrack import spoolrack
import bpy, bmesh
from mathutils import Vector, noise

from sewing_kit import TAU, mats, plain, cloth, wood, pale, dark, iron, rust, brass, steel, enamel, card, mesh, block, tube, smooth, ring, sheet, folds, shears


# ---------------------------------------------------------------- machine and stool
def machine():
    """A treadle machine on its cast iron stand; the worker sits on the +z side."""
    r = random.Random(5)
    top = .74
    block((0, top, 0), (.84, .038, .43), wood(), .008)
    block((0, top - .019, 0), (.8, .012, .39), dark(), .003)
    for x in (-.27, .27):  # a drawer under each end
        block((x, .672, .0), (.23, .082, .34), wood(), .006)
        block((x, .672, .176), (.2, .062, .008), pale(), .004)
        for k in (0, 1):
            tube([(x, .672, .178), (x, .672, .2)], .009 - k * .003, brass(), 10)
    for x in (-.34, .34):  # the pierced iron ends: feet, crossing scrolls, a medallion
        for s in (-1, 1):
            tube([(x, .0, s * .21), (x, .035, s * .15), (x, .2, s * .085), (x, .42, s * .11), (x, .62, s * .165), (x, .72, s * .185)], .014, iron())
            tube([(x, .09, s * .12), (x, .26, s * .02), (x, .42, -s * .03), (x, .56, -s * .09), (x, .72, -s * .17)], .007, iron(), 6)
            block((x, .012, s * .205), (.05, .024, .06), iron(), .008)
        ring((x, .42, 0), .055, .008, iron(), 'zy', 20)
        ring((x, .62, 0), .09, .006, iron(), 'zy', 24)
        tube([(x, .715, -.19), (x, .715, .19)], .012, iron())
    tube([(-.34, .16, 0), (.34, .16, 0)], .012, iron())
    # The treadle: a slatted plate rocking on its bar, and the pitman rod up to the wheel.
    for k in range(7):
        x = -.19 + k * .058
        tube([(x, .09, .14), (x, .13, -.1)], .007, iron(), 6)
    for z, y in ((.14, .09), (.02, .11), (-.1, .13)):
        tube([(-.2, y, z), (.17, y, z)], .009, iron(), 6)
    tube([(.16, .1, .09), (.27, .25, .03)], .006, steel(), 6)
    ring((.29, .32, 0), .13, .012, iron(), 'zy')
    for i in range(6):
        a = i * TAU / 6
        tube([(.29, .32, 0), (.29, .32 + math.sin(a) * .128, math.cos(a) * .128)], .006, iron(), 5)
    tube([(.27, .32, 0), (.34, .32, 0)], .022, rust())
    belt = plain('leather-cord', '#6a4526', .8)
    for s in (-1, 1):
        tube([(.29, .34, s * .13), (.268, .93, s * .068)], .0055, belt, 6)
    # The head: bed, pillar, the swelling arm, needle end, hand wheel, gilt scrolls.
    black = plain('black-japan-tin', '#0d0c0c', .1, .35)
    block((-.02, .775, 0), (.47, .028, .175), black, .012)
    tube(smooth([(.15, .78, 0), (.155, .86, 0), (.15, .915, 0), (.11, .945, 0), (.0, .955, 0), (-.12, .95, 0), (-.19, .93, 0)]),
         lambda t: .052 - .02 * math.sin(math.pi * min(1, t * 1.3)) - .006 * t, black, 24)
    block((-.19, .895, 0), (.062, .125, .072), black, .022)
    block((-.19, .9, .037), (.042, .075, .004), steel(), .008)
    tube([(-.19, .835, .012), (-.19, .79, .012)], .0032, steel(), 6)
    tube([(-.176, .835, 0), (-.176, .8, 0), (-.19, .795, 0)], .004, steel(), 6)
    block((-.19, .791, .006), (.06, .004, .09), steel(), .001)
    tube([(.2, .93, 0), (.25, .93, 0)], .05, black, 20)
    ring((.245, .93, 0), .05, .006, steel(), 'zy', 24)
    for flip in (-1, 1):  # gilt scrollwork along the arm and the bed, and the maker's oval
        tube(smooth([(-.13 + k * .03, .948 + flip * .014 * (1 if k % 2 else -.3), .046) for k in range(9)]), .0016, brass(), 5)
        tube(smooth([(-.2 + k * .045, .7895, .068 + flip * .012 * (1 if k % 2 else -.4)) for k in range(10)]), .0012, brass(), 5)
    for r2 in (1, .72):
        tube([(-.01 + math.cos(TAU * k / 24) * .034 * r2, .95 + math.sin(TAU * k / 24) * .017 * r2, .0475) for k in range(25)], .0017, brass(), 5, False)
    for x in (-.11, .09):
        ring((x, .95, .047), .011, .0022, brass(), 'xy', 14)
    block((-.19, .7905, .0), (.085, .004, .1), steel(), .001)  # the stitch plate and presser foot
    tube([(-.165, .86, .02), (-.165, .806, .012)], .0045, steel(), 8)
    for side in (-.01, .01):
        block((-.165 + side, .7975, .018), (.008, .004, .045), steel(), .001)
    for x, y in ((-.215, .935), (-.215, .875), (-.14, 1.0)):
        ring((x, y, .045), .007, .0016, steel(), 'xy', 12)
    ring((.262, .93, 0), .066, .011, black, 'zy', 30)
    ring((.272, .93, 0), .066, .005, steel(), 'zy', 30)
    for i in range(5):
        a = i * TAU / 5
        tube([(.262, .93, 0), (.262, .93 + math.sin(a) * .064, math.cos(a) * .064)], .006, black, 6)
    tube([(.25, .93, 0), (.285, .93, 0)], .016, steel(), 12)
    nickel = plain('steel-nickel', '#c3c1b6', .22, .9)
    gilt = brass()
    # The face plate on the needle end, screwed on, with the take-up lever working in its slot.
    block((-.222, .9, .002), (.008, .118, .06), nickel, .003)
    for y in (.855, .945):
        tube([(-.228, y, .002), (-.222, y, .002)], .0055, iron(), 10)
    block((-.19, .925, .0405), (.008, .05, .002), iron(), 0)
    tube([(-.19, .93, .04), (-.19, .928, .06), (-.186, .945, .068)], .0035, nickel, 6)
    ring((-.186, .949, .068), .0045, .0018, nickel, 'xy', 10)
    # Thread tension: a spring between two dished discs on a stud.
    for z, rad in ((.052, .02), (.059, .019)):
        tube([(-.145, .918, z), (-.145, .918, z + .004)], rad, nickel, 18)
    tube([(-.145 + .0085 * math.cos(a * 1.4), .918 + .0085 * math.sin(a * 1.4), .063 + a * .00045) for a in range(30)], .0014, nickel, 4)
    tube([(-.145, .918, .064), (-.145, .918, .08)], .0045, nickel, 8)
    # Presser-foot screw and spring on top of the head.
    tube([(-.19, .955, 0), (-.19, .99, 0)], .0055, nickel, 8)
    for k in range(4):
        ring((-.19, .96 + k * .006, 0), .008, .002, nickel, 'xz', 12)
    tube([(-.19, .99, 0), (-.19, 1.002, 0)], .013, nickel, 16)
    # Stitch regulator on the pillar, in its numbered plate, and the bobbin winder by the wheel.
    block((.152, .852, .052), (.038, .07, .004), nickel, .003)
    for k in range(6):
        block((.142, .828 + k * .01, .0548), (.008 if k % 2 else .012, .0016, .0006), iron(), 0)
    tube([(.158, .86, .055), (.162, .866, .082)], .004, nickel, 8)
    tube([(.162, .866, .08), (.163, .868, .092)], .0075, black, 12)
    tube([(.21, .835, .075), (.23, .835, .075)], .014, nickel, 14)
    tube([(.19, .835, .075), (.212, .835, .075)], .004, nickel, 8)
    block((.19, .81, .07), (.012, .05, .012), black, .003)
    # Two slide plates and their screws in the bed.
    for x, w in ((-.195, .06), (-.115, .06)):
        block((x, .7895, .02), (w, .0025, .072), nickel, .0008)
        tube([(x, .79, .045), (x, .7925, .045)], .004, iron(), 8)
    for x in (-.23, .0, .2):
        tube([(x, .789, -.065), (x, .7925, -.065)], .0045, iron(), 8)
    # Transfers: fine gold lines round the arm, sprays of leaves and dots on the pillar and bed.
    for off in (.028, -.026):
        tube(smooth([(x, y + off, .048) for x, y in ((-.15, .944), (-.08, .951), (0, .953), (.07, .948), (.11, .938))]), .0009, gilt, 4)
    for cx, cy, cz, spread in ((.155, .905, .05, 1), (-.05, .7905, .066, 0), (.11, .7905, .066, 0), (-.19, .867, .042, 1)):
        for k in range(14):
            a = k * 2.4
            d = .006 + .017 * math.sqrt(k / 14)
            p = Vector((cx + math.cos(a) * d * 1.3, cy + math.sin(a) * d * spread, cz + math.sin(a) * d * (1 - spread) * .7))
            q = p + Vector((math.cos(a + .9) * .008, math.sin(a + .9) * .008 * spread, math.sin(a + .9) * .006 * (1 - spread)))
            tube([p, p.lerp(q, .5), q], lambda t: .0006 + .0016 * math.sin(math.pi * t), gilt if k % 4 else plain('paint-decalred', '#8d2f28', .3), 4)
    tube([(.02, .98, 0), (.02, 1.045, 0)], .003, steel(), 6)
    thread = plain('cotton-red', '#8d2f28', .75)
    tube([(.02, .985, 0), (.02, .99, 0), (.02, 1.03, 0), (.02, 1.035, 0)], lambda t: .024 if t in (0, 1) else .019, thread, 16)
    tube([(.02, 1.02, .018), (-.1, .99, .04), (-.19, .96, .04), (-.195, .87, .042), (-.19, .8, .014)], .0008, thread, 4)
    # Work in hand fed under the needle and falling off the front, offcuts and pins beside it.
    def work(u, v):
        x = -.34 + u * .3 + .012 * math.sin(v * 13)
        run = v * .62
        if run < .28:
            return (x, .7955 + .006 * abs(math.sin(u * 14 + v * 9)) * min(1, abs(u - .5) * 3), -.07 + run)
        fall = run - .28
        return (x + .02 * fall * math.sin(u * 9), .794 - fall * .98 + .004 * math.sin(u * 17), .21 + .03 * math.sin(u * 11) * fall * 3 + .014)
    sheet(work, 16, 30, cloth('floral'))
    folds(.3, top + .02, .06, .17, .2, 3, r)
    shears(.27, top + .022, -.13, .5)
    tube([(.36, top + .02, .16), (.36, top + .06, .16)], .022, plain('cotton-blue', '#3c5878', .8), 14)


def stool():
    r = random.Random(9)
    for x in (-.11, .11):
        for s in (-1, 1):
            tube([(x, .008, -s * .12), (x, .2, -s * .006), (x, .405, s * .11)], lambda t: .017 - .004 * math.sin(math.pi * t), wood(), 10)
            block((x, .006, -s * .12), (.03, .012, .03), iron(), .004)
        tube([(x - .012, .207, 0), (x + .012, .207, 0)], .012, brass(), 10)
    tube([(-.11, .1, -.066), (.11, .1, -.066)], .008, rust())
    tube([(-.11, .1, .066), (.11, .1, .066)], .008, rust())
    block((0, .418, 0), (.31, .03, .27), wood(), .012, .04)
    # A flat cushion tied on, its corners pinched.
    def cushion(u, v):
        x, z = (u - .5) * .27, (v - .5) * .23
        puff = max(0, (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)) ** .45
        return (x * (.96 + .04 * puff), .436 + .05 * puff - .016 * max(0, 1 - 9 * ((u - .48) ** 2 + (v - .55) ** 2)) + .004 * math.sin(u * 17) * math.sin(v * 13), z)
    sheet(cushion, 18, 16, cloth('check'))
    tube([(cushion(k / 16, 0) if k <= 16 else cushion(1, (k - 16) / 16) if k <= 32 else cushion(1 - (k - 32) / 16, 1) if k <= 48 else cushion(0, 1 - (k - 48) / 16)) for k in range(65)], .0065, cloth('rose'), 6)
    def ribbon(points, wide, finish, turn=0.0):
        """A flat strip of cloth along a soft curve, twisting as it falls."""
        path = smooth(points, 7)
        n = len(path) - 1

        def fn(u, v):
            i = min(n, round(u * n))
            d = (Vector(path[min(n, i + 1)]) - Vector(path[max(0, i - 1)])).normalized()
            side = d.cross(Vector((0, 0, 1) if abs(d.z) < .8 else (1, 0, 0))).normalized()
            a = turn + u * 2.4 + .5 * math.sin(u * 9 + turn)
            across = side * math.cos(a) + d.cross(side) * math.sin(a)
            return tuple(Vector(path[i]) + across * (v - .5) * wide * (1 - .25 * u))
        sheet(fn, n, 2, finish)
    check = cloth('check')
    # Tied down at the back corners; one pair done in a bow, the other come undone and trailing.
    for k, x in enumerate((-.13, .13)):
        out = math.copysign(1, x)
        corner = Vector((x, .44, -.11))
        knot = Vector((x + out * .027, .412, -.122))
        ribbon([corner, (x + out * .022, .441, -.118), knot], .02, check)
        tube([knot + Vector((0, .008, 0)), knot, knot - Vector((0, .008, 0))], lambda t: .006 + .005 * math.sin(math.pi * t), check, 10)
        if k == 0:
            for way in (-1, 1):
                ribbon([knot, knot + Vector((out * .008, .013, way * .022)), knot + Vector((out * .012, -.004, way * .042)), knot + Vector((out * .009, -.018, way * .025)), knot], .017, check, 1.2 * way)
                ribbon([knot, knot + Vector((out * .016, -.025, way * .012)), knot + Vector((out * .006, -.07, way * .03)), knot + Vector((out * .012, -.11 - .02 * way, way * .022))], .019, check, way)
        else:
            ribbon([knot, knot + Vector((out * .03, -.04, .006)), knot + Vector((out * .012, -.12, -.008)), knot + Vector((out * .03, -.2, .012)), knot + Vector((out * .016, -.25, -.01))], .021, check, .4)
            ribbon([knot, knot + Vector((-out * .006, -.035, -.02)), knot + Vector((out * .01, -.085, -.028))], .02, check, 2)


# ---------------------------------------------------------------- tables and chests
def cuttingtable():
    r = random.Random(13)
    for x in (-.6, .6):
        for z in (-.3, .3):
            block((x, .38, z), (.055, .76, .055), dark(), .008)
    for z in (-.3, .3):
        block((0, .7, z), (1.2, .07, .025), dark(), .004)
        block((0, .2, z), (1.2, .035, .025), dark(), .004)
    for x in (-.6, .6):
        block((x, .7, 0), (.025, .07, .6), dark(), .004)
    for k in range(5):
        block((0, .778, -.296 + k * .148), (1.34, .042, .146), wood(), .004)
    # The length being cut: lies on the boards, creased, and hangs over the front.
    def laid(u, v):
        x = -.57 + u * .9
        hang = .2 + .17 * u ** 1.6 + .025 * math.sin(u * 7.3) + .012 * math.sin(u * 19)  # cut askew: one end hangs low
        run = v * (.72 + hang)
        ripple = .0045 * abs(math.sin(u * 13 + v * 5)) + .003 * abs(math.sin(u * 29 - v * 17))
        ripple += .016 * max(0, 1 - abs((u - .12) * 2.6 - (v - .2)) * 9) * math.sin(math.pi * min(1, v * 2.5))  # a ridge left unsmoothed
        if run < .72:
            return (x, .8 + ripple, -.33 + run)
        fall = run - .72
        grow = min(1, fall * 7)
        fold = (.026 * math.sin(u * 14 + 1.3 + u * u * 9) + .011 * math.sin(u * 37)) * grow
        x += .01 * math.sin(fall * 30) - .05 * (u - .5) * grow * fall * 4
        return (x, .8 - fall + ripple * .3, .392 + max(-.008, fold) + .006)
    sheet(laid, 60, 44, cloth('denim'))
    tube([laid(k / 60, 1) for k in range(61)], .0026, plain('cotton-selvedge', '#c4c8cc', .9), 4, False)
    ink, chalk, red = plain('paper-ink', '#2c2a26', .9), plain('paper-chalk', '#e9ecf0', .95), plain('cotton-red', '#8d2f28', .75)
    y = .8102
    for n, (x, z, w, d, turn) in enumerate(((-.3, -.03, .3, .42, .2), (.02, .1, .2, .24, -.35))):  # paper patterns, pinned
        c, s = math.cos(turn), math.sin(turn)
        at = lambda a, b, lift=0.0: (x + a * w * c - b * d * s, .8095 + n * .0004 + lift, z + a * w * s + b * d * c)
        outline = [(-.5, -.5), (.1, -.5), (.18, -.24), (.5, -.14), (.42, .5), (-.44, .5)]
        pts = [at(a, b) for a, b in outline]
        mesh('pattern', pts, [list(range(len(pts)))[::-1]], card())
        for k in range(len(outline)):  # the sewing line, dashed, inside the cut edge, and notches to match
            a0, b0 = Vector(outline[k]) * .84, Vector(outline[(k + 1) % len(outline)]) * .84
            for j in range(6):
                tube([at(*a0.lerp(b0, j / 6 + .02), .0008), at(*a0.lerp(b0, j / 6 + .11), .0008)], .0011, ink, 3, False)
            mid = (Vector(outline[k]) + Vector(outline[(k + 1) % len(outline)])) / 2
            tube([at(*mid, .0008), at(*(mid * .9), .0008)], .0016, ink, 3, False)
        tube([at(-.04, -.32, .0008), at(-.04, .34, .0008)], .0011, red, 3, False)  # grain line
        for e in (-.32, .34):
            for side in (-1, 1):
                tube([at(-.04, e, .0008), at(-.04 + side * .045, e - math.copysign(.05, e), .0008)], .0011, red, 3, False)
        tube([at(-.3, -.12, .0008), at(-.14, .02, .0008), at(-.3, .14, .0008)], .0012, ink, 3, False)  # a dart
        for row in range(3):
            at_x = .08
            for k in range(9 - row * 2):
                block(at(at_x, .02 + row * .07, .0006), (.008, .001, .012 - row * .002), ink, 0, turn)
                at_x += .034 if k % 4 != 3 else .055
        for p in pts:
            tube([(p[0] * .96 + x * .04, .81, p[2] * .96 + z * .04), (p[0] * .96 + x * .04, .818, p[2] * .96 + z * .04)], .004, red, 8)
    # Chalk lines struck on the cloth for the next piece, and a tape measure left where it fell.
    for run in (((-.52, -.27), (-.47, -.05), (-.5, .2), (-.44, .34)), ((.12, -.29), (.27, -.24), (.29, -.02), (.19, .03), (.12, -.29)), ((-.44, .34), (-.2, .36), (.03, .31))):
        for k in range(len(run) - 1):
            a0, b0 = Vector(run[k]), Vector(run[k + 1])
            for j in range(3):
                p, q = a0.lerp(b0, j / 3), a0.lerp(b0, j / 3 + .29)
                tube([(p.x, .8065, p.y), (q.x, .8065, q.y)], .0018, chalk, 3, False)
    tape = smooth([(.12, .808, .3), (.02, .808, .22), (-.1, .809, .31), (-.2, .812, .27), (-.22, .81, .4), (-.215, .7, .425), (-.2, .56, .42)], 8)
    sheet(lambda u, v: (tape[round(u * (len(tape) - 1))][0] + v * .016, tape[round(u * (len(tape) - 1))][1] + .0012, tape[round(u * (len(tape) - 1))][2] + v * .006), len(tape) - 1, 1, plain('paper-tape', '#d5bc62', .7))
    for k in range(2, len(tape) - 1, 2):
        p = Vector(tape[k])
        tube([(p.x, p.y + .002, p.z), (p.x + .008, p.y + .0022, p.z + .003)], .0009, ink, 3, False)
    # A pincushion, and pins dropped loose.
    tube([(.26, .804 + k * .008, .26) for k in range(6)], lambda t: .038 * math.sqrt(max(.04, 1 - (t * .95) ** 2)), plain('cotton-cushion', '#a3342c', .9), 18)
    for k in range(17):
        a, lean = k * 2.4, .018 * math.sqrt(k / 17)
        base = Vector((.26 + math.cos(a) * lean, .83, .26 + math.sin(a) * lean))
        tip = base + Vector((math.cos(a) * lean, .025, math.sin(a) * lean))
        tube([base, tip], .0009, steel(), 3, False)
        tube([tip, tip + Vector((0, .006, 0))], .0036, plain('paint-pin%d' % (k % 3), ('#d8d2c2', '#2f4d78', '#c9a63a')[k % 3], .3), 6)
    for k in range(12):
        x, z, a = r.uniform(-.55, .35), r.uniform(-.3, .33), r.uniform(0, TAU)
        tube([(x, .807, z), (x + math.cos(a) * .028, .807, z + math.sin(a) * .028)], .0008, steel(), 3, False)
    shears(.33, .815, -.12, 2.6)
    block((-.5, .812, .24), (.05, .014, .035), plain('paint-blue', '#6c8fb0', .5), .006, .4)  # tailor's chalk
    block((.02, .807, -.26), (.5, .006, .035), pale(), .001, -.08)  # the yardstick
    folds(.5, .802, .16, .25, .29, 5, r)
    # The basket of offcuts underneath.
    cane = plain('wood-cane', '#9c7a48', .7)
    for k in range(13):
        y = .012 + k * .022
        ring((-.3, y, 0), .15 + .04 * k / 12 + .004 * (k % 2), .011, cane, 'xz', 28)
    for k in range(18):
        a = TAU * k / 18
        tube([(-.3 + math.cos(a) * .15, .01, math.sin(a) * .15), (-.3 + math.cos(a) * .2, .29, math.sin(a) * .2)], .006, cane, 5)
    ring((-.3, .29, 0), .195, .016, dark(), 'xz', 28)
    for k in range(14):
        a, rad = k * 2.4, .11 * math.sqrt(k / 14)
        cx, cz, cy, turn = -.3 + math.cos(a) * rad, math.sin(a) * rad, .24 + .08 * r.random(), r.uniform(0, TAU)
        def scrap(u, v, cx=cx, cz=cz, cy=cy, turn=turn):
            p, q = (u - .5) * .16, (v - .5) * .09
            return (cx + p * math.cos(turn) - q * math.sin(turn), cy + .03 * math.sin(u * 7 + turn) * math.sin(v * 5 + turn) - abs(p) * .35, cz + p * math.sin(turn) + q * math.cos(turn))
        sheet(scrap, 7, 5, cloth(r.choice(('white', 'denim', 'rose', 'floral', 'khaki', 'check', 'dots'))))


def sewbench():
    r = random.Random(17)
    for x in (-.49, .49):
        for z in (-.27, .27):
            block((x, .36, z), (.055, .72, .055), dark(), .008)
    for k in range(4):
        block((0, .752, -.232 + k * .155), (1.05, .046, .153), wood(), .005)
    for z in (-.27, .27):
        block((0, .69, z), (.98, .07, .022), dark(), .004)
    block((0, .5, 0), (.96, .022, .52), dark(), .004)
    block((0, .1, -.29), (.94, .2, .02), pale(), .004)
    for x in (-.3, 0, .3):
        block((x, .1, -.302), (.02, .2, .012), rust(), .002)
        for y in (.04, .16):
            tube([(x, y, -.3), (x, y, -.314)], .007, iron(), 8)
    for x in (-.25, .22):
        folds(x, .512, .02, .36, .36, r.randint(3, 4), r)
    folds(-.02, .0, .0, .78, .4, 3, r, ('khaki', 'white'))
    # On the top: a pin cushion, a tin of buttons, a tape measure and a piece half stitched.
    def piece(u, v):
        return (-.34 + u * .42 + .02 * math.sin(v * 7), .778 + .012 * abs(math.sin(u * 11 + v * 4)) * math.sin(math.pi * u), -.16 + v * .34)
    sheet(piece, 18, 14, cloth('floralblue'))
    tube([(.3, .776, -.12), (.3, .815, -.12)], .06, plain('paint-tin', '#8a3b2c', .4, .3), 20)
    ring((.3, .815, -.12), .06, .005, steel(), 'xz', 24)
    for k in range(14):
        a = k * 2.4
        tube([(.3 + math.cos(a) * .04 * r.random(), .808, -.12 + math.sin(a) * .04), (.3 + math.cos(a) * .04, .818, -.12 + math.sin(a) * .03)], .009, enamel(), 8)
    tube([(.16, .776, .12), (.16, .79, .12), (.16, .815, .12)], lambda t: .045 * (1 - t * t) + .004, cloth('dots'), 16)
    for k in range(9):
        a = k * 2.4
        x, z = .16 + math.cos(a) * .025, .12 + math.sin(a) * .025
        tube([(x, .8, z), (x + math.cos(a) * .012, .835, z + math.sin(a) * .012)], .0012, steel(), 4)
        tube([(x + math.cos(a) * .012, .835, z + math.sin(a) * .012), (x + math.cos(a) * .013, .84, z + math.sin(a) * .013)], .004, enamel(), 6)
    scorch, chalk = plain('paper-scorch', '#3a2414', .95), plain('paper-chalk', '#cfd4d6', .95)
    for k in range(46):  # knife cuts and pin scratches in the top, with cut threads lying about
        x, z, turn = r.uniform(-.48, .48), r.uniform(-.28, .28), r.uniform(-.5, .5)
        block((x, .7757, z), (r.uniform(.02, .11), .0006, .0016), scorch if k % 4 else chalk, 0, turn)
    for k in range(30):
        x, z, a = r.uniform(-.45, .47), r.uniform(-.26, .27), r.uniform(0, TAU)
        tube(smooth([(x, .777, z), (x + .025 * math.cos(a), .777, z + .025 * math.sin(a)), (x + .04 * math.cos(a + 1), .777, z + .04 * math.sin(a + 1))], 3), .0008,
             plain(('cotton-red', 'cotton-blue', 'cotton-white')[k % 3], ('#8d2f28', '#3c5878', '#ddd8cc')[k % 3], .8), 3)
    fabrics = ('denim', 'rose', 'white', 'khaki', 'floral', 'check', 'dots', 'sage', 'ochre', 'stripe')

    def offcut(x, y, z, long, wide, turn, fabric, crumple, seed, fall=None):
        """A ragged scrap: one end narrower, edges uneven, rucked where it dropped. fall: it hangs past this z."""
        def fn(u, v):
            p = (u - .5) * long * (1 + .18 * noise.noise((v * 3, seed, 0)))
            q = (v - .5) * wide * (1 - .65 * u * ((seed % 3) / 2)) + .012 * noise.noise((u * 4, seed, 2))
            px, pz = x + p * math.cos(turn) - q * math.sin(turn), z + p * math.sin(turn) + q * math.cos(turn)
            py = y + crumple * max(-.2, noise.noise((u * 3.2 + seed, v * 2.6, 1))) + crumple * .6 * max(0, math.sin(u * 9 + v * 5 + seed)) ** 3
            if fall and pz > fall:
                py, pz = .776 - (pz - fall), fall + .008 + .006 * math.sin(u * 14)
            return (px, max(.7765, py) if not fall or pz < fall else py, pz)
        sheet(fn, 12, 8, cloth(fabric))
    for i in range(34):  # a tumbled heap of cut pieces, thinning outwards
        t = i / 34
        a, rad = r.uniform(0, TAU), r.random() ** .7 * (1 - t * .75)
        offcut(.31 + math.cos(a) * rad * .15, .779 + t * .05, .12 + math.sin(a) * rad * .11, r.uniform(.07, .17), r.uniform(.025, .085), r.uniform(0, TAU), fabrics[(i * 3 + r.randrange(3)) % 10], .016, i + 3)
    offcut(.4, .786, .25, .2, .045, 1.45, 'rose', .006, 51, .31)
    offcut(.2, .785, .26, .15, .03, 1.7, 'denim', .006, 53, .31)
    for i in range(16):  # and the ones that have fallen to the floor and the shelf
        floor = i < 11
        x, z = r.uniform(.05, .52) if floor else r.uniform(-.42, .42), r.uniform(.14, .4) if floor else r.uniform(.19, .25)
        y = .004 + i * .0004 if floor else .515
        turn, seed, long = r.uniform(0, TAU), i * 7, r.uniform(.05, .13)
        sheet(lambda u, v, x=x, y=y, z=z, turn=turn, seed=seed, long=long: (x + (u - .5) * long * math.cos(turn) - (v - .5) * long * .4 * (1 - .6 * u) * math.sin(turn), y + .009 * max(0, noise.noise((u * 3 + seed, v * 3, 4))),
                                                                z + (u - .5) * long * math.sin(turn) + (v - .5) * long * .4 * (1 - .6 * u) * math.cos(turn)), 6, 4, cloth(fabrics[i % 10]))
    # The flat iron on its stand.
    block((-.4, .786, .16), (.19, .016, .12), rust(), .004, .3)
    block((-.4, .815, .16), (.17, .04, .1), iron(), .018, .3)
    tube(smooth([(-.46, .83, .179), (-.44, .878, .172), (-.37, .878, .15), (-.35, .83, .143)]), .011, dark(), 8)
    block((-.34, .776, -.2), (.13, .012, .1), plain('paper-scorchpad', '#8c7656', .95), .004, -.2)
    # The tape measure: part still rolled on its spindle, then loose loops across the work and over the edge.
    tape, ink = plain('paper-tape', '#d5bc62', .7), plain('paper-ink', '#2c2a26', .9)
    for k in range(80):
        pair = []
        for j in (k, k + 1):
            a, rad = j / 80 * TAU * 4, .012 + .022 * j / 80
            pair.append((-.14 + math.cos(a) * rad, .776, -.2 + math.sin(a) * rad))
        mesh('coil', pair + [(x, .792, z) for x, _, z in pair[::-1]], [(0, 1, 2, 3)], tape)
    path = smooth([(-.106, .7835, -.2), (-.05, .7835, -.17), (.05, .7835, -.215), (.08, .7835, -.13), (-.005, .787, -.1), (-.02, .8, -.02), (.06, .79, .05), (.02, .785, .14),
                   (.09, .781, .22), (.075, .778, .305), (.082, .7, .323), (.064, .58, .33), (.085, .47, .318), (.07, .42, .34)], 8)
    n = len(path) - 1

    def band(u, v):
        i = min(n, round(u * n))
        d = (Vector(path[min(n, i + 1)]) - Vector(path[max(0, i - 1)])).normalized()
        flat_ = d.cross(Vector((0, 1, 0) if abs(d.y) < .8 else (0, 0, 1))).normalized()
        twist = math.sin(u * 17) * (1.3 if path[i][1] < .76 else .55)
        across = flat_ * math.cos(twist) + d.cross(flat_) * math.sin(twist)
        return tuple(Vector(path[i]) + across * (v - .5) * .019)
    sheet(band, n, 2, tape)
    for i in range(1, n, 2):
        a, b = Vector(band(i / n, .05)), Vector(band(i / n, .5 if i % 10 == 9 else .3))
        tube([a + Vector((0, .0007, .0007)), b + Vector((0, .0007, .0007))], .0008, ink, 3, False)
    block((path[-1][0], path[-1][1] - .012, path[-1][2]), (.021, .024, .003), brass(), .001)
    shears(.14, .787, -.22, -.4)
    for x, z, turn, colour in ((-.1, .24, .3, '#2f4d78'), (.45, -.02, 2.0, '#8d2f28')):  # spools knocked over
        dx, dz = math.cos(turn), math.sin(turn)
        thread = plain('cotton-' + colour[1:], colour, .55)
        for a, b, rad, finish in ((-.03, -.022, .02, pale()), (-.022, .022, .016, thread), (.022, .03, .02, pale())):
            tube([(x + dx * a, .796, z + dz * a), (x + dx * b, .796, z + dz * b)], rad, finish, 14)
        tube(smooth([(x, .78, z + .014), (x + .05, .777, z + .05), (x + .02, .777, z + .085), (x + .08, .777, z + .11)]), .0008, thread, 3)


def tvshelf():
    block((0, 1.52, .17), (.56, .03, .34), dark(), .006)
    for x in (-.22, .22):
        tube([(x, 1.3, .004), (x, 1.5, .3)], .01, iron(), 6)
        tube([(x, 1.3, .004), (x, 1.51, .004)], .01, iron(), 6)
    case = plain('wood-case', '#5a3520', .35)
    block((0, 1.69, .17), (.43, .3, .27), case, .03)
    block((-.055, 1.69, .306), (.29, .235, .008), plain('black-bezel', '#15140f', .35), .012)
    def screen(u, v):
        a, b = 2 * u - 1, 2 * v - 1
        return (-.055 + a * .125, 1.69 + b * .098, .311 + .014 * (1 - a * a) * (1 - b * b))
    sheet(screen, 16, 14, plain('screen-tin', '#1f2a29', .03, .25))
    block((.15, 1.69, .306), (.085, .25, .006), plain('paint-silver', '#9a958a', .35, .6), .003)
    for k, y in enumerate((1.77, 1.72)):
        tube([(.15, y, .308), (.15, y, .33)], .019, iron(), 16)
        block((.15, y + .009, .332), (.004, .016, .004), enamel(), .001)
    for k in range(8):
        block((.15, 1.66 - k * .011, .311), (.06, .004, .004), iron(), .001)
    block((.15, 1.562, .311), (.062, .016, .004), brass(), .002)  # the maker's badge
    rubber = plain('black-rubber', '#1a1917', .7)
    bakelite, board = plain('paint-bakelite', '#2a1a12', .25), plain('wood-backing', '#6e4a2c', .6)
    # Mains: over the back of the shelf, looped once and into a round-pin plug in a socket on its board.
    tube(smooth([(-.16, 1.62, .035), (-.24, 1.56, .012), (-.29, 1.44, .012), (-.33, 1.22, .014), (-.27, 1.08, .02), (-.34, 1.02, .02),
                 (-.4, 1.1, .018), (-.34, 1.17, .016), (-.3, 1.02, .02), (-.38, .9, .05), (-.43, .94, .054)]), .0052, rubber, 6)
    block((-.45, .99, .009), (.13, .15, .018), board, .004)
    tube([(-.45, .99, .018), (-.45, .99, .036)], lambda t: .046 - .008 * t, bakelite, 24)
    tube([(-.437, .975, .036), (-.437, .975, .062)], lambda t: .024 - .006 * t, bakelite, 16)
    tube([(-.437, .975, .058), (-.43, .945, .056)], .0085, bakelite, 10)
    block((-.475, 1.018, .042), (.012, .026, .012), bakelite, .003)  # its switch
    for x, y in ((-.497, 1.05), (-.403, .93)):
        tube([(x, y, .018), (x, y, .023)], .007, brass(), 8)
    # The aerial's flat twin lead, clipped up the wall to where it goes out over the window.
    feed = plain('black-twinlead', '#4a3626', .6)
    run = [(.16, 1.68, .035), (.26, 1.63, .012), (.31, 1.76, .008), (.33, 1.98, .008), (.34, 2.22, .008), (.4, 2.34, .008), (.62, 2.36, .008), (.72, 2.44, .008)]
    for off in (-.0042, .0042):
        tube(smooth([(x + off, y, z) for x, y, z in run]), .003, feed, 5)
    for x, y in ((.311, 1.76), (.33, 1.98), (.34, 2.2), (.55, 2.355)):
        block((x, y, .012), (.022, .014, .008), iron(), .002)
    for x in (-.17, .17):
        block((x, 1.536, .24), (.04, .012, .04), iron(), .003)
    for s in (-1, 1):
        tube([(s * .02, 1.85, .16), (s * .19, 2.13, .12)], .0032, steel(), 6)
        tube([(s * .19, 2.13, .12), (s * .193, 2.135, .12)], .007, steel(), 8)
    tube([(.0, 1.84, .16), (.0, 1.852, .16)], .035, iron(), 16)
    # A crocheted cloth over the top, set cornerwise so a point hangs in front, and what gets left on it.
    lace = plain('cotton-lace', '#d9d2bd', .95)

    def over(a, c, lift=0.0):
        x, z = (a - c) * .122, .2 + (a + c) * .082
        fall = max(0, z - .292) + max(0, abs(x) - .2)
        return (max(-.219, min(.219, x)), 1.8425 + lift - fall * .9 + .002 * math.sin(x * 60) * math.sin(z * 60), min(.3085 + .004 * math.sin(x * 40), max(.045, z)))
    n = 10
    for i in range(n + 1):
        u = i / n * 2 - 1
        for line in ([over(u, k / 24 - 1 + k / 24) for k in range(25)], [over(k / 24 - 1 + k / 24, u) for k in range(25)]):
            tube(line, .0016 if abs(u) < .99 else .0038, lace, 4, False)
        for c in (-1, 1):
            tube([over(u, c), over(u * 1.0, c * 1.09), over(u + .1, c)], .0022, lace, 4, False)
            tube([over(c, u), over(c * 1.09, u), over(c, u + .1)], .0022, lace, 4, False)
    for i in range(n):
        for j in range(n):
            if (i * 3 + j * 5) % 4 == 0:
                a, c = i / n * 2 - 1 + 1 / n, j / n * 2 - 1 + 1 / n
                tube([over(a + math.cos(k * TAU / 8) * .07, c + math.sin(k * TAU / 8) * .07, .001) for k in range(9)], .0024, lace, 4, False)
    tube([(-.13, 1.85, .13), (-.13, 1.93, .13), (-.13, 1.95, .13)], lambda t: (.032, .038, .016)[min(2, int(t * 2.99))], plain('paint-jar', '#9a7b3a', .25), 16)
    for k in range(5):  # paper flowers in the jar
        a = k * 1.4
        top = (-.13 + math.cos(a) * .045, 2.02 + .018 * (k % 3), .13 + math.sin(a) * .035)
        tube([(-.13, 1.94, .13), top], .0018, plain('cotton-stem', '#43603a', .9), 4)
        colour = ('#a83a30', '#d8c8b0', '#b86a7a')[k % 3]
        petal = plain('paper-flower%d' % (k % 3), colour, .9)
        for j in range(5):
            b_ = j * TAU / 5
            tube([top, (top[0] + math.cos(b_) * .02, top[1] + .004, top[2] + math.sin(b_) * .02)], lambda t: .004 + .008 * math.sin(math.pi * t * .9), petal, 7)


# ---------------------------------------------------------------- goods
def carton(c, w, h, d, turn, r, open_top=False, mark=0):
    x, y, z = c
    ct, st = math.cos(turn), math.sin(turn)
    at = lambda a, b, e: (x + a * ct + e * st, y + b, z - a * st + e * ct)
    board = cloth('cardboard', .9)
    seed = r.uniform(0, 50)
    def side(face):  # each wall bellies, creases and has its corners knocked in
        def fn(u, v):
            a, b = 2 * u - 1, v
            half_w, half_d = (w / 2, d / 2) if face % 2 == 0 else (d / 2, w / 2)
            n = noise.noise((a * 2.3 + seed + face * 7, b * 3.1, face))
            out = half_d + .014 * (1 - a * a) * math.sin(math.pi * b) + .009 * n * (1 - a * a)
            out -= .016 * max(0, 1 - abs(noise.noise((a * 1.3 + seed, b * 1.9 + face * 3, 5.5))) * 7) * (1 - a * a) * math.sin(math.pi * b)
            crush = max(0, abs(a) - .8) * max(0, b - .75) * 4 * (1 if noise.noise((seed + face + (a > 0), 1.5, 2.5)) > 0 else .15)
            px, pz = a * half_w * (1 - crush * .12), out - crush * .02
            px, pz = ((px, pz), (pz, -px), (-px, -pz), (-pz, px))[face]
            return at(px, h * b - crush * .05, pz)
        return fn
    for face in range(4):
        sheet(side(face), 14, 10, board)
    inside = plain('paper-inside', '#3b2e1f', .95)
    block(at(0, h - .022, 0), (w - .01, .004, d - .01), inside, 0, turn)
    tape = plain('paper-packtape', '#9a7438', .18)
    flute, scuff = plain('paper-flute', '#5d4327', .95), plain('paper-scuff', '#b79a6c', .95)
    # Board has thickness: the fluted cut edge shows round the rim, and the folded corners are rubbed pale.
    for a0, b0 in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
        high = r.uniform(.5, 1)
        tube([at(a0 * w / 2 * .997, h * (.01 + (1 - high) * k / 6 + high * 0), b0 * d / 2 * .997) for k in range(7)], lambda t: .0016 + .0022 * math.sin(t * math.pi) ** 2, scuff, 5, False)
        tube([at(a0 * w / 2 * .99, h * .995, b0 * d / 2 * .99), at(a0 * w / 2 * .99, h * (.995 - r.uniform(.08, .5)), b0 * d / 2 * .99)], .0022, scuff, 4, False)
    for p, q in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))):
        tube([at((p[0] + (q[0] - p[0]) * k / 8) * w / 2, h + .0015 * math.sin(k * 2.3), (p[1] + (q[1] - p[1]) * k / 8) * d / 2) for k in range(9)], .0042, flute, 6, False)
    if open_top:
        for s in (-1, 1):
            for fold, out, lean in ((0, .048, -s * (.6 if s > 0 else 1.15)), (1, .028, 0)):
                if fold == 0:
                    block(at(s * (w / 2 + out), h - .022 - (.035 if s < 0 else 0), 0), (.115, .011, d * .97), board, .003, turn, lean)
                else:
                    block(at(0, h + .03, s * (d / 2 + out)), (w * .96, .075, .011), board, .003, turn)
                    block(at(0, h + .0685, s * (d / 2 + out)), (w * .95, .003, .007), flute, .001, turn)
        folds(x, y + h - .09, z, w * .78, d * .78, 3, r)
    else:
        for s in (-1, 1):  # two flaps that never quite meet or lie flat
            def flap(u, v, s=s):
                a = s * (.005 + (1 - u) * (w / 2 - .005))
                lift = .013 * (1 - u) ** 2 * (1.7 if s > 0 else .4)
                return at(a, h + .006 + lift, (v - .5) * d)
            sheet(flap, 8, 8, board)
            tube([flap(1, k / 8) for k in range(9)], .0038, flute, 5, False)
        sheet(lambda u, v: at((u - .5) * w * .9, h + .019 + .003 * math.sin(u * 21) - .006 * abs(u - .5), (v - .5) * .055 + .003 * math.sin(u * 13)), 18, 2, tape)
        for s in (-1, 1):
            sheet(lambda u, v, s=s: at(s * (w / 2 + .014), h + .008 - u * (.08 + .025 * abs(math.sin(v * 9 + s))), (v - .5) * .055), 6, 6, tape)
    ink, red, blue = plain('paper-ink', '#2c2a26', .9), plain('paper-chop', '#a2342a', .9), plain('paper-marker', '#2a3556', .7)
    face = d / 2 + .015
    paper = plain('paper-label', '#d8d0ba', .9)
    if mark == 0:  # the mill's printed label
        lx = r.uniform(-.06, .02)
        block(at(lx, h * .52, face), (.13, .085, .0015), paper, 0, turn, r.uniform(-.09, .09))
        for k in range(4):
            wide = r.uniform(.05, .1)
            for i in range(int(wide / .011)):
                block(at(lx - .052 + i * .011 + .004, h * .52 + .026 - k * .017, face + .0014), (r.uniform(.004, .009), r.uniform(.006, .01), .0006), ink, 0, turn)
        for i in range(20):
            ring_a = TAU * i / 20
            block(at(lx + .042 + math.cos(ring_a) * .017, h * .52 - .018 + math.sin(ring_a) * .017, face + .002), (.006, .0035, .0006), red, 0, turn, ring_a + math.pi / 2)
    elif mark == 1:  # characters daubed with a brush, and this way up
        for col in range(3):
            cx = -.07 + col * .07
            for k in range(7):
                flat = k % 2 == 0
                block(at(cx + r.uniform(-.012, .012), h * .55 + r.uniform(-.022, .022), face + k * .0001), (r.uniform(.018, .042), .0055, .0006) if flat else (.0055, r.uniform(.016, .036), .0006), blue, 0, turn, r.uniform(-.3, .3))
        for k in (0, 1):
            for s in (-1, 1):
                block(at(w * .26 + k * .035 + s * .007, h * .24 + .035, face), (.022, .005, .0006), ink, 0, turn, -s * .8)
            block(at(w * .26 + k * .035, h * .24 + .018, face), (.005, .042, .0006), ink, 0, turn)
    else:  # an old label torn off, and tied up with string to be used again
        for k in range(9):
            block(at(-.03 + r.uniform(-.035, .035), h * .6 + r.uniform(-.018, .018), face + k * .0001), (r.uniform(.015, .045), r.uniform(.006, .02), .001), paper, 0, turn, r.uniform(-.8, .8))
        twine = plain('cotton-twine', '#8a7a58', .9)
        ex, ez = w / 2 + .016, d / 2 + .018
        tube([at(-ex, h * .34, -ez), at(-ex, h * .34, ez), at(0, h * .33, ez + .006), at(ex, h * .34, ez), at(ex, h * .34, -ez), at(-ex, h * .34, -ez)], .0028, twine, 5, False)
        tube([at(.03, 0, ez), at(.03, h * .34, ez + .008), at(.03, h + .022, ez), at(.03, h + .022, -ez)], .0028, twine, 5, False)
        for s in (-1, 1):
            tube([at(.03, h * .34, ez + .01), at(.03 + s * .025, h * .34 - .02, ez + .014), at(.03 + s * .03, h * .34 - .065, ez + .012)], .002, twine, 4)


def cartons():
    r = random.Random(29)
    carton((-.2, 0, .02), .38, .28, .4, .06, r, mark=2)
    carton((.22, 0, -.03), .36, .3, .34, -.09, r, mark=1)
    carton((.0, .304, -.02), .34, .24, .32, .16, r, True)


def sack(cx, cz, high, wide, deep, lean, seed, open_top=False):
    """A jute sack of offcuts that has settled: spread flat on the floor, bellied low, knobbed by what is in it,
    creasing into a tied neck or rolled open."""
    r = random.Random(seed)
    phase = r.uniform(0, TAU)
    jute = cloth('burlap')
    profile = ((0, .82), (.06, 1.0), (.2, 1.08), (.4, .98), (.6, .86), (.74, .62), (.84, .3), (.9, .17), (.94, .2), (1.0, .34))
    if open_top:
        profile = ((0, .84), (.06, 1.0), (.22, 1.08), (.45, 1.0), (.7, .9), (.86, .84), (.94, .88), (1.0, .95))

    def radius(v):
        for (a, x), (b, y) in zip(profile, profile[1:]):
            if a <= v <= b:
                return x + (y - x) * (v - a) / (b - a)
        return profile[-1][1]

    def point(u, v, out=0.0):
        a = u * TAU
        c, s = math.cos(a), math.sin(a)
        rad = radius(v)
        lumps = noise.noise((c * 2.1 + seed, s * 2.1, v * 4.2)) * .17 + noise.noise((c * 5 + seed, s * 5, v * 11)) * .06
        lumps *= min(1, (1 - v) * 3)
        neck = max(0, 1 - abs(v - .86) * 4)
        pleat = .2 * neck * math.sin(a * 9 + phase + v * 5) if not open_top else .05 * math.sin(a * 7 + phase) * v
        # Folds where the cloth has sagged on itself above the floor.
        sag = .09 * max(0, math.sin(v * 34 + math.sin(a * 3 + phase) * 2.2)) ** 4 * max(0, 1 - abs(v - .2) * 4)
        k = rad * (1 + lumps + pleat + sag) + out
        x, z = cx + math.copysign(abs(c) ** .85, c) * wide * k, cz + math.copysign(abs(s) ** .85, s) * deep * k
        y = high * v - .03 * high * max(0, math.sin(a * 2 + phase)) * v
        tip = max(0, v - .35) ** 1.5
        x += lean[0] * tip
        z += lean[1] * tip
        if open_top and v > .8:
            y += .022 * math.sin(a * 3 + phase) * (v - .8) * 5
        return (x, max(.002, y), z)
    sheet(lambda u, v: point(u, v), 56, 40, jute, .3)
    mesh('base', [point(k / 40, 0) for k in range(40)], [list(range(40))[::-1]], jute)
    twine = plain('cotton-twine', '#6e5c38', .9)
    seam = .2 + r.random() * .1
    tube([point(seam, k / 30, .012) for k in range(1, 28)], .0032, jute, 6)
    for k in range(2, 27, 1):  # oversewn
        tube([point(seam - .008, k / 30, .02), point(seam + .008, (k + .5) / 30, .02)], .0016, twine, 4)
    if open_top:
        tube([point(k / 56, 1.0) for k in range(57)], .016, jute, 8)
        tube([point(k / 56, .93, .02) for k in range(57)], .007, jute, 6)
        for k in range(26):  # offcuts heaped to the brim and spilling over
            a, rad = k * 2.4, math.sqrt(k / 26) * .8
            px, py, pz = cx + lean[0] * .5 + math.cos(a) * rad * wide, high - .035 + .05 * (1 - rad) + r.uniform(-.015, .015), cz + lean[1] * .5 + math.sin(a) * rad * deep
            turn = r.uniform(0, TAU)

            def scrap(u, v, px=px, py=py, pz=pz, turn=turn):
                p, q = (u - .5) * .17, (v - .5) * .1
                return (px + p * math.cos(turn) - q * math.sin(turn), py + .022 * math.sin(u * 7 + turn) * math.sin(v * 5 + turn) - abs(p) * .25, pz + p * math.sin(turn) + q * math.cos(turn))
            sheet(scrap, 8, 5, cloth(r.choice(('white', 'denim', 'rose', 'floral', 'khaki', 'check', 'dots', 'sage'))))
        for u, fabric in ((.3, 'rose'), (.16, 'floralblue')):  # a length hanging over the lip
            sheet(lambda a, b, u=u, fabric=fabric: point(u + (a - .5) * .09 * (1 - b * .4), 1 - b * (.3 if fabric == 'rose' else .18), .03 + .012 * math.sin(a * 9) * b), 8, 14, cloth(fabric))
    else:
        for k, v in enumerate((.885, .9, .913)):  # the neck wound tight, ends hanging
            tube([point(j / 40, v, .016 if not k % 2 else .02) for j in range(41)], .005, twine, 6)
        knot = point(.25, .9, .03)
        for side in (-1, 1):
            tube(smooth([knot, (knot[0] + side * .03, knot[1] - .03, knot[2] + .03), (knot[0] + side * .045, knot[1] - .12, knot[2] + .035)]), .0032, twine, 5)
        tag = (knot[0] + .045, knot[1] - .15, knot[2] + .045)
        block(tag, (.05, .066, .004), card(), .001, 0, .25)
        for k in range(3):
            block((tag[0], tag[1] + .012 - k * .016, tag[2] + .004), (.03, .005, .001), plain('paper-ink', '#2c2a26', .9), 0, 0, .25)


def sacks():
    """Two sacks of offcuts against each other and the scraps that have missed them."""
    sack(-.16, -.03, .6, .17, .155, (-.05, -.05), 61)
    sack(.17, .03, .4, .175, .165, (.08, .05), 67, True)
    r = random.Random(71)
    for k in range(16):
        x, z, turn = r.uniform(-.36, .36), r.uniform(.14, .29), r.uniform(0, TAU)

        def scrap(u, v, x=x, z=z, turn=turn, k=k):
            p, q = (u - .5) * r_w, (v - .5) * r_w * .5
            return (x + p * math.cos(turn) - q * math.sin(turn), .004 + .0004 * k + .008 * max(0, math.sin(u * 6 + turn) * math.sin(v * 4)), z + p * math.sin(turn) + q * math.cos(turn))
        r_w = r.uniform(.05, .13)
        sheet(scrap, 6, 4, cloth(r.choice(('white', 'denim', 'rose', 'floral', 'khaki', 'check', 'dots'))))


# ---------------------------------------------------------------- on the walls and overhead
def awning():
    r = random.Random(33)
    sags = (.018, .044, .026, .034)  # each panel has stretched by its own amount
    def droop(u, v):
        k = min(3, int(u * 4))
        t = u * 4 - k
        crease = .005 * math.sin(u * 40 + v * 9) + .004 * math.sin(u * 97 - v * 31) * v
        return sags[k] * math.sin(math.pi * t) * math.sin(math.pi * v * .9) - crease
    def canopy(u, v):
        return (-.73 + u * 1.46, 1.99 - .06 * v - droop(u, v), .004 + v * .42)
    sheet(canopy, 96, 18, cloth('awning'), .3)
    def lip(u):  # the lower edge: round scallops, one torn away and ragged
        i, t = int(min(11.999, u * 12)), (u * 12) % 1
        if u >= 1:
            i, t = 11, 1.0
        deep = .1 + .042 * math.sqrt(max(0, 1 - (2 * t - 1) ** 2)) * (1 - .15 * ((i * 7) % 3 == 0))
        if i == 8:
            deep = .085 + .018 * t + .012 * math.sin(t * 23) * math.sin(t * 7)
        return deep
    def hang(u, v):
        drop = droop(u, 1)
        belly = (.014 * math.sin(u * 60 + 1) + .009 * math.sin(u * 23)) * v
        return (-.73 + u * 1.46, 1.93 - drop + .004 - v * lip(u), .424 + belly)
    sheet(hang, 192, 6, cloth('awning'), .3)
    binding = plain('cotton-binding', '#2c4260', .9)
    tube([hang(k / 192, 1) for k in range(193) if not 8 / 12 < k / 192 < 9 / 12][:128], .0032, binding, 5, False)
    tube([hang(k / 192, 1) for k in range(144, 193)], .0032, binding, 5, False)
    tube([hang(k / 96, 0) for k in range(97)], .0045, binding, 5, False)
    for u in (.25, .5, .75):  # the sewn joins between widths
        for side in (-.006, .006):
            tube([(canopy(u, j / 12)[0] + side, canopy(u, j / 12)[1] - .0015, canopy(u, j / 12)[2]) for j in range(13)], .0011, binding, 3, False)
    for k in range(40):  # a loose thread or two where the scallop tore
        u = 8 / 12 + r.random() / 12
        x, y, z = hang(u, 1)
        if k < 7:
            tube([(x, y, z), (x + r.uniform(-.008, .008), y - r.uniform(.015, .06), z + .004)], .0008, binding, 3, False)
    patch = lambda a, b: (canopy(.3 + a * .1, .42 + b * .34)[0], canopy(.3 + a * .1, .42 + b * .34)[1] - .004, canopy(.3 + a * .1, .42 + b * .34)[2])
    sheet(patch, 8, 6, cloth('khaki'), .3)
    for edge in ([patch(k / 8, 0) for k in range(9)], [patch(k / 8, 1) for k in range(9)], [patch(0, k / 6) for k in range(7)], [patch(1, k / 6) for k in range(7)]):
        tube([(x, y - .001, z) for x, y, z in edge], .0014, plain('cotton-twine', '#8a7a58', .9), 3, False)
    bamboo = plain('wood-bamboo', '#a8874e', .55)
    tube([(-.77, 1.92, .424), (.77, 1.92, .424)], .012, bamboo, 10)
    twine = plain('cotton-twine', '#8a7a58', .9)
    for i in range(9):  # canvas tabs round the rod
        x = -.7 + i * .175
        ring((x, 1.922, .424), .0165, .0055, cloth('awning'), 'zy', 16)
    for x in (-.55, 0, .55):  # nodes of the bamboo
        tube([(x + .03 - .006, 1.92, .424), (x + .03 + .006, 1.92, .424)], .0145, plain('wood-node', '#6e4c24', .6), 10)
    for x in (-.75, .75):
        tube([(x, 1.76, .004), (x, 1.92, .42)], .012, bamboo, 8)
        block((x, 1.76, .006), (.05, .08, .012), rust(), .002)
        block((x, 1.99, .006), (.05, .05, .012), rust(), .002)
        tube([(x, 1.99, .006), (x, 1.99, .03)], .012, rust(), 10)
        for y in (1.79, 1.9):
            ring((x, y, .004 + (y - 1.76) * 2.6), .016, .004, twine, 'xy', 12)
        for k in range(4):  # lashing at the rod end, with a tail hanging
            ring((x - .012 + k * .006, 1.92, .422), .016, .0022, twine, 'zy', 14)
        tube(smooth([(x, 1.905, .43), (x + .012, 1.86, .44), (x + .004, 1.81, .437)]), .0018, twine, 4)


def patternladder():
    r = random.Random(41)
    bamboo = plain('wood-bamboo', '#a8874e', .55)
    pole = lambda x, t: (x + .2 * (1 - t) - .12 * t, 2.3 * t, .34 - .31 * t)
    for x in (-.11, .03):
        tube([pole(x, k / 12) for k in range(13)], lambda t: .022 - .006 * t, bamboo, 10)
        for k in range(1, 8):
            p = Vector(pole(x, k / 8))
            d = (Vector(pole(x, k / 8 + .02)) - p).normalized()
            tube([p - d * .009, p, p + d * .009], lambda t: .022 - .005 * k / 8 + .006 * math.sin(math.pi * t), plain('wood-node', '#6e4c24', .6), 12)
    for i in range(12):
        t = (i + .5) / 12
        tube([pole(-.11, t), pole(.03, t)], .011, bamboo, 8)
        for x, inward in ((-.11, 1), (.03, -1)):  # square lashing: turns round the pole above and below, frapped round the rung
            joint = Vector(pole(x, t))
            d = (Vector(pole(x, t + .02)) - joint).normalized()
            side = d.orthogonal().normalized()
            over = d.cross(side)
            thick = .022 - .006 * t
            twine = plain('cotton-twine', '#5f5034', .9) if (i + (x > 0)) % 5 else plain('cotton-lashnew', '#a08f66', .9)
            turn = lambda off, rad: [joint + d * off + (side * math.cos(TAU * k / 12) + over * math.sin(TAU * k / 12)) * rad for k in range(13)]
            for off in (-.031, -.0255, -.02, -.0145, .0145, .02, .0255):
                if r.random() < .93:
                    tube(turn(off + r.uniform(-.0012, .0012), thick + .0022), .0028, twine, 4, False)
            for k in range(4):
                cx = joint.x + inward * (thick + .004 + k * .0052)
                tube([(cx, joint.y + math.sin(TAU * j / 10) * .0128, joint.z + math.cos(TAU * j / 10) * .0128) for j in range(11)], .0027, twine, 4, False)
            for s_ in (-1, 1):  # the diagonals round the front of the pole, lying on it
                tube([joint + d * (s_ * .016 * a / 1.2) + (Vector((math.sin(a), 0, 0)) + Vector((0, 0, math.cos(a)))) * (thick + .004) for a in (k * .4 - 1.2 for k in range(7))], .0027, twine, 4, False)
            knot = joint + Vector((-inward * .006, -.017, thick + .004))
            tube([knot + Vector((0, .006, 0)), knot, knot - Vector((0, .006, 0))], lambda u: .0045 + .002 * math.sin(math.pi * u), twine, 8)
            if r.random() < .6:
                tube(smooth([knot, knot + Vector((.006 * inward, -.022, .006)), knot + Vector((r.uniform(-.012, .012), -.05 - r.random() * .03, .002))]), .0016, twine, 4)
    # Paper patterns in the curves of sleeves and bodices, strung from the rungs.
    for i, (t, w, h) in enumerate(((.86, .2, .34), (.74, .16, .26), (.58, .22, .4), (.46, .14, .2))):
        p = Vector(pole(-.04, t))
        x, y, z = p.x + r.uniform(-.06, .06), p.y - .05, p.z + .056 + i * .005
        outline = [(-.3, 0), (.3, 0), (.34, -.3), (.5, -.42), (.42, -1), (-.4, -.96), (-.5, -.4), (-.34, -.28)]
        curl = lambda a, b: z + .016 * math.sin(a * 5 + b * 4) + .055 * max(0, -b - .7) ** 1.5 * 3 + .02 * a * a
        pts = [(x + a * w, y + b * h, curl(a, b)) for a, b in outline]
        mid = (x, y - .5 * h, curl(0, -.5))
        for j in range(len(pts)):
            mesh('pattern', [mid, pts[(j + 1) % len(pts)], pts[j]], [[0, 1, 2]], card())
        ink = plain('paper-ink', '#2c2a26', .9)
        inner = [(x + a * w * .84, y - .5 * h + (b + .5) * h * .84, curl(a * .84, -.5 + (b + .5) * .84) + .002) for a, b in outline]
        for j in range(len(inner)):  # the stitch line, broken into dashes
            a0, b0 = Vector(inner[j]), Vector(inner[(j + 1) % len(inner)])
            for k in range(5):
                tube([a0.lerp(b0, k / 5 + .03), a0.lerp(b0, k / 5 + .14)], .0014, ink, 3, False)
        for k in range(3):  # the size and the client's name, pencilled: joined strokes, not blocks
            at = -.2
            while at < .2 - k * .07:
                long = r.uniform(.035, .075)
                stroke = [(at + long * u + r.uniform(-.012, .012), -.34 - k * .09 + r.uniform(-.022, .022)) for u in (0, .35, .7, 1)]
                tube(smooth([(x + a * w, y + b * h, curl(a, b) + .004) for a, b in stroke], 4), .0007, ink, 3, False)
                at += long + .022
        tube([(x, y - .28 * h, curl(0, -.28) + .006), (x, y - .72 * h, curl(0, -.72) + .006)], .0014, plain('cotton-red', '#8d2f28', .8), 3)
        tube([(x, y - .02, z + .004), (p.x, p.y, p.z + .02)], .002, plain('cotton-twine', '#5f5034', .9), 5)
        ring((x, y - .022, z + .006), .008, .0022, steel(), 'xy', 10)
        tube([(x - .01, y - .035, z + .012), (x + .012, y + .004, z + .012)], .0035, rust(), 6)
    # A tailor's curve and a set square hung by their holes, and two patterns rolled and tied on top.
    ruler = plain('wood-ruler', '#c39b62', .5)
    for t, dx, path in ((.66, .085, ((0, 0), (.004, -.08), (.012, -.17), (.036, -.24), (.07, -.262), (.082, -.238), (.06, -.215))),
                        (.4, -.11, ((0, 0), (0, -.24), (.13, -.24), (0, 0)))):
        p = Vector(pole(dx, t))
        at = lambda a, b: (p.x + a, p.y - .035 + b, p.z + .05)
        line = smooth([at(*v) for v in path], 6) if len(path) > 4 else [at(*v) for v in path]
        tube(line, .0075, ruler, 4)
        tube([at(0, 0), (p.x, p.y, p.z + .024)], .0016, plain('cotton-twine', '#5f5034', .9), 5)
    for k, (dx, lean) in enumerate(((-.02, .05), (.05, -.03))):
        top = Vector(pole(-.04, 11.5 / 12)) + Vector((0, .02 + k * .034, .018))
        ends = (top + Vector((-.15 + dx, -lean, 0)), top + Vector((.15 + dx, lean, 0)))
        tube([ends[0], ends[1]], .019 - k * .003, card(), 14)
        for u in (.3, .7):
            c = ends[0].lerp(ends[1], u)
            ring(tuple(c), .021 - k * .003, .0022, plain('cotton-red', '#8d2f28', .8), 'zy', 14)


def hatchwin():
    """The serving hatch: a deep boxed opening with the casements set well back in it, one leaf swung out, the dark
    room behind, and a counter board on brackets."""
    r = random.Random(43)
    frame = plain('paint-frame', '#3f6152', .55)
    lining = plain('paint-reveal', '#31493d', .7)
    y, deep = 1.68, .15  # low enough to clear the clock above
    block((0, y, .004), (1.2, .65, .004), plain('wood-gap', '#0e0b08', 1), 0)
    for a, b, w, h in ((0, .336, 1.22, .024), (0, -.336, 1.22, .024), (-.598, 0, .024, .66), (.598, 0, .024, .66)):
        block((a, y + b, deep / 2), (w, h, deep), lining, .003)  # the linings, seen as the depth of the wall
    for a, b, w, h in ((0, .374, 1.33, .058), (-.637, -.002, .058, .694), (.637, -.002, .058, .694)):  # the casing round the mouth
        block((a, y + b, deep + .008), (w, h, .024), frame, .007)
        block((a, y + b, deep + .024), (w - .028, h - .028, .012), frame, .005)
    for k in range(3):  # the room behind: a shelf with bowls and a jar, just made out
        block((-.3 + k * .3, y + .04, .016), (.24, .012, .024), plain('wood-dim', '#2a1d12', .9), .002)
    for x, h in ((.22, .05), (.31, .085), (.42, .04)):
        tube([(x, y + .046, .022), (x, y + .046 + h, .022)], .022, plain('paint-dimchina', '#6d6a60', .4), 10)
    glass = common.material('sw-wireglass', '#93aaa4', .16)
    glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .72
    glass.blend_method = 'BLEND'
    wire = plain('rust-wire', '#4c4a44', .7, .5)
    putty = plain('paint-putty', '#b7ab8e', .8)

    def leaf(hinge, side, swing):
        """A casement .39 wide from its hinge at x, reaching towards side (+1 or -1), swung out by radians."""
        c, s = math.cos(swing), math.sin(swing)
        at = lambda a, b, e: (hinge + side * (a * c - e * s), y + b, .036 + a * s + e * c)
        turn = -side * swing
        for a, b, w, h in ((.195, .294, .388, .048), (.195, -.294, .388, .048), (.022, 0, .044, .54), (.368, 0, .044, .54)):
            block(at(a, b, 0), (w, h, .032), frame, .006, turn)
            block(at(a, b, .019), (w - .016, h - .016, .008), frame, .004, turn)
        sheet(lambda u, v: at(.042 + u * .304, -.272 + v * .544, .002 * math.sin(u * 17) * math.sin(v * 23)), 14, 22, glass)
        for k in range(-9, 18):
            for d in (-1, 1):
                a0, a1 = .042 + k * .068, .042 + k * .068 + d * .544
                t0, t1 = sorted(((.042 - a0) / (a1 - a0), (.346 - a0) / (a1 - a0)))
                t0, t1 = max(0, t0), min(1, t1)
                if t1 - t0 > .03:
                    tube([at(a0 + (a1 - a0) * t, -.272 + .544 * t if d > 0 else -.272 + .544 * t, .004) for t in (t0, t1)], .0009, wire, 3, False)
        for a, b, w, h in ((.194, .268, .304, .012), (.194, -.268, .304, .012), (.048, 0, .012, .54), (.34, 0, .012, .54)):
            block(at(a, b, .014), (w, h, .012), putty, .004, turn)
        for b in (-.2, .2):
            tube([at(-.004, b - .05, .02), at(-.004, b + .05, .02)], .01, iron(), 8)
            block(at(.04, b, .025), (.07, .03, .004), rust(), .001, turn)
        for a in (.03, .36):
            for b in (-.294, .294):
                tube([at(a, b, .02), at(a, b, .028)], .007, rust(), 8)
        return at, turn

    leaf(-.586, 1, 0)
    leaf(-.196, 1, 0)
    at, turn = leaf(.586, -1, .82)  # this one left open for the next customer
    block(at(.34, -.02, .03), (.02, .07, .012), rust(), .003, turn)
    ring(at(.34, -.02, .046), .022, .005, rust(), 'xy', 16)
    block((-.41, y + .1, .0415), (.13, .19, .001), plain('paper-patch', '#b9ad8c', .9), 0, lean=.06)
    ink = plain('paper-ink', '#2c2a26', .9)
    for k in range(6):
        block((-.41 + r.uniform(-.006, .006), y + .165 - k * .025, .043), (r.uniform(.05, .095), .007, .001), ink, 0, lean=.06)
    # The counter board, worn at the lip, on two iron brackets.
    block((0, y - .366, .12), (1.34, .034, .24), wood(), .009)
    for x in (-.55, .55):
        tube([(x, y - .385, .21), (x, y - .55, .008)], .009, iron(), 8)
        block((x, y - .47, .008), (.03, .18, .012), iron(), .002)
    bowl = lambda t: .04 + .032 * t
    tube([(-.34, y - .349, .17), (-.34, y - .345, .17)], .042, plain('paint-china', '#dcd9cc', .15), 20)
    tube([(-.34, y - .349 + k * .012, .17) for k in range(5)], bowl, plain('paint-china', '#dcd9cc', .15), 20, False)
    ring((-.34, y - .301, .17), .072, .0028, plain('paint-chinablue', '#33547e', .25), 'xz', 24)
    tube([(.12, y - .348, .18), (.12, y - .332, .18)], .034, iron(), 16)  # tickets on a spike
    tube([(.12, y - .334, .18), (.12, y - .22, .18)], .0022, steel(), 6)
    for k in range(9):
        block((.12 + r.uniform(-.006, .006), y - .325 + k * .006, .18), (.06, .0012, .045), card(), 0, r.uniform(-.7, .7))


def ceilfan():
    r = random.Random(47)
    body = plain('paint-fan', '#c3bba0', .45, .2)
    tube([(0, 2.52, 0), (0, 2.49, 0)], lambda t: .055 - .02 * t, body, 20)
    tube([(0, 2.5, 0), (0, 2.3, 0)], .014, body, 12)
    for y in (2.47, 2.33):
        tube([(0, y, 0), (0, y + .018, 0)], .022, rust(), 12)
    ring((0, 2.262, 0), .105, .007, rust(), 'xz', 36)
    for k in range(18):
        a = TAU * k / 18
        tube([(math.cos(a) * .06, 2.292, math.sin(a) * .06), (math.cos(a) * .096, 2.276, math.sin(a) * .096)], .0028, iron(), 4)
    profile = ((2.31, .025), (2.292, .055), (2.275, .095), (2.25, .11), (2.22, .108), (2.2, .085), (2.185, .05), (2.175, .0))
    tube([(0, y, 0) for y, _ in profile], lambda t: max(.001, profile[min(len(profile) - 1, round(t * (len(profile) - 1)))][1]), body, 28, False)
    ring((0, 2.235, 0), .111, .004, brass(), 'xz', 36)
    blade = plain('paint-blade', '#a9b09a', .45, .25)
    for i in range(3):
        a = i * TAU / 3 + .4
        c, s = math.cos(a), math.sin(a)
        at = lambda along, across, h: (c * along - s * across, h, -(s * along + c * across))
        tube([at(.08, 0, 2.228), at(.17, 0, 2.224)], .014, rust(), 8)
        sag = (.018, .034, .01)[i]  # no two blades have drooped the same
        half = lambda x: (.028 + .05 * min(1, (x - .14) / .24)) * (1 if x < .54 else math.sqrt(max(.02, 1 - ((x - .54) / .095) ** 2)))
        def height(x, y, thick=0.0):
            t = (x - .14) / .49
            return 2.224 + y * .26 - sag * t * t + .012 * max(0, 1 - (y / .078) ** 2) * min(1, t * 4) + thick
        for thick in (0.0, .006):
            def skin(u, v, thick=thick):
                x = .14 + .495 * (u if thick else 1 - u)
                y = half(x) * (2 * v - 1)
                return at(x, y, height(x, y, thick))
            sheet(skin, 24, 8, blade, .4)
        rim = [(x, half(x)) for x in (.14 + .495 * k / 24 for k in range(25))]
        rim = rim + [(x, -y) for x, y in rim[::-1]] + rim[:1]
        tube([at(x, y, height(x, y, .003)) for x, y in rim], .0042, blade, 6, False)
        for k in range(26):  # fly dirt and greasy dust under the blade, thickest along the leading edge
            along, across = r.uniform(.2, .6), r.uniform(-.05, .05) if k % 2 else r.uniform(-.066, -.045)
            dot = [(along + math.cos(j * TAU / 6) * r.uniform(.004, .014), across + math.sin(j * TAU / 6) * r.uniform(.001, .004)) for j in range(6)]
            mesh('dust', [at(x, y, height(x, y, -.0012)) for x, y in dot], [list(range(6))], plain('paint-grime', '#6b6248', .85))
        for k in range(22):  # a fur of lint hanging off the leading edge
            x = r.uniform(.24, .6)
            y = -half(x)
            tube([at(x, y, height(x, y)), at(x + r.uniform(-.006, .006), y - .003, height(x, y) - r.uniform(.004, .016))], .0009, plain('cotton-lint', '#8b8471', .95), 3, False)
        for k in (-.02, .02):
            tube([at(.17, k, 2.216 + k * .14), at(.17, k, 2.236 + k * .14)], .006, brass(), 8)
    tube([(0.03, 2.19, .03), (.03, 2.08, .03), (.032, 1.99, .03)], .0012, steel(), 4)
    tube([(.032, 1.99, .03), (.032, 1.97, .03)], .007, brass(), 8)


def tubelight():
    for x in (-.4, .4):
        for k in range(6):
            ring((x, 2.433 + k * .016, 0), .012, .0032, steel(), 'xy' if k % 2 else 'zy', 12)
        tube([(x, 2.52, 0), (x, 2.51, 0)], .02, rust(), 10)
    tray = plain('paint-tray', '#c7c2aa', .45, .2)
    block((0, 2.412, 0), (1.12, .032, .075), tray, .008)
    for s in (-1, 1):
        block((0, 2.398, s * .046), (1.1, .006, .034), tray, .001)
        block((s * .545, 2.38, 0), (.03, .045, .04), plain('paint-holder', '#d9d4c2', .35), .008)
        tube([(s * .525, 2.375, 0), (s * .5, 2.375, 0)], .018, steel(), 16)
    glow = common.material('sw-glow', '#f4f1e2', .3)
    bsdf = glow.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Emission Color'].default_value = (1.0, .93, .78, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.4
    tube([(-.36, 2.4, .05), (-.36, 2.37, .05)], .011, steel(), 12)  # the starter in its holder, and the lead up to the ceiling
    block((-.36, 2.405, .05), (.035, .014, .035), tray, .003)
    tube(smooth([(-.545, 2.4, .02), (-.6, 2.43, .03), (-.57, 2.48, .02), (-.62, 2.52, .02)]), .006, plain('black-rubber', '#1a1917', .7), 6)
    tube([(-.44, 2.375, 0), (.44, 2.375, 0)], .0162, glow, 16)
    for s in (-1, 1):  # the ends blackened by years of starting
        for k, (name, color) in enumerate((('paint-tubegrey', '#b9b5a2'), ('paint-tubesoot', '#6f6a5c'))):
            a = .44 + k * .03
            tube([(s * a, 2.375, 0), (s * (a + .03), 2.375, 0)], .0163, plain(name, color, .25), 16)
    twine = plain('cotton-twine', '#8a7a58', .9)
    tube(smooth([(-.36, 2.37, .05), (-.362, 2.26, .056), (-.355, 2.12, .05), (-.358, 2.0, .052)]), .0016, twine, 4)
    tube([(-.358, 2.0, .052), (-.358, 1.975, .052)], lambda t: .004 + .007 * math.sin(math.pi * t * .8), plain('wood-bead', '#5a3a22', .5), 10)
    block((.2, 2.433, 0), (.16, .016, .045), rust(), .004)
    tube([(.55, 2.42, 0), (.62, 2.45, .02), (.66, 2.52, .02)], .004, plain('black-rubber', '#1a1917', .7), 6)


PARTS = {'sw-machine': machine, 'sw-stool': stool, 'sw-cuttingtable': cuttingtable, 'sw-sewbench': sewbench, 'sw-drawers': drawers,
         'sw-cupboard': cupboard, 'sw-tvshelf': tvshelf, 'sw-cartons': cartons, 'sw-sacks': sacks, 'sw-awning': awning, 'sw-spoolrack': spoolrack,
         'sw-patternladder': patternladder, 'sw-hatchwin': hatchwin, 'sw-ceilfan': ceilfan, 'sw-tubelight': tubelight}


def build(name, make):
    before = set(bpy.context.scene.collection.objects)
    make()
    made = [o for o in bpy.context.scene.collection.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in made:
        o.select_set(True)
    bpy.context.view_layer.objects.active = made[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    print(name, len(o.data.vertices), 'vertices', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')


common.reset()
for name, make in PARTS.items():
    build(name, make)
common.export('sewing-furniture', textured=True)
