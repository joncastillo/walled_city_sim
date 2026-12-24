# Models the things drawn in the HOMES of the section drawing (public/references/grand-panorama-1.jpg to 5):
# tube-frame bunks, a bed with another hung over it, cupboards piled to the ceiling, the cooking corner, clothes on
# poles and walls of hung things.
#   blender -b --factory-startup --python tools-project/blender/home-props.py
# Each prop is one object. Its back is on the XZ plane and it stands out towards -Y (the game's +Z); floor pieces are
# centred on the origin, wall pieces have their height built in.
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'components', 'household', 'home-props', 'home-props.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(1987)

COLOURS = {
  'wood': '#6e4a30', 'darkwood': '#3f2d20', 'steel': '#8b8c84', 'iron': '#3c3b37', 'tube': '#5d6a63', 'enamel': '#d9d6ca',
  'red': '#9c3a2c', 'blue': '#3f6c8c', 'green': '#587a5e', 'ochre': '#b08d57', 'cream': '#d2cbb4', 'white': '#e6e2d6',
  'bamboo': '#b59a5c', 'black': '#1f1e1c', 'glass': '#8fa9b6', 'pink': '#b9807a', 'slate': '#54707c', 'sheet': '#c4b697',
  'plum': '#76506a', 'olive': '#6d7a52', 'brown': '#7a4438', 'tile': '#b9c4bd',
}
CLOTH = ('red', 'slate', 'cream', 'olive', 'plum', 'ochre', 'blue', 'pink', 'white', 'green')
mats = {}
def mat(name):
  if name not in mats:
    m = bpy.data.materials.new('home-' + name)
    h = COLOURS[name]
    rgb = [(int(h[i:i+2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = .45 if name in ('enamel', 'steel', 'glass') else .82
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
def box(x, d, z, w, deep, high, colour, bevel=0, turn=0, lean=0):
  bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -d, z), rotation=(0, lean, turn))
  o = bpy.context.object
  o.scale = (w, deep, high); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
  return keep(o, colour, bevel if min(w, deep, high) > bevel * 2.5 else 0)

def rod(a, b, r, colour, sides=5, r2=None):
  a, b = Vector((a[0], -a[1], a[2])), Vector((b[0], -b[1], b[2]))
  v = b - a
  bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=v.length, location=(a + b) / 2)
  o = bpy.context.object
  o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = v.to_track_quat('Z', 'Y')
  return keep(o, colour)

def path(points, r, colour):
  for a, b in zip(points, points[1:]): rod(a, b, r, colour)

def ball(x, d, z, r, colour, flat=1):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=5, radius=r, location=(x, -d, z))
  o = bpy.context.object
  o.scale.z = flat
  return keep(o, colour)

def ring(x, d, z, r, thick, colour, upright=True):
  bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=12, minor_segments=4,
    location=(x, -d, z), rotation=(math.pi / 2 if upright else 0, 0, 0))
  return keep(bpy.context.object, colour)

# A shape cut out of cloth: points are (x, z), d its distance out, thick its thickness. The face is divided finely and
# hung in folds that deepen towards the hem, with the body filled out and the edges drawn thin.
def cut(points, d, thick, colour):
  bm = bmesh.new()
  face = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in points])
  bmesh.ops.triangulate(bm, faces=[face])
  bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=4, use_grid_fill=True)
  bm.verts.index_update()
  xs = [x for x, _ in points]; zs = [z for _, z in points]
  mid, half, top, drop = (max(xs) + min(xs)) / 2, (max(xs) - min(xs)) / 2, max(zs), max(zs) - min(zs)
  edge = {v.index for e in bm.edges if e.is_boundary for v in e.verts}
  phase = mid * 40 + top * 17
  def fold(x, z):
    down = (top - z) / drop
    return (.25 + down) * (.024 * math.sin((x - mid) / half * 8.5 + phase + down * 2.2) + .009 * math.sin((x - mid) / half * 19 - down * 7 + phase))
  co = [v.co.copy() for v in bm.verts]; tris = [[v.index for v in f.verts] for f in bm.faces]
  rim = [[v.index for v in e.verts] for e in bm.edges if e.is_boundary]
  bm.free()
  n = len(co)
  verts = []
  for side in (1, -1):
    for i, c in enumerate(co):
      swell = .004 if i in edge else thick / 2 + .006 * max(0, 1 - ((c.x - mid) / half * 1.6) ** 2)
      verts.append((c.x, -(d + fold(c.x, c.z) + side * swell), c.z))
  faces = [tuple(t) for t in tris] + [tuple(i + n for i in reversed(t)) for t in tris] + [(a, a + n, b + n, b) for a, b in rim]
  me = bpy.data.meshes.new('c'); me.from_pydata(verts, [], faces)
  bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
  for poly in me.polygons: poly.use_smooth = True
  me.set_sharp_from_angle(angle=math.radians(55))
  o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o)
  return keep(o, colour)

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

# ---- Small things used by several props ----
def shirt(x, d, z, s, colour):  # z is the hanger's height
  path([(x, d, z + .06 * s), (x, d, z + .02)], .004, 'iron')
  w, h = .17 * s, .46 * s
  cut([(x - .05 * s, z), (x - w, z - .06 * s), (x - w - .05 * s, z - .24 * s), (x - w + .02, z - .26 * s), (x - .11 * s, z - .13 * s),
       (x - .12 * s, z - h), (x + .12 * s, z - h), (x + .11 * s, z - .13 * s), (x + w - .02, z - .26 * s), (x + w + .05 * s, z - .24 * s),
       (x + w, z - .06 * s), (x + .05 * s, z), (x, z - .05 * s)], d, .03, colour)
  path([(x - .052 * s, d + .024, z - .004), (x, d + .03, z - .052 * s), (x + .052 * s, d + .024, z - .004)], .006, 'cream' if colour != 'cream' else 'slate')

def trousers(x, d, z, s, colour):
  path([(x - .1 * s, d, z + .03), (x + .1 * s, d, z + .03)], .008, 'wood')
  cut([(x - .11 * s, z + .02), (x + .11 * s, z + .02), (x + .13 * s, z - .62 * s), (x + .03 * s, z - .62 * s), (x, z - .2 * s),
       (x - .03 * s, z - .62 * s), (x - .13 * s, z - .62 * s)], d, .03, colour)
  box(x, d, z - .005, .226 * s, .05, .034 * s, 'darkwood' if colour != 'darkwood' else 'black', .006)

def frock(x, d, z, s, colour):
  path([(x, d, z + .06 * s), (x, d, z + .02)], .004, 'iron')
  cut([(x - .09 * s, z), (x - .15 * s, z - .1 * s), (x - .09 * s, z - .13 * s), (x - .07 * s, z - .2 * s), (x - .17 * s, z - .48 * s),
       (x + .17 * s, z - .48 * s), (x + .07 * s, z - .2 * s), (x + .09 * s, z - .13 * s), (x + .15 * s, z - .1 * s), (x + .09 * s, z), (x, z - .04 * s)], d, .035, colour)

def towel(x, d, z, w, h, colour):
  box(x, d, z - h / 2, w, .022, h, colour, .006)
  box(x, d + .012, z - h + .06, w, .004, .025, 'white')

def shoes(x, d, z, s, colour):
  for dx in (-.035, .035):
    box(x + dx * s, d, z + .025 * s, .06 * s, .17 * s, .045 * s, colour, .014)

def case(x, d, z, w, deep, h, colour):
  box(x, d, z + h / 2, w, deep, h, colour, .014)
  box(x, d + deep / 2 + .004, z + h / 2, w * .96, .008, .014, 'darkwood')
  box(x, d + deep / 2 + .012, z + h / 2, .09, .014, .022, 'black')
  for s in (-.3, .3): box(x + s * w, d + deep / 2 + .006, z + h / 2, .03, .012, .03, 'bamboo')

def basin(x, d, z, r, colour):
  rod((x, d, z), (x, d, z + r * .45), r * .7, colour, 20, r)
  ring(x, d, z + r * .45, r, r * .055, 'blue' if colour == 'enamel' else colour, False)

def jar(x, d, z, r, h, colour):
  rod((x, d, z), (x, d, z + h), r, colour, 8)
  rod((x, d, z + h), (x, d, z + h + .025), r * .55, 'black', 8)

def quilt(x, d, z, w, deep, colour, band):
  for i, t in enumerate((0, .045)):
    box(x, d, z + t + .022, w - i * .03, deep - i * .03, .044, colour, .018)
  box(x, d + deep / 2 - .012, z + .045, w * .92, .006, .016, band)
  box(x - w * .22, d, z + .093, .04, deep * .86, .005, band)
  box(x + w * .22, d, z + .093, .04, deep * .86, .005, band)

def pillow(x, d, z, w, deep, colour):
  box(x, d, z + .045, w, deep, .09, colour, .035)

# A printed curtain hung in folds from a wire, between x0 and x1.
# One curtain hung on rings: a continuous sheet in pleats, gathered tight at the wire and opening towards the hem.
def pleats(x0, x1, d, rows, colour, proud=0, deep=.028):
  n = max(3, int((x1 - x0) / .11)); cols = n * 6
  def at(i, z, k):
    t = i / cols; a = t * n * 2 * math.pi
    swing = deep * (.45 + .55 * k) * (math.sin(a) + .22 * math.sin(2.7 * a + 1.3))
    return (x0 + t * (x1 - x0) + .006 * k * math.sin(a * .37), -(d + proud + swing), z + (.012 * k * math.sin(a * .5 + .8) if k > .9 else 0))
  verts = [at(i, z, k) for z, k in rows for i in range(cols + 1)]
  faces = [(r * (cols + 1) + i, r * (cols + 1) + i + 1, (r + 1) * (cols + 1) + i + 1, (r + 1) * (cols + 1) + i)
           for r in range(len(rows) - 1) for i in range(cols)]
  me = bpy.data.meshes.new('p'); me.from_pydata(verts, [], faces)
  for poly in me.polygons: poly.use_smooth = True
  o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
  keep(o, colour)
  return n

def drape(x0, x1, d, top, bottom, colour, band):
  path([(x0 - .03, d, top), (x1 + .03, d, top)], .006, 'iron')
  drop = top - .022 - bottom
  n = pleats(x0, x1, d, [(top - .022 - drop * k, k) for k in (0, .06, .2, .45, .7, .92, 1)], colour)
  k = (top - .022 - bottom - .14) / drop
  for side in (.004, -.004): pleats(x0, x1, d, [(bottom + .158, k - .02), (bottom + .122, k + .02)], band, side)
  for i in range(n): ring(x0 + (i + .25) * (x1 - x0) / n, d, top - .009, .016, .003, 'steel')

def mattress(z, w, deep, colour):
  box(0, 0, z + .055, w, deep, .11, colour, .04)

# ---- Beds ----
# A steel tube end frame: two posts, an arched head and bars between.
def endframe(x, deep, high, bars):
  for d in (-deep / 2, deep / 2): rod((x, d, 0), (x, d, high), .019, 'tube', 6)
  path([(x, -deep / 2, high), (x, -deep / 4, high + .08), (x, deep / 4, high + .08), (x, deep / 2, high)], .019, 'tube')
  for z in bars: rod((x, -deep / 2, z), (x, deep / 2, z), .012, 'tube')

def bunk(name, a, b, curtain, garment):
  W, D = 1.8, .76
  for x in (-W / 2, W / 2): endframe(x, D, 1.74, (.3, .72, .98, 1.3, 1.62))
  for z, sheet in ((.3, 'sheet'), (1.28, 'white')):
    for d in (-D / 2, D / 2): rod((-W / 2, d, z), (W / 2, d, z), .02, 'tube', 6)
    box(0, 0, z + .02, W, D, .025, 'darkwood')
    mattress(z + .03, W - .06, D - .03, sheet)
    box(.1, D / 2 - .008, z + .06, W * .7, .012, .13, sheet, .004)
  pillow(-.64, 0, .43, .3, .5, 'white'); pillow(-.64, -.02, 1.41, .3, .48, 'pink')
  quilt(.42, 0, .44, .7, .66, a, b)
  quilt(.5, -.05, 1.42, .55, .6, b, 'cream')
  for z in (1.55, 1.68): rod((-.34, D / 2, z), (W / 2, D / 2, z), .011, 'tube')
  for x in (-.34, .1, .52): rod((x, D / 2, 1.3), (x, D / 2, 1.68), .011, 'tube')
  for x in (.56, .8): rod((x, D / 2 + .09, 0), (x, D / 2 + .02, 1.6), .013, 'tube', 6)
  for i in range(5):
    z = .24 + i * .27
    rod((.56, D / 2 + .09 - z * .044, z), (.8, D / 2 + .09 - z * .044, z), .01, 'tube')
  drape(-.86, -.86 + curtain, D / 2 + .035, 1.25, .34, b if garment == 'slate' else a, 'cream')
  # Stored underneath: cases, a basin, three people's shoes.
  case(-.52, -.04, .0, .5, .56, .2, 'brown'); case(-.52, -.04, .2, .42, .5, .07, 'slate')
  basin(.06, .06, .01, .17, 'red' if a == 'red' else 'enamel'); basin(.06, .06, .08, .15, 'enamel')
  box(.5, -.1, .11, .34, .4, .2, 'ochre', .02)
  shoes(-.12, .3, 0, 1, 'black'); shoes(.3, .36, 0, .85, 'brown'); shoes(.5, .32, 0, .65, 'red')
  shirt(.12, D / 2 + .03, 1.27, .72, garment)
  towel(-W / 2 - .03, .1, 1.62, .03, .5, 'pink')
  for x, c, r in ((-W / 2 + .06, 'cream', .1), (W / 2 - .05, 'olive', .085)):
    ball(x, D / 2 + .04, 1.08, r, c, 1.2); path([(x, D / 2 + .02, 1.3), (x, D / 2 + .04, 1.17)], .005, 'iron')
  box(.62, -.22, 1.52, .36, .26, .12, 'cream', .04); box(.64, -.22, 1.63, .28, .22, .09, a, .03)
  done(name)

bunk('tubebunk', 'red', 'slate', .5, 'slate')
bunk('tubebunk2', 'olive', 'plum', .72, 'white')

# A bed with a second one slung over it on rods from the ceiling, as the drawing shows them.
# The game now draws its own in code (components/household/hung-bed/over-bed.ts); these stay as the size guide.
def hungbed(name, a, b):
  W, D = 1.8, .76
  for x in (-W / 2, W / 2): endframe(x, D, .72, (.3, .52))
  for d in (-D / 2, D / 2): rod((-W / 2, d, .34), (W / 2, d, .34), .02, 'tube', 6)
  box(0, 0, .36, W, D, .025, 'darkwood')
  mattress(.37, W - .06, D - .03, 'sheet')
  box(-.05, D / 2 - .008, .4, W * .75, .012, .14, 'sheet', .004)
  pillow(-.64, 0, .475, .3, .52, 'white'); quilt(.4, 0, .48, .8, .66, a, b)
  for x in (-W / 2 + .04, W / 2 - .04):
    for d in (-D / 2 + .03, D / 2 - .03): rod((x, d, 1.55), (x, d, 2.52), .009, 'iron')
  for d in (-D / 2 + .02, D / 2 - .02): box(0, d, 1.57, W, .035, .08, 'wood', .008)
  box(0, 0, 1.55, W - .04, D - .04, .022, 'darkwood')
  mattress(1.56, W - .1, D - .08, 'white')
  pillow(.62, 0, 1.67, .3, .46, 'cream'); quilt(-.3, 0, 1.67, .75, .62, b, 'white')
  rod((-W / 2 + .04, D / 2 - .03, 1.88), (W / 2 - .04, D / 2 - .03, 1.88), .009, 'iron')
  for x in (-.86, -.62): rod((x, D / 2 + .1, .0), (x, D / 2, 1.58), .012, 'wood', 5)
  for i in range(5):
    z = .24 + i * .28
    rod((-.86, D / 2 + .1 - z * .063, z), (-.62, D / 2 + .1 - z * .063, z), .01, 'wood')
  towel(-.2, D / 2 + .02, 1.56, .2, .3, 'pink'); towel(.08, D / 2 + .02, 1.56, .14, .42, 'white')
  for x, c in ((.34, 'ochre'), (.56, 'slate')):
    ball(x, D / 2, 1.3, .085, c, 1.2); path([(x, D / 2 - .03, 1.54), (x, D / 2, 1.39)], .005, 'iron')
  case(.42, -.06, 0, .56, .54, .22, 'darkwood'); case(-.18, -.08, 0, .46, .5, .26, 'green')
  shoes(.05, .32, 0, .9, 'blue'); shoes(.4, .34, 0, .65, 'pink')
  drape(.3, .88, D / 2 + .035, 1.45, .42, a, 'white')
  done(name)

hungbed('hungbed', 'slate', 'red')
hungbed('hungbed2', 'plum', 'olive')

# A sheet of pale printed cloth drawn across a bed, the drawing's commonest wall: 1.1 wide, 1.9 high.
drape(-.56, .56, 0, 1.92, .3, 'sheet', 'slate')
done('bedcurtain')

# ---- Cupboards and stores ----
def almirah(name, wood, sticker):
  W, D = .86, .42
  box(0, 0, .86, W, D, 1.6, wood, .012)
  box(0, .006, 1.69, W + .05, D + .04, .04, 'darkwood', .008)
  for x in (-W / 2 + .05, W / 2 - .05): box(x, D / 2 - .06, .035, .06, .06, .07, 'darkwood')
  for s in (-1, 1):
    x = s * W / 4
    box(x, D / 2 + .006, 1.0, W / 2 - .045, .012, 1.22, wood, .004)
    box(x, D / 2 + .016, 1.27, W / 2 - .13, .006, .52, 'glass' if s < 0 else 'darkwood')
    box(x, D / 2 + .016, .68, W / 2 - .13, .006, .42, 'darkwood')
    rod((s * .035, D / 2 + .03, .92), (s * .035, D / 2 + .03, 1.06), .009, 'bamboo')
  cut([(W / 4, 1.42), (W / 4 + .07, 1.34), (W / 4, 1.26), (W / 4 - .07, 1.34)], D / 2 + .024, .004, sticker)
  for x in (-.2, .2):
    box(x, D / 2 + .012, .18, .38, .014, .2, wood, .004); box(x, D / 2 + .024, .2, .09, .014, .022, 'bamboo')
  case(-.1, 0, 1.72, .6, .38, .19, 'brown'); case(.02, 0, 1.91, .5, .34, .16, 'slate'); case(-.06, 0, 2.07, .44, .32, .13, 'ochre')
  jar(.33, 0, 1.72, .07, .2, 'enamel'); box(.02, 0, 2.27, .34, .28, .11, 'cream', .04)
  shirt(W / 2 - .2, D / 2 + .05, 1.62, .8, 'white')
  done(name)

almirah('almirah', 'wood', 'red')
almirah('almirah2', 'olive', 'white')

# Trunks and suitcases stacked, a cloth over the top one, and the thermos and clock that live there.
case(0, 0, 0, .7, .42, .3, 'green'); case(.01, 0, .3, .64, .4, .22, 'brown'); case(-.02, 0, .52, .56, .36, .17, 'darkwood')
box(-.02, .02, .7, .6, .4, .012, 'white'); box(-.02, .215, .65, .5, .006, .1, 'white')
jar(-.18, 0, .71, .055, .26, 'red'); jar(-.04, .05, .71, .03, .12, 'glass')
box(.13, -.02, .78, .15, .08, .13, 'blue', .02); rod((.13, .02, .79), (.13, .03, .79), .045, 'white', 10)
box(.1, .1, .725, .2, .12, .025, 'ochre')
done('cases')

# A child's table with school books and a lamp, the stool drawn under it.
W, D = .66, .4
for x in (-.29, .29):
  for d in (-.16, .16): rod((x, d, 0), (x, d, .7), .016, 'wood', 6)
box(0, 0, .72, W, D, .032, 'wood', .008); box(0, .17, .64, .56, .02, .11, 'darkwood')
for i, (c, w) in enumerate((('blue', .2), ('red', .18), ('cream', .19))): box(-.18, -.05, .75 + i * .028, w, .14, .026, c, .004, i * .12)
box(.05, .06, .742, .22, .16, .01, 'white', 0, -.1)
rod((.16, .1, .755), (.24, .03, .755), .005, 'ochre')
rod((.24, -.1, .737), (.24, -.1, .76), .06, 'green', 10); path([(.24, -.1, .76), (.27, -.12, .96), (.18, -.07, 1.02)], .008, 'steel')
rod((.18, -.07, 1.04), (.14, -.03, .95), .025, 'green', 10, .07)
box(-.02, -.12, .77, .09, .05, .06, 'pink', .012)
box(.02, .14, .42, .28, .24, .025, 'wood', .006)
for x in (-.09, .13):
  for d in (.05, .23): rod((x, d, 0), (x, d, .41), .012, 'wood', 5)
ball(-.33, .2, .5, .11, 'red', 1.15); path([(-.33, .16, .72), (-.33, .2, .62)], .008, 'black')
done('studydesk')

# The shoes of the household on a rack by the door, a school bag and umbrellas beside.
for x in (-.3, .2):
  for d in (-.11, .11): rod((x, d, 0), (x, d, .34), .01, 'bamboo')
for z in (.08, .3):
  for d in (-.09, 0, .09): rod((-.3, d, z), (.2, d, z), .007, 'bamboo')
for x, z, s, c in ((-.21, .09, 1, 'black'), (-.04, .09, .95, 'brown'), (.11, .09, .7, 'white'), (-.2, .31, .9, 'darkwood'), (-.02, .31, .65, 'red'), (.12, .31, .8, 'blue')):
  shoes(x, 0, z, s, c)
box(.31, .02, .17, .16, .14, .26, 'green', .05); box(.31, .095, .12, .11, .02, .11, 'olive', .01)
for dx, c in ((-.33, 'black'), (-.37, 'slate')):
  rod((dx, -.02, .03), (dx, -.1, .66), .022, c, 6, .006); path([(dx, -.1, .66), (dx, -.11, .76), (dx + .05, -.11, .74)], .008, 'darkwood')
done('shoerack')

# A wooden-armed settee with loose cushions, crocheted backs, a folded blanket and a newspaper.
W, D = 1.42, .62
for x in (-W / 2 + .035, W / 2 - .035):
  rod((x, -D / 2 + .04, 0), (x, -D / 2 + .02, .86), .026, 'darkwood', 6); rod((x, D / 2 - .05, 0), (x, D / 2 - .05, .56), .026, 'darkwood', 6)
  box(x, .02, .575, .07, D - .04, .035, 'wood', .012)
box(0, 0, .27, W - .06, D - .06, .07, 'darkwood', .008)
for i in range(3):
  x = -.44 + i * .44
  box(x, .03, .36, .43, D - .12, .11, 'brown', .045)
  box(x, -.2, .62, .42, .13, .36, 'brown', .055)
  cut([(x - .13, .8), (x + .13, .8), (x + .13, .7), (x + .06, .66), (x, .7), (x - .06, .66), (x - .13, .7)], -.128, .006, 'white')
rod((-W / 2 + .04, -.29, .86), (W / 2 - .04, -.29, .86), .022, 'wood', 6)
box(-.5, -.06, .5, .32, .14, .26, 'ochre', .06, 0, .16)
quilt(.46, .04, .41, .34, .4, 'slate', 'white')
box(.02, .12, .42, .26, .2, .014, 'white', 0, .2); box(.02, .12, .429, .2, .03, .004, 'black', 0, .2)
box(-.1, .0, .18, .5, .36, .1, 'cream', .02)
done('settee')

# ---- The cooking corner ----
W, D = .66, .48
for x in (-W / 2 + .03, W / 2 - .03):
  for d in (-D / 2 + .03, D / 2 - .03): box(x, d, .39, .045, .045, .78, 'darkwood')
box(0, 0, .8, W, D, .05, 'tile', .008)
box(0, 0, .28, W - .04, D - .04, .025, 'wood')
for i in range(6):
  for j in range(4): box(-.275 + i * .11, -D / 2 + .008, .885 + j * .11, .104, .012, .104, 'tile' if (i + j) % 5 else 'glass')
box(.03, .02, .85, .56, .34, .05, 'iron', .008)
for x in (-.12, .18): ring(x, .03, .878, .08, .008, 'black', False)
rod((-.12, .03, .885), (-.12, .03, .955), .07, 'black', 24, .165); rod((-.22, .11, .95), (-.3, .2, .97), .012, 'darkwood')
rod((.18, .02, .885), (.18, .02, 1.03), .095, 'steel', 24); rod((.18, .02, 1.03), (.18, .02, 1.05), .1, 'enamel', 24); ball(.18, .02, 1.062, .018, 'black')
rod((-.14, -.02, .29), (-.14, -.02, .66), .13, 'red', 24); ball(-.14, -.02, .66, .128, 'red', .45); rod((-.14, -.02, .7), (-.14, -.02, .76), .04, 'iron', 8)
path([(-.14, -.02, .74), (0, .06, .75), (.03, .08, .83)], .01, 'black')
jar(.17, .02, .29, .09, .24, 'ochre'); basin(.18, .12, .295, .11, 'enamel')
box(0, -D / 2 + .1, 1.42, .7, .2, .022, 'wood')
for x, r, h, c in ((-.28, .035, .2, 'green'), (-.19, .03, .17, 'brown'), (-.1, .045, .12, 'white'), (.0, .028, .22, 'red')): jar(x, -D / 2 + .1, 1.43, r, h, c)
for i in range(4): basin(.2, -D / 2 + .11, 1.432 + i * .03, .08, 'enamel')
for i in range(5): rod((-.22 + i * .09, -D / 2 + .04, 1.78), (-.2 + i * .09, -D / 2 + .05, 1.78), .085, 'white' if i % 2 else 'enamel', 28)
for i in range(5):  # a blue band on each plate standing in the rack
  ring(-.21 + i * .09, -D / 2 + .056 + i * .0025, 1.78, .064, .0035, 'blue')
box(0, -D / 2 + .08, 1.68, .62, .15, .018, 'wood'); path([(-.3, -D / 2 + .14, 1.74), (.26, -D / 2 + .14, 1.74)], .006, 'bamboo')
rod((-.3, -D / 2 + .045, 1.33), (.3, -D / 2 + .045, 1.33), .007, 'iron')
for i, x in enumerate((-.26, -.16, -.06, .05, .14, .26)):
  z = 1.33 - .16 - (i % 3) * .03
  rod((x, -D / 2 + .05, 1.33), (x, -D / 2 + .05, z), .006, 'steel')
  if i % 3 == 0: rod((x, -D / 2 + .035, z - .05), (x, -D / 2 + .075, z - .05), .062, 'iron', 20)
  elif i % 3 == 1: ball(x, -D / 2 + .06, z - .02, .034, 'steel', .6)
  else: box(x, -D / 2 + .05, z - .065, .075, .008, .13, 'steel')
done('cookcorner')

# A basin of washing on a low stool, the board in it and the soap.
for x in (-.14, .14):
  for d in (-.14, .14): rod((x, d, 0), (x * .8, d * .8, .3), .016, 'wood')
box(0, 0, .31, .34, .34, .03, 'wood', .008)
rod((0, 0, .325), (0, 0, .47), .2, 'enamel', 14, .27); ring(0, 0, .47, .27, .012, 'red', False)
for x, d, c, r in ((-.09, .03, 'slate', .09), (.05, -.06, 'white', .1), (.11, .08, 'pink', .07)): ball(x, d, .45, r, c, .55)
box(-.02, .13, .53, .2, .025, .3, 'wood', .006, 0, .14)
for i in range(6): rod((-.11, .147, .43 + i * .035), (.07, .147, .455 + i * .035), .006, 'darkwood')
box(.2, -.12, .49, .08, .05, .03, 'ochre', .008)
done('washtub')

# ---- Things overhead and on the walls ----
# Clothes on hangers along a pole under the ceiling: a grown man's, a woman's and a child's.
L = 1.5
path([(-L / 2, 0, 2.12), (L / 2, 0, 2.12)], .016, 'bamboo')
for x in (-L / 2 + .04, L / 2 - .04): path([(x, 0, 2.12), (x, 0, 2.52)], .006, 'iron')
def turned(make, x, *rest):  # hung across the pole, a little askew
  start = len(parts)
  make(x, 0, *rest)
  a = rng.uniform(-.5, .5)
  for o in parts[start:]:
    bpy.context.view_layer.update()
    o.matrix_world = Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((-x, 0, 0)) @ o.matrix_world
turned(shirt, -.6, 2.06, 1.05, 'white'); turned(shirt, -.38, 2.06, 1.0, 'slate'); turned(trousers, -.14, 2.06, .95, 'darkwood')
turned(frock, .11, 2.06, .95, 'red'); turned(shirt, .34, 2.06, .7, 'ochre'); turned(trousers, .53, 2.06, .65, 'blue'); turned(frock, .69, 2.06, .7, 'white')
done('clothespole')

# A plank shelf just under the ceiling: rolled bedding, cases and baskets, with pots hung beneath.
def highshelf(name, seed):
  r = random.Random(seed)
  L = 1.4
  box(0, .15, 2.08, L, .3, .028, 'wood')
  for x in (-.6, .6): path([(x, .01, 1.86), (x, .26, 2.07)], .009, 'iron'); box(x, .012, 1.96, .02, .014, .22, 'iron')
  rod((-.66, .15, 2.19), (-.06, .15, 2.19), .095, 'white' if seed % 2 else 'pink', 10)
  for x in (-.56, -.16): box(x, .15, 2.19, .025, .2, .2, 'red' if seed % 2 else 'slate', .07)
  case(.19, .15, 2.095, .36, .27, .15, r.choice(('brown', 'slate', 'green'))); case(.2, .15, 2.245, .3, .24, .1, r.choice(('ochre', 'darkwood', 'cream')))
  rod((.53, .15, 2.095), (.53, .15, 2.27), .09, 'bamboo', 10, .12); ring(.53, .15, 2.27, .12, .012, 'bamboo', False)
  for i, x in enumerate((-.45, -.3, -.02, .12, .38)):
    drop = 2.0 - r.random() * .12
    path([(x, .2, 2.07), (x, .2, drop)], .004, 'iron')
    k = (i + seed) % 3
    if k == 0: rod((x, .2, drop - .12), (x, .2, drop - .02), .07, 'steel', 10, .05)
    elif k == 1:
      for dx in (-.025, .025): ball(x + dx, .2, drop - .07, .032, r.choice(CLOTH), 2.2)
    else: rod((x, .2, drop - .1), (x, .2, drop - .03), .05, 'bamboo', 10, .1)
  done(name)

highshelf('highshelf', 1)
highshelf('highshelf2', 2)

# A patch of wall as full as the drawing's.
def hungwall(name, seed):
  r = random.Random(seed)
  def shelf(x, z, w):
    box(x, .08, z, w, .15, .018, 'darkwood')
    for s in (-1, 1): path([(x + s * w * .38, .005, z - .09), (x + s * w * .38, .12, z - .01)], .006, 'iron')
    at = x - w / 2 + .02
    while at < x + w / 2 - .09:
      k = r.random()
      if k < .35:
        bw, bh = .07 + r.random() * .07, .05 + r.random() * .09
        box(at + bw / 2, .08, z + .009 + bh / 2, bw, .11, bh, r.choice(CLOTH), .008); at += bw + .015
      elif k < .65:
        rr = .02 + r.random() * .018
        jar(at + rr, .08, z + .009, rr, .07 + r.random() * .09, r.choice(('red', 'green', 'ochre', 'glass', 'white'))); at += rr * 2 + .02
      else:
        bw = .1 + r.random() * .04
        for i in range(r.randint(2, 4)): box(at + bw / 2, .08, z + .022 + i * .028, bw - r.random() * .02, .12, .024, r.choice(('white', 'cream', 'slate', 'pink')), .006)
        at += bw + .015
  def pair(x, z, c):  # two things hung by their necks, as the drawing strings them
    ball(x, .012, z + .2, .012, 'iron')
    for s in (-1, 1):
      path([(x, .03, z + .2), (x + s * .035, .045, z + .12)], .004, 'iron')
      rod((x + s * .035, .045, z + .12), (x + s * .042, .045, z + .06), .008, c, 6, .028); ball(x + s * .042, .045, z + .055, .028, c, 1.1)
  shelf(-.3, 1.98, .52); shelf(.34, 2.14, .48); shelf(.3, 1.3 if seed % 2 else 1.24, .56)
  for x in (-.52, -.4, -.27): pair(x, 1.66 - r.random() * .06, r.choice(('steel', 'bamboo', 'brown', 'cream')))
  if seed % 2:
    rod((-.02, .02, 1.82), (-.02, .045, 1.82), .17, 'bamboo', 16); ring(-.02, .05, 1.82, .165, .012, 'wood')
  else:
    rod((-.02, .02, 1.82), (-.02, .04, 1.82), .14, 'steel', 14); ball(-.02, .055, 1.82, .022, 'black')
  mx = .2 if seed % 2 else -.42
  box(mx, .015, 1.6 if seed % 2 else 1.3, .22, .022, .3, 'darkwood', .006); box(mx, .029, 1.6 if seed % 2 else 1.3, .18, .006, .26, 'glass')
  cx = .46 if seed % 2 else .2
  rod((cx, 0, 1.68), (cx, .045, 1.68), .09, 'darkwood', 14); rod((cx, .045, 1.68), (cx, .05, 1.68), .075, 'white', 14)
  path([(cx, .054, 1.68), (cx, .054, 1.735)], .004, 'black'); path([(cx, .054, 1.68), (cx + .04, .054, 1.665)], .004, 'black')
  bx = -.16
  path([(bx - .09, .09, 1.45), (bx, .02, 1.6), (bx + .09, .09, 1.45)], .004, 'iron')
  rod((bx, .1, 1.32), (bx, .1, 1.45), .065, 'bamboo', 10, .1); ball(bx - .02, .1, 1.45, .05, 'ochre', .7); ball(bx + .04, .11, 1.45, .045, 'green', .7)
  for x, c in ((-.56, 'black'), (-.48, r.choice(('plum', 'blue', 'red')))):
    path([(x, .03, 1.47), (x + .03, .04, 1.5), (x + .03, .045, 1.44)], .007, 'darkwood')
    rod((x + .03, .045, 1.44), (x + .03, .05, .92), .03, c, 6, .006)
  path([(.55, .04, 1.55), (.55, .04, 1.15)], .009, 'bamboo'); ball(.55, .05, 1.08, .045, 'brown', 2)
  ball(.06, .06, 1.1, .09, r.choice(CLOTH), 1.25); path([(.01, .02, 1.34), (.05, .06, 1.2)], .006, 'darkwood'); path([(.11, .02, 1.34), (.07, .06, 1.2)], .006, 'darkwood')
  rod((.36, .012, 1.06), (.36, .04, 1.06), .13, 'bamboo', 16); ball(.36, .045, 1.06, .065, 'ochre', .7)
  towel(-.3, .03, 1.22, .18, .34, r.choice(('white', 'pink', 'cream')))
  done(name)

hungwall('hungwall', 3)
hungwall('hungwall2', 4)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
for o in bpy.context.scene.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, use_selection=True, export_yup=True)
def tris(o):
  o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
print('tris', {n: tris(o) for n, o in props.items()})
