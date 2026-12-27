# Cleans the raw shape drafts for 10/F furniture: fits them to the room sizes, reduces faces, names materials by
# position and lays box UVs. Materials carry names only; components/household/home-props swaps in the game ones.
#   blender -b --factory-startup -P tools-project/blender/b1/draft-props.py -- <drafts folder> <out.glb>
import bpy, bmesh, sys, math
from mathutils import Vector

src, out = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)

COLOURS = {'home-red': (.3, .08, .045), 'home-slate': (.12, .13, .11), 'home-wood': (.23, .1, .04), 'home-darkwood': (.09, .035, .015), 'home-glass': (.25, .33, .36), 'home-ochre': (.45, .3, .07),
           'home-bamboo': (.45, .3, .1), 'home-black': (.012, .012, .012), 'home-brown': (.1, .04, .02), 'home-white': (.6, .58, .5),
           'home-cream': (.6, .52, .33), 'home-steel': (.3, .32, .32), 'draft-zinc': (.3, .34, .36), 'draft-cement': (.3, .29, .26),
           'draft-brick': (.3, .08, .045), 'draft-screen': (.06, .1, .11), 'draft-wet': (.12, .13, .11)}

COLOURS.update({'draft-steel': (.35, .36, .36), 'draft-rust': (.09, .04, .025), 'draft-cast': (.05, .06, .065), 'draft-cream': (.55, .45, .25), 'draft-wood': (.16, .05, .025)})

def material(name):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*COLOURS[name], 1)
        b.inputs['Roughness'].default_value = .35 if name in ('home-glass', 'home-steel', 'draft-screen') else .7
        b.inputs['Metallic'].default_value = .6 if name in ('home-steel', 'draft-zinc') else 0
    return m

def make(kind, draft, size, faces, rule, cut=None, back=False, lift=0, edges=((), ()), base=None):
    bpy.ops.import_scene.gltf(filepath=f'{src}/{draft}/s1/mesh_lite.glb')
    obs = [o for o in bpy.context.selected_objects if o.type == 'MESH']
    for o in bpy.context.selected_objects:
        o.select_set(o.type == 'MESH')
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005)
    lo = Vector([min(v.co[i] for v in bm.verts) for i in range(3)]); hi = Vector([max(v.co[i] for v in bm.verts) for i in range(3)])
    if base:  # drop a ground plane that came with the draft
        z = lo.z + (hi.z - lo.z) * base
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_inner=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
        lo = Vector([min(v.co[i] for v in bm.verts) for i in range(3)]); hi = Vector([max(v.co[i] for v in bm.verts) for i in range(3)])
    if cut:  # drop what stands above this share of the height
        z = lo.z + (hi.z - lo.z) * cut
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        r = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
        lo = Vector([min(v.co[i] for v in bm.verts) for i in range(3)]); hi = Vector([max(v.co[i] for v in bm.verts) for i in range(3)])
    bm.to_mesh(o.data); bm.free()
    n = len(o.data.polygons)
    # The raw drafts do not collapse cleanly, so rebuild an even skin first.
    o.data.remesh_voxel_size = max(hi - lo) / 220
    o.data.use_remesh_fix_poles = False
    bpy.ops.object.voxel_remesh()
    mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = min(1, faces / (len(o.data.polygons) * 2)); mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    me = o.data
    half = (hi - lo) / 2; mid = (hi + lo) / 2
    # slice along the material borders (u across, w up) so that they come out straight
    bm = bmesh.new(); bm.from_mesh(me)
    for axis, values in ((0, edges[0]), (2, edges[1])):
        for t in values:
            at = mid.x + t * half.x if axis == 0 else lo.z + t * (hi.z - lo.z)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                                   plane_co=(at, 0, 0) if axis == 0 else (0, 0, at), plane_no=(1, 0, 0) if axis == 0 else (0, 0, 1))
    bm.to_mesh(me); bm.free(); me.update()
    me.materials.clear(); names = []
    for p in me.polygons:
        c = p.center
        name = rule((c.x - mid.x) / half.x, (c.y - mid.y) / half.y, (c.z - lo.z) / (hi.z - lo.z), p.normal)
        if name not in names: names.append(name); me.materials.append(material(name))
        p.material_index = names.index(name)
    W, D, H = size
    for v in me.vertices:
        v.co.x = (v.co.x - mid.x) / half.x * W / 2
        # front is -Y here and +Z in the game; a piece with its back at the origin reaches only forward
        v.co.y = (v.co.y - mid.y) / half.y * D / 2 - (D / 2 if back else 0)
        v.co.z = (v.co.z - lo.z) / (hi.z - lo.z) * H + lift
    me.update()
    uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new()
    for p in me.polygons:
        a = max(range(3), key=lambda i: abs(p.normal[i]))
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co.y, co.z) if a == 0 else (co.x, co.z) if a == 1 else (co.x, co.y)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(38))
    o.name = me.name = kind
    for x in list(bpy.context.scene.objects):
        if x.type == 'EMPTY' and not x.children: bpy.data.objects.remove(x)
    o.select_set(False)
    print('MADE', kind, n, '->', len(me.polygons), names)
    return o

def legs(o, w, d, h, t, name):
    """A plain stool under a piece: a top board and four legs, joined into it."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    if name not in [m.name for m in o.data.materials]: o.data.materials.append(material(name))
    idx = [m.name for m in o.data.materials].index(name)
    parts = [((0, 0, h - .015), (w, d, .03))] + [((sx * (w / 2 - t), sy * (d / 2 - t), (h - .03) / 2), (t, t, h - .03)) for sx in (-1, 1) for sy in (-1, 1)]
    for at, s in parts:
        r = bmesh.ops.create_cube(bm, size=1)
        for v in r['verts']: v.co = Vector([v.co[i] * s[i] + at[i] for i in range(3)])
        for f in {f for v in r['verts'] for f in v.link_faces}:
            f.material_index = idx
            for l in f.loops:
                co = l.vert.co; l[bm.loops.layers.uv.active].uv = (co.x + co.y, co.z)
    bm.to_mesh(o.data); bm.free()

front = lambda n: n.y < -.2

def home():
    make('almirah', 'b1-10f-almirah', (.9, .48, 1.9), 2600,
         lambda u, v, w, n: 'home-glass' if front(n) and .12 < u < .68 and .36 < w < .88 else
         'home-darkwood' if w < .1 or w > .955 or abs(u) > .93 and front(n) else
         'home-ochre' if front(n) and abs(u) < .14 and .5 < w < .56 else 'home-wood', edges=((.12, .68, -.14, .14), (.36, .88, .1, .955, .5, .56)))
    make('studydesk', 'b1-10f-studydesk', (.72, .46, .765), 2200,
         lambda u, v, w, n: 'home-wood' if w > .93 else 'home-darkwood', cut=.69)
    make('shoerack', 'b1-10f-shoerack', (.76, .3, .4), 5000,
         lambda u, v, w, n: 'home-bamboo' if abs(u) > .84 or w < .27 or .5 < w < .62 else
         ['home-brown', 'home-brown', 'home-black', 'home-black'][min(3, int((u + 1) * 2))] if w > .62 else
         ['home-white', 'home-brown', 'home-black', 'home-brown'][min(3, int((u + 1) * 2))])
    make('xstool', 'b1-10f-stool', (.32, .28, .43), 1400,
         lambda u, v, w, n: 'home-wood' if w > .86 else 'home-darkwood')
    o = make('washtub', 'b1-10f-washtub', (.6, .38, .27), 3500,
             lambda u, v, w, n: 'home-wood' if w > .72 and -.1 < u < .75 and abs(v) < .7 else
             'home-darkwood' if abs(u) > .9 and w > .7 else 'home-steel', lift=.3)
    legs(o, .46, .3, .3, .035, 'home-darkwood')
    make('oven', 'b1-10f-oven', (.46, .34, .3), 2600,
         lambda u, v, w, n: 'home-black' if w < .09 else
         'home-glass' if n.y < -.05 and v < -.6 and -.82 < u < .34 and .2 < w < .7 else
         'home-steel' if front(n) and -.82 < u < .34 and .72 < w < .84 else
         'home-black' if front(n) and u > .55 and w < .86 and v < -.93 else 'home-cream', back=True, edges=((-.82, .34, .55), (.09, .2, .7, .72, .84)))
    make('tv', 'b1-10f-tv', (.46, .26, .36), 2600,
         lambda u, v, w, n: 'draft-screen' if n.y < -.05 and -.82 < u < .34 and .16 < w < .84 else
         'home-steel' if front(n) and u > .48 and v < -.9 and (w > .5) else
         'home-black' if front(n) and u > .42 or w < .05 else 'home-darkwood', edges=((-.82, .34, .42, .48), (.05, .16, .84)), base=.08)

    # rabbit ears, which the draft did not have
    tv = bpy.data.objects['tv']
    bm = bmesh.new(); bm.from_mesh(tv.data)
    steel = len(tv.data.materials); tv.data.materials.append(material('home-steel'))
    for side in (-1, 1):
        a, b = Vector((side * .02, 0, .35)), Vector((side * .19, .02, .66))
        r = bmesh.ops.create_cone(bm, segments=5, radius1=.004, radius2=.003, depth=(b - a).length, cap_ends=True)
        turn = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
        for v in r['verts']: v.co = turn @ v.co + (a + b) / 2
        for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = steel
    bm.to_mesh(tv.data); bm.free()

    def brick(u, v, w, n):
        if w > .8: return 'home-steel'
        if w < .42: return 'home-red'
        if n.z > .6 and w < .66 and abs(u) < .8: return 'home-slate'
        return 'home-white'
    make('sink', 'b1-10f-sink', (.52, .44, .98), 2600, brick)


def noodle():
    # the noodle works' machines (block preview); names match the materials handed to mixer() and cutter()
    make('mixer', 'shop-noodle-mixer', (.42, .5, .69), 4500,
         lambda u, v, w, n: 'draft-steel' if v < -.05 and w < .56 and u < .4 and w > .16 else
         'draft-rust' if u > .55 and w > .3 else 'draft-steel' if w > .93 else 'draft-cast')
    make('cutter', 'shop-noodle-cutter', (.34, .3, .36), 4500,
         lambda u, v, w, n: 'draft-wood' if u > .8 and w > .72 else
         ('draft-cream' if .2 < w < .42 or .64 < w < .84 else 'draft-steel') if abs(u) < .5 and abs(v) < .72 and .2 < w < .84 else 'draft-cast',
         edges=((-.5, .5), (.2, .42, .64, .84)))

(noodle if 'noodle' in out else home)()

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_materials='EXPORT', export_normals=True, export_texcoords=True)
