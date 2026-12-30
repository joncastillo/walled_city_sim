# The barber's fittings: gas water heater, shampoo chair and basin, striped pole, coat rail, trolley, door leaves,
# folded gate and barred window (City of Darkness pp. 180-181, study-9). Sizes are estimates.
#   blender -b -t 8 --factory-startup --python tools/blender/barber.py
# Game axes: x across, height up, d out from the back (Blender -Y, the game's +Z).
import bpy, bmesh, math, os
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'world', 'kowloon', 'shops', 'barber', 'barber-props.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
# name: colour, roughness, metalness
FINISH = {
  'enamel': ('#e4e2d8', .28, .05), 'chrome': ('#a9aaa4', .22, .9), 'iron': ('#3b3a36', .6, .4), 'brass': ('#9a7b3f', .38, .8),
  'vinyl': ('#7e2a26', .34, .0), 'ceramic': ('#dedbcd', .2, .0), 'red': ('#a8261e', .35, .1), 'blue': ('#23458c', .35, .05),
  'white': ('#e8e5da', .35, .0), 'green': ('#4f7d62', .5, .2), 'wood': ('#6a4a30', .7, .0), 'cream': ('#c9bf98', .6, .0),
  'teal': ('#4c665c', .55, .15), 'glass': ('#8da09a', .12, .1), 'coat': ('#2b2a30', .95, .0), 'coat2': ('#4a2f2a', .95, .0),
  'coat3': ('#4a5260', .95, .0),
 'door-paint': ('#4c665c', .55, .15), 'door-panel': ('#c9bf98', .6, .0), 'door-glass': ('#6e211c', .15, .1),
 'salon-glass': ('#766e56', .38, .0), 'bottle': ('#4c6f94', .3, .1), 'hose': ('#c2b48a', .55, .0),
}
mats = {}
def mat(name):
  if name not in mats:
    colour, rough, metal = FINISH[name]
    m = bpy.data.materials.new('barber-' + name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[(int(colour[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    mats[name] = m
  return mats[name]

parts = []
def keep(o, colour, bevel=0, smooth=False):
  o.data.materials.append(mat(colour))
  if bevel:
    mod = o.modifiers.new('b', 'BEVEL'); mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
  if smooth:
    for p in o.data.polygons: p.use_smooth = True
  parts.append(o)
  return o

def box(x, y, d, w, high, deep, colour, bevel=.006, tilt=0):
  bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -d, y))
  o = bpy.context.object
  o.scale = (w, deep, high); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
  o.rotation_euler.y = tilt  # about the depth axis: the +x end drops for a positive angle
  return keep(o, colour, bevel if min(w, deep, high) > bevel * 2.5 else 0)

def rod(a, b, r, colour, sides=10, r2=None):
  a, b = Vector((a[0], -a[2], a[1])), Vector((b[0], -b[2], b[1]))
  v = b - a
  bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=v.length, location=(a + b) / 2)
  o = bpy.context.object
  o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = v.to_track_quat('Z', 'Y')
  return keep(o, colour)

def path(points, r, colour):
  for a, b in zip(points, points[1:]): rod(a, b, r, colour, 8)

# Box-projected UVs in tiles of 1.1 m, for the two painted finishes. v runs down so the export leaves it upright.
def boxuv(o, shift):
  uv = o.data.uv_layers.active or o.data.uv_layers.new(name='UVMap')
  for p in o.data.polygons:
    n = p.normal
    axis = max(range(3), key=lambda k: abs(n[k]))
    for k in p.loop_indices:
      v = o.data.vertices[o.data.loops[k].vertex_index].co
      if axis == 0: u, h = v.y * (1 if n.x > 0 else -1), v.z
      elif axis == 1: u, h = v.x * (1 if n.y < 0 else -1), v.z
      else: u, h = v.x, v.y
      uv.data[k].uv = ((u + shift) / 1.1, -(h + shift * .6) / 1.1)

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
  if 'door' in name: boxuv(o, .47 if name == 'storedoor' else 0)
  parts = []

# Gas water heater on the wall, its foot at y = 0; pipes drop to the basin.
box(0, .25, .09, .32, .46, .18, 'enamel', .014)
box(0, .09, .183, .12, .05, .006, 'iron', 0)
rod((.08, .09, .18), (.08, .09, .21), .022, 'iron')
rod((0, .48, .09), (0, .58, .09), .045, 'chrome')
for x, c in ((-.08, 'chrome'), (.01, 'brass'), (.09, 'chrome')):
  path([(x, .02, .08), (x, -.16, .07), (x, -.3, .03)], .011, c)
done('heater')

# Shampoo chair and basin along the wall: the basin at +x, the reclined back leading up to it, the seat at -x.
box(-.18, .44, .25, .46, .09, .44, 'vinyl', .03)
box(.19, .57, .25, .46, .085, .42, 'vinyl', .03, -.5)
box(-.48, .33, .25, .2, .06, .4, 'vinyl', .02, -.55)
for d in (.03, .47):
  path([(-.4, .0, d), (-.36, .4, d), (.02, .4, d), (.36, .0, d)], .018, 'chrome')
  path([(-.3, .4, d), (-.28, .62, d), (.02, .62, d), (.04, .4, d)], .015, 'chrome')
  box(-.13, .635, d, .34, .03, .06, 'vinyl', .012)
# Basin on a pedestal: a bowl turned from a profile, with its neck rest, tap, hose and drain.
def lathe(x, y, d, profile, colour, sides=28, sx=1.0):
  mesh, bm = bpy.data.meshes.new('l'), bmesh.new()
  rings = [[bm.verts.new((x + math.cos(t * math.tau / sides) * r * sx, -d + math.sin(t * math.tau / sides) * r, y + h)) for t in range(sides)] for r, h in profile]
  for a, b in zip(rings, rings[1:]):
    for i in range(sides): bm.faces.new((a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i]))
  bm.normal_update(); bm.to_mesh(mesh); bm.free()
  o = bpy.data.objects.new('l', mesh); bpy.context.collection.objects.link(o)
  return keep(o, colour, smooth=True)
lathe(.56, .74, .25, [(.02, -.1), (.1, -.095), (.17, -.04), (.195, .03), (.215, .045), (.19, .055), (.165, .035), (.12, -.05), (.015, -.07)], 'ceramic')
rod((.56, 0, .2), (.56, .66, .2), .05, 'ceramic', 16, .035)
rod((.56, 0, .2), (.56, .03, .2), .11, 'ceramic', 20)
path([(.74, .77, .04), (.74, .95, .04), (.66, .95, .12), (.66, .9, .14)], .014, 'chrome')
rod((.71, .97, .04), (.77, .97, .04), .011, 'brass')
path([(.74, .8, .06), (.82, .55, .12), (.78, .4, .3), (.66, .62, .42), (.6, .74, .4)], .012, 'hose')
rod((.6, .74, .4), (.56, .8, .34), .022, 'chrome')
done('shampoo')

# Barber pole on two wall brackets, its foot at y = 0: red caps and a glass tube of red, white and blue spirals.
def spiral(x, y, d, r, high, around=36, up=60):
  mesh, bm = bpy.data.meshes.new('s'), bmesh.new()
  grid = [[bm.verts.new((x + math.cos(i * math.tau / around) * r, -d + math.sin(i * math.tau / around) * r, y + high * j / up)) for i in range(around)] for j in range(up + 1)]
  names = ['white', 'red', 'white', 'blue']
  for m in ('white', 'red', 'blue'): mesh.materials.append(mat(m))
  for j in range(up):
    for i in range(around):
      f = bm.faces.new((grid[j][i], grid[j][(i + 1) % around], grid[j + 1][(i + 1) % around], grid[j + 1][i]))
      f.material_index = ['white', 'red', 'blue'].index(names[int((i / around * 2 + j / up * 3.5) * 4) % 4])
  bm.normal_update(); bm.to_mesh(mesh); bm.free()
  o = bpy.data.objects.new('s', mesh); bpy.context.collection.objects.link(o)
  parts.append(o)
spiral(0, .1, .13, .062, .44)
for y0, y1 in ((0, .1), (.54, .66)):
  rod((0, y0, .13), (0, y1, .13), .082, 'red', 24)
  rod((0, y0 if y0 else y1 - .012, .13), (0, (y0 if y0 else y1 - .012) + .012, .13), .09, 'chrome', 24)
for y in (.05, .6): box(0, y, .035, .04, .03, .07, 'iron')
box(0, .33, .006, .1, .6, .012, 'iron')
done('pole')

# Coat rail: a board with hooks and three hanging garments. Hooks at y = 0.
box(0, 0, .012, .62, .07, .024, 'wood')
for x, c, high, wide in ((-.2, 'coat', .72, .2), (.02, 'coat2', .6, .18), (.22, 'coat3', .66, .17)):
  path([(x, 0, .02), (x, -.02, .07), (x, .02, .085)], .007, 'brass')
  rod((x, -.05, .075), (x, -.14, .085), .03, c, 12, wide * .44)
  rod((x, -.13, .085), (x, -high, .085), wide * .45, c, 12, wide * .56)
done('coats')

# The green trolley at the back wall.
for x in (-.24, .24):
  for d in (.03, .29):
    rod((x, .06, d), (x, .7, d), .013, 'green')
    rod((x, .03, d - .015), (x, .03, d + .015), .03, 'iron', 12)
for y in (.14, .44, .68):
  box(0, y, .16, .5, .018, .28, 'green')
  for d in (.025, .295): box(0, y + .035, d, .5, .04, .01, 'green', 0)
for i, x in enumerate((-.18, -.09, .02, .13)):
  rod((x, .69, .1 + i % 2 * .1), (x, .83, .1 + i % 2 * .1), .028, ('bottle', 'cream', 'red', 'white')[i])
  rod((x, .83, .1 + i % 2 * .1), (x, .87, .1 + i % 2 * .1), .012, 'iron')
for x in (-.13, .1): box(x, .185, .16, .18, .07, .22, 'cream', .02)
done('trolley')

# The two door leaves, hinge at x = 0 running to +x, alike on both faces: proud stiles and rails, mouldings and raised
# fields, three butt hinges, knobs on backplates and an iron kick plate. The entrance leaf has a small red-glazed light
# (study-9). props.ts puts the game's chipped paint on 'door-paint' and 'door-panel'.
def fielded(x0, x1, y0, y1, field='door-panel'):
  cx, cy, w, high = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
  for y in (y0 + .011, y1 - .011): box(cx, y, 0, w, .022, .042, 'door-paint', .008)
  for x in (x0 + .011, x1 - .011): box(x, cy, 0, .022, high - .044, .042, 'door-paint', .008)
  if field == 'glass':
    box(cx, cy, 0, w - .044, high - .044, .01, 'door-glass', 0)
    box(cx, cy, 0, .014, high - .044, .024, 'door-paint', .003)
  elif field == 'salon-glass':
    box(cx, cy, 0, w - .044, high - .044, .008, field, 0)
  else:
    box(cx, cy, 0, w - .044, high - .044, .012, 'door-panel', 0)
    box(cx, cy, 0, w - .12, high - .12, .034, 'door-panel', .011)

def door(name, W, glazed, centre_light=False):
  H = 2.04
  for x in (.05, W - .05): box(x, H / 2, 0, .1, H, .046, 'door-paint', .005)
  rails = ((0, .22), (.81, .91), (1.57, 1.68), (H - .11, H)) if centre_light else (
      (0, .22), (.91, 1.07), (1.39 if glazed else 1.56, 1.49 if glazed else 1.66), (H - .11, H))
  for y0, y1 in rails:
    box(W / 2, (y0 + y1) / 2, 0, W - .2, y1 - y0, .046, 'door-paint', .005)
  fielded(.1, W - .1, .22, rails[1][0])
  if centre_light:
    box(.17, 1.24, 0, .14, .66, .044, 'door-panel', .004)
    box(W - .17, 1.24, 0, .14, .66, .044, 'door-panel', .004)
    fielded(.24, W - .24, .91, 1.57, 'salon-glass')
    fielded(.1, W - .1, 1.68, H - .11)
  elif glazed:
    fielded(.1, W - .1, 1.07, 1.39)
    fielded(.1, W - .1, 1.49, H - .11, 'glass')
  else:
    fielded(.1, W - .1, 1.07, 1.56)
    fielded(.1, W - .1, 1.66, H - .11)
  for y in (.26, 1.1, 1.82):
    rod((-.006, y - .055, .024), (-.006, y + .055, .024), .012, 'brass')
    box(.02, y, .024, .04, .1, .004, 'brass', 0)
  for s in (-1, 1):
    box(W / 2, .1, s * .026, W - .04, .15, .004, 'iron', 0)
    box(W - .055, 1.0, s * .027, .045, .17, .006, 'brass', .002)
    rod((W - .055, 1.02, s * .028), (W - .055, 1.02, s * .058), .011, 'brass')
    rod((W - .055, 1.02, s * .052), (W - .055, 1.02, s * .072), .03, 'brass', 16, .022)
    rod((W - .055, .945, s * .029), (W - .055, .945, s * .033), .008, 'iron')
  done(name)

door('doorleaf', .86, True)
door('storedoor', .82, False)
door('salon-entrance', .86, True, centre_light=True)

# Folding gate stacked against its post, .34 wide and 2.15 high, pickets and crossed links.
for i in range(8):
  x = -.17 + i * .048
  box(x, 1.08, .03 + (i % 2) * .016, .018, 2.14, .012, 'iron', 0)
for i in range(7):
  x = -.17 + i * .048
  for y in (.35, 1.0, 1.65):
    rod((x, y, .052), (x + .048, y + .3, .052), .005, 'iron', 6)
    rod((x, y + .3, .056), (x + .048, y, .056), .005, 'iron', 6)
for y in (.02, 2.16): box(0, y, .04, .38, .035, .05, 'iron')
done('gate')

# Barred window, .7 wide and .5 high, centred; the wall face is d = 0 and the reveal goes back .14.
for x in (-.34, .34): box(x, 0, -.06, .045, .52, .17, 'teal')
for y in (-.245, .245): box(0, y, -.06, .7, .045, .17, 'teal')
box(0, -.28, .025, .76, .03, .07, 'teal')
box(0, 0, -.07, .025, .46, .025, 'teal', 0)
for i in range(6):
  x = -.27 + i * .108
  rod((x, -.24, .012), (x, .24, .012), .007, 'iron', 8)
for y in (-.11, .11): rod((-.33, y, .02), (.33, y, .02), .007, 'iron', 8)
done('window')

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True)
print('barber props', OUT, os.path.getsize(OUT))
