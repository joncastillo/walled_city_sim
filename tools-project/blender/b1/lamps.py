# The bare lamp fittings of Building 1: a fluorescent tube in its tin batten (after U09) and a bare bulb in a
# bakelite pendant holder (after public/references/city2.jpg). The batten's enamel is painted with H3-Image, which
# scored 68 against 48 for the procedural map; the bakelite is procedural (73 H3 against 72, under the 3 point gain).
# Each node has its pivot at the middle of the glass,
# where the light bake has its source; the game places, stretches and hangs them (mei-building/fittings.ts).
#   blender -b -t 4 --factory-startup --python tools-project/blender/b1/lamps.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import bpy

MAPS = 'tools-project/blender/b1/maps/'


def finishes():
    return {
        'enamel': common.material('lamp-enamel', roughness=.45, metalness=.2, image=MAPS + 'lamp-enamel.png'),
        'bakelite': common.material('lamp-bakelite', roughness=.3, image=MAPS + 'lamp-bakelite_flat.png'),
        'brass': common.material('lamp-brass', '#8a7038', .4, .8),
        'white': common.material('lamp-holder-white', '#b9b4a0', .4),
        'flex': common.material('lamp-flex', '#2a241d', .7),
        # The game swaps any finish named glow for an unlit one; here it is emissive for the review pictures.
        'tube': glow('lamp-glow-tube', (.82, .9, .84)),
        'bulb': glow('lamp-glow-bulb', (1.0, .72, .36)),
    }


def glow(name, rgb):
    m = common.material(name, '#f4f2e4', .15)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = (*rgb, 1)
    b.inputs['Emission Strength'].default_value = 2.5
    return m


def node(name):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    return o


def turned(parent, name, profile, finish, axis='y', sides=20, centre=(0, 0, 0)):
    """profile is (radius, distance along the axis); the surface is closed by zero radii at its ends."""
    verts, faces, uvs = [], [], []
    for r, d in profile:
        for k in range(sides):
            a = math.tau * k / sides
            c, s = math.cos(a) * r, math.sin(a) * r
            p = (c, d, s) if axis == 'y' else (d, s, c)
            verts.append(tuple(p[i] + centre[i] for i in range(3)))
    n = len(profile) - 1
    for i in range(n):
        for k in range(sides):
            j = (k + 1) % sides
            faces.append((i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j, i * sides + j))
            u0, u1 = k / sides * 2, (k + 1) / sides * 2
            uvs.append([(u0, i / n), (u0, (i + 1) / n), (u1, (i + 1) / n), (u1, i / n)])
    o = common.mesh(parent.name + '-' + name, verts, faces, uvs, finish, True)
    o.parent = parent
    return o


def batten(f):
    """One metre of folded tin channel over the tube, sloping sides and closed ends. The game scales it along x."""
    g = node('lamp-tube-batten')
    # (z, y) across the channel, from one lower lip over the back to the other.
    section = [(-.046, .016), (-.052, .024), (-.036, .064), (.036, .064), (.052, .024), (.046, .016)]
    length = [0]
    for a, b in zip(section, section[1:]):
        length.append(length[-1] + math.dist(a, b))
    verts = [(x, y, z) for x in (-.5, .5) for z, y in section]
    n = len(section)
    faces, uvs = [], []
    for i in range(n - 1):
        v0, v1 = length[i] / length[-1], length[i + 1] / length[-1]
        faces.append((i, i + 1, n + i + 1, n + i))
        uvs.append([(0, v0), (0, v1), (1, v1), (1, v0)])
    for end, order in ((0, range(n - 1, -1, -1)), (n, range(n))):
        faces.append(tuple(end + i for i in order))
        uvs.append([(.02 + section[i][0], section[i][1] * 4) for i in order])
    o = common.mesh('lamp-tube-batten-tin', verts, faces, uvs, f['enamel'], False)
    o.parent = g
    # The inside of the channel, catching the tube's light: it takes the tube's finish, at the dim foot of its picture,
    # so it lights and darkens with the lamp.
    inside = [(-.045, .0185), (-.034, .0612), (.034, .0612), (.045, .0185)]
    for i, (a, b) in enumerate(zip(inside, inside[1:])):
        lit = common.mesh('lamp-tube-batten-lit%d' % i, [(x, y, z) for x in (-.49, .49) for z, y in (a, b)], [(0, 1, 3, 2)],
                          [[(0, .02 + .06 * i), (0, .08 + .06 * i), (2, .08 + .06 * i), (2, .02 + .06 * i)]], f['tube'], False)
        lit.parent = g
    # Rolled lips along both lower edges, and the pressed stiffening bead down the back.
    for side in (-1, 1):
        turned(g, 'lip%d' % (side + 1), [(0, -.502), (.0028, -.502), (.0028, .502), (0, .502)], f['enamel'], 'x', 8, (0, .0165, side * .047))
        turned(g, 'bead%d' % (side + 1), [(0, -.47), (.0022, -.47), (.0022, .47), (0, .47)], f['enamel'], 'x', 8, (0, .0655, side * .019))
    # The cord grip where the lead comes in, on the back.
    turned(g, 'gland', [(0, 0), (.009, 0), (.009, .006), (.006, .012), (0, .012)], f['flex'], 'y', 12, (.34, .064, 0))
    # The starter canister stands out of one side.
    turned(g, 'starter', [(0, 0), (.0105, 0), (.0105, .022), (.009, .025), (0, .025)], f['white'], 'y', 16, (.22, .06, 0))
    # The screws that hold the gear cover, on both sloping sides.
    for x in (-.3, .02, .34):
        for side in (-1, 1):
            turned(g, 'screw%d%d' % (round(x * 100) + 50, side + 1), [(0, -.0015), (.0038, -.0015), (.003, .0015), (0, .0015)], f['brass'], 'y', 8, (x, .045, side * .0444))


def tube(f):
    g = node('lamp-tube-glass')
    turned(g, 'tube', [(0, -.5), (.018, -.5), (.018, .5), (0, .5)], f['tube'], 'x', 16)
    # One end: the metal cap on the glass and the lampholder that grips it from the batten. Faces -x.
    e = node('lamp-tube-end')
    turned(e, 'cap', [(0, -.002), (.0188, -.002), (.0188, .012), (.0178, .014), (0, .014)], f['brass'], 'x', 16)
    turned(e, 'holder', [(0, -.018), (.015, -.018), (.0195, -.014), (.0198, -.003), (.018, -.001), (0, -.001)], f['white'], 'x', 20)
    turned(e, 'neck', [(0, .002), (.008, .002), (.008, .05), (0, .05)], f['white'], 'y', 12, (-.009, 0, 0))


def bulb(f):
    g = node('lamp-bulb-glass')
    # A pear-shaped pearl bulb, about 60 mm across, neck upward.
    turned(g, 'glass', [(0, -.042)] + [(.031 * math.cos(math.radians(a)), -.011 + .031 * math.sin(math.radians(a))) for a in range(-82, 41, 6)] + [(.0195, .016), (.0158, .023), (.0137, .03), (.0128, .042), (0, .042)], f['bulb'], 'y', 40)
    h = node('lamp-bulb-holder')
    # A ribbed brass cap going up into the holder.
    ribs = [(r, .034 + i * .0028) for i in range(8) for r in (.0142 if i % 2 else .0152,)]
    turned(h, 'cap', [(0, .034)] + ribs + [(0, .056)], f['brass'], 'y', 24)
    turned(h, 'skirt', [(0, .05), (.0185, .05), (.0208, .053), (.0208, .058), (.0185, .061), (.017, .062), (.0177, .064), (.0177, .083), (.0162, .089), (.0125, .094), (.0085, .097), (.0072, .101), (.0065, .112), (0, .112)], f['bakelite'], 'y', 36)


def hanging(f):
    """One metre of twisted twin flex upward from the pivot, stretched by the game, and the ceiling rose."""
    g = node('lamp-flex')
    for side in (0, 1):
        verts, faces, uvs = [], [], []
        rings, sides = 121, 5
        for i in range(rings):
            y = i / (rings - 1)
            a = y * math.tau * 8 + side * math.pi
            cx, cz = math.cos(a) * .0019, math.sin(a) * .0019
            for k in range(sides):
                b = math.tau * k / sides
                verts.append((cx + math.cos(b) * .002, y, cz + math.sin(b) * .002))
        for i in range(rings - 1):
            for k in range(sides):
                j = (k + 1) % sides
                faces.append((i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j, i * sides + j))
                uvs.append([(0, 0), (0, 1), (1, 1), (1, 0)])
        o = common.mesh('lamp-flex-%d' % side, verts, faces, uvs, f['flex'], True)
        o.parent = g
    r = node('lamp-rose')
    # Hangs below its pivot, which sits on the ceiling.
    turned(r, 'rose', [(0, -.022), (.012, -.022), (.022, -.019), (.029, -.013), (.032, -.006), (.034, -.004), (.034, 0), (0, 0)], f['bakelite'], 'y', 36)


common.reset()
f = finishes()
batten(f)
tube(f)
common.export('lamp-tube')
common.reset()
f = finishes()
bulb(f)
hanging(f)
common.export('lamp-bulb')
