# The clinic's framed acupuncture chart after the photographed one: a narrow silver frame with mitred corners round a
# tall printed sheet. Built at the prop's own origin: flat on the wall at z 0, its middle 1.55 above the floor.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/bodychart.py
# B1_FLAT=1 lays the earlier drawn-in-code sheet (maps/bodychart_flat.png) on the same frame for comparison.
import os, sys, random, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import common

common.reset()
sheet = common.material('chartSheet', roughness=.32,
                        image='tools-project/blender/b1/maps/bodychart.png')
silver = common.material('chartFrame', '#b7aa88', roughness=.3, metalness=.6)
pale = common.material('chartFramePale', '#d3cbb0', roughness=.38, metalness=.5)
shadow = common.material('chartShadow', '#4a4536', roughness=.6, metalness=.4)
rust = common.material('chartRust', '#5b3c22', roughness=.85)
W, H, Y, EDGE = .444, .868, 1.55, .0125


def ring(name, grow_in, grow_out, z0, z1, mat, bevel):
    """Four mitred lengths between two rectangles, from z0 out to z1."""
    a, b = (W / 2 + grow_in, H / 2 + grow_in), (W / 2 + grow_out, H / 2 + grow_out)
    inner = [(-a[0], Y - a[1]), (a[0], Y - a[1]), (a[0], Y + a[1]), (-a[0], Y + a[1])]
    outer = [(-b[0], Y - b[1]), (b[0], Y - b[1]), (b[0], Y + b[1]), (-b[0], Y + b[1])]
    for i in range(4):
        quad = [outer[i], outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i]]
        verts = [(x, y, z0) for x, y in quad] + [(x, y, z1) for x, y in quad]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        o = common.mesh(name + str(i), verts, faces, smooth=False)
        o.data.materials.append(mat)
        if bevel:
            m = o.modifiers.new('bevel', 'BEVEL')
            m.width, m.segments = bevel, 3
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=m.name)


# A thin champagne silver moulding in two steps: a rounded outer bead, a flat, then a dark line at the sheet.
ring('bead', .0045, EDGE - .004, .0, .022, silver, .0022)
ring('flat', .0012, .0045, .0, .016, pale, .0008)
ring('lip', -.002, .0012, .006, .013, shadow, 0)
common.mesh('sheet', [(-W / 2, Y - H / 2, .009), (W / 2, Y - H / 2, .009), (W / 2, Y + H / 2, .009), (-W / 2, Y + H / 2, .009)],
            [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], sheet, smooth=False)
common.mesh('backing', [(-W / 2, Y - H / 2, .002), (W / 2, Y - H / 2, .002), (W / 2, Y + H / 2, .002), (-W / 2, Y + H / 2, .002)],
            [(0, 1, 2, 3)], finish=shadow, smooth=False)
# Tarnish and rust where the plating has failed: at the mitres and along the bottom, with short runs below.
random.seed(31)


def patch(name, x, y, w, h):
    pts = [(x + w * random.uniform(.5, 1.2) * math.cos(k * math.tau / 9), y + h * random.uniform(.4, 1.2) * math.sin(k * math.tau / 9), .02215) for k in range(9)]
    common.mesh(name, pts, [tuple(range(9))], finish=rust, smooth=False)


for i, (sx, sy) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
    for n in range(7 if sy < 0 else 3):
        k = random.uniform(-.004, .006)
        patch('mitre%d_%d' % (i, n), sx * (W / 2 + .007 - max(k, 0) * .3), Y + sy * (H / 2 + .007) - sy * random.random() * .02, .0028, .0034)
for n in range(20):
    x = random.triangular(-W / 2, W / 2, -W / 4)
    patch('foot%d' % n, x, Y - H / 2 - .0075 + random.uniform(-.0025, .0025), random.uniform(.002, .012), random.uniform(.0012, .0028))
    if n % 3 == 0:
        common.mesh('run%d' % n, [(x - .0012, Y - H / 2 - .009, .0222), (x + .0012, Y - H / 2 - .009, .0222), (x, Y - H / 2 - .009 - random.uniform(.012, .034), .0222)],
                    [(0, 2, 1)], finish=rust, smooth=False)

bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.data.objects['sheet']
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.name = o.data.name = 'bodychart'
common.export('bodychart', textured=True)
