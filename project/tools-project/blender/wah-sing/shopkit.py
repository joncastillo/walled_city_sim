# Helpers for the Wah Sing store build (build.py).
import bpy, bmesh, sys, math, random, os, json
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.abspath(os.path.join(HERE, '..', '..', '..', '.local', 'wah-sing'))   # art, atlas and renders stay local
SHOP = os.path.join(DATA, 'surfaces', 'shop')
SCANS = os.environ.get('SCANS') or os.path.join(HERE, '..', '..', '..', 'public', 'surfaces')
RECTS = json.load(open(os.path.join(SHOP, 'atlas.json')))

def start(seed):
    argv = sys.argv[sys.argv.index('--') + 1:]
    out = os.path.abspath(argv[0]); os.makedirs(out, exist_ok=True)
    random.seed(seed)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return out, (int(argv[1]) if len(argv) > 1 else 64)

def link(name, mesh, mat=None):
    o = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(o)
    if mat: mesh.materials.append(mat)
    return o

def plain(name, rgb, rough=.6, metal=0, emit=None, emit_strength=0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = emit_strength
    return m

def glass(tint=(.85, .95, .95), name='glass'):
    m = plain(name, tint, .03)
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.45
    return m

# An image surface. tint multiplies the colour; the exporter keeps it as the glTF colour factor.
def image_mat(name, path, tint=(1, 1, 1), rough=.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    mix.inputs[7].default_value = (*tint, 1)
    nt.links.new(t.outputs['Color'], mix.inputs[6]); nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    m['tint'] = list(tint)
    return m

def scanmat(name, tiles=1.0, tint=(1, 1, 1), rough=.85):
    d = os.path.join(SCANS, name)
    sizes = sorted([s for s in os.listdir(d) if s[0].isdigit()], key=lambda s: int(s.rstrip('k')) * (1024 if s.endswith('k') else 1))
    if sizes: d = os.path.join(d, sizes[0])
    col = [f for f in os.listdir(d) if 'diff' in f.lower() or 'color' in f.lower()][0]
    m = image_mat('%s_%.2f_%.2f' % (name, tiles, tint[0]), os.path.join(d, col), tint, rough)
    m['tiles'] = tiles   # repeats per metre
    return m

def atlas():
    return bpy.data.materials.get('atlas') or image_mat('atlas', os.path.join(SHOP, 'atlas.png'), rough=.55)

# A box with world scale UVs, so scanned textures keep their size on every face.
def box(name, loc, size, mat, rot=0, bevel=0, tilt=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    uv = bm.loops.layers.uv.new('UVMap'); k = mat.get('tiles', 1.0)
    for f in bm.faces:
        f.normal_update(); n = f.normal; a = max(range(3), key=lambda i: abs(n[i]))
        u, v = [(1, 2), (0, 2), (0, 1)][a]
        for l in f.loops: l[uv].uv = ((l.vert.co[u] + loc[u]) * k, (l.vert.co[v] + loc[v]) * k)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(name, me, mat); o.location = loc; o.rotation_euler = (tilt, 0, rot)
    if bevel:
        md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 1 if bevel < .006 else 2 if bevel < .02 else 3; md.limit_method = 'ANGLE'
    return o

def uvrect(name):
    atlas()
    x0, y0, x1, y1 = RECTS[name]; s = 1024
    return x0 / s, 1 - y1 / s, x1 / s, 1 - y0 / s

# A goods box printed with one atlas cell on its four upright faces (top and bottom take a thin edge of it).
def label_box(name, loc, size, cell, rot=0, bevel=0, tilt=0):
    o = box(name, loc, size, atlas(), rot, bevel, tilt)
    u0, v0, u1, v1 = uvrect(cell); uv = o.data.uv_layers[0].data
    for p in o.data.polygons:
        n = p.normal
        for li in p.loop_indices:
            co = o.data.vertices[o.data.loops[li].vertex_index].co
            sx, sy, sz = (co[i] / size[i] + .5 for i in range(3))
            if abs(n.z) > .9: uv[li].uv = (u0 + (u1 - u0) * sx, v0 + (v1 - v0) * .06 * sy)
            elif abs(n.y) > .9: uv[li].uv = (u0 + (u1 - u0) * (sx if n.y < 0 else 1 - sx), v0 + (v1 - v0) * sz)
            else: uv[li].uv = (u0 + (u1 - u0) * (sy if n.x > 0 else 1 - sy), v0 + (v1 - v0) * sz)
    return o

# A flat printed sheet. face is the direction it looks: '-y', '+x' or '-x'.
def sheet(name, loc, w, h, mat, face='-y', rect=None, roll=0):
    me = bpy.data.meshes.new(name)
    right = {'-y': Vector((1, 0, 0)), '+x': Vector((0, 1, 0)), '-x': Vector((0, -1, 0))}[face]
    up = Vector((0, 0, 1))
    if roll:
        m = Matrix.Rotation(roll, 3, right.cross(up)); right = m @ right; up = m @ up
    pts = [right * (sx * w / 2) + up * (sz * h / 2) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me.from_pydata(pts, [], [(0, 1, 2, 3)])
    if rect: u0, v0, u1, v1 = rect
    else:
        k = mat.get('tiles', 0)
        u0, v0, u1, v1 = (0, 0, w * k, h * k) if k else (0, 0, 1, 1)
    uv = me.uv_layers.new(name='UVMap').data
    for i, c in enumerate(((u0, v0), (u1, v0), (u1, v1), (u0, v1))): uv[i].uv = c
    o = link(name, me, mat); o.location = loc
    return o

def cyl(name, loc, r, h, mat, axis='Z', seg=14, r2=None, bevel=0):
    bm = bmesh.new(); bm.loops.layers.uv.new('UVMap')
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, calc_uvs=True)
    bm.normal_update()
    for f in bm.faces: f.smooth = abs(f.normal.z) < .9
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(name, me, mat); o.location = loc
    if axis == 'X': o.rotation_euler[1] = math.pi / 2
    if axis == 'Y': o.rotation_euler[0] = math.pi / 2
    if bevel:
        md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
    return o

# The paper label round a tin or bottle: an open band with the atlas cell wrapped on it.
def wrap(name, loc, r, h, cell, seg=14):
    u0, v0, u1, v1 = uvrect(cell); verts, faces = [], []
    for i in range(seg + 1):
        a = -math.pi / 2 - math.pi + 2 * math.pi * i / seg
        verts += [(r * math.cos(a), r * math.sin(a), -h / 2), (r * math.cos(a), r * math.sin(a), h / 2)]
    for i in range(seg): faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name='UVMap').data
    for p in me.polygons:
        p.use_smooth = True
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index; i = vi // 2
            uv[li].uv = (u0 + (u1 - u0) * i / seg, v0 if vi % 2 == 0 else v1)
    o = link(name, me, atlas()); o.location = loc
    return o

def rod(name, a, b, r, mat, seg=8):
    a, b = Vector(a), Vector(b); d = b - a
    o = cyl(name, (a + b) / 2, r, d.length, mat, seg=seg)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return o

def light(name, kind, energy, color, loc, rot=(0, 0, 0), size=None, size_y=None, spot=None):
    l = bpy.data.lights.new(name, kind); l.energy = energy; l.color = color
    if kind == 'AREA':
        l.size = size or 1
        if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    if kind == 'POINT': l.shadow_soft_size = size or .1
    if spot: l.spot_size = spot; l.spot_blend = .6
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o

def finish(out, samples, exposure, shots, blend):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (.02, .03, .05, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = .6
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == 'OPTIX'
        sc.cycles.device = 'GPU'
    except Exception: pass
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = float(os.environ.get('EXPO', exposure))
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, blend))
    for name, loc, target, fov in shots:
        cd = bpy.data.cameras.new(name); cd.sensor_fit = 'VERTICAL'; cd.angle = math.radians(fov); cd.clip_start = .03
        co = bpy.data.objects.new(name, cd); sc.collection.objects.link(co); sc.camera = co
        co.location = loc; co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True); print('saved', name)
