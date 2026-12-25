# Open a head for the fitting tools: a .blend from head.py, or a raw shaped .glb (given grey clay and thinned to 90,000 faces).
import bpy
def load(path):
    if path.endswith('.blend'):
        bpy.ops.wm.open_mainfile(filepath=path)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=path)
    head = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
    if not path.endswith('.blend'):
        bpy.context.view_layer.objects.active = head; head.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        thin = head.modifiers.new('thin', 'DECIMATE'); thin.ratio = min(1.0, 90000 / max(1, len(head.data.polygons)))
        bpy.ops.object.modifier_apply(modifier='thin')
        clay = bpy.data.materials.new('clay'); clay.use_nodes = True
        clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.62, .47, .38, 1)
        clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .6
        head.data.materials.clear(); head.data.materials.append(clay)
        bpy.ops.object.shade_smooth()
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); bpy.context.scene.collection.objects.link(sun)
        sun.data.energy = 2.5; sun.rotation_euler = (1.2, 0, 0.35)          # from the front, a little to one side, so features cast shade
    return head
