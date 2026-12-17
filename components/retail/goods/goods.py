"""Model small shop goods. Run: blender -b -P goods.py [-- preview.png]
Metres, origin at base center, front towards -Y. Material names are finish slots."""
import math
import random
import sys
from pathlib import Path

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
COLORS = dict(Glass=(.05, .02, .01), Print=(.6, .07, .04), Metal=(.6, .58, .5), Cap=(.6, .4, .1),
              Trim=(.75, .65, .45), Fill=(.45, .12, .05), Peel=(.8, .28, .03), Leaf=(.08, .25, .04),
              Stalk=(.7, .78, .5), Stem=(.15, .2, .05))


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
            rows.append([(p, (p[0] / (2 * max(w, 1e-6)) + .5, (z - low) / max(1e-6, high - low))) for p in loop])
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
    p.lathe([(r * .985, .0065), (r, .009), (r, h - .009), (r * .985, h - .0065)], 'Print', sides=24, repeats=3)
    p.lathe([(a, h - z) for a, z in rim[:-1]] + [(r * .78, h - .005), (r * .76, h - .0042), (r * .71, h - .005), (0, h - .005)], 'Metal', sides=24)
    return p.finish()


def tin():
    p, w, d, h = Part('tin'), .084, .073, .2
    p.loft([(0, 0, .002), (w - .003, d - .003, 0), (w, d, .003), (w, d, h - .036), (w - .002, d - .002, h - .035)], 'Print', .016)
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


def fruit():
    p, r = Part('fruit'), .04
    rows = []
    for j in range(11):
        b = math.pi * j / 10
        row = []
        for i in range(17):
            a = (i % 16) * math.tau / 16
            s = r * (1 + .018 * math.sin(3 * a + 1) * math.sin(b) + .012 * math.sin(5 * a + 2 * b))
            z = -math.cos(b) * .93
            dimple = .1 * math.exp(-(math.sin(b) / .3) ** 2)
            row.append(((s * math.sin(b) * math.cos(a), s * math.sin(b) * math.sin(a), r * .9 + s * z * (1 - dimple)), (i / 16 * 2, j / 10)))
        rows.append(row)
    p.grid(rows, 'Peel')
    top = max(q[2] for q in p.points if math.hypot(q[0], q[1]) < .001)
    p.lathe([(.0065, top + .0012), (.0035, top + .0022), (.0022, top + .0075), (0, top + .008)], 'Stem', sides=10, wave=-.4)
    return p.finish(80)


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
         jar(), can(), tin(), carton(), packet(), cashbox(), fruit(), choi()]
for obj in goods:
    print('GOOD', obj.name, sum(len(f.vertices) - 2 for f in obj.data.polygons), [round(v, 3) for v in obj.dimensions])
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True)

if '--' in sys.argv:
    x = -.62
    for obj in goods:
        x += obj.dimensions.x / 2 + .022
        obj.location.x = x
        x += obj.dimensions.x / 2
    scene = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=6)
    bpy.ops.object.light_add(type='AREA', location=(-.6, -1, 1.2), rotation=(.75, 0, -.4))
    bpy.context.object.data.energy, bpy.context.object.data.size = 22, .8
    bpy.ops.object.camera_add(location=(.08, -1.75, .62), rotation=(1.27, 0, 0))
    bpy.context.object.data.lens = 46
    scene.camera = bpy.context.object
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.3, .32, .35, 1)
    scene.render.engine, scene.cycles.samples = 'CYCLES', 96
    scene.render.resolution_x, scene.render.resolution_y = 1600, 560
    scene.render.filepath = str(Path(sys.argv[-1]).resolve())
    bpy.ops.render.render(write_still=True)
