# Models the things drawn in the rooms of the section drawing (public/references/grand-panorama-1.jpg to 5):
#   blender -b --factory-startup --python tools-project/blender/room-props.py
# Each prop is one object. Its back is on the XZ plane and it stands out towards -Y (the game's +Z); floor pieces are
# centred on the origin, wall pieces have their height built in.
import bpy, math, random, os
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'components', 'household', 'room-props', 'room-props.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(1989)

COLOURS = {
  'wood': '#6e4a30', 'darkwood': '#3f2d20', 'steel': '#8b8c84', 'iron': '#3c3b37', 'enamel': '#d9d6ca',
  'red': '#9c3a2c', 'blue': '#3f6c8c', 'green': '#587a5e', 'ochre': '#b08d57', 'cream': '#d2cbb4',
  'bamboo': '#b59a5c', 'black': '#1f1e1c', 'glass': '#8fa9b6', 'dough': '#e6dcc0', 'pink': '#b9807a',
}
mats = {}
def mat(name):
  if name not in mats:
    m = bpy.data.materials.new(name)
    h = COLOURS[name]
    rgb = [(int(h[i:i+2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = .45 if name in ('enamel', 'steel', 'glass') else .8
    b.inputs['Metallic'].default_value = .5 if name == 'steel' else 0
    mats[name] = m
  return mats[name]

parts = []
def keep(o, colour, bevel=0):
  o.data.materials.append(mat(colour))
  if bevel:
    mod = o.modifiers.new('b', 'BEVEL'); mod.width = bevel; mod.segments = 1; mod.limit_method = 'ANGLE'
  parts.append(o)
  return o

# x across, d out from the back, z up.
def box(x, d, z, w, deep, high, colour, bevel=.006, turn=0, lean=0):
  bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -d, z), rotation=(0, lean, turn))
  o = bpy.context.object
  o.scale = (w, deep, high); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
  return keep(o, colour, bevel if min(w, deep, high) > bevel * 2.5 else 0)

def rod(a, b, r, colour, sides=8, r2=None):
  a, b = Vector((a[0], -a[1], a[2])), Vector((b[0], -b[1], b[2]))
  v = b - a
  bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=v.length, location=(a + b) / 2)
  o = bpy.context.object
  o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = v.to_track_quat('Z', 'Y')
  return keep(o, colour)

def ball(x, d, z, r, colour, flat=1):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=r, location=(x, -d, z))
  o = bpy.context.object
  o.scale.z = flat
  return keep(o, colour)

def ring(x, d, z, r, thick, colour, upright=True):
  bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=14, minor_segments=5,
    location=(x, -d, z), rotation=(math.pi / 2 if upright else 0, 0, 0))
  return keep(bpy.context.object, colour)

props = {}
def done(name):
  global parts
  for o in bpy.context.selected_objects: o.select_set(False)
  for o in parts: o.select_set(True)
  bpy.context.view_layer.objects.active = parts[0]
  bpy.ops.object.convert(target='MESH')
  bpy.ops.object.join()
  o = bpy.context.view_layer.objects.active
  bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
  o.name = name; o.data.name = name
  props[name] = o
  parts = []

def bowl(x, d, z, r, colour):
  rod((x, d, z), (x, d, z + r * .7), r * .55, colour, 10, r)

# ---- Furniture ----
# The folding table with crossed legs that stands in almost every room, laid with cups and a pot.
for x in (-.22, .22):
  rod((x, -.2, 0), (x, .2, .66), .014, 'iron'); rod((x, .2, 0), (x, -.2, .66), .014, 'iron')
rod((-.22, 0, .33), (.22, 0, .33), .01, 'iron')
rod((0, 0, .66), (0, 0, .695), .32, 'wood', 18)
rod((-.08, .05, .695), (-.08, .05, .8), .05, 'enamel', 10, .035); rod((-.08, .05, .8), (-.08, .05, .825), .012, 'black')
rod((-.04, .05, .73), (.03, .05, .78), .01, 'enamel')
for x, d in ((.11, .06), (.05, -.12), (-.14, -.08)): bowl(x, d, .695, .04, 'enamel')
rod((.16, -.05, .7), (.22, .1, .7), .005, 'bamboo', 5)
done('xtable')

for x in (-.11, .11):
  rod((x, -.11, 0), (x, .11, .41), .012, 'iron'); rod((x, .11, 0), (x, -.11, .41), .012, 'iron')
box(0, 0, .42, .3, .26, .025, 'wood')
done('xstool')

# A short round-shouldered refrigerator with things on top.
box(0, .28, .68, .52, .54, 1.36, 'enamel', .04)
box(0, .553, 1.02, .5, .006, .006, 'iron', 0)
for z in (1.16, .78): rod((.2, .57, z), (.2, .57, z + .14), .012, 'steel')
for x in (-.2, .2): box(x, .5, .02, .05, .05, .04, 'black', 0)
rod((-.12, .25, 1.36), (-.12, .25, 1.6), .07, 'red', 10); box(.1, .26, 1.43, .2, .24, .13, 'ochre')
done('fridge')

# A cabinet with a television set, rabbit ears and a row of small things.
box(0, .22, .345, .64, .4, .53, 'wood', .012)
box(0, .22, .625, .69, .45, .03, 'darkwood', .008)  # overhanging top
box(0, .22, .085, .66, .42, .03, 'darkwood', .006)
for x in (-.29, .29):
  for d in (.05, .39): rod((x, d, 0), (x, d, .075), .016, 'darkwood', 10, .027)
for x in (-.157, .157):
  box(x, .424, .345, .3, .012, .49, 'darkwood', .004)
  for dx, w, z, h in ((0, .24, .555, .018), (0, .24, .135, .018), (-.111, .018, .345, .42), (.111, .018, .345, .42)): box(x + dx, .434, z, w, .01, h, 'wood', .004)
  knob = x + (.085 if x < 0 else -.085)
  box(knob, .434, .36, .022, .006, .07, 'bamboo', .002); ball(knob, .448, .36, .012, 'bamboo')
# a crocheted cloth over the top, its point hanging down the front
box(0, .24, .643, .42, .41, .005, 'enamel', 0)
for i in range(7):
  x = -.18 + i * .06
  rod((x, .449, .642), (x, .452, .6 - .016 * (3 - abs(i - 3))), .02, 'enamel', 6, .002)
box(0, .22, .82, .5, .36, .34, 'darkwood', .03)
box(-.06, .405, .83, .32, .012, .26, 'black'); box(-.06, .413, .83, .27, .006, .21, 'glass', .02)
for z in (.9, .82): rod((.17, .4, z), (.17, .43, z), .022, 'steel', 10)
for s in (-1, 1): rod((s * .02, .2, .99), (s * .22, .16, 1.34), .004, 'steel', 5)
for i, c in enumerate(('red', 'enamel', 'green')): rod((.24 - i * .09, .3, .64), (.24 - i * .09, .3, .72 + i * .02), .026, c, 8)
done('tvcabinet')

# ---- Things on the walls ----
# A two-door wall cupboard with bundles stacked on top.
box(0, .15, 1.72, .72, .28, .42, 'wood', .01)
for x in (-.178, .178):
  box(x, .296, 1.72, .33, .012, .37, 'darkwood'); box(x, .304, 1.72, .26, .004, .3, 'glass', 0)
  ball(x + (.13 if x < 0 else -.13), .315, 1.72, .012, 'bamboo')
box(-.18, .16, 2.02, .28, .24, .17, 'ochre', .02); box(.13, .16, 1.99, .26, .22, .11, 'cream', .02); box(.14, .16, 2.09, .2, .2, .08, 'blue', .02)
for s in (-.3, .3): rod((s, 0, 1.36), (s, .24, 1.51), .008, 'iron', 5)
done('cupboard')

# Two shelves of jars, bowls, tins and a thermos.
for z in (1.3, 1.68):
  box(0, .11, z, .86, .2, .022, 'darkwood', 0)
  for s in (-.36, .36): rod((s, 0, z - .13), (s, .17, z - .012), .008, 'iron', 5)
  x = -.38
  while x < .36:
    k = rng.random()
    if k < .3:
      for i in range(rng.randint(2, 4)): bowl(x + .03, .11, z + .011 + i * .022, .055, rng.choice(('enamel', 'glass', 'cream')))
      x += .13
    elif k < .65:
      h, r = .1 + rng.random() * .12, .028 + rng.random() * .022
      c = rng.choice(('red', 'green', 'ochre', 'blue', 'enamel'))
      rod((x, .11, z + .011), (x, .11, z + .011 + h), r, c, 10); rod((x, .11, z + .011 + h), (x, .11, z + .03 + h), r * .5, 'black')
      x += r * 2 + .04
    else:
      w, h = .08 + rng.random() * .08, .07 + rng.random() * .12
      box(x + w / 2 - .03, .11, z + .011 + h / 2, w, .14, h, rng.choice(('ochre', 'cream', 'pink', 'blue')), .008)
      x += w + .02
done('shelves')

# A rail of ladles, pans, a strainer, scissors and a cleaver.
rod((-.45, .04, 1.62), (.45, .04, 1.62), .008, 'iron', 6)
for i, x in enumerate((-.38, -.25, -.12, .02, .17, .3, .41)):
  drop = 1.6 - (.14 + (i * 37 % 5) * .025)
  rod((x, .045, 1.62), (x, .045, drop), .006, 'steel', 5)
  kind = i % 4
  if kind == 0: rod((x, .03, drop - .06), (x, .075, drop - .06), .075, 'iron', 14)
  elif kind == 1: ball(x, .06, drop - .02, .038, 'steel', .6)
  elif kind == 2: ring(x, .045, drop - .06, .065, .006, 'steel')
  else: box(x, .045, drop - .075, .07, .008, .15, 'steel', 0)
for s in (-1, 1): rod((.08, .05, 1.36), (.08 + s * .06, .05, 1.2), .006, 'steel', 5); ring(.08 + s * .06, .05, 1.17, .024, .005, 'black')
done('tools')

# Plastic bags and net sacks on hooks: the usual way to store things.
for x, z, r, c in ((-.3, 1.62, .11, 'cream'), (-.08, 1.5, .09, 'pink'), (.14, 1.68, .12, 'blue'), (.34, 1.46, .08, 'enamel'), (.1, 1.22, .07, 'ochre'), (-.26, 1.2, .08, 'green')):
  rod((x, .03, z + r * 1.9), (x, .06, z + r * 1.3), .004, 'iron', 4)
  for s in (-1, 1): rod((x, .06, z + r * 1.3), (x + s * r * .5, .08, z + r * .5), .006, c, 4)
  ball(x, r * .75, z, r, c, 1.15)
done('bags')

# Shirts and trousers on hangers flat against the wall.
def hanger(x, z):
  rod((x, 0, z + .05), (x, .05, z + .05), .004, 'iron', 4); rod((x, .05, z + .05), (x, .05, z), .004, 'iron', 4)
  for s in (-1, 1): rod((x, .05, z), (x + s * .13, .05, z - .055), .006, 'wood', 5)
for x, c in ((-.34, 'cream'), (.32, 'blue')):
  hanger(x, 1.78)
  box(x, .05, 1.48, .26, .045, .42, c, .02)
  for s in (-1, 1): box(x + s * .165, .05, 1.54, .08, .035, .3, c, .012, lean=-s * .28)
  box(x, .075, 1.68, .09, .008, .04, 'darkwood', 0)
hanger(0, 1.74)
box(0, .05, 1.61, .22, .045, .12, 'darkwood', .012)
for s in (-.056, .056): box(s, .05, 1.28, .095, .04, .56, 'darkwood', .012)
done('wallclothes')

# A clock, a tear-off calendar, framed photographs and papers.
rod((-.3, 0, 1.92), (-.3, .045, 1.92), .13, 'darkwood', 20); rod((-.3, .045, 1.92), (-.3, .05, 1.92), .11, 'enamel', 20)
rod((-.3, .055, 1.92), (-.3, .055, 2.0), .006, 'black', 4); rod((-.3, .056, 1.92), (-.24, .056, 1.9), .006, 'black', 4)
box(.02, .012, 1.66, .2, .012, .34, 'enamel', 0); box(.02, .02, 1.79, .2, .008, .07, 'red', 0)
for i in range(4):
  for j in range(5): box(-.05 + j * .035, .019, 1.69 - i * .04, .018, .004, .018, 'black', 0)
for x, z, w, h in ((.3, 1.86, .18, .22), (.34, 1.56, .22, .15), (-.33, 1.55, .14, .18)):
  box(x, .012, z, w, .02, h, 'wood'); box(x, .025, z, w - .03, .004, h - .03, rng.choice(('glass', 'cream')), 0)
done('wallbits')

# ---- Kitchen and washing ----
# Thermos flasks, kettle and rice cooker on a small stand.
for x in (-.24, .24):
  for d in (.05, .3): rod((x, d, 0), (x, d, .7), .013, 'iron', 6)
for z in (.34, .7): box(0, .175, z, .54, .3, .022, 'wood')
rod((-.16, .17, .71), (-.16, .17, 1.02), .065, 'red', 12); rod((-.16, .17, 1.02), (-.16, .17, 1.07), .045, 'steel', 12)
rod((.1, .17, .71), (.1, .17, .87), .11, 'enamel', 14); rod((.1, .17, .87), (.1, .17, .9), .112, 'steel', 14); ball(.1, .17, .91, .018, 'black')
ball(-.08, .17, .45, .09, 'steel', .8); rod((-.01, .17, .46), (.08, .17, .52), .012, 'steel')
for i in range(3): bowl(.14, .17, .35 + i * .03, .08, 'enamel')
done('kettlestand')

# A wash stand with enamel basin, towel rail, soap and toothbrush mug.
for x in (-.2, .2):
  for d in (.06, .34): rod((x, d, 0), (x, d, .72), .012, 'wood', 6)
rod((0, .2, .7), (0, .2, .8), .15, 'enamel', 18, .21); rod((0, .2, .8), (0, .2, .805), .215, 'red', 18); rod((0, .2, .79), (0, .2, .807), .19, 'glass', 18)
rod((-.2, .06, .72), (-.2, .06, 1.2), .012, 'wood', 6); rod((.2, .06, .72), (.2, .06, 1.2), .012, 'wood', 6); rod((-.2, .06, 1.2), (.2, .06, 1.2), .009, 'wood', 6)
box(.05, .072, 1.05, .22, .014, .3, 'pink', .004)
rod((-.16, .32, .73), (-.16, .32, .83), .032, 'blue', 10); rod((-.16, .32, .8), (-.14, .32, .93), .004, 'enamel', 4)
done('washstand')

# ---- Trades ----
# The bun and dumpling maker's range hood over the steamers.
rod((0, .3, 1.75), (0, .22, 2.15), .52, 'steel', 4, .2)
box(0, .22, 2.36, .22, .22, .46, 'steel')
done('hood')

# A rack of trays filled with buns.
for x in (-.34, .34):
  for d in (.03, .42): rod((x, d, 0), (x, d, 1.62), .014, 'bamboo', 6)
for z in (.25, .6, .95, 1.3):
  box(0, .225, z, .68, .4, .03, 'bamboo')
  for i in range(5):
    for j in range(3): ball(-.24 + i * .12, .11 + j * .11, z + .045, .042, 'dough', .75)
done('bunrack')

# The kneading table: a heavy top, baskets, a rolling pin and lumps of dough.
for x in (-.62, .62):
  for d in (.06, .56): box(x, d, .39, .06, .06, .78, 'darkwood')
box(0, .31, .8, 1.36, .62, .05, 'wood', .012); box(0, .31, .3, 1.24, .5, .025, 'wood')
rod((-.3, .42, .855), (.08, .48, .855), .028, 'bamboo', 10)
for i in range(9): ball(-.5 + i % 5 * .1, .16 + i // 5 * .11, .85, .04, 'dough', .7)
for x in (.38,):
  rod((x, .28, .825), (x, .28, .9), .2, 'bamboo', 18, .22)
  for i in range(7): ball(x + math.cos(i) * .11, .28 + math.sin(i) * .11, .91, .045, 'dough', .7)
box(-.3, .3, .43, .34, .36, .22, 'cream', .05); box(.25, .3, .41, .4, .34, .18, 'ochre', .05)
done('kneading')

# The altar: a high red table under looped curtains, with tablet, censer, candles and fruit.
box(0, .24, .98, 1.3, .46, .06, 'red', .012)
for x in (-.58, .58):
  for d in (.06, .42): box(x, d, .48, .06, .06, .96, 'darkwood')
box(0, .45, .82, 1.22, .02, .24, 'red'); box(0, .462, .82, 1.0, .006, .14, 'ochre', 0)
box(0, .07, 1.32, .34, .08, .6, 'darkwood', .012); box(0, .115, 1.32, .24, .01, .48, 'red', 0)
box(0, .07, 1.65, .46, .12, .07, 'ochre', .012)
rod((0, .3, 1.01), (0, .3, 1.11), .08, 'bamboo', 14)
for i in range(3): rod((-.02 + i * .02, .3, 1.11), (-.03 + i * .03, .3, 1.32), .003, 'wood', 4)
for x in (-.42, .42):
  rod((x, .28, 1.01), (x, .28, 1.2), .03, 'bamboo', 10); rod((x, .28, 1.2), (x, .28, 1.27), .01, 'red', 6)
for x in (-.24, .24):
  rod((x, .34, 1.01), (x, .34, 1.035), .09, 'enamel', 14)
  for i in range(4): ball(x + math.cos(i * 1.6) * .035, .34 + math.sin(i * 1.6) * .035, 1.065 + (i == 0) * .04, .032, 'ochre')
for s in (-1, 1):
  for i in range(4): box(s * (.56 + i * .035), .05 + i * .012, 1.62 - i * .02, .05, .03, .92 - i * .07, 'red', .012, lean=s * i * .035)
rod((-.72, .05, 2.08), (.72, .05, 2.08), .016, 'bamboo', 8); box(0, .06, 2.0, 1.36, .02, .13, 'red')
done('altartable')

os.makedirs(os.path.dirname(OUT), exist_ok=True)
for o in bpy.context.scene.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, use_selection=True, export_yup=True)
print('props', {n: len(o.data.polygons) for n, o in props.items()})
