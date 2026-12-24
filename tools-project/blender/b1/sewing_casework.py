# The 3/F sewing workshop's chest of drawers and wall cupboard (built by sewing-furniture.py).
import math, random
import common
from sewing_kit import TAU, mats, plain, cloth, wood, pale, dark, iron, rust, brass, steel, enamel, card, mesh, block, tube, smooth, ring, sheet, folds, shears


def drawers():
    r = random.Random(21)
    block((0, .39, -.012), (.8, .69, .376), wood(), .006)
    block((0, .742, 0), (.845, .028, .43), dark(), .009)
    block((0, .722, .002), (.824, .014, .41), wood(), .006)
    block((0, .058, .004), (.82, .035, .4), dark(), .009)
    for k in range(40):  # a shaped plinth rail
        x = -.39 + k * .02
        drop = .006 + .02 * (1 - math.sin(math.pi * k / 39) ** .4)
        block((x, .041 - drop / 2, .185), (.0205, drop, .016), dark(), .001)
    for x in (-.37, .37):  # turned feet and corner pilasters with reeds
        for z in (-.15, .155):
            tube([(x, y, z) for y in (0, .008, .022, .032, .041)], lambda t: (.018, .03, .033, .022, .03)[min(4, int(t * 4.99))], dark(), 16)
        x2 = math.copysign(.395, x)
        for k in (-.009, 0, .009):
            tube([(x2 + k, .11, .178), (x2 + k, .68, .178)], .0042, wood(), 8)
        for y in (.09, .7):
            block((x2, y, .179), (.036, .032, .014), dark(), .004)
    black = plain('wood-gap', '#140d08', .9)
    for i in range(3):
        for s in (-1, 1):
            x, y = s * .19, .185 + i * .197
            pull = .055 if (i, s) == (1, 1) else r.uniform(0, .004)
            z = .178 + pull
            block((x, y, .1745), (.362, .182, .006), black, 0)  # the shadow gap round it
            block((x, y, z), (.352, .172, .016), wood(), .004)
            for bx, by, w, h in ((0, .078, .352, .012), (0, -.078, .352, .012), (-.17, 0, .012, .156), (.17, 0, .012, .156)):
                tube([(x + bx - (w / 2 if w > h else 0), y + by - (h / 2 if h > w else 0), z + .01), (x + bx + (w / 2 if w > h else 0), y + by + (h / 2 if h > w else 0), z + .01)], .0052, dark(), 8)
            block((x, y, z + .01), (.27, .1, .008), wood(), .0038)  # a fielded panel
            if (i, s) == (1, 1):
                block((x, y - .02, .15), (.33, .12, .07), dark(), .003)
                for e in (-1, 1):
                    block((x + e * .166, y - .005, .174 + pull / 2), (.012, .14, pull), pale(), .001)
                def stuffed(u, v, x=x, y=y, z=z):  # over the lip and hanging down the front
                    over = max(0, v - .5) * 2
                    px = x - .165 + u * .115 + .01 * math.sin(v * 7)
                    if v < .5:
                        return (px, y + .088 + .016 * math.sin(v * math.pi * 2) + .007 * math.sin(u * 17 + v * 9), z - .05 + v * .136)
                    return (px, y + .106 - over * (.144 + .045 * math.sin(u * 4)), z + .032 + .006 * math.sin(u * 19) * over)
                sheet(stuffed, 20, 20, cloth('rose'))
            z += .014
            block((x, y + .006, z + .002), (.1, .03, .003), brass(), .001)
            for e in (-1, 1):
                tube([(x + e * .034, y + .006, z), (x + e * .034, y + .006, z + .018)], .0065, brass(), 8)
            swing = r.uniform(-.006, .006)
            tube([(x - .034, y + .006, z + .017), (x - .024, y - .018, z + .02 + swing), (x + .024, y - .018, z + .02 + swing), (x + .034, y + .006, z + .017)], .0042, brass(), 8)
            ring((x, y + .037, z - .001), .0085, .0028, brass(), 'xy', 14)
            block((x, y + .035, z - .001), (.004, .011, .002), iron(), 0)
            if (i, s) in ((2, -1), (2, 1), (0, -1)):  # a paper label saying what is inside
                block((x + .095, y - .022, z + .001), (.058, .032, .002), card(), 0, 0, r.uniform(-.09, .09))
                for k in range(5):
                    block((x + .076 + k * .009, y - .02, z + .0025), (.005, r.uniform(.009, .017), .001), iron(), 0)
    folds(-.2, .758, 0, .28, .3, 3, r)
    tube([(.2, .756, -.05), (.2, .86, -.05), (.2, .885, -.05), (.2, .9, -.05)], lambda t: (.05, .055, .03, .032)[min(3, int(t * 3.99))], plain('paint-tin', '#8a3b2c', .4, .3), 20)
    for h in (.775, .84):
        ring((.2, h, -.05), .0515 if h < .8 else .0545, .0025, brass(), 'xz', 24)
    block((.29, .77, .09), (.12, .03, .085), plain('paint-tinblue', '#3f5f74', .4, .3), .006, .3)
    block((.29, .787, .09), (.126, .008, .09), steel(), .002, .3)
    ring((.06, .758, .1), .018, .004, steel(), 'xz', 20)  # a thimble ring and a spool left out
    tube([(.02, .756 + k * .009, .13) for k in range(5)], lambda t: (.016, .011, .0125, .011, .016)[min(4, int(t * 4.99))], plain('cotton-red', '#8d2f28', .75), 14)


def cupboard():
    r = random.Random(25)
    y = 1.72
    block((0, y, .006), (.72, .42, .012), pale(), .003)  # an open carcass, so the china shows through the panes
    for x in (-.351, 0, .351):
        block((x, y, .14), (.018, .42, .28), wood(), .004)
    for h in (-.201, 0, .201):
        block((0, y + h, .14), (.72, .018, .278), wood(), .004)
    block((0, y + .218, .15), (.75, .022, .3), dark(), .006)
    glass = common.material('sw-glass', '#b9c4bf', .04)
    glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .055
    glass.blend_method = 'BLEND'
    for s in (-1, 1):
        x = s * .178
        for a, b, w, h in ((0, .166, .34, .042), (0, -.166, .34, .042), (-.149, 0, .042, .29), (.149, 0, .042, .29)):
            block((x + a, y + b, .292), (w, h, .018), dark(), .004)
        block((x, y, .29), (.012, .29, .008), dark(), .002)
        block((x, y, .282), (.29, .29, .002), glass, 0)
        china, blue = plain('paint-china', '#dcd9cc', .15), plain('paint-chinablue', '#33547e', .25)
        base = y + .009
        if s < 0:  # a teapot with its cups above, rice bowls and plates below
            body = lambda t: (.028, .05, .055, .045, .024)[min(4, int(t * 4.99))]
            tube([(x - .05, base + k * .022, .17) for k in range(5)], body, china, 18)
            tube([(x - .05, base + .089, .17), (x - .05, base + .105, .17)], .012, blue, 12)
            tube(smooth([(x - .005, base + .03, .17), (x + .025, base + .055, .17), (x + .04, base + .085, .17)]), .007, china, 8)
            ring((x - .11, base + .05, .17), .022, .006, china, 'xy', 16)
            for h, wide in ((.018, .0535), (.066, .0465)):
                ring((x - .05, base + h, .17), wide, .0026, blue, 'xz', 28)
            for k in range(9):  # sprigs round the belly
                a = -1.4 + k * .35
                tube([(x - .05 + math.sin(a) * .055, base + .034 + .014 * (k % 2), .17 + math.cos(a) * .055), (x - .05 + math.sin(a) * .059, base + .042 + .014 * (k % 2), .17 + math.cos(a) * .059)], .006, blue, 7)
            for cx in (x + .07, x + .12):
                tube([(cx, base, .2), (cx, base + .042, .2)], lambda t: .015 + .01 * t, china, 16)
                ring((cx, base + .03, .2), .022, .0022, blue, 'xz', 18)
            for k in range(5):
                tube([(x - .08, y - .192 + k * .011, .18), (x - .08, y - .185 + k * .011, .18)], lambda t: .045 + .022 * t, china, 22)
                ring((x - .08, y - .185 + k * .011, .18), .067, .0018, blue, 'xz', 24)
            for k in range(3):
                tube([(x + .07, y - .19 + k * .025, .17), (x + .07, y - .15 + k * .025, .17)], lambda t: .025 + .02 * t, china, 18)
                ring((x + .07, y - .15 + k * .025, .17), .045, .0022, blue, 'xz', 20)
        else:  # biscuit tins, jars of buttons and a tall flask
            block((x - .06, base + .045, .17), (.1, .09, .09), plain('paint-tin', '#8a3b2c', .4, .3), .008, .2)
            block((x - .06, base + .045, .218), (.06, .045, .002), card(), 0, .2)
            block((x - .06, base + .094, .17), (.106, .012, .096), steel(), .004, .2)
            for k in range(5):
                ring((x + .07, base + .02 + k * .022, .18), .0368, .0022, steel(), 'xz', 24)
            tube([(x + .07, base, .18), (x + .07, base + .115, .18), (x + .07, base + .15, .18)], lambda t: (.036, .036, .02)[min(2, int(t * 2.99))], plain('paint-flask', '#3d6a55', .2, .2), 18)
            tube([(x + .07, base + .15, .18), (x + .07, base + .17, .18)], .024, steel(), 14)
            for i, cx in enumerate((x - .09, x - .01, x + .08)):
                tall = (.07, .1, .055)[i]
                tube([(cx, y - .192, .19), (cx, y - .192 + tall, .19)], .032, plain(('paint-jar', 'paint-tinblue', 'paint-jar')[i], ('#9a7b3a', '#3f5f74', '#6c3f52')[i], .25), 16)
                tube([(cx, y - .192 + tall, .19), (cx, y - .192 + tall + .014, .19)], .034, rust(), 16)
        tube([(x - s * .128, y, .3), (x - s * .128, y, .318)], .01, brass(), 10)
        for h in (-.13, .13):
            block((x + s * .168, y + h, .303), (.012, .05, .006), rust(), .001)
    for x in (-.3, .3):
        tube([(x, 1.36, .004), (x, 1.5, .24)], .008, iron(), 6)
        tube([(x, 1.36, .004), (x, 1.505, .004)], .008, iron(), 6)
    # Joiner's work: a stepped cornice with dentils, a waist mould, turned drops and a shaped apron.
    block((0, y + .238, .155), (.775, .018, .312), wood(), .007)
    block((0, y + .198, .296), (.73, .016, .014), wood(), .006)
    for k in range(29):
        block((-.35 + k * .025, y + .184, .297), (.012, .013, .011), dark(), .002)
    tube([(-.362, y - .212, .288), (.362, y - .212, .288)], .009, wood(), 10)
    for k in range(48):
        x = -.35 + k * .0149
        drop = .016 + .03 * (math.sin(math.pi * ((k / 48 * 2) % 1)) ** 2 if 3 < k < 44 else .9)
        block((x, y - .212 - drop / 2, .28), (.0152, drop, .012), dark(), .001)
    for x in (-.36, .36):
        for dy, side in ((y - .235, 1), (y + .272, -1)):
            tube([(x, dy - .02 + .008 * k, .29) for k in range(6)], lambda t: (.006, .014, .017, .012, .006, .01)[min(5, int(t * 5.99))], dark(), 14)
    # Shelf paper with a cut scalloped edge, curling where it has lifted.
    paper = plain('paper-shelf', '#c9bd97', .9)
    for h, x0, x1 in ((.0, -.34, -.012), (.0, .012, .34), (-.19, -.34, -.012), (-.19, .012, .34)):
        curl = lambda u: .012 * max(0, u - .82) / .18 if x0 > 0 and h == 0 else 0
        sheet(lambda u, v: (x0 + u * (x1 - x0), y + h + .0105 - v * (.014 + .012 * abs(math.sin(u * math.pi * 14))) + curl(u), .2795 + .006 * v + curl(u)), 112, 2, paper)
    # One pane cracked across and held with a strip of gummed paper.
    pale_edge = plain('glass-crack', '#e8efec', .3)
    for run in (((.052, .11), (.1, .04), (.128, .045), (.19, -.02), (.24, -.075), (.305, -.12)), ((.128, .045), (.15, .09), (.19, .145)), ((.19, -.02), (.172, -.08), (.18, -.145))):
        tube([(a, y + b, .2845) for a, b in run], .0009, pale_edge, 3, False)
    block((.135, y + .042, .2852), (.12, .026, .001), plain('paper-gummed', '#b79c6b', .8), 0, lean=.55)
    for x in (-.176, .176):  # an escutcheon and a key left in one door
        block((x + math.copysign(.135, -x), y - .045, .303), (.02, .034, .003), brass(), .001)
    tube([(.042, y - .045, .303), (.042, y - .045, .335)], .0045, iron(), 8)
    ring((.042, y - .066, .337), .014, .0035, iron(), 'xy', 14)
    folds(-.18, y + .23 + .02, .15, .29, .23, 5, r)
    folds(.14, y + .25, .15, .25, .22, 3, r)
    block((.14, y + .385, .15), (.19, .08, .18), cloth('cardboard'), .008, .2)
