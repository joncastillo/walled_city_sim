# The barber's cape: a cotton sheet with a neck hole, dropped over a seated man and the chair by Blender's cloth
# solver, its shading baked. Blender axes: x right, y to the man's front, z up; origin on the floor under his hips.
# Run: blender -b -P cape.py -- <out.glb> <out_ao.png>
import bpy, bmesh, sys, math
from mathutils import Vector
out_glb, out_ao = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def ball(bm, c, r, s=(1, 1, 1)):
    made = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r)
    for v in made['verts']:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2])) + Vector(c)
def limb(bm, a, b, r0, r1=None, n=7):
    r1 = r1 or r0
    for i in range(n + 1):
        t = i / n
        ball(bm, Vector(a).lerp(Vector(b), t), r0 + (r1 - r0) * t)
def box(bm, c, size, rot_x=0):
    made = bmesh.ops.create_cube(bm, size=1)
    for v in made['verts']:
        p = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if rot_x: p.rotate(__import__('mathutils').Euler((rot_x, 0, 0)))
        v.co = p + Vector(c)
    bmesh.ops.subdivide_edges(bm, edges=list({e for v in made['verts'] for e in v.link_edges}), cuts=6, use_grid_fill=True)

bm = bmesh.new()
# The man (joint places measured from the figure as it sits in the chair).
ball(bm, (0, -.035, .93), 1, (.2, .14, .28))            # trunk
ball(bm, (0, -.05, 1.1), 1, (.21, .115, .1))               # across the shoulders
limb(bm, (0, -.042, 1.14), (0, -.03, 1.33), .046)          # neck
for s in (-1, 1):
    ball(bm, (s * .195, -.048, 1.118), .066)
    limb(bm, (s * .195, -.048, 1.11), (s * .165, -.07, .871), .056, .048)
    limb(bm, (s * .165, -.07, .871), (s * .075, .15, .8), .046, .04)
    limb(bm, (s * .085, 0, .66), (s * .115, .355, .645), .09, .068)
    limb(bm, (s * .115, .355, .64), (s * .125, .459, .3), .062, .045)
    limb(bm, (s * .125, .46, .27), (s * .13, .6, .25), .045, .04, 4)
    # Chair arm.
    box(bm, (s * .28, .07, .76), (.07, .42, .04))
# Chair seat and back.
box(bm, (0, .0, .5), (.52, .5, .12))
box(bm, (0, -.215, .9), (.44, .1, .56), .16)
me = bpy.data.meshes.new('body'); bm.to_mesh(me); bm.free()
body = bpy.data.objects.new('body', me); scene.collection.objects.link(body)
col = body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = .012; body.collision.cloth_friction = 12

# The sheet: 1.25 m wide, 0.25 m behind the neck and 1.0 m in front, a hole for the neck.
STEP, NECK = .0125, Vector((0, -.042))
bm = bmesh.new(); grid = {}
nx, y0, y1 = 50, -20, 80
def inside(i, j):
    x, y = i * STEP, j * STEP
    if math.hypot(x, y) < .054: return False
    return True
uvl = None
for i in range(-nx, nx + 1):
    for j in range(y0, y1 + 1):
        if inside(i, j):
            r = math.hypot(i * STEP, j * STEP)
            grid[(i, j)] = len(grid); bm.verts.new((NECK.x + i * STEP, NECK.y + j * STEP, 1.245 - .03 * max(0, 1 - (r - .054) / .05)))
bm.verts.ensure_lookup_table()
for (i, j) in list(grid):
    q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
    if all(k in grid for k in q): bm.faces.new([bm.verts[grid[k]] for k in q])
uvl = bm.loops.layers.uv.new('UVMap')
W, H = 2 * nx * STEP, (y1 - y0) * STEP
for f in bm.faces:
    for l in f.loops:
        l[uvl].uv = ((l.vert.co.x - NECK.x) / W + .5, (l.vert.co.y - NECK.y - y0 * STEP) / H)
me = bpy.data.meshes.new('cape'); bm.to_mesh(me); bm.free()
cape = bpy.data.objects.new('cape', me); scene.collection.objects.link(cape)
pin = cape.vertex_groups.new(name='pin')
pin.add([v.index for v in me.vertices if math.hypot(v.co.x - NECK.x, v.co.y - NECK.y) < .078], 1, 'REPLACE')
cl = cape.modifiers.new('cloth', 'CLOTH'); st = cl.settings
st.quality = 10; st.mass = .25; st.tension_stiffness = 12; st.compression_stiffness = 12; st.shear_stiffness = 4; st.bending_stiffness = .25
st.tension_damping = 5; st.bending_damping = .5; st.air_damping = 2
st.vertex_group_mass = 'pin'
cs = cl.collision_settings; cs.use_collision = True; cs.distance_min = .006; cs.use_self_collision = True; cs.self_distance_min = .004; cs.collision_quality = 4
scene.frame_start, scene.frame_end = 1, 110
cl.point_cache.frame_start, cl.point_cache.frame_end = 1, 110
for f in range(1, 111): scene.frame_set(f)
dg = bpy.context.evaluated_depsgraph_get()
done = bpy.data.meshes.new_from_object(cape.evaluated_get(dg))
final = bpy.data.objects.new('barber-cape', done); scene.collection.objects.link(final)
cape.hide_render = True; cape.hide_viewport = True
for p in done.polygons: p.use_smooth = True
print('CAPE bounds', [round(min(v.co[k] for v in done.vertices), 3) for k in range(3)], [round(max(v.co[k] for v in done.vertices), 3) for k in range(3)], len(done.polygons))

# Bake how much sky each part of the cloth sees (folds, the lap, under the arms) into a picture.
scene.render.engine = 'CYCLES'; scene.cycles.samples = 48; scene.cycles.device = 'CPU'
world = bpy.data.worlds.new('w'); scene.world = world
img = bpy.data.images.new('ao', 512, 512)
mat = bpy.data.materials.new('cape'); mat.use_nodes = True
node = mat.node_tree.nodes.new('ShaderNodeTexImage'); node.image = img; mat.node_tree.nodes.active = node
done.materials.append(mat)
bpy.context.view_layer.objects.active = final
for o in scene.objects: o.select_set(o == final)
scene.render.bake.margin = 8
bpy.ops.object.bake(type='AO')
img.filepath_raw = out_ao; img.file_format = 'PNG'; img.save()

# Lighten the mesh for the game and write it out alone.
# Every other row and column of the sheet is left out (it stays a regular grid, so its edges stay straight).
uv_of = {}
for poly in done.polygons:
    for li in poly.loop_indices: uv_of[done.loops[li].vertex_index] = tuple(done.uv_layers[0].data[li].uv)
lb = bmesh.new(); made = {}; luv = lb.loops.layers.uv.new('UVMap')
coarse = {k: v for k, v in grid.items() if k[0] % 2 == 0 and k[1] % 2 == 0}
for k, v in coarse.items():
    made[k] = lb.verts.new(done.vertices[v].co); made[k].index = v
for (i, j) in coarse:
    q = [(i, j), (i + 2, j), (i + 2, j + 2), (i, j + 2)]
    if all(k in coarse for k in q):
        f = lb.faces.new([made[k] for k in q])
        for l, k in zip(f.loops, q): l[luv].uv = uv_of[coarse[k]]
        f.smooth = True
light = bpy.data.meshes.new('barber-cape'); lb.to_mesh(light); lb.free()
final.data = light
for p in light.polygons: p.use_smooth = True
light.materials.clear()
print('CAPE tris', sum(len(p.vertices) - 2 for p in light.polygons))
bpy.ops.export_scene.gltf(filepath=out_glb, use_selection=True, export_materials='NONE', export_apply=True, export_yup=True)
