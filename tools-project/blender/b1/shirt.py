# The mustard work jacket and grey towel thrown over the turn of the rail at the first floor (P38). Each is built as
# the shape cloth takes: over the crown of the capping, then hanging in folds that deepen and spread downward.
#   blender -b -t 8 --factory-startup --python tools-project/blender/b1/shirt.py
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import bpy
from mathutils import noise, Vector

# The apex of the rail's level turn at the first floor, from rail.py: x, the top of its crown, the middle of the stair.
X, TOP, MID = -2.75 + .11, 1.44 + 8 * .18 + .86 + .03 + .029, -3.15


def drape(name, front, back, top_wide, low_wide, proud, offset, seed, finish):
    """front and back: functions of v (-.5 to .5 across) giving how far each side hangs below the crown."""
    nu, nv = 92, 46
    verts, faces, uvs = [], [], []
    R = .068 + proud
    over = R * math.pi / 2
    for i in range(nu + 1):
        s = -1 + 2 * i / nu  # -1 the back hem, 0 the crown, 1 the front hem
        side = 1 if s >= 0 else -1
        for k in range(nv + 1):
            v = k / nv - .5
            length = (front if side > 0 else back)(v)
            d = abs(s) * (over + length)
            if d <= over:
                a = d / R
                out, y = R * math.sin(a), TOP - R + R * math.cos(a) + proud
                drop = 0
            else:
                drop = d - over
                out, y = R, TOP - R + proud - drop
            low = min(1, drop / .32)
            wide = top_wide + (low_wide - top_wide) * low ** .7
            # Long folds running down, and a few creases across them.
            fold = (.036 * math.sin(v * 15 + seed + drop * 2.1) + .017 * math.sin(v * 33 + seed * 3 - drop * 4)) * (.25 + .75 * low)
            crease = .012 * noise.noise(Vector((v * 9 + seed, drop * 11, s * 3))) + .007 * abs(noise.noise(Vector((v * 23 - drop * 9, drop * 19, seed))))
            # A rolled bunch of cloth where it is thrown over the crown.
            roll = .016 * math.exp(-((d - over * 1.15) / .035) ** 2) * (.6 + .4 * math.sin(v * 13 + seed))
            top = (1 - min(1, d / .14))
            z = MID + offset + v * wide + .012 * math.sin(drop * 13 + v * 5 + seed) * low
            y += .006 * top * math.sin(v * 9 + seed) + .004 * noise.noise(Vector((v * 20, s * 20, seed)))
            # Cloth falls in under the rail below the bend, and swings out toward the hem.
            flare = .02 * math.sin(min(1, drop / .12) * math.pi / 2) + .035 * low * low
            verts.append((X + side * (out + roll + max(-.012, fold + crease + flare) * min(1, drop / .06)), y + roll * .7, z))
    for i in range(nu):
        for k in range(nv):
            a = i * (nv + 1) + k
            faces.append((a, a + 1, a + nv + 2, a + nv + 1))
            uvs.append([(k / nv, i / nu), ((k + 1) / nv, i / nu), ((k + 1) / nv, (i + 1) / nu), (k / nv, (i + 1) / nu)])
    o = common.mesh(name, verts, faces, uvs, finish)
    # Stains and floor dirt toward the hems.
    color = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, p in enumerate(verts):
        low = max(0, min(1, (TOP - p[1] - .18) / .4))
        blot = max(0, noise.noise(Vector((p[2] * 13 + seed, p[1] * 9, p[0] * 13))) - .12) * 1.7
        fine = max(0, noise.noise(Vector((p[2] * 55, p[1] * 43, seed))) - .3)
        dark = min(.75, low * .4 + blot * .65 + fine * .4)
        color.data[i].color = (1 - .5 * dark, 1 - .66 * dark, 1 - .72 * dark, 1)
    thick = o.modifiers.new('thick', 'SOLIDIFY')
    thick.thickness, thick.offset = .0045, 0
    return o


def bump(v, at, wide):
    return math.exp(-((v - at) / wide) ** 2)


common.reset()
jacket = common.material('b1-jacket', roughness=.94, image='tools-project/blender/b1/maps/shirt.png')
towel = common.material('b1-towel', roughness=1, image='tools-project/blender/b1/maps/towel.png')
drape('shirt', lambda v: .4 + .2 * bump(v, .2, .2) + .2 * bump(v, .17, .06) + .12 * bump(v, -.3, .13) + .025 * math.sin(v * 23) + .012 * math.sin(v * 71),
      lambda v: .24 + .1 * bump(v, -.1, .25) + .02 * math.sin(v * 19 + 1), .22, .34, .006, 0, 1.3, jacket)
drape('towel', lambda v: .27 + .05 * bump(v, -.15, .3) + .012 * math.sin(v * 41),
      lambda v: .11 + .008 * math.sin(v * 37), .13, .2, .05, -.09, 4.1, towel)
common.export('shirt')
