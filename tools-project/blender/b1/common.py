# Shared helpers for the Building 1 stair and room parts. Game coordinates are (x, y up, z); Blender is Z up, so a
# game point is placed at (x, -z, y) and the glTF export turns it back.
import bpy, bmesh, os, math
import numpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.environ.get('B1_OUT') or os.path.join(ROOT, 'components', 'architecture', 'b1-parts')


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def at(p):
    return Vector((p[0], -p[2], p[1]))


def material(name, color='#808080', roughness=.8, metalness=0.0, image=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    rgb = [(int(color[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = roughness
    b.inputs['Metallic'].default_value = metalness
    if image and os.environ.get('B1_FLAT') and not image.endswith('_flat.png'):
        image = image.replace('.png', '_flat.png')  # the unwrapped version: procedural maps only
    if image:
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = bpy.data.images.load(os.path.join(ROOT, image))
        node.image.pack()
        m.node_tree.links.new(node.outputs['Color'], b.inputs['Base Color'])
    return m


def mesh(name, verts, faces, uvs=None, finish=None, smooth=True):
    """verts are game coordinates. uvs is one list per face, matching its corners."""
    data = bpy.data.meshes.new(name)
    data.from_pydata([at(v) for v in verts], [], faces)
    if uvs:
        layer = data.uv_layers.new(name='UVMap')
        loop = 0
        for face in uvs:
            for uv in face:
                layer.data[loop].uv = uv
                loop += 1
    data.validate()
    for poly in data.polygons:
        poly.use_smooth = smooth
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    if finish:
        data.materials.append(finish)
    return o


def water(name):
    """Clean still water: nearly colourless and clear, smooth enough to mirror the lamps."""
    m = material(name, '#dcecec', roughness=.02)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .13
    m.blend_method = 'BLEND'
    return m


def meniscus(name, centre, radius, sides=40):
    """The bright curled edge where clean water meets the vessel: a thin ring at the water line."""
    m = material(name, '#b4ccd2', roughness=.02)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .8
    m.blend_method = 'BLEND'
    x, y, z = centre
    rings = ((radius - .007, 0), (radius - .002, .0008), (radius, .0034))
    verts = [(x + r * math.cos(k * math.tau / sides), y + h, z + r * math.sin(k * math.tau / sides)) for r, h in rings for k in range(sides)]
    faces = [(j * sides + k, (j + 1) * sides + k, (j + 1) * sides + (k + 1) % sides, j * sides + (k + 1) % sides) for j in range(len(rings) - 1) for k in range(sides)]
    return mesh(name, verts, faces, finish=m)


def soften(width, angle=50):
    """Round every hard edge (sharper than angle degrees) of the scene's meshes by width metres. Normals are hardened
    so the flats stay flat and only the new strip turns, catching a line of light as a real worn edge does."""
    for o in [o for o in bpy.context.scene.collection.objects if o.type == 'MESH']:
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00005)
        bm.to_mesh(o.data); bm.free()
        m = o.modifiers.new('soften', 'BEVEL')
        m.width, m.segments, m.limit_method, m.angle_limit = width, 2, 'ANGLE', math.radians(angle)
        m.harden_normals, m.use_clamp_overlap, m.miter_outer = True, True, 'MITER_ARC'
        for p in o.data.polygons:
            p.use_smooth = True
        o.data.set_sharp_from_angle(angle=math.radians(angle))


def library_uvs():
    """Hand every plain-coloured, solid material but wood to the shared run-time library, see
    components/architecture/b1-parts/materials.ts: mark it, and lay its faces out in metres with the grain running
    along each piece's longest side. No picture is stored in the GLB."""
    chosen = set()
    for m in bpy.data.materials:
        bsdf = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if not bsdf or bsdf.inputs['Alpha'].default_value < 1:
            continue
        # Steel and tin keep the runtime grain, which was preferred to the library's brushed tile when compared blind.
        if any(word in m.name.lower() for word in ('steel', 'silver', 'tin', 'iron', 'plate')):
            continue
        colour = bsdf.inputs['Base Color']
        if colour.is_linked:
            # The casement paint's picture was stretched over each face, so it goes to the library too.
            if m.name != 'room-paint':
                continue
            # Keep the picture's own average colour as its tint.
            image = colour.links[0].from_node.image
            pixels = numpy.empty(len(image.pixels), numpy.float32)
            image.pixels.foreach_get(pixels)
            mean = pixels.reshape(-1, 4)[:, :3].mean(0)
            m.node_tree.links.remove(colour.links[0])
            colour.default_value = (*[float(c) ** 2.2 for c in mean], 1)
        m['library'] = 1
        # A custom property alone does not refresh the copy the exporter reads once a modifier has evaluated it.
        m.update_tag()
        chosen.add(m.name)
    for o in bpy.context.scene.collection.objects:
        if o.type != 'MESH':
            continue
        data = o.data
        mine = {p.index for p in data.polygons if data.materials and data.materials[p.material_index] and data.materials[p.material_index].name in chosen}
        if not mine:
            continue
        layer = data.uv_layers[0] if len(data.uv_layers) else data.uv_layers.new(name='UVMap')
        # Pieces are the connected parts of the mesh.
        root = list(range(len(data.vertices)))

        def find(a):
            while root[a] != a:
                root[a] = root[root[a]]
                a = root[a]
            return a
        for p in data.polygons:
            for v in p.vertices[1:]:
                root[find(v)] = find(p.vertices[0])
        box = {}
        for v in data.vertices:
            lo, hi = box.setdefault(find(v.index), (list(v.co), list(v.co)))
            for a in range(3):
                lo[a], hi[a] = min(lo[a], v.co[a]), max(hi[a], v.co[a])
        for i in mine:
            p = data.polygons[i]
            lo, hi = box[find(p.vertices[0])]
            long = max(range(3), key=lambda a: hi[a] - lo[a])
            flat = max(range(3), key=lambda a: abs(p.normal[a]))
            u = long if long != flat else (flat + 1) % 3
            w = 3 - u - flat
            for li in p.loop_indices:
                co = data.vertices[data.loops[li].vertex_index].co
                layer.data[li].uv = (co[u], co[w])


def one_uv():
    """Joining pieces whose UV layers are named apart leaves two; the game batches meshes and needs exactly one."""
    for o in bpy.context.scene.collection.objects:
        if o.type != 'MESH' or len(o.data.uv_layers) < 2:
            continue
        layers = o.data.uv_layers
        first = layers[0]
        for extra in layers[1:]:
            for a, b in zip(first.data, extra.data):
                if a.uv.length_squared == 0:
                    a.uv = b.uv
        for name in [l.name for l in layers[1:]]:
            layers.remove(layers[name])


def export(name, soft=0.0, textured=False):
    one_uv()
    if soft:
        soften(soft)
    if textured and not os.environ.get('B1_NOLIB'):
        library_uvs()
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True,
                              export_image_format='WEBP', export_image_quality=86, export_extras=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    for o in bpy.context.scene.collection.objects:
        if o.type == 'MESH':
            print(o.name, len(o.data.vertices), 'vertices')
    print(path, os.path.getsize(path), 'bytes')
