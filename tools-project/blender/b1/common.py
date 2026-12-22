# Shared helpers for the Building 1 stair and room parts. Game coordinates are (x, y up, z); Blender is Z up, so a
# game point is placed at (x, -z, y) and the glTF export turns it back.
import bpy, os, math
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


def export(name):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True,
                              export_image_format='WEBP', export_image_quality=86,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    for o in bpy.context.scene.collection.objects:
        if o.type == 'MESH':
            print(o.name, len(o.data.vertices), 'vertices')
    print(path, os.path.getsize(path), 'bytes')
