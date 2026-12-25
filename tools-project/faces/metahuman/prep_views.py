# Render a painted photo head for MetaHuman fitting. blender -b -P prep_views.py -- head.blend out-folder
# The head faces -Y here (Blender's usual front). Writes ortho.png (for measuring) and portrait.png (perspective), plus views.json.
import bpy, sys, json, math, os
from mathutils import Vector
blend, out = sys.argv[sys.argv.index('--') + 1:][:2]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load_head import load
head = load(blend)
pts = [head.matrix_world @ v.co for v in head.data.vertices]
low, top = min(p.z for p in pts), max(p.z for p in pts)
middle = (low + top) / 2
s = bpy.context.scene
s.render.engine = 'BLENDER_EEVEE'; s.render.resolution_x = s.render.resolution_y = 1024; s.render.film_transparent = False
s.view_settings.view_transform = 'Standard'
world = s.world or bpy.data.worlds.new('w'); s.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .5, 1); world.node_tree.nodes['Background'].inputs[1].default_value = 1.0
cam = bpy.data.objects.new('fit', bpy.data.cameras.new('fit')); s.collection.objects.link(cam); s.camera = cam
cam.rotation_euler = (math.radians(90), 0, 0)                          # looks along +Y, picture right is +X
SPAN, DISTANCE, FOV = (top - low) * 1.05, 12.0, 10.0
cam.data.type = 'ORTHO'; cam.data.ortho_scale = SPAN; cam.location = (0, -5, middle)
s.render.filepath = os.path.join(out, 'ortho.png'); bpy.ops.render.render(write_still=True)
cam.data.type = 'PERSP'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.angle = math.radians(FOV); cam.location = (0, -DISTANCE, middle); cam.data.clip_end = 100
s.render.filepath = os.path.join(out, 'portrait.png'); bpy.ops.render.render(write_still=True)
json.dump({'span': SPAN, 'middle': middle, 'distance': DISTANCE, 'fov': FOV, 'low': low, 'top': top}, open(os.path.join(out, 'views.json'), 'w'))
