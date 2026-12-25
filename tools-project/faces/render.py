# Lit pictures of a painted head for scoring:
#   blender -b painted.blend -P render.py -- template-folder out-prefix [name:turn:lift ...]
# turn is degrees around the head (0 front, 90 the head's left side), lift is degrees the camera looks down from.
import bpy, json, math, os, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
folder, prefix = args[:2]
shots = [a.split(':') for a in args[2:]] or [['front', 0, 0], ['quarter', 40, 0], ['side', 90, 0]]
look = json.load(open(os.path.join(folder, 'view.json')))
base = bpy.data.objects['Human']
smooth = base.modifiers.new('smooth', 'SUBSURF')
smooth.levels = smooth.render_levels = 2
s = bpy.context.scene
s.render.engine = 'CYCLES'
s.cycles.samples, s.cycles.use_denoising = 96, True
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for device in prefs.devices:
    device.use = device.type == 'OPTIX'
s.cycles.device = 'GPU'
world = s.world or bpy.data.worlds.new('world')
s.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (.35, .36, .38, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = .25
s.view_settings.view_transform = 'Standard'
centre = Vector((look['x'], 0, look['z']))
rig = bpy.data.objects.new('rig', None)
s.collection.objects.link(rig)
rig.location = centre
def lamp(name, where, power, size):
    light = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
    s.collection.objects.link(light)
    light.data.energy, light.data.size = power, size
    light.location = where
    light.parent = rig
    aim = light.constraints.new('TRACK_TO')
    aim.target = rig
lamp('key', (.7, -1.3, .5), 16, .9)
lamp('fill', (-1.1, -1.0, .1), 5, 1.2)
lamp('rim', (-.4, 1.2, .7), 10, .6)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
s.collection.objects.link(cam)
cam.data.lens = 85
s.camera, s.render.resolution_x, s.render.resolution_y = cam, 1024, 1024
for name, turn, lift in shots:
    a, b = math.radians(float(turn)), math.radians(float(lift))
    away = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
    cam.location = centre + away * .85
    cam.rotation_euler = (-away).to_track_quat('-Z', 'Y').to_euler()
    rig.rotation_euler = (0, 0, a)
    s.render.filepath = f'{prefix}-{name}.png'
    bpy.ops.render.render(write_still=True)
