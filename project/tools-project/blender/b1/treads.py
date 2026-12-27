# Stair treads after P38: the grooved, chipped nosings (four of them, one metre wide, in a step's own frame:
# front edge at the origin facing +Z, the tread running toward -Z) and a carrier for the tile map.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/treads.py
import os, sys, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
import common

common.reset()
skin = common.material('treadskin', '#ffffff', .62, .02, 'tools-project/blender/b1/maps/treads_flat.png')
stone = common.material('nosing', '#ffffff', .6, .02)
node = stone.node_tree.nodes.new('ShaderNodeVertexColor')
node.layer_name = 'Col'
stone.node_tree.links.new(node.outputs['Color'], stone.node_tree.nodes['Principled BSDF'].inputs['Base Color'])

# Profile across the step, (z, y): the dropped lip, then the walked top with four cut grooves.
PROFILE = [(-.001, -.018), (.006, -.016), (.0085, -.011), (.009, -.004), (.0075, .001), (.005, .0035)]
GROOVES = []
z = .002
for i in range(4):
    PROFILE += [(z, .0038), (z - .0014, .0014), (z - .0036, .0014), (z - .005, .0038)]
    GROOVES += [len(PROFILE) - 3, len(PROFILE) - 2]
    z -= .0078
PROFILE += [(-.031, .0035), (-.034, .0022)]


def linear(c):
    return [(v / 255) ** 2.2 for v in c]


for variant in range(4):
    rnd = random.Random(38 + variant)
    n = 160
    # A few broken stretches of very different lengths and depths, and one broken end.
    breaks = [(rnd.random(), rnd.uniform(.012, .11), rnd.uniform(.15, .75)) for _ in range(rnd.randint(1, 3))]
    breaks.append((rnd.choice((.02, .98)), rnd.uniform(.04, .12), rnd.uniform(.6, 1.0)))
    verts, colors, faces = [], [], []
    for i in range(n + 1):
        u = i / n
        chip = 0
        for at, wide, deep in breaks:
            chip = max(chip, deep * max(0, 1 - abs(u - at) / wide))
        chip *= .35 + 1.3 * abs(noise.noise(Vector((u * 34, variant * 5, 0))))
        worn = math.exp(-((u - .5) / .25) ** 2)
        for k, (pz, py) in enumerate(PROFILE):
            x = u - .5
            jitter = noise.noise(Vector((u * 130, k * 3.1, variant * 7)))
            bite = chip * max(0, min(1, (pz + .022) / .03))
            wavy = noise.noise(Vector((u * 9 + variant * 4, 1.7, 0)))
            verts.append((x, py - bite * .014 + jitter * .0016 + wavy * .0022 - worn * .0025 * (py > -.004), pz - bite * .018 + jitter * .0018 + wavy * .0035))
            tone = Vector((66, 59, 45))
            tone = tone.lerp(Vector((98, 89, 70)), min(1, worn * .7 * (py > -.004)))
            tone = tone.lerp(Vector((40, 34, 24)), max(0, noise.noise(Vector((u * 14 + variant * 9, pz * 60, py * 60)))) * 1.4)
            if py < -.012: tone *= .72
            if k in GROOVES: tone *= .42
            if bite > .25: tone = Vector((100, 94, 80)) * (.75 + .5 * abs(jitter))
            tone *= .9 + .2 * rnd.random()
            colors.append(linear(tone))
    m = len(PROFILE)
    for i in range(n):
        for k in range(m - 1):
            a = i * m + k
            faces.append((a, a + m, a + m + 1, a + 1))
    o = common.mesh('nose%d' % variant, verts, faces, None, stone, smooth=False)
    # Rubble and grit banked in the back corners, mortar showing at a broken end, crumbs on the walked part.
    verts, colors = list(verts), list(colors)

    def lump(cx, cy, cz, sx, sy, sz, tone):
        base = len(verts)
        for dx, dy, dz in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1)):
            j = lambda: rnd.uniform(.55, 1.35)
            verts.append((cx + dx * sx * j(), cy + dy * sy * j(), cz + dz * sz * j()))
            colors.append(linear([t * rnd.uniform(.75, 1.2) for t in tone]))
        for f in ((0, 2, 3), (3, 2, 1), (1, 2, 4), (4, 2, 0)):
            faces.append(tuple(base + k for k in f))

    for _ in range(110):
        corner = rnd.random() < .9
        x = rnd.choice((-1, 1)) * (.5 - rnd.random() ** 2 * .09) if corner else rnd.uniform(-.5, .5)
        z = -.262 + rnd.random() ** 2.5 * (.07 if corner else .02)
        s = .002 + rnd.random() ** 3 * (.012 if corner else .006)
        lump(x, .002, z, s, s * .6, s, (48, 42, 30))
    for _ in range(3):
        s = .002 + rnd.random() ** 2 * .003
        lump(rnd.uniform(-.45, .45), .002, rnd.uniform(-.2, -.05), s * 1.6, s * .25, s, (92, 78, 50))
    end = rnd.choice((-1, 1))
    for _ in range(9):
        s = .008 + rnd.random() * .014
        lump(end * (.49 - rnd.random() * .05), -.008, .002 - rnd.random() * .03, s, s * .6, s * .8, (112, 105, 88))
    o.data.clear_geometry()
    o.data.from_pydata([common.at(v) for v in verts], [], faces)
    o.data.materials.clear()
    o.data.materials.append(stone)
    layer = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(colors):
        layer.data[i].color = (*c, 1)

common.mesh('treadskin', [(0, -1, 0), (.001, -1, 0), (.001, -1, .001), (0, -1, .001)], [(0, 1, 2, 3)],
            [[(0, 0), (1, 0), (1, 1), (0, 1)]], skin)
common.export('treads')
