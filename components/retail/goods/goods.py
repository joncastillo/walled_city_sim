"""Model small shop goods. Run: blender -b -P goods.py [-- preview.png]
Metres, origin at base center, front towards -Y. Material names are finish slots."""
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
COLORS = dict(Glass=(.05, .02, .01), Print=(.6, .07, .04), Metal=(.6, .58, .5), Cap=(.6, .4, .1),
              Trim=(.75, .65, .45), Fill=(.45, .12, .05), Peel=(.8, .28, .03), Leaf=(.08, .25, .04),
              Stalk=(.7, .78, .5), Stem=(.15, .2, .05), Shrimp=(.7, .3, .1), Cloth=(.6, .5, .35), Grain=(.9, .85, .7))


class Part:
    def __init__(self, name):
        self.name, self.points, self.faces, self.uvs, self.slots, self.used = name, [], [], [], [], []

    def grid(self, rows, slot, flip=False):
        """rows of (point, uv); neighboring rows become quads."""
        if slot not in self.used:
            self.used.append(slot)
        start, width = len(self.points), len(rows[0])
        uv = []
        for row in rows:
            for point, coord in row:
                self.points.append(point)
                uv.append(coord)
        for j in range(len(rows) - 1):
            for i in range(width - 1):
                q = [j * width + i, j * width + i + 1, (j + 1) * width + i + 1, (j + 1) * width + i]
                if flip:
                    q.reverse()
                self.faces.append([start + k for k in q])
                self.uvs.append([uv[k] for k in q])
                self.slots.append(self.used.index(slot))

    def lathe(self, profile, slot, sides=20, repeats=1, wave=0.0):
        low, high = min(z for _, z in profile), max(z for _, z in profile)
        rows = []
        for r, z in profile:
            row = []
            for i in range(sides + 1):
                a = (i / sides - .5) * math.tau
                s = r * (1 + wave * (i % 2))
                row.append(((s * math.sin(a), -s * math.cos(a), z),
                            (a / math.tau * repeats + .5, (z - low) / max(1e-6, high - low))))
            rows.append(row)
        self.grid(rows, slot)

    def loft(self, profile, slot, corner=.008, steps=4):
        """Rounded rectangles of (half width, half depth, height)."""
        low, high = min(p[2] for p in profile), max(p[2] for p in profile)
        rows = []
        for w, d, z in profile:
            c, loop = min(corner, w, d), []
            for q, (sx, sy) in enumerate([(1, -1), (1, 1), (-1, 1), (-1, -1)]):
                for k in range(steps + 1):
                    a = (q - 1 + k / steps) * math.pi / 2
                    loop.append((sx * (w - c) + c * math.cos(a), sy * (d - c) + c * math.sin(a), z))
            loop.append(loop[0])
            # Each side shows the whole printed face.
            row = []
            for n, p in enumerate(loop):
                q, k = divmod(n, steps + 1)
                face = q + (k * 2 > steps)
                along = [p[0] / max(w, 1e-6), p[1] / max(d, 1e-6), -p[0] / max(w, 1e-6), -p[1] / max(d, 1e-6)][face % 4]
                if n == len(loop) - 1:
                    face, along = 4, p[0] / max(w, 1e-6)
                row.append((p, (face + along / 2 + .5, (z - low) / max(1e-6, high - low))))
            rows.append(row)
        self.grid(rows, slot)

    def finish(self, angle=38):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        layer = mesh.uv_layers.new(name='UVMap')
        for face, uv, slot in zip(mesh.polygons, self.uvs, self.slots):
            face.material_index, face.use_smooth = slot, True
            for loop, coord in zip(face.loop_indices, uv):
                layer.data[loop].uv = coord
        for slot in self.used:
            mesh.materials.append(bpy.data.materials.get(slot) or finish(slot))
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.remove_doubles(threshold=.00005)
        bpy.ops.object.mode_set(mode='OBJECT')
        mesh.set_sharp_from_angle(angle=math.radians(angle))
        obj.select_set(False)
        return obj


def relief(name, height, strength):
    """A seamless surface detail image from a height map."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    long = np.sqrt(dx * dx + dy * dy + 1)
    pixels = np.ones((*height.shape, 4), dtype=np.float32)
    for k, part in enumerate((-dx / long, -dy / long, 1 / long)):
        pixels[:, :, k] = part * .5 + .5
    image = bpy.data.images.new(name, height.shape[1], height.shape[0], is_data=True)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    return image


def crumple(size, counts, seed):
    """Flat facets meeting at folds, like crushed film or card."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:size, 0:size] / size
    total = np.zeros((size, size))
    for count, weight in counts:
        near = np.full((2, size, size), 9.)
        for px, py, tilt in rng.random((count, 3)):
            ax, ay = np.abs(x - px), np.abs(y - py)
            far = np.hypot(np.minimum(ax, 1 - ax), np.minimum(ay, 1 - ay)) * (.75 + .5 * tilt)
            near[1] = np.minimum(near[1], np.maximum(near[0], far))
            near[0] = np.minimum(near[0], far)
        total += weight * np.minimum(near[1] - near[0], .09)
    return total


SURFACES = {'packet': ('Film', [(26, 1), (90, .7), (260, .35)], 85), 'carton': ('Card', [(9, .5), (40, .18), (420, .1)], 26),
            'tin': ('Plate', [(6, .6), (14, .4)], 16), 'can': ('Plate', [(6, .6), (14, .4)], 16)}


def picture(name, rgb):
    image = bpy.data.images.new(name, rgb.shape[1], rgb.shape[0])
    pixels = np.ones((*rgb.shape[:2], 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip(rgb, 0, 1)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    return image


def weave(size=256, threads=32):
    """Coarse jute: height and color."""
    rng = np.random.default_rng(5)
    y, x = np.mgrid[0:size, 0:size] / size * threads
    over = (np.floor(x) + np.floor(y)) % 2
    tone = np.where(over, rng.random(threads)[np.floor(x).astype(int)], rng.random(threads)[np.floor(y).astype(int)])
    round_ = np.where(over, np.abs(np.sin(np.pi * x)) * (.6 + .4 * np.abs(np.sin(np.pi * y))),
                      np.abs(np.sin(np.pi * y)) * (.6 + .4 * np.abs(np.sin(np.pi * x))))
    height = round_ + .25 * rng.random((size, size))
    shade = (.5 + .42 * round_ + .2 * tone)[:, :, None]
    return height, shade * np.array([.76, .64, .46])


def kernels(size=512, count=5200):
    """Loose rice: overlapping grains with their own tints."""
    rng = np.random.default_rng(9)
    height, color = np.zeros((size, size)), np.full((size, size, 3), (.66, .61, .5))
    span = np.arange(-10, 11)
    v, u = np.meshgrid(span, span, indexing='ij')
    for n in range(count):
        cx, cy = rng.integers(0, size, 2)
        a = rng.random() * np.pi
        p, q = (u * np.cos(a) + v * np.sin(a)) / 9, (v * np.cos(a) - u * np.sin(a)) / 3.2
        dome = np.sqrt(np.clip(1 - p * p - q * q, 0, 1))
        level = dome * .8 + n / count * 1.1
        rows, cols = (cy + v) % size, (cx + u) % size
        on = (dome > 0) & (level > height[rows, cols])
        height[rows[on], cols[on]] = level[on]
        tint = np.array([.93, .89, .78]) * rng.uniform(.84, 1.04)
        color[rows[on], cols[on]] = (tint * (.62 + .38 * dome[:, :, None]))[on]
    return height, color


def attach(material, bumps, color=None):
    tree = material.node_tree
    shader = tree.nodes['Principled BSDF'].inputs
    image, turn = tree.nodes.new('ShaderNodeTexImage'), tree.nodes.new('ShaderNodeNormalMap')
    image.image = bumps
    tree.links.new(image.outputs['Color'], turn.inputs['Color'])
    tree.links.new(turn.outputs['Normal'], shader['Normal'])
    if color:
        paint = tree.nodes.new('ShaderNodeTexImage')
        paint.image = color
        tree.links.new(paint.outputs['Color'], shader['Base Color'])


def sack():
    """An open rice sack with a rolled collar."""
    p = Part('sack')
    w, d, h, sides = .165, .132, .4, 44

    def ring(grow, z, loose, v):
        row = []
        for i in range(sides + 1):
            a = i % sides / sides * math.tau
            c, s = math.cos(a), math.sin(a)
            square = (abs(c) ** 3 + abs(s) ** 3) ** (-1 / 3)
            fold = loose * (.05 * math.sin(7 * a + 1 + 5 * z) + .035 * math.sin(13 * a + 9 * z) + .03 * math.sin(3 * a))
            sag = .012 * loose * math.sin(2 * a + .6)
            r = square * (grow + fold)
            row.append(((w * r * c, d * r * s, max(0, z + sag)), (i / sides * 9, v)))
        return row

    body = [(.82, 0, .3), (.93, .012, .5), (1, .05, .55), (1.03, .12, .5), (1, .2, .6), (.97, .27, .7), (.94, .33, .8), (.95, .375, .9),
            (.985, .395, 1), (1.04, .398, 1), (1.085, .385, 1.05), (1.09, .355, 1.1), (1.06, .33, 1.1), (1.0, .326, 1)]
    long, rows = 0, []
    for k, (grow, z, loose) in enumerate(body):
        if k:
            long += math.hypot((grow - body[k - 1][0]) * .15, z - body[k - 1][1])
        rows.append(ring(grow, z, loose, long / .1))
    p.grid(rows, 'Cloth')
    rng = random.Random(3)
    rows = []
    for j in range(9):
        r = .965 - .965 * j / 8
        rows.append([((w * r * x * (abs(x) ** 3 + abs(y) ** 3) ** (-1 / 3), d * r * y * (abs(x) ** 3 + abs(y) ** 3) ** (-1 / 3), h - .032 + .05 * (1 - r * r) + .004 * rng.random() * (0 < r < 1)),
                      (w * r * x / .13, d * r * y / .13))
                     for x, y in ((math.cos(i % sides / sides * math.tau), math.sin(i % sides / sides * math.tau)) for i in range(sides + 1))])
    p.grid(rows, 'Grain')
    obj = p.finish(80)
    for slot, (height, color), strength in (('Cloth', weave(), 1.2), ('Grain', kernels(), 2.2)):
        attach(bpy.data.materials[slot], relief(slot + ' relief', height, strength), picture(slot + ' color', color))
    return obj


def surface(obj):
    """Give printed faces their own folds or dents."""
    name, counts, strength = SURFACES[obj.name]
    image = bpy.data.images.get(name) or relief(name, crumple(512, counts, len(name)), strength)
    made = bpy.data.materials['Print'].copy()
    made.name = 'Print' + name
    attach(made, image)
    obj.data.materials[obj.data.materials.find('Print')] = made


def knock(obj, dents):
    """Press shallow dents into a package: place, reach and depth."""
    for v in obj.data.vertices:
        for at, reach, depth in dents:
            far = math.dist(v.co, at)
            if far < reach:
                flat = math.hypot(v.co.x, v.co.y) or 1
                push = depth * (1 - (far / reach) ** 2) ** 2
                v.co.x -= v.co.x / flat * push
                v.co.y -= v.co.y / flat * push
    return obj


def shrimps():
    """A loose heap of small curled dried shrimp, filling a shallow box."""
    p = Part('shrimps')
    tones = []
    rng = random.Random(21)
    for n in range(125):
        u, v = rng.uniform(-1, 1), rng.uniform(-1, 1)
        x, y, z = u * .15, v * .102, .004 + .076 * max(0, 1 - u * u - v * v) ** .5 + rng.random() * .006
        yaw, pitch, roll = rng.random() * 6.3, rng.uniform(-.7, .7), rng.random() * 6.3
        curl, size = rng.uniform(2.6, 4.2), rng.uniform(.85, 1.35)
        tone = rng.choice([(.78, .3, .12), (.66, .2, .07), (.86, .42, .2), (.72, .34, .17), (.55, .16, .06)])
        rows = []
        for j in range(6):
            t = j / 5
            a, thick = curl * (t - .5), size * (.0045 * (1 - t) ** .6 + .0009) * (.75 if j == 0 else 1)
            row = []
            for i in range(5):
                b = i / 4 * math.tau
                reach = thick * (1.5 if j == 5 and i % 2 else 1)
                q = [(size * .0105 + reach * math.cos(b)) * math.cos(a) - size * .0105, reach * .8 * math.sin(b),
                     (size * .0105 + reach * math.cos(b)) * math.sin(a)]
                for angle, (m, k) in ((roll, (1, 2)), (pitch, (0, 2)), (yaw, (0, 1))):
                    q[m], q[k] = q[m] * math.cos(angle) - q[k] * math.sin(angle), q[m] * math.sin(angle) + q[k] * math.cos(angle)
                row.append(((x + q[0], y + q[1], max(.001, z + q[2])), (t, i / 4)))
                band = .72 + .4 * (j % 2) + .15 * rng.random()
                tones.append(tuple(c * band for c in tone))
            rows.append(row)
        p.grid(rows, 'Shrimp')
    mesh = bpy.data.meshes.new('shrimps')
    mesh.from_pydata(p.points, [], p.faces)
    layer = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for c, tone in zip(layer.data, tones):
        c.color = (*tone, 1)
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    made = finish('Shrimp')
    node = made.node_tree.nodes.new('ShaderNodeVertexColor')
    node.layer_name = 'Color'
    made.node_tree.links.new(node.outputs[0], made.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    mesh.materials.append(made)
    obj = bpy.data.objects.new('shrimps', mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def finish(slot):
    material = bpy.data.materials.new(slot)
    material.use_nodes = True
    inputs = material.node_tree.nodes['Principled BSDF'].inputs
    inputs['Base Color'].default_value = (*COLORS[slot], 1)
    inputs['Roughness'].default_value = .12 if slot == 'Glass' else .3 if slot in ('Metal', 'Cap') else .55
    inputs['Metallic'].default_value = 1 if slot == 'Metal' else 0
    return material


def curve(a, b, steps=5):
    """Smooth S between two (radius, height) points."""
    out = []
    for i in range(steps + 1):
        t = i / steps
        s = t * t * (3 - 2 * t)
        out.append((a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * t))
    return out


def bottle(name, r, body, neck, top, crown):
    p = Part(name)
    p.lathe([(0, .004), (r * .72, .002), (r * .86, 0), (r * .97, .003), (r, .009), (r, body)]
            + curve((r, body), (neck, body + (top - body) * .55))[1:]
            + [(neck * .96, top - .02), (neck * 1.16, top - .017), (neck * 1.16, top - .011), (neck, top - .009), (neck, top)], 'Glass')
    p.lathe([(r * 1.012, .03), (r * 1.018, .032), (r * 1.018, body - .016), (r * 1.012, body - .014)], 'Print', repeats=3)
    if crown:
        p.lathe([(neck * 1.36, top - .0045), (neck * 1.2, top - .001)], 'Cap', sides=42, wave=-.07)
        p.lathe([(neck * 1.2, top - .001), (neck * 1.02, top + .002), (0, top + .0025)], 'Cap')
    else:
        p.lathe([(neck * 1.27, top - .013), (neck * 1.27, top + .006)], 'Cap', sides=48, wave=-.035)
        p.lathe([(neck * 1.25, top + .006), (neck * 1.12, top + .009), (0, top + .009)], 'Cap')
    return p.finish()


def jar():
    p, r = Part('jar'), .041
    p.lathe([(0, .004), (r * .8, .001), (r * .95, .002), (r, .009), (r, .082), (r * .97, .091), (r * .82, .099), (r * .8, .104)], 'Fill')
    p.lathe([(r * 1.012, .02), (r * 1.015, .022), (r * 1.015, .073), (r * 1.012, .075)], 'Print', repeats=3)
    p.lathe([(r * .91, .1), (r * .93, .101), (r * .93, .114)], 'Cap', sides=56, wave=-.018)
    p.lathe([(r * .92, .114), (r * .88, .1165), (r * .76, .1165), (r * .73, .1155), (0, .1155)], 'Cap')
    return p.finish()


def can():
    p, r, h = Part('can'), .05, .14
    rim = [(r * .985, .0065), (r * 1.035, .005), (r * 1.04, .002), (r * 1.01, 0), (r * .96, .001), (r * .94, .005), (0, .005)]
    p.lathe(rim[::-1], 'Metal', sides=24)
    wall = [(r, .009 + (h - .018) * k / 8) for k in range(9)]
    p.lathe([(r * .985, .0065)] + wall + [(r * .985, h - .0065)], 'Print', sides=32, repeats=3)
    p.lathe([(a, h - z) for a, z in rim[:-1]] + [(r * .78, h - .005), (r * .76, h - .0042), (r * .71, h - .005), (0, h - .005)], 'Metal', sides=24)
    return p.finish()


def tin():
    p, w, d, h = Part('tin'), .084, .073, .2
    p.loft([(0, 0, .002), (w - .003, d - .003, 0), (w, d, .003)] + [(w, d, .003 + (h - .039) * k / 6) for k in range(1, 7)] + [(w - .002, d - .002, h - .035)], 'Print', .016)
    p.loft([(w - .002, d - .002, h - .034), (w + .0022, d + .0022, h - .034), (w + .0026, d + .0026, h - .031),
            (w + .0018, d + .0018, h - .029), (w + .0018, d + .0018, h - .004), (w - .002, d - .002, h),
            (w - .008, d - .008, h), (w - .011, d - .011, h - .0025), (0, 0, h - .0025)], 'Trim', .017)
    return p.finish(25)


def carton():
    p, w, d, h = Part('carton'), .073, .09, .2
    rows = 7
    body = []
    for j in range(rows + 1):
        v = j / rows
        puff = .0032 * math.sin(math.pi * v) ** .7
        body.append((w + puff * .5, d + puff, .0015 + (h - .003) * v))
    p.loft([(w - .0015, d - .0015, 0)] + body, 'Print', .0022, 2)
    p.loft([(w, d, h - .0015), (w - .002, d - .002, h), (w - .002, d - .002, h - .001), (0, 0, h - .0025)], 'Trim', .002, 2)
    for side in (-1, 1):
        rows_ = []
        for y0, z in [(side * .0016, h + .0012), (side * .03, h + .0022), (side * (d - .001), h - .0002)]:
            xs = [-w + .001, -w * .3, w * .4, w - .001]
            row = [((x, y0, z + .0008 * math.sin(x * 60 + side)), (x / (2 * w) + .5, abs(y0) / d)) for x in xs]
            rows_.append(row)
        p.grid(rows_, 'Trim', flip=side < 0)
    return p.finish(30)


def packet():
    p, w, h = Part('packet'), .077, .24
    rng = random.Random(8)
    phase = [rng.random() * 6 for _ in range(6)]
    nx, ny = 22, 24
    for side in (-1, 1):
        rows = []
        for j in range(ny + 1):
            v = 2 * j / ny - 1
            row = []
            for i in range(nx + 1):
                u = 2 * i / nx - 1
                puff = .036 * max(0, 1 - abs(u) ** 2.4) ** .62 * max(0, 1 - abs(v) ** 3.2) ** .6
                pull = abs(v) ** 2.2 * max(0, 1 - abs(v) ** 9)
                crease = .0034 * pull * math.sin(11 * u + phase[0] + 2 * v) + .002 * pull * math.sin(23 * u + phase[1] + side)
                dent = .0016 * math.sin(5 * u + 4 * v + phase[2 + (side > 0)]) * (1 - u * u) * (1 - v * v)
                x = w * u * (1 - .075 * (1 - v * v) ** .8)
                z = .013 + (h - .026) * (v + 1) / 2 + .002 * (1 - u * u) * v
                row.append(((x, side * (max(0, puff + crease + dent) + .0005), z), (side * -u / 2 + .5, z / h)))
            rows.append(row)
        p.grid(rows, 'Print', flip=side > 0)
        for end in (0, 1):
            strip = []
            for k in range(4):
                row = []
                for i in range(45):
                    u = i / 22 - 1
                    edge = (.0012 if i % 2 else 0) if k == 3 else 0
                    reach = .013 * k / 3 - edge
                    z = h - .013 + reach if end else .013 - reach
                    row.append(((w * u, side * .0006 + .0007 * (i % 2) * (k > 0), z), (side * -u / 2 + .5, z / h)))
                strip.append(row)
            p.grid(strip, 'Trim', flip=(side > 0) == bool(end))
    return p.finish(60)


def cashbox():
    p, w, d, h = Part('cashbox'), .15, .11, .105
    p.loft([(0, 0, 0), (w - .003, d - .003, 0), (w, d, .003), (w, d, h * .62), (w - .002, d - .002, h * .63)], 'Print', .012)
    p.loft([(w - .002, d - .002, h * .635), (w + .002, d + .002, h * .64), (w + .0022, d + .0022, h * .67), (w + .001, d + .001, h * .69),
            (w + .001, d + .001, h - .006), (w - .004, d - .004, h), (w - .016, d - .016, h), (w - .02, d - .02, h + .0025), (0, 0, h + .0025)], 'Print', .013)
    path = [(-.045, h), (-.045, h + .015), (-.038, h + .022), (.038, h + .022), (.045, h + .015), (.045, h)]
    rows = []
    for k in range(9):
        a = k * math.tau / 8
        rows.append([((x * (1 + .08 * math.cos(a)), .0042 * math.sin(a), z + .0042 * math.cos(a)), (0, 0)) for x, z in path])
    p.grid(rows, 'Metal')
    rows = []
    for r, y in [(0, .0065), (.004, .0065), (.0085, .0055), (.0095, 0)]:
        rows.append([((r * math.cos(i * math.tau / 16), -d - y, h * .4 + r * math.sin(i * math.tau / 16)), (0, 0)) for i in range(17)])
    p.grid(rows, 'Metal', flip=True)
    return p.finish(25)


def choi():
    p = Part('choi')
    rng = random.Random(4)
    for leaf in range(7):
        a = leaf * 2.4 + rng.random() * .4
        ring = .004 + .0021 * leaf
        long, lean = .15 + .035 * rng.random(), .1 + .055 * leaf
        for part, (t0, t1, steps) in {'Stalk': (0, .5, 5), 'Leaf': (.46, 1, 7)}.items():
            rows = []
            for j in range(steps + 1):
                t = t0 + (t1 - t0) * j / steps
                if part == 'Stalk':
                    half, cup = .019 * (1 - t * 1.35) + .002, .011 * (1 - t)
                else:
                    s = (t - .46) / .54
                    half, cup = .003 + .034 * math.sin(math.pi * min(1, s * .93 + .05)) ** .8, .006
                out = ring + lean * t * t * .28 + .012 * math.sin(math.pi * t)
                row = []
                for i in range(7):
                    u = i / 3 - 1
                    ruffle = .0045 * math.sin(9 * u + 14 * t + leaf) * abs(u) if part == 'Leaf' else 0
                    x, y = half * u, out - cup * u * u + ruffle
                    row.append(((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), long * t), (u / 2 + .5, t)))
                rows.append(row)
            p.grid(rows, part)
    return p.finish(80)


goods = [bottle('sauce', .034, .17, .0125, .272, False), bottle('soda', .03, .125, .0125, .222, True),
         jar(), knock(can(), [((.02, -.046, .1), .03, .0035), ((-.05, .01, .04), .035, .004)]),
         knock(tin(), [((.05, -.073, .11), .05, .004), ((-.084, .02, .05), .06, .005)]),
         knock(carton(), [((.073, -.09, .2), .035, .007), ((-.073, -.09, .002), .03, .006), ((-.02, -.09, .12), .06, .003)]),
         packet(), cashbox(), choi(), shrimps(), sack()]
for obj in goods:
    if obj.name in SURFACES:
        surface(obj)
for obj in goods:
    print('GOOD', obj.name, sum(len(f.vertices) - 2 for f in obj.data.polygons), [round(v, 3) for v in obj.dimensions])
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True,
                          export_image_format='WEBP', export_image_quality=80)

if '--' in sys.argv:
    x = -.86
    for obj in goods:
        x += obj.dimensions.x / 2 + .022
        obj.location.x = x
        x += obj.dimensions.x / 2
    scene = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=6)
    bpy.ops.object.light_add(type='AREA', location=(-.6, -1, 1.2), rotation=(.75, 0, -.4))
    bpy.context.object.data.energy, bpy.context.object.data.size = 22, .8
    bpy.ops.object.camera_add(location=(.1, -2.3, .9), rotation=(1.23, 0, 0))
    bpy.context.object.data.lens = 46
    scene.camera = bpy.context.object
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.3, .32, .35, 1)
    scene.render.engine, scene.cycles.samples = 'CYCLES', 96
    scene.render.resolution_x, scene.render.resolution_y = 1600, 560
    scene.render.filepath = str(Path(sys.argv[-1]).resolve())
    bpy.ops.render.render(write_still=True)
