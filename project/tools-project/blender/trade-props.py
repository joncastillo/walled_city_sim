# Models the things drawn in the trade rooms of the section drawing (public/references/grand-panorama-1.jpg to 5):
#   blender -b --factory-startup --python tools-project/blender/trade-props.py
# Same conventions as room-props.py: each prop is one object, its back on the XZ plane, standing out towards -Y (the
# game's +Z); floor pieces are centred on the origin, wall and ceiling pieces have their height built in.
import bpy, math, random, os
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'components', 'household', 'trade-props', 'trade-props.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(1989)

COLOURS = {
  'wood': '#6e4a30', 'darkwood': '#3f2d20', 'steel': '#8b8c84', 'iron': '#3c3b37', 'enamel': '#d9d6ca',
  'red': '#9c3a2c', 'blue': '#3f6c8c', 'green': '#587a5e', 'ochre': '#b08d57', 'cream': '#d2cbb4',
  'bamboo': '#b59a5c', 'black': '#1f1e1c', 'glass': '#8fa9b6', 'dough': '#e6dcc0', 'pink': '#b9807a', 'white': '#e8e6dd', 'gold': '#c49a3e', 'bristle': '#8a6a3c', 'horsehair': '#cdc3a6', 'palehair': '#a99b7a', 'skin': '#b9806a',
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
    b.inputs['Roughness'].default_value = .45 if name in ('enamel', 'steel', 'glass', 'gold', 'white') else .8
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


# Small round things take an icosphere: a fifth of the triangles, and they are repeated by the hundred.
def ball(x, d, z, r, colour, flat=1):
  if r > .1: bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=r, location=(x, -d, z))
  else: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(x, -d, z))
  o = bpy.context.object
  o.scale.z = flat
  return keep(o, colour)

def strut(a, b, r=.012, colour='iron'): rod(a, b, r, colour, 5)
def legs(w, deep, top, d=0, colour='darkwood', s=.045):
  for x in (-w / 2, w / 2):
    for dd in (d - deep / 2, d + deep / 2): box(x, dd, top / 2, s, s, top, colour, 0)
def tub(x, d, z, r, high, colour): rod((x, d, z), (x, d, z + high), r * .8, colour, 10, r)
# Its own stream, so that the tufts do not move anything drawn after them.
hair = random.Random(61)
def brush(x, d, z, turn=0):
  box(x, d, z, .17, .08, .045, 'wood', 0, turn=turn)
  colour = rng.choice(('bristle', 'bamboo', 'black'))
  # Tufts drilled into the back in three rows, each splaying a little, with their own lengths.
  c, s = math.cos(turn), math.sin(turn)
  for row in (-.022, 0, .022):
    for i in range(5):
      along = -.062 + i * .031
      px, pd = x + along * c + row * s, d - along * s + row * c
      splay = (along * .12 + hair.uniform(-.005, .005), row * .22 + hair.uniform(-.004, .004))
      rod((px, pd, z - .02), (px + splay[0] * c + splay[1] * s, pd - splay[0] * s + splay[1] * c, z - .082 - hair.random() * .014), .011, colour, 4, .014)

# ---- Ceiling and walls, used by several trades ----
# A four-blade ceiling fan on its drop rod: a ceiling rose, a domed motor, iron blade arms screwed to rounded,
# pitched paddles, and the pull chain.
def paddle(turn):
  outline = [(.16, -.035), (.24, -.052), (.42, -.063), (.56, -.064), (.603, -.052), (.625, -.028), (.63, 0),
             (.625, .028), (.603, .052), (.56, .064), (.42, .063), (.24, .052), (.16, .035)]
  n, c, sn = len(outline), math.cos(turn), math.sin(turn)
  verts = [(x * c - y * sn, x * sn + y * c, 2.222 + y * .17 - (x - .16) * .012 + z) for z in (-.004, .004) for x, y in outline]
  faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
  data = bpy.data.meshes.new('paddle'); data.from_pydata(verts, [], faces); data.update()
  o = bpy.data.objects.new('paddle', data); bpy.context.collection.objects.link(o)
  keep(o, 'wood')

def turned(z0, z1, r0, r1, colour='cream', sides=20): rod((0, 0, z0), (0, 0, z1), r0, colour, sides, r1)

turned(2.52, 2.505, .068, .068); turned(2.505, 2.47, .06, .022)
rod((0, 0, 2.47), (0, 0, 2.31), .013, 'iron', 8)
turned(2.33, 2.29, .02, .036); turned(2.29, 2.266, .05, .1); turned(2.266, 2.214, .105, .105)
turned(2.214, 2.19, .098, .062); turned(2.19, 2.178, .045, .02)
turned(2.247, 2.239, .108, .108, 'iron')
for i in range(4):
  a = i * math.pi / 2 + .4
  c, sn = math.cos(a), math.sin(a)
  rod((c * .09, sn * -.09, 2.224), (c * .2, sn * -.2, 2.214), .009, 'iron', 6)
  box(c * .185, -sn * .185, 2.215, .075, .062, .006, 'iron', 0, turn=a)
  paddle(a)
  for side in (-.018, .018):
    x, y = c * .197 - sn * side, sn * .197 + c * side
    rod((x, -y, 2.21), (x, -y, 2.205), .007, 'iron', 6)
rod((.05, 0, 2.2), (.05, 0, 1.98), .0022, 'iron', 4)
for k in range(8): rod((.05, 0, 2.17 - k * .026), (.05, 0, 2.162 - k * .026), .0045, 'iron', 5)
rod((.05, 0, 1.98), (.05, 0, 1.945), .006, 'darkwood', 8, .011)
done('ceilfan')

# A bare fluorescent tube in its tin tray.
for x in (-.4, .4): rod((x, 0, 2.52), (x, 0, 2.42), .005, 'iron', 4)
box(0, 0, 2.41, 1.1, .09, .04, 'enamel', 0); rod((-.52, 0, 2.37), (.52, 0, 2.37), .017, 'white', 6)
done('tubelight')

# A round wall clock.
rod((0, 0, 2.0), (0, .05, 2.0), .15, 'darkwood', 18); rod((0, .05, 2.0), (0, .055, 2.0), .125, 'white', 18)
rod((0, .062, 2.0), (0, .062, 2.09), .007, 'black', 4); rod((0, .063, 2.0), (.065, .063, 1.98), .007, 'black', 4)
done('wallclock')

# ---- Brush factory ----
# Finished brushes hung in bunches from a rail under the ceiling.
rod((-.85, .28, 2.22), (.85, .28, 2.22), .018, 'bamboo', 6)
for x in (-.8, .8): strut((x, 0, 2.22), (x, .28, 2.22)); strut((x, 0, 2.0), (x, .28, 2.22)); strut((x, .28, 2.22), (x, .28, 2.52), .012, 'darkwood')
for x, drop, n in ((-.56, .78, 14), (-.2, .3, 4), (.12, .82, 15), (.46, .34, 4), (.7, .68, 10)):
  knot = (x, .28, 2.22 - drop * .3)
  strut((x, .28, 2.22), knot, .008, 'darkwood')
  for i in range(n):
    a = i * 2.4
    out = math.sqrt((i + .5) / n) * (.17 if n > 6 else .08)
    px, pd, pz = x + math.cos(a) * out, .28 + math.sin(a) * out * .6, 2.22 - drop - (i % 4) * .06
    strut(knot, (px, pd, pz + .02), .005, 'darkwood'); brush(px, pd, pz, a)
# Hanks of horsehair for the next batch, tied near the top and hanging loose below the tie.
for x, w, h in ((-.38, .17, .62), (-.04, .14, .7), (.3, .13, .56)):
  top = 2.14
  strut((x, .2, top + .02), (x, .28, 2.22), .004)
  ring(x, .2, top + .035, .016, .004, 'darkwood')
  for i in range(72):
    a, out = i * 2.4, math.sqrt((i + .5) / 72)
    near = (x + math.cos(a) * out * .022, .2 + math.sin(a) * out * .016, top - .07)
    low = (x + math.cos(a) * out * w * .52 + hair.uniform(-.008, .008), .2 + math.sin(a) * out * .03, top - h + hair.random() * .16 * out)
    colour = 'horsehair' if i % 3 else 'palehair'
    rod((x + math.cos(a) * out * .016, .2 + math.sin(a) * out * .012, top + .025), near, .0036, colour, 3)
    rod(near, low, .0036, colour, 3, .0014)
  rod((x, .2, top - .062), (x, .2, top - .082), .027, 'red', 10)
done('brushrail')

# The long bench where the bristles are drawn: blanks, brushes half made, hanks of fibre.
legs(1.3, .48, .7)
box(0, 0, .72, 1.45, .6, .05, 'wood', .008); box(0, -.24, .24, 1.3, .03, .05, 'darkwood', 0); box(0, .24, .24, 1.3, .03, .05, 'darkwood', 0)
for i, x in enumerate((-.56, -.3, .02, .34, .6)):
  d = (-.12, .1, -.08, .13, -.04)[i]
  rod((x, d, .745), (x, d, .86), .014, 'darkwood', 5)
  rod((x, d, .84), (x, d, .9), .05, 'bristle', 8, .075)
for x, d in ((-.45, .16), (-.15, -.17), (.18, .17), (.5, .14)):
  box(x, d, .765, .13, .06, .032, 'bamboo', 0, turn=rng.random())
for i in range(10): strut((-.18 + i * .006, -.03 + i * .012, .752), (.2 + i * .006, .02 + i * .012, .752), .004, 'bristle')
done('brushtable')

# A bucket of raw fibre.
tub(0, 0, 0, .19, .36, 'enamel'); ring(0, 0, .36, .19, .008, 'iron', False)
for i in range(22):
  a, r = i * 2.4, .14 * math.sqrt(i / 22)
  strut((math.cos(a) * r * .5, math.sin(a) * r * .5, .28), (math.cos(a) * r * 1.3, math.sin(a) * r * 1.3, .46 + rng.random() * .1), .011, 'bristle')
done('bristlebin')

# Stacks of wooden brush blanks on two shelves.
for z in (1.35, 1.72):
  box(0, .12, z, .62, .22, .025, 'darkwood', 0)
  for s in (-.27, .27): strut((s, 0, z - .14), (s, .19, z - .012), .007)
  for x in (-.19, .04, .22):
    for i in range(rng.randint(3, 6)): box(x, .12, z + .03 + i * .03, .15, .09, .026, rng.choice(('wood', 'bamboo', 'ochre')), 0, turn=rng.uniform(-.12, .12))
done('blankshelf')

# A coil of binding wire and a cord on a peg.
rod((0, 0, 1.75), (0, .09, 1.75), .012, 'darkwood', 5)
for i in range(3): ring(i * .008, .04 + i * .016, 1.6 - i * .006, .14, .007, 'iron')
strut((.05, .06, 1.48), (.1, .05, 1.0), .006, 'bristle'); strut((.1, .05, 1.0), (.02, .06, .9), .006, 'bristle')
done('cordcoil')

# ---- Operating room ----
# A surgical lamp: a broad enamel dome on a jointed arm from the ceiling.
rod((-.55, 0, 2.52), (-.55, 0, 2.38), .07, 'iron', 10)
strut((-.55, 0, 2.4), (-.3, 0, 2.02), .022, 'steel'); strut((-.3, 0, 2.02), (0, 0, 2.14), .022, 'steel')
ball(-.3, 0, 2.02, .045, 'iron'); strut((0, 0, 2.14), (0, 0, 1.98), .018, 'steel')
rod((0, 0, 1.84), (0, 0, 1.93), .34, 'enamel', 18, .22); rod((0, 0, 1.93), (0, 0, 2.0), .22, 'enamel', 18, .08); rod((0, 0, 1.828), (0, 0, 1.842), .3, 'white', 18); ring(0, 0, 1.84, .34, .012, 'iron', False)
rod((-.3, -.04, 2.02), (-.3, .04, 2.02), .09, 'steel', 14); strut((-.55, 0, 2.3), (-.36, 0, 1.98), .012, 'steel')
done('oplamp')

# The operating table, draped, on its pedestal.
box(0, 0, .04, .42, .7, .08, 'iron', .02); rod((0, 0, .08), (0, 0, .68), .09, 'steel', 10)
box(0, 0, .73, .62, 1.72, .08, 'steel', .02); box(0, 0, .8, .6, 1.68, .07, 'white', .025)
box(0, .1, .86, .66, 1.05, .05, 'cream', .02)
for x in (-.335, .335): box(x, .1, .72, .012, 1.0, .26, 'cream', 0)
box(0, -.66, .87, .36, .28, .07, 'white', .03)
ball(.34, .55, .5, .045, 'iron'); strut((.1, .55, .66), (.34, .55, .5))
# The sheet drawn over the patient, who is posed in the game.
rod((0, -.24, .9), (0, .82, .9), .21, 'white', 14, .13); box(0, .34, .9, .5, .8, .06, 'white', .02)
done('optable')

# A drip stand with its bottle and tube.
for a in (0, 2.1, 4.2): strut((0, 0, .06), (math.cos(a) * .22, math.sin(a) * .22, .02), .012, 'steel')
rod((0, 0, .04), (0, 0, 1.85), .012, 'steel', 6); strut((-.13, 0, 1.83), (.13, 0, 1.83), .008, 'steel')
rod((.12, 0, 1.54), (.12, 0, 1.78), .05, 'glass', 10); rod((.12, 0, 1.5), (.12, 0, 1.54), .018, 'red', 6)
strut((.12, 0, 1.5), (.2, .05, 1.1), .004, 'white'); strut((.2, .05, 1.1), (.3, .1, .92), .004, 'white')
done('ivstand')

# A tall glazed instrument cabinet: drawers below, bottles behind the glazing bars.
box(0, .19, .34, .76, .38, .68, 'white', .012)
for x in (-.19, .19):
  for z in (.2, .48): box(x, .385, z, .34, .012, .24, 'cream'); box(x, .397, z + .05, .1, .012, .018, 'iron', 0)
box(0, .02, 1.12, .76, .03, .9, 'cream', 0)
for x in (-.368, .368): box(x, .19, 1.12, .03, .36, .9, 'white', 0)
box(0, .19, 1.585, .76, .38, .04, 'white')
for z in (.98, 1.28):
  box(0, .19, z, .72, .34, .014, 'glass', 0)
for z in (.69, .99, 1.29):
  x = -.3
  while x < .3:
    h = .08 + rng.random() * .14
    rod((x, .2, z), (x, .2, z + h), .032, rng.choice(('glass', 'bristle', 'white', 'glass', 'green')), 8); rod((x, .2, z + h), (x, .2, z + h + .025), .014, 'black', 6)
    x += .09 + rng.random() * .04
for x in (-.355, 0, .355): box(x, .375, 1.12, .022, .014, .9, 'white', 0)
for z in (.7, 1.555): box(0, .375, z, .73, .014, .03, 'white', 0)
box(-.06, .4, 1.1, .014, .02, .12, 'iron', 0)
for x in (-.25, .12): strut((x, .385, 1.45), (x + .2, .385, .85), .008, 'white'); strut((x + .07, .385, 1.45), (x + .2, .385, 1.1), .005, 'white')
box(-.2, .19, 1.66, .2, .24, .12, 'cream', .01); box(.14, .19, 1.64, .34, .28, .07, 'white', .01); box(.12, .19, 1.71, .3, .26, .06, 'ochre', .01)
done('glasscab')

# An instrument trolley with a tray, a kidney dish and bottles.
for x in (-.26, .26):
  for d in (-.17, .17): rod((x, d, .06), (x, d, .86), .011, 'steel', 5); ball(x, d, .04, .035, 'black')
for z in (.35, .82): box(0, 0, z, .56, .38, .016, 'steel', 0)
box(-.09, 0, .845, .28, .24, .03, 'white', .01)
for i in range(5): strut((-.19 + i * .045, -.09, .865), (-.17 + i * .045, .09, .865), .006, 'iron')
tub(.17, .06, .83, .075, .05, 'white'); rod((.18, -.09, .83), (.18, -.09, .98), .035, 'bristle', 8); tub(0, 0, .358, .14, .09, 'enamel')
done('trolley')

# A wall basin with its tap, hose and a towel.
rod((0, .2, .82), (0, .2, .94), .12, 'white', 14, .21); rod((0, .2, .935), (0, .2, .945), .18, 'glass', 14)
box(0, .03, 1.0, .46, .03, .32, 'white'); strut((0, .03, 1.2), (0, .14, 1.16), .014, 'steel'); strut((0, .14, 1.16), (0, .14, 1.1), .014, 'steel')
strut((0, .2, .82), (0, .2, .6), .022, 'steel'); strut((0, .2, .6), (0, 0, .55), .022, 'steel')
strut((-.14, .04, 1.14), (-.3, .1, .7), .012, 'iron'); box(.36, .03, 1.18, .18, .02, .34, 'blue', .006)
done('wallbasin')

# ---- Clinic and acupuncture ----
# A glazed medicine cupboard high on the wall, with a shelf of jars under it.
box(0, .03, 1.82, .84, .03, .5, 'darkwood', 0); box(0, .12, 2.08, .9, .24, .03, 'wood', 0); box(0, .12, 1.56, .9, .24, .03, 'wood', 0)
for x in (-.43, 0, .43): box(x, .12, 1.82, .025, .24, .5, 'wood', 0)
box(0, .12, 1.83, .86, .2, .012, 'glass', 0)
for z in (1.575, 1.836):
  x = -.38
  while x < .38:
    h = .07 + rng.random() * .12
    if abs(x) > .05: rod((x, .12, z), (x, .12, z + h), .028, rng.choice(('glass', 'bristle', 'white', 'green')), 8); rod((x, .12, z + h), (x, .12, z + h + .02), .012, 'red', 5)
    x += .08 + rng.random() * .03
box(0, .12, 1.28, .84, .2, .022, 'darkwood', 0)
for i, x in enumerate((-.32, -.18, -.05, .09, .22, .34)):
  rod((x, .12, 1.29), (x, .12, 1.29 + .1 + (i % 3) * .03), .045, ('enamel', 'bristle', 'glass')[i % 3], 10)
done('medcab')

# The body chart with its points and lines, as hung in the consulting room.
box(0, .012, 1.55, .56, .016, .9, 'darkwood', 0); box(0, .024, 1.55, .5, .006, .84, 'white', 0)
ball(0, .03, 1.86, .052, 'skin')
box(0, .03, 1.65, .15, .008, .28, 'skin', 0)
for s in (-1, 1):
  strut((s * .07, .032, 1.77), (s * .18, .032, 1.48), .02, 'skin'); strut((s * .045, .032, 1.52), (s * .08, .032, 1.18), .026, 'skin')
  strut((s * .035, .06, 1.78), (s * .05, .06, 1.2), .0035, 'red')
for i in range(12):
  x, z = (-1) ** i * (.02 + rng.random() * .05), 1.25 + i * .048
  ball(x, .062, z, .008, 'black'); strut((x, .03, z), ((-1) ** i * .22, .03, z + .02), .0025, 'iron')
done('bodychart')

# The doctor's desk: drawers, blotter, stacked case books, a lamp and ink.
box(0, 0, .75, 1.05, .56, .045, 'wood', .008)
box(-.36, 0, .37, .28, .5, .72, 'darkwood', .008)
for z in (.14, .37, .6): box(-.36, .262, z, .24, .012, .19, 'wood'); ball(-.36, .275, z, .016, 'gold')
for d in (-.23, .23): box(.47, d, .37, .045, .045, .72, 'darkwood', 0)
box(.06, .06, .778, .36, .26, .008, 'green', 0); box(.04, .06, .784, .2, .16, .004, 'white', 0, turn=.1)
for i, c in enumerate(('red', 'blue', 'ochre', 'green')): box(.37, -.08, .79 + i * .032, .2, .15, .03, c, 0, turn=rng.uniform(-.2, .2))
rod((-.38, -.12, .775), (-.38, -.12, 1.02), .012, 'steel', 6); rod((-.38, -.02, .99), (-.38, -.02, 1.08), .09, 'green', 12, .04); strut((-.38, -.12, 1.02), (-.38, -.04, 1.08))
rod((-.14, -.14, .775), (-.14, -.14, .85), .03, 'black', 8)
done('consultdesk')

# A round swivel chair with a back.
for a in (0, 1.57, 3.14, 4.71): strut((0, 0, .16), (math.cos(a) * .22, math.sin(a) * .22, .03), .018, 'iron')
rod((0, 0, .14), (0, 0, .45), .03, 'iron', 8); rod((0, 0, .45), (0, 0, .5), .18, 'darkwood', 14)
for x in (-.11, .11): strut((x, -.16, .48), (x, -.19, .82), .012)
box(0, -.19, .8, .34, .035, .14, 'darkwood', .015)
done('swivelchair')

# A television on splayed legs for those waiting.
for x in (-.2, .2):
  for d in (.08, .3): strut((x * 1.45, d + (d - .19) * .5, 0), (x * .8, d, .56), .016, 'darkwood')
box(0, .19, .72, .5, .32, .34, 'wood', .03); box(-.06, .355, .73, .3, .012, .25, 'black'); box(-.06, .364, .73, .25, .006, .2, 'glass', .02)
for z in (.8, .71): rod((.17, .35, z), (.17, .38, z), .022, 'steel', 8)
for s in (-1, 1): strut((s * .02, .18, .9), (s * .2, .15, 1.24), .004, 'steel')
done('tvlegs')

# A small stand with the needle tray, cupping jars and moxa.
legs(.4, .3, .68)
for z in (.3, .69): box(0, 0, z, .46, .36, .024, 'wood')
box(-.07, .02, .715, .26, .2, .024, 'steel', 0)
for i in range(9): strut((-.17 + i * .025, -.05, .732), (-.165 + i * .025, .09, .732), .0028, 'white')
for x, d in ((.14, .07), (.15, -.07), (.04, -.12)): ball(x, d, .745, .045, 'glass', 1.1); ring(x, d, .785, .028, .006, 'glass', False)
for i in range(3): tub(-.1 + i * .12, 0, .312, .06, .08 + i * .02, ('bamboo', 'white', 'bristle')[i])
done('needletray')

# A white coat and a towel on pegs.
for x in (-.18, .2): rod((x, 0, 1.82), (x, .07, 1.84), .012, 'darkwood', 5)
box(-.18, .06, 1.42, .3, .06, .66, 'white', .025)
for s in (-1, 1): box(-.18 + s * .18, .06, 1.5, .08, .045, .5, 'white', .015, lean=-s * .16)
box(-.18, .095, 1.62, .012, .008, .2, 'iron', 0); ball(-.18, .06, 1.8, .07, 'white', .5)
box(.2, .055, 1.6, .2, .025, .42, 'pink', .008)
done('coat')

# A folding screen of cloth panels.
for i in range(3):
  x, d, turn = -.44 + i * .44, (.0, .06, .0)[i], (.28, -.28, .28)[i]
  box(x, d, 1.0, .42, .012, 1.36, 'cream', 0, turn=turn)
  for s in (-1, 1): box(x + s * .21 * math.cos(turn), d - s * .21 * math.sin(turn), .86, .025, .025, 1.72, 'darkwood', 0)
  for z in (.32, 1.69): box(x, d, z, .44, .026, .03, 'darkwood', 0, turn=turn)
done('screen')

# ---- Dumplings, buns and noodles ----
# A tall rack of shallow trays of dumplings put by to steam.
for x in (-.34, .34):
  for d in (.04, .42): box(x, d, .86, .035, .035, 1.72, 'bamboo', 0)
for n, z in enumerate((.18, .42, .66, .9, 1.14, 1.38, 1.62)):
  box(0, .23, z, .7, .42, .016, 'wood', 0); box(0, .44, z + .025, .7, .014, .05, 'bamboo', 0); box(0, .02, z + .025, .7, .014, .05, 'bamboo', 0)
  if n % 2 == 0 or n == 5:
    for i in range(5):
      for j in range(3): ball(-.25 + i * .125, .11 + j * .12, z + .03, .034, 'dough', .7)
done('trayrack')

# Wash basins stacked high, the top ones heaped.
for x, n, c in ((-.24, 5, 'enamel'), (.24, 6, 'cream')):
  for i in range(n): tub(x, 0, i * .095, .22, .085, c if i % 3 else 'white'); ring(x, 0, i * .095 + .085, .22, .008, 'blue', False)
  for i in range(7): ball(x + math.cos(i * 2.4) * .1, math.sin(i * 2.4) * .1, n * .095 + (i == 0) * .03, .065, 'dough', .7)
done('tubstack')

# A long high shelf of stacked tubs, with cloths and ladles hung beneath.
box(0, .2, 1.72, 1.4, .38, .035, 'darkwood', 0)
for s in (-.62, .62): strut((s, 0, 1.45), (s, .34, 1.7), .014)
for x, n in ((-.5, 4), (-.12, 3), (.26, 5)):
  for i in range(n): tub(x, .2, 1.74 + i * .07, .17, .062, ('enamel', 'white')[i % 2])
  for i in range(5): ball(x + math.cos(i * 2.4) * .07, .2 + math.sin(i * 2.4) * .07, 1.75 + n * .07, .05, 'dough', .7)
rod((.56, .2, 1.74), (.56, .2, 2.04), .08, 'red', 10); rod((.56, .2, 2.04), (.56, .2, 2.09), .025, 'black', 6)
for i, x in enumerate((-.55, -.38, -.2, .02, .2, .42)):
  strut((x, .3, 1.72), (x, .3, 1.58), .004)
  if i % 2: box(x, .3, 1.44, .14, .015, .28, ('white', 'blue', 'cream')[i % 3], .004)
  else: strut((x, .3, 1.58), (x, .3, 1.4), .008, 'steel'); ball(x, .3, 1.37, .045, 'steel', .5)
done('tubshelf')

# The dough roller: a steel bed and rollers driven by belts from two flywheels.
legs(.86, .42, .62, colour='iron', s=.055)
box(0, 0, .65, 1.0, .5, .06, 'iron', .01)
for z in (.78, .9): rod((.06, -.21, z), (.06, .21, z), .055, 'steel', 12)
for d in (-.24, .24): box(.06, d, .84, .16, .04, .34, 'green', .012)
box(.3, 0, .71, .34, .34, .012, 'white', 0, lean=.0); box(-.22, 0, .71, .3, .34, .05, 'dough', .015)
for x, z, r in ((.06, 1.16, .17), (-.6, .72, .13), (.34, .42, .14)):
  ring(x, .28, z, r, .022, 'iron'); ring(x, .28, z, r * .22, .014, 'steel')
  for a in (0, 1.05, 2.1): strut((x - math.cos(a) * r, .28, z - math.sin(a) * r), (x + math.cos(a) * r, .28, z + math.sin(a) * r), .009)
for a, b in (((-.6, .85), (.06, 1.33)), ((-.6, .59), (.34, .28)), ((.23, 1.16), (.48, .42))):
  strut((a[0], .28, a[1]), (b[0], .28, b[1]), .01, 'black')
box(-.6, .18, .36, .1, .2, .72, 'iron', 0); box(.06, .24, 1.03, .06, .06, .2, 'iron', 0)
done('roller')

# The folding work table where dumplings are pinched.
for x in (-.34, .34):
  strut((x, -.2, 0), (x, .2, .66), .016); strut((x, .2, 0), (x, -.2, .66), .016)
box(0, 0, .68, .92, .56, .035, 'wood', .006)
for x in (-.22, .22):
  box(x, 0, .705, .38, .44, .014, 'bamboo', 0)
  for i in range(4):
    for j in range(4):
      if x < 0 or i < 2: ball(x - .12 + i * .08, -.14 + j * .093, .73, .03, 'dough', .65)
tub(.3, .05, .712, .11, .07, 'enamel'); ball(.3, .05, .78, .07, 'pink', .5); rod((.06, -.18, .73), (.34, -.14, .73), .018, 'bamboo', 8)
done('dumplingtable')

# A bottled gas cylinder.
rod((0, 0, 0), (0, 0, .06), .13, 'iron', 14); rod((0, 0, .05), (0, 0, .58), .16, 'blue', 14); ball(0, 0, .58, .16, 'blue', .55)
ring(0, 0, .72, .07, .012, 'iron', False); rod((0, 0, .64), (0, 0, .71), .03, 'steel', 8)
done('gasbottle')

# ---- Sewing ----
# A rail of finished garments on hangers across the room.
rod((-.8, .24, 2.05), (.8, .24, 2.05), .014, 'steel', 6)
for x in (-.76, .76): strut((x, .24, 2.05), (x, .24, 2.5), .01); strut((x, 0, 2.05), (x, .24, 2.05))
x = -.66
while x < .7:
  c = rng.choice(('white', 'cream', 'blue', 'pink', 'green', 'red', 'white'))
  long = rng.choice((.5, .56, .8))
  strut((x, .24, 2.05), (x, .24, 1.96), .004)
  turn = .7 + rng.uniform(-.15, .15)
  box(x, .24, 1.9, .36, .03, .07, c, .012, turn=turn); box(x, .24, 1.88 - long / 2, .28, .028, long, c, .012, turn=turn)
  x += .13
done('clothrail')

# Shelving packed to the top with bolts of cloth, ends out.
for x in (-.45, 0, .45): box(x, .2, .98, .03, .4, 1.96, 'darkwood', 0)
for k, z in enumerate((.05, .52, .99, 1.46, 1.94)):
  box(0, .2, z, .93, .4, .025, 'wood', 0)
  if z > 1.9: continue
  for x0 in (-.225, .225):
    at, up = z + .012, 0
    for layer in range(rng.randint(2, 3)):
      r = .062
      for i in range(3):
        if rng.random() < .88:
          rod((x0 - .14 + i * .135, .03, at + r + layer * r * 1.85), (x0 - .14 + i * .135, .37 + rng.random() * .03, at + r + layer * r * 1.85), r, rng.choice(('red', 'blue', 'cream', 'green', 'ochre', 'white', 'pink')), 8)
done('boltshelf')

# Long rolls of cloth leant in a corner.
for i, c in enumerate(('blue', 'white', 'red', 'cream')):
  x = -.2 + i * .13
  rod((x + .05, .3, 0), (x - .02, .07, 1.62 + i % 2 * .2), .055, c, 8)
  rod((x - .02, .07, 1.62 + i % 2 * .2), (x - .022, .064, 1.68 + i % 2 * .2), .018, 'bamboo', 6)
done('leanbolts')

# Cones of thread on pegs, with scissors and a tape.
box(0, .012, 1.66, .76, .02, .5, 'wood', 0)
for j, z in enumerate((1.5, 1.68, 1.84)):
  for i in range(6):
    x = -.3 + i * .12
    rod((x, .06, z - .01), (x, .06, z + .09), .035, ('red', 'blue', 'white', 'green', 'ochre', 'black', 'pink')[(i + j * 2) % 7], 8, .016)
  box(0, .06, z - .018, .74, .09, .014, 'darkwood', 0)
for s in (-1, 1): strut((.44, .04, 1.72), (.44 + s * .06, .04, 1.52), .007, 'steel'); ring(.44 + s * .065, .04, 1.49, .028, .006, 'black')
strut((-.44, .04, 1.86), (-.46, .05, 1.2), .009, 'ochre')
done('spoolrack')

# The cutting table: cloth spread out, pattern, shears and offcuts under it.
legs(1.2, .6, .76)
box(0, 0, .78, 1.34, .74, .045, 'wood', .008)
box(-.12, 0, .805, .9, .66, .008, 'blue', 0); box(-.12, .34, .66, .9, .01, .3, 'blue', 0)
box(-.2, -.04, .812, .34, .42, .004, 'cream', 0, turn=.2)
for s in (-1, 1): strut((.3, -.1, .815), (.46, -.1 + s * .07, .815), .006, 'steel'); ring(.49, -.1 + s * .085, .815, .03, .007, 'black', False)
for i in range(4): box(.5, .16, .815 + i * .035, .26, .3, .03, ('white', 'red', 'cream', 'green')[i], .006, turn=rng.uniform(-.1, .1))
tub(-.3, 0, 0, .2, .3, 'bamboo')
for i in range(8): ball(-.3 + math.cos(i * 2.4) * .1, math.sin(i * 2.4) * .1, .32 + i % 3 * .03, .08, ('red', 'blue', 'cream', 'white')[i % 4], .55)
done('cuttingtable')

# ---- Altar room ----
# The shrine: a tiled canopy with a valance, curtains looped back, the gilded tablet and a two-step altar of candles.
for x in (-.82, .82): box(x, .08, 1.12, .07, .07, 2.24, 'red', 0)
box(0, .14, 2.26, 1.78, .3, .1, 'red', .012); box(0, .2, 2.36, 1.6, .36, .08, 'darkwood', .012)
for i in range(9): rod((-.72 + i * .18, .3, 2.14), (-.72 + i * .18, .3, 2.2), .03, 'gold', 8)
box(0, .28, 2.12, 1.7, .012, .09, 'gold', 0)
for i in range(17):
  rod((-.8 + i * .1, .285, 2.085), (-.8 + i * .1, .285, 1.98), .03, 'red' if i % 2 else 'gold', 4, .004)
for s in (-1, 1):
  for i in range(5):
    top, mid, low = (s * (.12 + i * .15), .1 + i % 2 * .03, 2.08), (s * (.62 + i * .04), .14 + i % 2 * .03, 1.5), (s * (.6 + i * .045), .12 + i % 2 * .03, .9)
    rod(top, mid, .03, 'red', 5, .045); rod(mid, low, .045, 'red', 5, .06)
  ring(s * .7, .16, 1.5, .09, .016, 'gold')
# The gabled tabernacle over the image.
for s in (-1, 1): box(s * .17, .13, 1.86, .46, .2, .035, 'gold', 0, lean=s * .72)
box(0, .13, 1.71, .7, .22, .035, 'gold', 0)
for x in (-.29, .29): rod((x, .16, 1.14), (x, .16, 1.7), .022, 'gold', 8)
box(0, .04, 1.42, .58, .02, .56, 'darkwood', 0)
ball(0, .13, 1.55, .075, 'gold'); rod((0, .13, 1.22), (0, .13, 1.49), .16, 'gold', 10, .07)
for x in (-.19, .19): ball(x, .14, 1.42, .048, 'gold'); rod((x, .14, 1.18), (x, .14, 1.38), .09, 'red', 8, .04)
box(0, .2, 1.12, 1.0, .4, .07, 'red', .012); box(0, .28, .84, 1.42, .54, .06, 'red', .012)
for x in (-.64, .64):
  for d in (.07, .5): box(x, d, .41, .07, .07, .82, 'darkwood', 0)
box(0, .54, .66, 1.36, .02, .3, 'red', 0); box(0, .553, .66, 1.1, .008, .18, 'gold', 0)
for i in range(6): box(-.42 + i * .17, .562, .66, .07, .008, .1, 'red', 0)
for i in range(13):
  x = -.45 + i * .075
  rod((x, .3, 1.155), (x, .3, 1.2 + (i % 3) * .025), .016, 'white' if i % 2 else 'red', 6); ball(x, .3, 1.235 + (i % 3) * .025, .012, 'gold', 1.6)
rod((0, .48, .87), (0, .48, .99), .1, 'gold', 12, .12)
for i in range(5): strut((-.03 + i * .015, .48, .99), (-.06 + i * .03, .48, 1.24), .0035, 'wood')
for x in (-.5, .5): rod((x, .46, .87), (x, .46, 1.1), .022, 'gold', 8); ball(x, .46, 1.18, .06, 'red', 1.2)
for x in (-.28, .28):
  tub(x, .46, .87, .09, .03, 'white')
  for i in range(4): ball(x + math.cos(i * 1.6) * .035, .46 + math.sin(i * 1.6) * .035, .93 + (i == 0) * .045, .034, 'ochre')
done('shrinealtar')

# Offering banners on a pole: long scrolls with diamond charms between.
rod((-.55, .08, 2.12), (.55, .08, 2.12), .016, 'darkwood', 6)
for x in (-.5, .5): strut((x, 0, 2.12), (x, .08, 2.12))
for i, x in enumerate((-.42, -.21, 0, .21, .42)):
  strut((x, .08, 2.12), (x, .08, 1.96), .004, 'red')
  if i % 2:
    box(x, .08, 1.88, .13, .02, .13, 'gold', 0, lean=math.pi / 4); box(x, .093, 1.88, .07, .006, .07, 'red', 0, lean=math.pi / 4)
    box(x, .08, 1.52, .11, .012, .46, 'red', 0); ball(x, .08, 1.24, .035, 'gold', 1.6)
  else:
    box(x, .08, 1.56, .15, .012, .8, 'red', 0)
    for j in range(5): box(x, .09, 1.84 - j * .13, .07, .004, .07, 'gold', 0)
    box(x, .08, 1.14, .17, .02, .03, 'darkwood', 0)
done('banners')

# A red paper lantern on its cord.
rod((0, 0, 2.52), (0, 0, 2.24), .004, 'iron', 4); ball(0, 0, 2.08, .16, 'red', .95)
for z in (1.93, 2.23): rod((0, 0, z - .015), (0, 0, z + .015), .07, 'gold', 12)
for i in range(6): strut((-.04 + i * .016, 0, 1.92), (-.04 + i * .016, 0, 1.76), .004, 'gold')
done('lantern')

# A long low altar bench with kneeling cushions.
legs(1.0, .22, .4)
box(0, 0, .43, 1.15, .34, .05, 'darkwood', .008)
for x in (-.3, .3): rod((x, 0, .455), (x, 0, .53), .15, 'red', 14); ball(x, 0, .53, .14, 'red', .25)
done('prayerbench')

# ---- The brothel ----
# A dressing table with its mirror, bottles, powder and comb.
legs(.66, .34, .68, d=.21)
box(0, .21, .7, .76, .42, .04, 'darkwood', .008); box(0, .21, .61, .68, .36, .14, 'darkwood', .008)
for x in (-.17, .17): ball(x, .4, .61, .016, 'gold')
for x in (-.25, .25): strut((x, .06, .72), (x, .05, 1.5), .018, 'darkwood')
rod((0, .045, 1.22), (0, .06, 1.22), .27, 'darkwood', 18); rod((0, .06, 1.22), (0, .066, 1.22), .235, 'glass', 18)
for i, x in enumerate((-.3, -.22, -.14, .22, .29)):
  rod((x, .16 + i % 2 * .1, .72), (x, .16 + i % 2 * .1, .8 + i % 3 * .03), .028, ('pink', 'glass', 'red', 'green', 'white')[i], 8)
tub(.06, .24, .72, .06, .035, 'pink'); box(-.04, .34, .728, .14, .03, .012, 'black', 0)
done('vanity')

# Dresses and a slip hung from a rail on the wall.
rod((-.46, .09, 1.84), (.46, .09, 1.84), .012, 'bamboo', 6)
for x in (-.43, .43): strut((x, 0, 1.84), (x, .09, 1.84))
for x, c, long in ((-.3, 'red', .9), (-.02, 'pink', .62), (.28, 'green', .84)):
  strut((x, .09, 1.84), (x, .09, 1.77), .004)
  box(x, .09, 1.7, .24, .045, .1, c, .02); rod((x, .09, 1.66), (x, .09, 1.66 - long), .07, c, 8, .15)
done('dresses')

# ---- Second pass: things still missing against the drawing ----
# Two narrow tall frames and a small cupboard, as drawn on the clinic walls.
for x in (-.08, .08): box(x, .012, 1.55, .1, .022, .42, 'darkwood', 0); box(x, .025, 1.55, .07, .006, .37, 'white', 0)
box(-.48, .08, 1.92, .42, .15, .3, 'wood', .008)
for x in (-.58, -.38): box(x, .158, 1.92, .17, .008, .23, 'glass', 0)
box(.4, .012, 1.9, .2, .022, .24, 'wood', 0); box(.4, .025, 1.9, .16, .006, .2, 'cream', 0)
done('wallframes')

# The grinding wheel on its wall mount with boards stacked over it.
for z in (1.62, 1.72, 1.82): box(0, .14, z, .44, .24, .07, 'bamboo', .008)
box(0, .1, 1.5, .5, .2, .04, 'darkwood', 0)
ring(0, .17, 1.12, .2, .035, 'wood'); ring(0, .17, 1.12, .04, .015, 'iron')
for a in (0, .8, 1.6, 2.4): strut((-math.cos(a) * .2, .17, 1.12 - math.sin(a) * .2), (math.cos(a) * .2, .17, 1.12 + math.sin(a) * .2), .01, 'wood')
strut((0, 0, 1.12), (0, .17, 1.12), .025); box(0, .17, .74, .22, .2, .08, 'wood', 0)
for x in (-.07, -.02, .04, .08): strut((x, .17, .72), (x * 1.5, .17, .25), .008, 'bristle')
done('brushwheel')

# A pair of offering scrolls, narrow enough to flank the shrine.
strut((-.14, .05, 2.2), (.14, .05, 2.2), .012, 'darkwood')
for x, long in ((-.07, .9), (.08, .7)):
  strut((x, .05, 2.2), (x, .05, 2.02), .004, 'red'); box(x, .05, 1.96, .09, .016, .09, 'gold', 0, lean=math.pi / 4)
  box(x, .05, 1.84 - long / 2, .1, .012, long, 'red', 0)
  for j in range(int(long / .16)): box(x, .06, 1.74 - j * .14, .05, .004, .06, 'gold', 0)
done('scrolls')

# The long table laid before the shrine.
legs(.8, .26, .66)
box(0, 0, .68, .9, .36, .04, 'darkwood', .006); box(0, .17, .57, .86, .014, .18, 'red', 0)
for i in range(6):
  x = -.36 + i * .145
  if i % 3 == 1: rod((x, 0, .7), (x, 0, .86), .02, 'gold', 6); ball(x, 0, .89, .022, 'red', 1.5)
  else:
    tub(x, 0, .7, .055, .03, 'white'); ball(x, 0, .75, .032, 'ochre')
done('longtable')

# A striped cloth shade over the sewing bench.
for i in range(12):
  x = -.72 + i * .131
  box(x, .2, 1.98, .132, .42, .012, 'white' if i % 2 else 'blue', 0)
  box(x, .41, 1.9, .132, .012, .15, 'white' if i % 2 else 'blue', 0)
for x in (-.74, .74): strut((x, 0, 1.78), (x, .4, 1.96), .012, 'bamboo')
done('awning')

# Open wooden shelving of folded work in flat stacks.
for x in (-.42, 0, .42): box(x, .18, .95, .03, .34, 1.9, 'wood', 0)
for z in (.08, .42, .76, 1.1, 1.44, 1.78):
  box(0, .18, z, .87, .34, .022, 'wood', 0)
  for x0 in (-.21, .21):
    for i in range(rng.randint(2, 6)): box(x0 + rng.uniform(-.015, .015), .19, z + .034 + i * .044, .33, .28, .038, rng.choice(('cream', 'white', 'cream', 'blue', 'ochre')), 0)
done('stackshelf')

# A small television up on a wall shelf.
box(0, .18, 1.52, .56, .34, .03, 'darkwood', 0)
for x in (-.22, .22): strut((x, 0, 1.3), (x, .3, 1.5), .01)
box(0, .17, 1.7, .42, .28, .3, 'wood', .02); box(-.05, .315, 1.71, .26, .012, .22, 'black'); box(-.05, .324, 1.71, .21, .006, .17, 'glass', .02)
for s in (-1, 1): strut((s * .02, .16, 1.85), (s * .18, .14, 2.12), .004, 'steel')
done('tvshelf')

# The long shelf of stacked basins over the dumpling tables, with the bottle and its pipe.
box(0, .22, 1.62, 2.0, .42, .04, 'darkwood', 0)
for s in (-.92, 0, .92): strut((s, 0, 1.32), (s, .38, 1.6), .016)
for x, n, c in ((-.76, 7, 'white'), (-.3, 6, 'enamel'), (.18, 7, 'cream')):
  for i in range(n): tub(x, .22, 1.645 + i * .082, .21, .074, c if i % 3 else 'white'); ring(x, .22, 1.645 + i * .082 + .074, .21, .007, 'blue', False)
  for i in range(7): ball(x + math.cos(i * 2.4) * .09, .22 + math.sin(i * 2.4) * .09, 1.645 + n * .082, .06, 'dough', .7)
rod((.66, .2, 1.65), (.66, .2, 2.08), .1, 'enamel', 12); ball(.66, .2, 2.08, .1, 'enamel', .6)
strut((.66, .2, 2.12), (.66, .2, 2.5), .012, 'steel'); strut((.76, .2, 1.95), (.9, .1, 1.95), .012, 'steel'); strut((.9, .1, 1.95), (.9, .1, 2.5), .012, 'steel')
x = -.85
while x < .9:
  strut((x, .34, 1.6), (x, .34, 1.44), .004)
  if rng.random() < .4: box(x, .34, 1.3, .1, .012, .28, rng.choice(('white', 'cream', 'iron')), 0)
  else: strut((x, .34, 1.44), (x, .34, 1.2), .009, 'steel'); ball(x, .34, 1.18, .04, 'steel', .5)
  x += .14 + rng.random() * .06
done('basinshelf')

# A boarded counter with a pot and crocks on it.
box(0, 0, .39, .7, .5, .74, 'bamboo', .01); box(0, 0, .79, .76, .56, .05, 'wood', .008)
for x in (-.34, 0, .34): box(x, .254, .39, .04, .012, .74, 'wood', 0)
tub(-.18, 0, .815, .14, .17, 'steel'); ball(-.18, 0, .99, .13, 'steel', .35); tub(.16, .08, .815, .09, .1, 'enamel'); rod((.18, -.12, .815), (.18, -.12, 1.0), .05, 'bristle', 10)
done('counter')

# The small padded table where the doctor gives a child an injection.
legs(.6, .36, .6, colour='iron', s=.035)
box(0, 0, .28, .6, .36, .02, 'iron', 0); box(0, 0, .63, .68, .44, .07, 'white', .025)
# The child lying on it is posed in the game.
box(.24, 0, .7, .14, .24, .05, 'cream', .015)
done('examtable')

# A high shelf right across the wall, piled with folded work.
box(0, .16, 2.12, 2.1, .32, .025, 'darkwood', 0)
for s in (-.95, 0, .95): strut((s, 0, 1.98), (s, .28, 2.11), .01)
x = -.98
while x < .9:
  w = .22 + rng.random() * .16
  for i in range(rng.randint(2, 5)): box(x + w / 2, .16, 2.155 + i * .05, w, .28, .042, rng.choice(('cream', 'white', 'blue', 'cream', 'ochre')), .008)
  x += w + .03
done('highstacks')

# The long board of pattern sticks leaning up the wall, ladder fashion.
for x in (-.11, .03): strut((x + .2, .34, 0), (x - .12, .03, 2.3), .022, 'bamboo')
for i in range(12):
  t = (i + .5) / 12
  strut((-.11 + .2 * (1 - t) - .12 * t, .34 - .31 * t, 2.3 * t), (.03 + .2 * (1 - t) - .12 * t, .34 - .31 * t, 2.3 * t), .012, 'bamboo')
done('patternladder')

# ---- Fourth pass: things the drawing shows that were still missing ----
# A pedestal sink: a column under a wide basin with a backsplash and a tap.
rod((0, .22, 0), (0, .22, .72), .07, 'white', 10, .06)
box(0, .22, .04, .26, .24, .08, 'white', .01)
box(0, .22, .82, .6, .44, .14, 'white', .03); box(0, .22, .895, .5, .34, .012, 'glass', 0)
box(0, .02, 1.02, .62, .04, .3, 'white', .01)
strut((0, .06, 1.04), (0, .16, .99), .012, 'steel'); strut((0, .16, .99), (0, .16, .94), .012, 'steel')
for x in (-.12, .12): ball(x, .06, 1.06, .02, 'steel')
done('pedsink')

# A wide wall window of wired glass, drawn with slanting bright strokes.
box(0, .03, 1.75, 1.2, .06, .7, 'darkwood', .008); box(0, .065, 1.75, 1.1, .01, .6, 'glass', 0)
for i in range(5):
  x = -.5 + i * .25
  strut((x - .12, .075, 1.48), (x + .12, .075, 2.02), .012, 'white')
done('hatchwin')

# A low bench for a seamstress to sit on, with boards stacked under it.
legs(1.0, .56, .72, colour='darkwood', s=.05)
box(0, 0, .75, 1.04, .62, .05, 'wood', .008)
box(0, 0, .5, .96, .52, .02, 'darkwood', 0)
for i in range(5): box(-.05 + (i % 2) * .04, 0, .1 + i * .08, .8, .4, .05, rng.choice(('cream', 'ochre', 'wood', 'bamboo')), .006)
box(0, -.29, .62, .94, .02, .2, 'wood', 0)
for x in (-.3, 0, .3): box(x, -.3, .62, .02, .015, .2, 'iron', 0)
done('sewbench')

# A tall coiled spring standing against the wall, as drawn at the edge of the clinic.
for i in range(26):
  a = i * .9
  strut((math.cos(a) * .05, .06 + math.sin(a) * .05, .25 + i * .06), (math.cos(a + .9) * .05, .06 + math.sin(a + .9) * .05, .25 + (i + 1) * .06), .012, 'iron')
box(0, .06, .1, .16, .16, .2, 'darkwood', .01)
done('coil')

# A dark film frame with two pale figures, lit from behind.
box(0, .03, 1.6, .7, .05, .5, 'black', .008); box(0, .06, 1.6, .64, .01, .44, 'cream', 0)
for x in (-.15, .15):
  ball(x, .07, 1.72, .045, 'iron', 1.2); box(x, .07, 1.55, .09, .008, .24, 'iron', 0)
  strut((x - .1, .07, 1.62), (x + .1, .07, 1.62), .008, 'iron')
done('xray')

os.makedirs(os.path.dirname(OUT), exist_ok=True)
for o in bpy.context.scene.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, use_selection=True, export_yup=True)
print('props', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in props.items()})
