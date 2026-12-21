# Original sundry store (Wah Sing), built from scratch in Blender after public/references/blue3.jpg.
# blender -b -P build.py -- <outdir> [samples]    (run labels.py first, or use make.sh)
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shopkit import *
out, samples = start(11)
W, D, H = 3.2, 3.8, 2.75   # width, depth, height in metres; street at y = 0, shop goes to +y; +x is the viewer's right

ceil = scanmat('plastered_wall', .5, (.4, .36, .28))
def painted(name, tiles, tint=(1, 1, 1), rough=.7, metal=0):
    m = image_mat(name if tint == (1, 1, 1) else '%s_%.2f' % (name, tint[0]), os.path.join(SHOP, name + '.png'), tint, rough)
    m['tiles'] = tiles; m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = metal
    return m
dark = painted('mahogany', 1.4, rough=.4)
plank = scanmat('weathered_brown_planks', .9, (.55, .42, .3))
sign = image_mat('signface', os.path.join(SHOP, 'sign_store.png'), rough=.35)
steel = plain('steel', (.32, .32, .32), .3, 1); iron = plain('iron', (.04, .04, .04), .5, .6)
alum = painted('steel', 1.2, rough=.34, metal=.45)
formica = image_mat('top', os.path.join(SHOP, 'top.png'), (.74, .7, .6), .3)
black = plain('bakelite', (.012, .012, .012), .18); cream = plain('cream', (.62, .58, .46), .4)

# shell: each wall and the floor is one quad with its own quarter of walls.png (wear.py), so stains never repeat
walls = image_mat('walls', os.path.join(SHOP, 'walls.png'), rough=.72)
def quad(name, pts, qx, qy):
    e = 1.5 / 2048; u0, v0, u1, v1 = qx * .5 + e, (1 - qy) * .5 + e, qx * .5 + .5 - e, (1 - qy) * .5 + .5 - e
    me = bpy.data.meshes.new(name); me.from_pydata(pts, [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name='UVMap').data
    for i, c in enumerate(((u0, v0), (u1, v0), (u1, v1), (u0, v1))): uv[i].uv = c
    return link(name, me, walls)
x = W / 2 - .008; D0 = D; D = D - .008   # just inside the building's own walls, which share these planes in the game
shell = [quad('shellBack', [(-x, D, 0), (x, D, 0), (x, D, H), (-x, D, H)], 0, 0),
         quad('shellLeft', [(-x, 0, 0), (-x, D, 0), (-x, D, H), (-x, 0, H)], 1, 0),
         quad('shellRight', [(x, D, 0), (x, 0, 0), (x, 0, H), (x, D, H)], 0, 1),
         quad('shellFloor', [(-x, 0, .002), (x, 0, .002), (x, D, .002), (-x, D, .002)], 1, 1)]
D = D0
box('ceiling', (0, D / 2, H + .05), (W + .1, D, .1), ceil)
box('fascia', (0, .03, 2.76), (W + .1, .04, .5), scanmat('weathered_brown_planks', .9, (.16, .2, .18)))   # thin, above the gate's cut band
for s in (-1, 1): box('rail', (s * (W / 2 - .012), D / 2, 1.02), (.02, D, .035), dark)
box('railB', (0, D - .014, 1.02), (W, .025, .035), dark)

# The goods cabinet of blue3: a dark wooden case, five shelves, neat stacks of cartons with gaps between.
CX, CW, CB, CT = -.42, 1.5, .98, 2.5
box('caseBack', (CX, D - .02, (CB + CT) / 2), (CW, .025, CT - CB), painted('mahogany', 1.4, (.6, .58, .55), .7))
for x in (CX - CW / 2, CX - .1, CX + CW / 2): box('caseSide', (x, D - .14, (CB + CT) / 2), (.045, .27, CT - CB + .04), dark, bevel=.004)
levels = [1.0, 1.3, 1.6, 1.9, 2.2]
for z in levels + [CT]: box('caseShelf', (CX, D - .14, z), (CW, .27, .028), dark, bevel=.003)
for z in levels: box('lip', (CX - .42, D - .28, z), (.66, .012, .03), alum)   # aluminium shelf edges on the left bay

def stack(x, z, cell, cols, rows, w=.105, h=.048, gap=.004, short=True):
    for c in range(cols):
        n = max(1, rows - (random.randint(0, 2) if short else 0))
        for k in range(n):
            label_box('carton', (x + c * (w + gap) + random.uniform(-.003, .003), D - .2 + random.uniform(-.008, .008), z + .016 + h / 2 + k * (h + .001)), (w, .075, h), cell, rot=random.uniform(-.03, .03), bevel=.003)

def parcel(x, z, w, h, n=1):
    for k in range(n):
        label_box('parcel', (x + random.uniform(-.01, .01), D - .17, z + .016 + h / 2 + k * (h + .002)), (w, .18, h), 'kraft', rot=random.uniform(-.04, .04), bevel=.008)

# A turned shape from (radius, height) rings, for bottles, the thermos and jars.
def lathe(name, loc, rings, mat, seg=12):
    verts, faces = [], []
    for r, z in rings:
        for i in range(seg): a = 2 * math.pi * i / seg - math.pi * 1.5; verts.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(len(rings) - 1):
        for i in range(seg): q = j * seg; faces.append((q + i, q + (i + 1) % seg, q + seg + (i + 1) % seg, q + seg + i))
    faces.append(tuple(range(seg))[::-1]); faces.append(tuple(range((len(rings) - 1) * seg, len(rings) * seg)))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.uv_layers.new(name='UVMap')
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    o = link(name, me, mat); o.location = loc
    return o

def tin(x, y, z, cell, r=.043, h=.11):
    lathe('tin', (x, y, z), [(r * .93, 0), (r, .005), (r, h - .005), (r * .93, h)], alum, 10); wrap('tinl', (x, y, z + h / 2), r + .0012, h * .76, cell, seg=10)

def bottle(x, y, z, cell, liquid, r=.031, h=.15):
    m = plain('liq_%d' % liquid, [(.05, .018, .008), (.02, .08, .03), (.42, .15, .01)][liquid], .08)
    lathe('bottle', (x, y, z), [(r, .004), (r, h * .26), (r * .9, h * .42), (r, h * .72), (.015, h * 1.06), (.012, h * 1.38)], m, 8)
    cyl('cap', (x, y, z + h * 1.4), .0145, .012, plain('cap', (.45, .03, .02), .4, .6), seg=8)
    wrap('botl', (x, y, z + h * .5), r + .0012, h * .36, cell, seg=8)

L, R = CX - CW / 2 + .09, CX - .04   # left and right bays
# top shelf: white packs in a block on the right, parcels of brown paper beside them
stack(L, 2.2, 'pk_white', 5, 5, short=False); parcel(R + .42, 2.2, .34, .075, 3); stack(R + .02, 2.2, 'pk_maroon', 2, 4)
# tall white and green columns
stack(L, 1.9, 'pk_green', 3, 5); stack(L + .34, 1.9, 'pk_white', 3, 4); stack(R + .08, 1.9, 'pk_red', 1, 5, short=False); stack(R + .2, 1.9, 'pk_gold', 3, 3); parcel(R + .62, 1.9, .14, .11)
# red and white rows
stack(R + .04, 1.6, 'pk_red', 3, 4); stack(R + .37, 1.6, 'pk_maroon', 3, 3)
for k, c in enumerate(('tin_milk', 'tin_milk', 'tin_malt', 'tin_fish', 'tin_fish')): tin(L + .02 + k * .115, D - .17 + random.uniform(-.02, .02), 1.614, c)
# gold and white stacks
stack(R + .41, 1.3, 'pk_gold', 3, 5, short=False); stack(R + .01, 1.3, 'pk_purple', 1, 3); stack(R + .15, 1.3, 'pk_soap', 2, 5)
stack(L, 1.3, 'pk_blue', 2, 3); stack(L + .24, 1.3, 'pk_white', 2, 4); stack(L + .48, 1.3, 'pk_red', 2, 2)
# bottom shelf: odds and ends
for k in range(5): tin(L + .02 + k * .12, D - .17, 1.014, random.choice(['tin_tea', 'tin_bisc', 'tin_oil']), .046, random.uniform(.09, .14))
for k in range(5): bottle(R + .1 + k * .13, D - .16, 1.014, 'bot_sauce', 0)

# electric board with a red scroll, the tear-off calendar and a wooden clock (right of the case)
box('board', (.56, D - .03, 1.9), (.36, .05, 1.2), plain('boardgrey', (.2, .2, .17), .55, .4), bevel=.008)
sheet('scroll', (.56, D - .062, 2.03), .27, .82, atlas(), rect=uvrect('scroll'))
for z in (2.45, 1.61): cyl('rollEnd', (.56, D - .07, z), .012, .31, dark, axis='X', seg=8)
sheet('switches', (.56, D - .058, 1.45), .26, .3, atlas(), rect=uvrect('switches'))
cyl('plug', (.52, D - .09, 1.37), .032, .05, black, axis='Y', seg=12)
pipe = plain('pipe', (.25, .22, .16), .4, .8)
for a, b in (((.52, D - .1, 1.37), (.5, D - .12, 1.0)), ((.76, D - .02, 2.7), (.76, D - .02, 1.1)), ((.76, D - .02, 1.1), (1.1, D - .02, 1.1)), ((-.45, D - .03, 2.68), (.76, D - .03, 2.68))):
    rod('conduit', a, b, .014, pipe)
box('calBack', (.98, D - .02, 1.86), (.27, .02, .56), plain('calred', (.4, .02, .02), .6))
sheet('calendar', (.98, D - .035, 1.9), .26, .42, atlas(), rect=uvrect('calendar'))
box('clock', (1.3, D - .035, 2.3), (.36, .06, .36), plain('clockwood', (.03, .015, .01), .3), bevel=.012)
sheet('clockface', (1.3, D - .068, 2.3), .3, .3, atlas(), rect=uvrect('clock'))

# Counter in front of the case: dark wood with a cream formica top, the black rotary telephone and paper clutter.
KX, KY, KW = .3, 2.05, 1.6
box('counterBase', (KX, KY + .03, .43), (KW - .08, .5, .86), dark, bevel=.006)
panel = painted('mahogany', 1.4, (.6, .58, .55), .45)
for k in range(3): box('panel', (KX - .5 + k * .5, KY - .225, .45), (.42, .012, .6), panel, bevel=.004)
box('counterEdge', (KX, KY, .885), (KW, .62, .05), dark, bevel=.008)
box('counterSlab', (KX, KY, .912), (KW - .05, .57, .012), dark)
T = .922
x0, x1, y0, y1 = KX - KW / 2 + .025, KX + KW / 2 - .025, KY - .285, KY + .285
me = bpy.data.meshes.new('counterTop'); me.from_pydata([(x0, y0, .919), (x1, y0, .919), (x1, y1, .919), (x0, y1, .919)], [], [(0, 1, 2, 3)])
for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): (me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')).data[i].uv = c
top = link('counterTop', me, formica)
PX = KX - .52
box('phoneFoot', (PX, KY - .02, T + .03), (.2, .2, .06), black, bevel=.022)
box('phoneTop', (PX, KY + .02, T + .085), (.13, .13, .07), black, bevel=.028, tilt=-.25)
cyl('dial', (PX, KY - .085, T + .075), .052, .014, alum, axis='Y', seg=20); cyl('dialHub', (PX, KY - .095, T + .075), .022, .012, cream, axis='Y')
for k in range(10): cyl('hole', (PX + .037 * math.cos(k * .55 + .6), KY - .094, T + .075 + .037 * math.sin(k * .55 + .6)), .0075, .006, black, axis='Y', seg=6)
box('handset', (PX, KY + .02, T + .155), (.22, .045, .038), black, bevel=.015)
for s in (-1, 1): cyl('earpiece', (PX + s * .105, KY + .02, T + .14), .036, .045, black, seg=12, bevel=.008)
redlid = plain('redlid', (.45, .03, .02), .35, .4)
tin(KX + .16, KY - .03, T, 'tin_malt', .045, .12); cyl('lid', (KX + .16, KY - .03, T + .128), .047, .02, redlid, seg=16)
cyl('basket', (KX + .34, KY - .06, T + .035), .05, .07, scanmat('weathered_brown_planks', 4, (.9, .65, .4)), seg=14, r2=.065)
for k in range(6): box('bill', (KX + .55 + random.uniform(-.03, .03), KY - .02 + random.uniform(-.03, .03), T + .004 + k * .006), (.2, .15, .004), plain(['bill_w', 'bill_p'][k % 2], [(.7, .68, .6), (.65, .35, .32)][k % 2], .8), rot=random.uniform(-.4, .4))
rod('spike', (KX + .6, KY, T), (KX + .6, KY, T + .18), .003, steel, 6)
cyl('jar', (KX - .2, KY + .17, T + .09), .068, .18, glass(), seg=16)
for j in range(16): cyl('sweet', (KX - .2 + random.uniform(-.04, .04), KY + .17 + random.uniform(-.04, .04), T + .012 + j * .008), .016, .012, plain('sweet%d' % (j % 3), [(.4, .12, .05), (.55, .38, .08), (.45, .08, .08)][j % 3], .35), seg=8)
cyl('jarlid', (KX - .2, KY + .17, T + .19), .072, .022, redlid, seg=16)

# Counter clutter: abacus, flask, enamel mug, newspaper and bills.
wood2 = painted('mahogany', 3.0, (1.0, .9, .75), .35)
AX, AY = KX - .14, KY - .14
for dy in (-.075, .075): box('abFrame', (AX, AY + dy, T + .014), (.36, .016, .022), wood2, rot=0, bevel=.003)
for dx in (-.18, .18): box('abEnd', (AX + dx, AY, T + .014), (.016, .166, .022), wood2, bevel=.003)
box('abBar', (AX, AY + .032, T + .016), (.35, .009, .016), wood2)
bead = plain('bead', (.035, .014, .008), .25)
for k in range(13):
    x = AX - .156 + k * .026
    rod('abRod', (x, AY - .07, T + .014), (x, AY + .07, T + .014), .0016, iron, 4)
    up = random.randint(0, 4)
    for j in range(5): cyl('bead', (x, AY - .06 + j * .0115 + (.022 if j >= 5 - up else 0), T + .016), .0115, .0095, bead, axis='Y', seg=8)
    for j in range(2): cyl('bead', (x, AY + .045 + j * .0115 + (.007 if j else 0), T + .016), .0115, .0095, bead, axis='Y', seg=8)
TX, TY = KX + .5, KY + .14
lathe('flask', (TX, TY, T), [(.062, 0), (.065, .012), (.065, .03)], alum, 16)
wrap('flaskBody', (TX, TY, T + .15), .0625, .24, 'thermos', seg=18)
lathe('flaskTop', (TX, TY, T + .27), [(.064, 0), (.05, .03), (.028, .04), (.028, .06), (.034, .062), (.032, .105), (.02, .11)], alum, 16)
for a, b in (((TX + .06, TY, T + .25), (TX + .105, TY, T + .24)), ((TX + .105, TY, T + .24), (TX + .105, TY, T + .1)), ((TX + .105, TY, T + .1), (TX + .062, TY, T + .08))): rod('flaskHandle', a, b, .008, alum, 8)
enamel = plain('enamel', (.66, .66, .6), .15); blue = plain('enamelblue', (.02, .05, .2), .2)
MX, MY = KX + .12, KY - .17
lathe('mug', (MX, MY, T), [(.036, 0), (.04, .008), (.042, .085)], enamel, 16); lathe('mugRim', (MX, MY, T + .083), [(.0435, 0), (.0435, .007), (.037, .007)], blue, 16)
for a, b in (((MX + .04, MY, T + .07), (MX + .068, MY, T + .06)), ((MX + .068, MY, T + .06), (MX + .068, MY, T + .03)), ((MX + .068, MY, T + .03), (MX + .04, MY, T + .018))): rod('mugHandle', a, b, .0055, enamel, 6)
def flat_paper(cell, x, y, w, h, z, turn):
    o = sheet('paper', (x, y, z), w, h, atlas(), rect=uvrect(cell)); o.rotation_euler = (-math.pi / 2, 0, turn)
flat_paper('news', KX - .28, KY + .08, .3, .225, T + .012, .14); box('newsFold', (KX - .28, KY + .08, T + .006), (.29, .215, .01), plain('newsedge', (.5, .47, .4), .9), rot=.14)
for k in range(3): flat_paper('bill', KX + .37 + random.uniform(-.02, .02), KY - .14 + random.uniform(-.02, .02), .085, .16, T + .002 + k * .0015, random.uniform(-.5, .5))
for k in range(7): cyl('coin', (KX - .38 + random.uniform(-.06, .06), KY - .18 + random.uniform(-.03, .03), T + .002), .012, .003, plain('brass', (.45, .3, .08), .3, .8), seg=10)

# The keeper's chair and account book behind the counter (the seated figure is added by the game).
cx, cy = .3, 2.72
box('seat', (cx, cy, .55), (.36, .34, .04), plank, bevel=.008)
for sx in (-1, 1):
    for sy in (-1, 1): rod('chairLeg', (cx + sx * .15, cy + sy * .14, .54), (cx + sx * .17, cy + sy * .16, 0), .016, dark, 6)
    rod('chairPost', (cx + sx * .15, cy + .15, .55), (cx + sx * .16, cy + .2, .98), .016, dark, 6)
box('chairBack', (cx, cy + .197, .93), (.36, .025, .09), plank, bevel=.006)
box('ledger', (KX + .25, KY + .13, T + .008), (.21, .15, .016), plain('ledgerred', (.16, .02, .015), .5), rot=-.1, bevel=.004)
box('ledgerPage', (KX + .25, KY + .13, T + .017), (.19, .135, .003), plain('ledgerpage', (.55, .5, .38), .9), rot=-.1)

# Stainless drinks cabinet on the left wall (the fridge at the left edge of blue3): wire racks, sliding glass.
FX, FY, FW = -W / 2 + .2, 2.35, 1.15
inner = plain('fridgein', (.11, .12, .11), .5)
box('fridgeBase', (FX, FY, .3), (.4, FW, .6), alum, bevel=.008)
for k in range(9): box('vent', (FX + .202, FY - .2 + k * .05, .16), (.004, .022, .16), inner)
box('fridgeTop', (FX, FY, 2.14), (.4, FW, .14), alum, bevel=.008)
sheet('drinks', (FX + .204, FY, 2.14), .72, .11, atlas(), '+x', rect=uvrect('drinks'))
box('fridgeBack', (-W / 2 + .02, FY, 1.34), (.03, FW, 1.48), inner)
for y in (FY - FW / 2 + .015, FY + FW / 2 - .015): box('mullion', (FX + .19, y, 1.34), (.03, .035, 1.48), alum, bevel=.004)
box('fridgeEndL', (FX - .02, FY + FW / 2 - .012, 1.34), (.36, .016, 1.46), alum)
box('fridgeEnd', (FX, FY - FW / 2 + .012, 1.34), (.38, .006, 1.46), glass())
for s, (y, dx) in enumerate(((FY - .265, .19), (FY + .265, .178))):   # two sliding doors, one in front of the other
    box('pane', (FX + dx, y, 1.34), (.004, .55, 1.4), glass())
    for z in (.625, 2.055): box('doorRail', (FX + dx, y, z), (.012, .56, .03), alum)
    for e in (-.275, .275): box('doorSide', (FX + dx, y + e, 1.34), (.012, .018, 1.43), alum)
    box('handle', (FX + dx + .014, y + (.22 if s == 0 else -.22), 1.3), (.012, .016, .22), iron, bevel=.004)
sheet('prices', (FX + .199, FY - .27, 1.47), .3, .075, atlas(), '+x', rect=uvrect('prices'), roll=.03)
china = plain('china', (.55, .54, .48), .18)
for s, z in enumerate((.63, .98, 1.34, 1.7)):
    for k in range(8): rod('wire', (FX - .17 + k * .05, FY - FW / 2 + .02, z - .004), (FX - .17 + k * .05, FY + FW / 2 - .02, z - .004), .0028, steel, 4)
    rod('wireF', (FX + .17, FY - FW / 2 + .02, z - .004), (FX + .17, FY + FW / 2 - .02, z - .004), .006, steel, 6)
    y = FY - FW / 2 + .085
    while y < FY + FW / 2 - .06:
        if random.random() < .08: y += .08; continue
        if s < 2:
            kind = ('bot_soda', 0) if s == 0 else random.choice([('bot_soda', 2), ('bot_soda', 2), ('bot_sauce', 0)])
            for row in (.09, .015, -.06): 
                if row == .09 or random.random() < .6: bottle(FX + row + random.uniform(-.008, .008), y + random.uniform(-.006, .006), z, *kind)
            y += .075
        elif s == 2:
            if y < FY - .2: tin(FX + .03, y + .045, z, 'tin_bisc', .085, .17); y += .2
            else: tin(FX + .08 + random.uniform(-.015, .015), y, z, 'tin_milk' if y < FY + .2 else 'tin_malt', .043, .1); y += .098
        else:
            for j in range(random.randint(2, 4)): lathe('cup', (FX + .07, y, z + j * .04), [(.026, 0), (.036, .006), (.041, .06), (.038, .06)], china, 9)
            y += .1

# Plank shelves on the right wall: tins, soap, parcels, a gap here and there; crates and a sack below.
for z in (1.15, 1.55, 1.95):
    box('rshelf', (W / 2 - .13, 2.35, z), (.25, 2.0, .028), plank, bevel=.003)
    for y in (1.45, 2.35, 3.25): rod('brk', (W / 2 - .01, y, z - .17), (W / 2 - .22, y, z - .015), .008, iron, 6)
    y = 1.45
    while y < 3.25:
        k = random.random()
        if k < .45: tin(W / 2 - .15, y, z + .014, random.choice(['tin_tea', 'tin_bisc', 'tin_fish', 'tin_milk'])); y += .11
        elif k < .68:
            for j in range(random.randint(1, 4)): label_box('soap', (W / 2 - .14, y + .03, z + .04 + j * .052), (.1, .14, .05), random.choice(['pk_soap', 'pk_blue']), bevel=.005)
            y += .18
        elif k < .85: bottle(W / 2 - .14, y, z + .014, 'bot_sauce', 0); y += .09
        else: y += .2
for y, z, s in ((1.5, .17, .34), (1.92, .17, .34), (1.7, .5, .3)):
    box('crate', (W / 2 - .2, y, z), (.34, s + .04, s - .04), plank, rot=random.uniform(-.08, .08), bevel=.006)
    for j in range(3): box('slat', (W / 2 - .38, y, z - .09 + j * .09), (.008, s + .05, .05), plank)

# Stock on the floor along the walls: rice sacks, crates of empties and biscuit cartons.
burlap = plain('sackcloth', (.15, .11, .055), .95); rice = plain('rice', (.72, .68, .55), .8)
def sack(x, y, r, h, open_top):
    rings = [(r * .8, 0), (r, h * .14), (r * 1.03, h * .4), (r * .94, h * .72), (r * .8, h * .9), (r * .86, h)]
    if not open_top: rings[-2:] = [(r * .6, h * .9), (r * .14, h * 1.0), (r * .24, h * 1.1)]
    o = lathe('sack', (x, y, 0), rings, burlap, 16)
    for v in o.data.vertices:
        k = 1 + random.uniform(-.06, .06); v.co.x *= k; v.co.y *= k
    if open_top:
        lathe('sackLip', (x, y, h - .02), [(r * .86, 0), (r * .93, .012), (r * .9, .03), (r * .82, .022)], burlap, 16)
        lathe('rice', (x, y, h - .02), [(r * .83, 0), (r * .5, .022), (.02, .035)], rice, 16)
        lathe('scoop', (x + .04, y - .03, h + .012), [(.028, 0), (.036, .05)], alum, 8)
sack(W / 2 - .17, 2.55, .15, .52, True); sack(W / 2 - .17, 2.9, .14, .44, False)
crate_red = plain('craterred', (.28, .03, .02), .45); glassdark = plain('liq_1', (.02, .08, .03), .08)
def crate(x, y, z, filled):
    w, d, h = .26, .38, .2
    box('crBase', (x, y, z + .01), (w, d, .02), crate_red)
    for s in (-1, 1):
        for zz in (.06, .17): box('crSide', (x + s * w / 2, y, z + zz), (.014, d, .04), crate_red, bevel=.004); box('crEnd', (x, y + s * d / 2, z + zz), (w, .014, .04), crate_red, bevel=.004)
        for t in (-1, 1): box('crPost', (x + s * w / 2, y + t * d / 2, z + h / 2), (.022, .022, h), crate_red)
    for i in range(3):
        for j in range(5):
            if filled or random.random() < .5: lathe('empty', (x - .08 + i * .08, y - .144 + j * .072, z + .02), [(.028, 0), (.028, .12), (.012, .2), (.014, .235)], glassdark, 7)
crate(-W / 2 + .16, 1.36, 0, True); crate(-W / 2 + .16, 1.36, .2, False)
def carton(x, y, z, w, d, h, rot):
    face = -1 if x > 0 else 1
    o = box('carton_box', (x, y, z + h / 2), (w, d, h), plain('cardboard', (.3, .18, .08), .85), rot=rot, bevel=.006)
    sheet('cartonPrint', (x + face * math.cos(rot) * (w / 2 + .002), y + face * math.sin(rot) * (w / 2 + .002), z + h / 2), d * .86, d * .86 * 100 / 512, atlas(), '-x' if face < 0 else '+x', rect=uvrect('carton')).rotation_euler = (0, 0, rot)
carton(W / 2 - .19, 3.3, 0, .34, .42, .26, .04); carton(W / 2 - .18, 3.28, .26, .3, .36, .22, -.09)
carton(-W / 2 + .2, 3.35, 0, .34, .4, .3, -.05); carton(-W / 2 + .19, 3.33, .3, .28, .34, .2, .11)

# A bare bulb under an enamel shade over the counter.
rod('flex', (.55, 1.95, H), (.55, 1.95, 2.3), .004, iron, 5)
lathe('shade', (.55, 1.95, 2.22), [(.15, 0), (.12, .045), (.05, .085), (.022, .1)], plain('shade', (.02, .09, .06), .2), 18)
lathe('shadeIn', (.55, 1.95, 2.219), [(.022, .09), (.05, .08), (.115, .042), (.145, .001)], plain('china', (.55, .54, .48), .18), 18)
lathe('bulb', (.55, 1.95, 2.17), [(.004, 0), (.03, .02), (.034, .045), (.016, .085)], plain('bulbglow', (1, .8, .5), .3, emit=(1, .75, .42), emit_strength=6), 10)

pipe = plain('pipe', (.25, .22, .16), .4, .8)
# The doorway shrine to the earth god, with its incense and oranges.
sx_, sy_ = -W / 2 + .11, .72
red = plain('shrinered', (.32, .012, .008), .45); gold = plain('gold', (.6, .4, .08), .3, .8)
box('shrineBack', (sx_ - .07, sy_, .2), (.02, .24, .36), red, bevel=.004)
for dy in (-.11, .11): box('shrineSide', (sx_ - .02, sy_ + dy, .18), (.11, .018, .32), red, bevel=.004)
box('shrineRoof', (sx_ - .01, sy_, .38), (.15, .28, .03), red, bevel=.008); box('shrineRidge', (sx_ - .02, sy_, .405), (.1, .24, .02), gold, bevel=.005)
box('shrineBase', (sx_, sy_, .02), (.17, .28, .04), red, bevel=.006)
u0, v0, u1, v1 = uvrect('scroll'); sheet('shrineSign', (sx_ - .058, sy_, .25), .17, .17, atlas(), '+x', rect=(u0, v1 - (v1 - v0) * .29, u1, v1 - (v1 - v0) * .02))
lathe('censer', (sx_ + .03, sy_, .04), [(.028, 0), (.038, .04), (.042, .055)], gold, 10)
for k in range(5): rod('joss', (sx_ + .03 + random.uniform(-.012, .012), sy_ + random.uniform(-.015, .015), .09), (sx_ + .03 + random.uniform(-.03, .03), sy_ + random.uniform(-.03, .03), .23), .0016, red, 4)
orange = plain('orange', (.75, .26, .008), .45)
for dx, dy, dz in ((.04, -.085, .07), (.04, .085, .07)): lathe('orange', (sx_ + dx, sy_ + dy, dz - .03), [(.012, 0), (.028, .012), (.032, .03), (.026, .05), (.008, .058)], orange, 8)

# A small wall fan over the shelves' end.
FAx, FAy, FAz = W / 2 - .13, .95, 2.28
box('fanMount', (W / 2 - .02, FAy, FAz), (.04, .09, .12), cream, bevel=.01)
rod('fanArm', (W / 2 - .03, FAy, FAz), (FAx + .03, FAy, FAz), .018, cream, 8)
cyl('fanMotor', (FAx, FAy, FAz), .045, .09, cream, axis='X', seg=12, bevel=.008)
for x_, rr in ((FAx - .1, .14), (FAx - .075, .165), (FAx - .05, .14)):
    for k in range(20):
        a, b = k * math.pi / 10, (k + 1) * math.pi / 10
        rod('fanRing', (x_, FAy + rr * math.cos(a), FAz + rr * math.sin(a)), (x_, FAy + rr * math.cos(b), FAz + rr * math.sin(b)), .0022, steel, 4)
for k in range(14):
    a = k * math.pi / 7
    rod('fanSpoke', (FAx - .108, FAy, FAz), (FAx - .075, FAy + .165 * math.cos(a), FAz + .165 * math.sin(a)), .0016, steel, 4)
for k in range(3):
    a = k * math.tau / 3 + .3
    o = box('fanBlade', (FAx - .072, FAy + .07 * math.cos(a), FAz + .07 * math.sin(a)), (.006, .1, .07), plain('fanblue', (.08, .2, .28), .3), tilt=a, bevel=.002)

# Cable runs across the ceiling.
for a_, b_ in (((-1.2, .2, H - .012), (-1.2, 3.75, H - .012)), ((-1.2, 1.9, H - .012), (-.6, 1.9, H - .012)), ((.6, 1.9, H - .012), (.55, 1.95, H - .012)), ((1.3, 3.75, H - .012), (1.3, .2, H - .012))): rod('cable', a_, b_, .009, pipe, 6)

# Snacks: puffed foil bags with crimped ends, stapled down strings from a wire by the door.
gloss = image_mat('atlas_gloss', os.path.join(SHOP, 'atlas.png'), (.99, .99, .99), .3)
def pouch(cell, loc, w, h, t, roll=0, turn=0, nu=8, nv=12):
    u0, v0, u1, v1 = uvrect(cell); verts, faces, uvs = [], [], []
    ph = random.random() * 6
    for side in (-1, 1):
        base = len(verts)
        for j in range(nv + 1):
            v = j / nv; vv = min(1, max(0, (v - .07) / .86))
            for i in range(nu + 1):
                u = i / nu
                d = t * (math.sin(math.pi * u) ** .5) * (math.sin(math.pi * vv) ** .6 if 0 < vv < 1 else 0)
                crinkle = math.sin(u * 19 + v * 7 + ph) * math.sin(v * 23 - u * 5 + ph * 2) * .0028 * (1 if 0 < i < nu and 0 < j < nv else 0)
                x = (u - .5) * w * (1 - .09 * math.sin(math.pi * vv))
                verts.append((x, side * (d + .0006) + crinkle, (v - .5) * h))
                uvs.append((u0 + (u1 - u0) * (u if side < 0 else 1 - u), v0 + (v1 - v0) * v))
        for j in range(nv):
            for i in range(nu):
                a = base + j * (nu + 1) + i; q = (a, a + 1, a + nu + 2, a + nu + 1)
                faces.append(q if side < 0 else q[::-1])
    me = bpy.data.meshes.new('pouch'); me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name='UVMap').data
    for p in me.polygons:
        p.use_smooth = True
        for li in p.loop_indices: uv[li].uv = uvs[me.loops[li].vertex_index]
    o = link('snack', me, gloss); o.location = loc; o.rotation_euler = (0, roll, turn)
    return o

rod('line', (-W / 2, .75, 2.36), (W / 2, .75, 2.34), .003, iron, 5)
for x, cell, n, w, h in ((-1.43, 'snack_a', 4, .17, .22), (-1.22, 'snack_b', 3, .15, .2), (-1.02, 'snack_c', 4, .13, .17), (1.2, 'snack_d', 3, .16, .21), (1.42, 'snack_a', 4, .13, .17)):
    z = 2.3
    rod('string', (x, .75, 2.36), (x, .75, z - n * h * .84), .0018, iron, 4)
    for k in range(n):
        pouch(cell, (x + random.uniform(-.015, .015), .75 - .022 - k * .002, z - h / 2 - k * h * .84), w, h, .022, random.uniform(-.09, .09), random.uniform(-.25, .25))
for i, x in enumerate((-.82, -.66, -.5, -.3, .18, .36, .52, .7, .9)):
    cell = ('snack_c', 'snack_c', 'snack_b', 'snack_d', 'snack_a', 'snack_a', 'snack_d', 'snack_b', 'snack_c')[i]
    pouch(cell, (x + random.uniform(-.02, .02), .73, 2.24 + random.uniform(-.015, .015)), .115, .155, .017, random.uniform(-.14, .14), random.uniform(-.3, .3), 6, 8)
box('stool', (1.0, 1.35, .42), (.3, .3, .045), plank, bevel=.01)
for sx in (-1, 1):
    for sy in (-1, 1): rod('leg', (1.0 + sx * .11, 1.35 + sy * .11, .4), (1.0 + sx * .15, 1.35 + sy * .15, 0), .016, dark, 8)

# light: a fluorescent tube, a warm bulb over the counter, spill at the door
light('lamp', 'POINT', 18, (1, .7, .4), (.55, 1.95, 2.14), size=.03)
light('tube', 'AREA', 90, (.9, 1, .93), (0, 1.9, H - .09), size=1.2, size_y=.06)
box('tubeBody', (0, 1.9, H - .05), (1.2, .06, .04), plain('tubeglow', (1, 1, 1), .3, emit=(.9, 1, .95), emit_strength=8))
light('bulb', 'POINT', 45, (1, .72, .45), (.3, 1.5, 2.35), size=.06)
light('spill', 'AREA', 30, (1, .8, .6), (0, .3, 2.2), rot=(math.radians(35), 0, 0), size=2.0)

# enamel sign over the shop
box('signboard', (0, -.2, H + .29), (2.0, .04, .5), plain('signedge', (.06, .14, .09), .3), bevel=.008)
sheet('signface', (0, -.224, H + .29), 1.96, .46, sign)
# street, only for the offline render (the exporter drops these)
box('road', (0, -6, -.1), (14, 12, .2), plain('road', (.03, .03, .03), .9))
box('pavement', (0, -1.0, -.06), (14, 1.9, .1), plain('pave', (.12, .11, .1), .9))
outer = scanmat('peeling_painted_wall', .5, (.3, .28, .24))
for sx in (-1, 1): box('bldg', (sx * (W / 2 + 1.75), -.1, 3), (3.3, .5, 7), outer)
light('street', 'POINT', 250, (1, .62, .3), (-2.2, -4, 4.2), size=.15)

# Contact shading: bake ambient occlusion onto the shell on the GPU and multiply it into the wall painting.
import numpy as np
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 512
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception: pass
sc.world = bpy.data.worlds.new('ao'); sc.world.light_settings.distance = .45
baking = []
for mat, objs, w, h in ((walls, shell, 2048, 2048), (formica, [top], 1024, 384)):
    ao = bpy.data.images.new(mat.name + '_ao', w, h, float_buffer=True); ao.generated_color = (1, 1, 1, 1); ao.colorspace_settings.name = 'Non-Color'
    nodes = mat.node_tree.nodes; source = next(n for n in nodes if n.type == 'TEX_IMAGE'); target = nodes.new('ShaderNodeTexImage'); target.image = ao; nodes.active = target
    baking.append((mat, objs, w, h, ao, source, target))
bpy.ops.object.select_all(action='DESELECT')
for o in shell + [top]: o.select_set(True)
bpy.context.view_layer.objects.active = shell[0]
bpy.ops.object.bake(type='AO', margin=3, use_clear=False)
for mat, objs, w, h, ao, source, target in baking:
    a = np.empty(w * h * 4, np.float32); source.image.pixels.foreach_get(a)
    s = np.empty(w * h * 4, np.float32); ao.pixels.foreach_get(s)
    a = a.reshape(h, w, 4); s = s.reshape(h, w, 4)[..., 0]
    for _ in range(2): s = (s + np.roll(s, 2, 0) + np.roll(s, -2, 0) + np.roll(s, 2, 1) + np.roll(s, -2, 1)) / 5
    a[..., :3] *= (.3 + .7 * np.clip(s, 0, 1) ** .8)[..., None]
    done = bpy.data.images.new(mat.name + '_shaded', w, h); done.pixels.foreach_set(a.ravel())
    done.filepath_raw = os.path.join(SHOP, mat.name + '_shaded.png'); done.file_format = 'PNG'; done.save()
    source.image = bpy.data.images.load(done.filepath_raw); mat.node_tree.nodes.remove(target)

finish(out, samples, '0.3', [('street', (.2, -3.2, 1.6), (0, 2, 1.3), 60), ('inside', (.05, .25, 1.55), (-.12, 3.0, 1.3), 68)], 'store.blend')
