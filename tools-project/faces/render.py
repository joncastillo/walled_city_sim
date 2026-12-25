# Lit pictures of a painted head for scoring:
#   blender -b painted.blend -P render.py -- template-folder out-prefix [name:turn:lift[:pose] ...]
# turn is degrees around the head (0 front, 90 the head's left side), lift is degrees the camera looks down from.
# pose sets face shapes for that picture, such as  mouthSmileLeft=1+mouthSmileRight=1+jawOpen=.3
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
# Teeth, tongue and eyes are separate parts. The face shapes move hidden helper points of the skin mesh that
# stand for them, and each part follows the helper points nearest to it, so the lower teeth drop with the jaw.
import numpy as np
from mathutils import kdtree
blocks = base.data.shape_keys.key_blocks
count = len(base.data.vertices)
def read(block):
    co = np.empty(count * 3, np.float32)
    block.data.foreach_get('co', co)
    return co.reshape(-1, 3)
basis = read(blocks['Basis'])
followers = []
for child in base.children:
    words = [w for w in ('teeth', 'tongue', 'eye') if w in child.name.lower()]
    if child.type != 'MESH' or not words:
        continue
    # Lash helpers are left out: they close with the lids, and the eyeball must not.
    wanted = {g.index: g.name for g in base.vertex_groups if g.name.startswith('helper-') and words[0] in g.name and 'lash' not in g.name}
    group_of = {v.index: next(g.group for g in v.groups if g.group in wanted) for v in base.data.vertices if any(g.group in wanted for g in v.groups)}
    helpers = np.array(list(group_of))
    tree = kdtree.KDTree(len(helpers))
    for i, v in enumerate(helpers):
        tree.insert(Vector(basis[v]), i)
    tree.balance()
    to_base = base.matrix_world.inverted() @ child.matrix_world
    home = [v.co.copy() for v in child.data.vertices]
    if words[0] == 'tongue':
        # The tongue bends, so each point follows the helpers nearest to it.
        near = [[(helpers[i], 1 / max(d, 1e-4)) for _, i, d in tree.find_n(to_base @ co, 4)] for co in home]
    else:
        # Teeth and eyes are hard. Each joined piece (upper teeth, lower teeth, one eye) moves as a whole
        # with its own helper, or the upper teeth would be dragged down by the jaw.
        piece = list(range(len(home)))
        def top(i):
            while piece[i] != i:
                piece[i] = piece[piece[i]]
                i = piece[i]
            return i
        for edge in child.data.edges:
            a, b = top(edge.vertices[0]), top(edge.vertices[1])
            piece[a] = b
        votes = {}
        for i, co in enumerate(home):
            group = group_of[helpers[tree.find(to_base @ co)[1]]]
            votes.setdefault(top(i), {}).setdefault(group, 0)
            votes[top(i)][group] += 1
        every = {group: [(v, 1) for v, g in group_of.items() if g == group] for group in wanted}
        near = [every[max(votes[top(i)], key=votes[top(i)].get)] for i in range(len(home))]
    followers.append((child, to_base, home, near))
def pose(text):
    for block in blocks:
        block.value = 0
    for part in filter(None, text.split('+')):
        key, value = part.split('=')
        blocks[key].value = float(value)
    moved = np.zeros((count, 3), np.float32)
    for block in blocks:
        if block.value:
            moved += block.value * (read(block) - basis)
    for child, to_base, home, near in followers:
        back = to_base.inverted().to_3x3()
        known = {}
        for v, co, pairs in zip(child.data.vertices, home, near):
            if id(pairs) not in known:
                known[id(pairs)] = sum((Vector(moved[i]) * w for i, w in pairs), Vector()) / sum(w for _, w in pairs)
            v.co = co + back @ known[id(pairs)]
        child.data.update()
for name, turn, lift, *face in shots:
    pose(face[0] if face else '')
    a, b = math.radians(float(turn)), math.radians(float(lift))
    away = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
    cam.location = centre + away * .85
    cam.rotation_euler = (-away).to_track_quat('-Z', 'Y').to_euler()
    rig.rotation_euler = (0, 0, a)
    s.render.filepath = f'{prefix}-{name}.png'
    bpy.ops.render.render(write_still=True)
