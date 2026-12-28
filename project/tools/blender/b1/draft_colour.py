# Colour a shape-only Hunyuan draft from the picture it was made from: fit a camera through places picked on both,
# then lay the picture on the draft as its texture. Used by the part scripts that take a draft (brothel-small.py).
import bpy, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def load(path, faces):
    """The draft as one mesh of about this many triangles, standing with its base on z 0 and centred, 1 unit high."""
    before = set(bpy.context.scene.collection.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.context.scene.collection.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    for o in meshes:
        world = o.matrix_world.copy()
        o.parent = None
        o.data.transform(world)
        o.matrix_world.identity()
    for o in new:
        if o.type != 'MESH':
            bpy.data.objects.remove(o)
    o = meshes[0]
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    m = o.modifiers.new('weld', 'WELD')
    m.merge_threshold = .0005
    bpy.ops.object.modifier_apply(modifier=m.name)
    m = o.modifiers.new('less', 'DECIMATE')
    m.ratio = min(1.0, faces / max(1, len(o.data.polygons)))
    bpy.ops.object.modifier_apply(modifier=m.name)
    co = np.array([v.co for v in o.data.vertices])
    low, high = co.min(0), co.max(0)
    size = high[2] - low[2]
    shift = Vector((-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2]))
    for v in o.data.vertices:
        v.co = (v.co + shift) / size
    o.data.update()
    return o


def fit_view(o, marks):
    """Where hand picked places of the draft fall in the picture: an affine camera fitted through them.
    marks is ((x, z) in front view draft units, (u, v) in picture pixels from the top left)."""
    tree = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    rows, at = [], []
    for (x, z), uv in marks:
        hit = tree.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))[0]
        if hit is None:
            raise ValueError('mark misses the draft: %s' % ((x, z),))
        rows.append((*hit, 1))
        at.append(uv)
    solution = np.linalg.lstsq(np.array(rows), np.array(at, float), rcond=None)[0]
    print('fit error px', np.round(np.abs(np.array(rows) @ solution - at).mean(0), 1))
    return solution


def project(o, solution, size, material, plain, tile=60):
    """Lay the picture on the draft through the fitted camera; faces turned away take the plain patch at pixel plain."""
    data = o.data
    out = np.cross(solution[:3, 0], solution[:3, 1])
    out /= np.linalg.norm(out)
    if out[1] > 0:
        out = -out
    w, h = size
    while data.uv_layers:
        data.uv_layers.remove(data.uv_layers[0])
    layer = data.uv_layers.new(name='UVMap')
    for p in data.polygons:
        away = np.dot(p.normal, out) < -.15
        for li in p.loop_indices:
            co = data.vertices[data.loops[li].vertex_index].co
            if away:
                u, v = plain[0] + math.sin(co.x * 23 + co.y * 11) * tile / 2, plain[1] + math.sin(co.z * 19) * tile / 2
            else:
                u, v = np.array((*co, 1)) @ solution
            layer.data[li].uv = (u / w, 1 - v / h)
    while data.color_attributes:
        data.color_attributes.remove(data.color_attributes[0])
    data.materials.clear()
    data.materials.append(material)
    for p in data.polygons:
        p.use_smooth = True
