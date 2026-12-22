"""Project the P-H3-Image paint onto the checked kettle in Blender.

Input is the edited 1920 x 640 clay sheet. Work in model millimetres, then
pack one colour map, roughness and metalness map, and tangent normal map.
"""

import math

import bpy
import numpy as np

SIZE = 1024
FRAME = 640
VIEWS = (0, 55, 90)


def samples(corners, size):
    """Pixel centres and barycentric weights inside one triangle."""
    lo = np.maximum(np.ceil(corners.min(0)).astype(int), 0)
    hi = np.minimum(np.floor(corners.max(0)).astype(int), size - 1)
    if np.any(hi < lo):
        return None
    x, y = np.mgrid[lo[0]:hi[0] + 1, lo[1]:hi[1] + 1]
    p = np.column_stack((x.ravel(), y.ravel()))
    axes = corners[1:] - corners[0]
    if abs(np.linalg.det(axes)) < 1e-9:
        return None
    uv = (p - corners[0]) @ np.linalg.inv(axes)
    w = np.column_stack((1 - uv.sum(1), uv))
    keep = w.min(1) >= -1e-7
    i, j = p[keep].T
    return i, j, w[keep]


def surface(mesh, size):
    uv = mesh.uv_layers.active.data
    positions = np.zeros((size, size, 3), np.float32)
    normals = np.zeros_like(positions)
    slot = np.full((size, size), -1, np.int16)
    for tri in mesh.loop_triangles:
        corners = np.array([uv[n].uv[:] for n in tri.loops]) * size - .5
        data = samples(corners, size)
        if data is None:
            continue
        i, j, w = data
        positions[j, i] = w @ np.array([mesh.vertices[v].co[:] for v in tri.vertices]) * 1000
        normals[j, i] = w @ np.array([mesh.corner_normals[v].vector[:] for v in tri.loops])
        slot[j, i] = tri.material_index
    covered = slot >= 0
    normals[covered] /= np.linalg.norm(normals[covered], axis=1, keepdims=True)
    return positions, normals, slot


def camera(angle):
    # Identical orthographic scale, lens direction and offset to the clay views.
    a = math.radians(angle)
    ray = np.array([math.sin(a), -math.cos(a), .22])
    ray /= np.linalg.norm(ray)
    right = np.array([math.cos(a), math.sin(a), 0])
    up = np.cross(ray, right)
    origin = np.array([24 * math.cos(a), 0, 111])
    return origin, np.stack((right, up, ray), axis=1)


def screen(points, origin, axes):
    p = (points - origin) @ axes
    p[:, :2] = p[:, :2] * (FRAME / 318) + (FRAME - 1) * .5
    return p


def visibility(mesh, origin, axes):
    # Only sample paint on the visible side. Keep a wire or knob from being
    # projected through onto the shoulder or a hidden surface of the spout.
    projected = screen(np.array([v.co[:] for v in mesh.vertices]) * 1000, origin, axes)
    depth = np.full((FRAME, FRAME), -np.inf)
    material = np.full((FRAME, FRAME), -1, np.int16)
    for tri in mesh.loop_triangles:
        p = projected[list(tri.vertices)]
        data = samples(p[:, :2], FRAME)
        if data is None:
            continue
        i, j, w = data
        d = w @ p[:, 2]
        front = d > depth[j, i]
        depth[j[front], i[front]] = d[front]
        material[j[front], i[front]] = tri.material_index
    return depth, material


def average(rgb, mask, radius):
    """Remove broad changes in the studio light within each material."""
    def box(values):
        edge = radius * 2 + 1
        array = np.pad(values, ((radius + 1, radius), (radius + 1, radius), (0, 0)))
        array = array.cumsum(0, dtype=float).cumsum(1)
        return array[edge:, edge:] - array[edge:, :-edge] - array[:-edge, edge:] + array[:-edge, :-edge]
    weights = mask[:, :, None].astype(float)
    return box(rgb * weights) / np.maximum(1, box(weights))


def project(mesh, painting, points, normal, slots):
    sheet = bpy.data.images.load(str(painting))
    assert tuple(sheet.size) == (3 * FRAME, FRAME), "Use the three 640 px views."
    sheet.colorspace_settings.name = "Non-Color"
    pixels = np.empty(FRAME * FRAME * 3 * 4, dtype=np.float32)
    sheet.pixels.foreach_get(pixels)
    frames = pixels.reshape(FRAME, FRAME * 3, 4)[:, :, :3] * 255
    total = np.zeros_like(points)
    weight = np.zeros(len(points), np.float32)
    for view, angle in enumerate(VIEWS):
        origin, axes = camera(angle)
        depth, material = visibility(mesh, origin, axes)
        frame = frames[:, view * FRAME:(view + 1) * FRAME]
        tint = np.zeros_like(frame)
        for i in range(len(mesh.materials)):
            mask = material == i
            field = average(frame, mask, 23)
            # Retain the painted metal grain and local hue. Remove broad shadows
            # and hot specular highlights from the colour map.
            centre = np.median(frame[mask], axis=0)
            delta = frame[mask] - field[mask]
            shade = np.clip(field[mask] - centre, -82, 54)
            tint[mask] = np.clip(delta, -50, 43) + shade * np.where(shade < 0, .65, .28)
            tint[mask] += .47 * (centre - centre.mean())
        # The back is inferred. The geometry is symmetric about the XZ plane.
        for mirror in (1, -1):
            flip = np.array([1, mirror, 1])
            facing = (normal * flip) @ axes[:, 2]
            sel = np.flatnonzero(facing > .14)
            uv = screen(points[sel] * flip, origin, axes)
            base = np.floor(uv[:, :2]).astype(int)
            for offset in np.ndindex(2, 2):
                x, y = (base + offset).T
                visible = (material[y, x] == slots[sel]) & (np.abs(depth[y, x] - uv[:, 2]) < 1.8)
                bilinear = (1 - np.abs(uv[:, 0] - x)) * (1 - np.abs(uv[:, 1] - y))
                w = bilinear * facing[sel] ** 3 * visible
                total[sel] += tint[y, x] * w[:, None]
                weight[sel] += w
    return total / np.maximum(weight[:, None], .06)


def ramp(x, low, high):
    f = np.clip((x - low) / (high - low), 0, 1)
    return f * f * (3 - 2 * f)


def noise(xyz, scale):
    # Continuous in model space across the packed UV islands.
    lattice = np.random.default_rng(114).standard_normal((73, 73, 73), dtype=np.float32)
    at = xyz / scale
    cell = np.floor(at).astype(np.int32)
    f = ramp(at - cell, 0, 1)
    values = np.zeros(len(at), np.float32)
    for corner in np.ndindex(2, 2, 2):
        idx = (cell + corner) % 73
        values += np.where(corner, f, 1 - f).prod(1) * lattice[tuple(idx.T)]
    return values


def normals(position, covered, relief):
    """Differentiate raised deposits within an island, skipping seam jumps."""
    slopes = []
    for axis in (1, 0):
        delta = np.roll(position, -1, axis) - position
        span = np.linalg.norm(delta, axis=2)
        usable = covered & np.roll(covered, -1, axis) & (span > .02) & (span < 2)
        h = np.roll(relief, -1, axis) - relief
        slope = np.divide(h, span, out=np.zeros_like(h), where=usable)
        slopes.append(-(slope + np.roll(slope, 1, axis)) * .5)
    direction = np.stack((*slopes, np.ones_like(relief)), 2)
    direction /= np.linalg.norm(direction, axis=2, keepdims=True)
    return .5 * direction[covered] + .5


def pad(coverage, rgb):
    """Extend colours into unused space for bilinear filtering and mipmaps."""
    image = np.zeros((*coverage.shape, 3), np.float32)
    image[coverage] = np.clip(rgb, 0, 1)
    done = coverage.copy()
    for _ in range(6):
        grow = done.copy()
        for axis in (0, 1):
            for shift in (-1, 1):
                edge = np.roll(done, shift, axis) & ~grow
                image[edge] = np.roll(image, shift, axis)[edge]
                grow |= edge
        done = grow
    return image


def wear(points, slots, materials, detail):
    """Study 7's chalky shoulder and the scorched foot in City of Darkness 114-P1."""
    x, y, z = points.T
    radius = np.hypot(x, y)
    cloud = noise(points, 21)
    stain = noise(points, 5.4)
    fleck = noise(points, 1.7)
    grain = noise(points, .7)
    grit = .32 * fleck + .56 * grain + .018 * detail.mean(axis=1)
    crust = ramp(.12 * cloud + .18 * stain + grit, .45, 1.12)
    heat = 1 - ramp(z + 9 * cloud + 4 * stain + 3 * grit, 6, 62)
    under_spout = ramp(x, 80, 106) * ramp(z - .87 * x + 6 * stain + 3 * grit, 0, -30)
    heat = np.maximum(heat, .65 * under_spout)
    soot = 1 - ramp(z + 4 * stain + 1.6 * grain, 4, 24)
    drips = noise(points / [2.3, 2.3, 13], 1.0)
    grease = ramp(stain + .55 * drips + .6 * cloud, .2, 1.3) * ramp(z, 117, 32)

    # The rolled mouth and the rim under the lid stay shinier than the bowl.
    mouth = ramp(x + .25 * (z - 118) + .55 * grain, 155, 159)
    edge = np.maximum(mouth, ramp(z, 132, 135))
    # A broken run of pale scale rounds the shoulder and gathers into beads.
    shoulder = ramp(z, 55, 84) * ramp(z, 127, 114)
    line = z - 91 - .13 * x - .07 * y - 4 * cloud - 1.3 * stain
    streak = ramp(np.abs(line + .4 * grain), 2.3, .2) * ramp(stain + fleck, -.6, .55)
    beads = ramp(.24 * cloud + .44 * stain + .8 * fleck + .42 * grain, .47, 1.1)
    deposit = np.maximum(streak * ramp(x, -45, 35), beads) * shoulder
    scale = np.maximum(crust, deposit) * (1 - edge) * (1 - .6 * heat)
    metal = .27 + .34 * edge - .085 * scale - .095 * soot - .045 * grease
    rough = .57 + .12 * scale + .17 * soot + .08 * grit - .29 * edge
    height = .028 * grit + .29 * scale + .042 * grain - .03 * edge + .27 * deposit
    tone = 194 + 4 * cloud + 4 * stain + 11 * grit + 19 * scale + 33 * edge
    tone += 11 * shoulder + 35 * deposit
    tone -= 81 * heat + 31 * soot + 37 * grease
    brown = -13 + 22 * heat + 7 * grease
    tint = np.column_stack((tone + brown, tone, tone - 1.3 * brown))

    def patch(material, base, warmth, texture, sheen, depth):
        keep = slots == materials.find(material)
        tint[keep] = np.column_stack((base + warmth, base, base - warmth))[keep]
        rough[keep] = texture[keep]
        metal[keep] = np.broadcast_to(sheen, base.shape)[keep]
        height[keep] = depth[keep]

    # Concentric abrasion on the lid, polished at the rolled edge.
    turn = np.sin(3.3 * radius + .27 * stain)
    lip = ramp(radius + .5 * grain, 47, 53)
    lid = 183 + 5 * turn + 10 * stain + 12 * grit + 31 * lip - 26 * ramp(radius, 21, 10)
    patch("Rolled edges", lid, 4, .46 + .06 * grit - .14 * lip, .48 + .11 * lip,
          .019 * turn + .026 * grit)
    hinge = 1 - ramp(z + 2 * fleck, 124, 143)
    steel = 148 + 15 * stain + 16 * grit - 54 * hinge
    patch("Tarnished steel", steel, 5 + 8 * hinge, .42 + .08 * grit + .17 * hinge,
          .53 - .21 * hinge, .015 * grain)

    # Worn high spots on the moulded grip and lid button. Leave the underside dark.
    touch = np.where(z > 180, ramp(z + .21 * np.abs(x), 209, 222), ramp(z, 151, 161))
    rub = ramp(.48 * cloud + .4 * stain + .55 * grit + touch, .21, 1.3)
    abrasion = ramp(abs(y + 5.6 + .4 * grain + .55 * stain), 2.7, .2)
    scuff = abrasion * ramp(z, 202, 213) * ramp(stain + .6 * grain + cloud, -.6, .65)
    bakelite = 39 + 19 * touch + 44 * rub + 8 * grit + 68 * scuff
    patch("Black Bakelite", bakelite, 3 - 6 * scuff, .44 - .23 * rub + .04 * grain,
          .015, .014 * grain + .06 * scuff)
    packed = np.column_stack((np.ones_like(rough), np.clip(rough, .2, .91), metal))
    return (tint + 1.04 * detail) / 255, packed, height


def image_node(tree, out, name, rgb, data):
    height, width = rgb.shape[:2]
    image = bpy.data.images.new(name, width, height, alpha=False, is_data=data)
    rgba = np.ones((height, width, 4), np.float32)
    rgba[:, :, :3] = rgb
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.filepath_raw = str(out / (name + ".png"))
    image.file_format = "PNG"
    image.save()
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    return tex.outputs["Color"]


def finish(mesh, painting, out):
    pos, normal, slot = surface(mesh, SIZE)
    keep = slot >= 0
    detail = project(mesh, painting, pos[keep], normal[keep], slot[keep])
    color, packed, height = wear(pos[keep], slot[keep], mesh.materials, detail)
    relief = np.zeros_like(slot, dtype=np.float32)
    relief[keep] = height
    tangent = normals(pos, keep, relief)
    assert np.isfinite(tangent).all() and np.isfinite(color).all()

    m = bpy.data.materials.new("Study 7 kettle")
    if not m.node_tree:
        m.use_nodes = True
    tree = m.node_tree
    shader = tree.nodes.get("Principled BSDF").inputs
    connect = tree.links.new
    base = image_node(tree, out, "wing-kettle-color", pad(keep, color), False)
    orm = image_node(tree, out, "wing-kettle-orm", pad(keep, packed), True)
    bump = image_node(tree, out, "wing-kettle-normal", pad(keep, tangent), True)
    separate = tree.nodes.new("ShaderNodeSeparateColor")
    n = tree.nodes.new("ShaderNodeNormalMap")
    connect(base, shader["Base Color"])
    connect(orm, separate.inputs["Color"])
    connect(separate.outputs["Green"], shader["Roughness"])
    connect(separate.outputs["Blue"], shader["Metallic"])
    connect(bump, n.inputs["Color"])
    connect(n.outputs["Normal"], shader["Normal"])
    mesh.materials.clear()
    mesh.materials.append(m)
