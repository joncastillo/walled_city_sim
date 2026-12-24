"""Where the parts of an opened pig lie, as numpy fields. The model presses them into the mesh and the painter colours them.
Metres. A split pig lies along x with its head at +x; y runs across it."""
import numpy as np

# The area each split carcass picture covers.
SPLIT = (-.8, .8, -.45, .45)
# The area each face of the hanging pig's picture covers (x, then z below the hooks).
HUNG = (-.25, .25, -1.34, .06)


def noise(x, y, cell, seed):
    """Smooth value noise from -1 to 1."""
    table = np.random.default_rng(seed).random((256, 256)) * 2 - 1
    u, v = x / cell + 31.7, y / cell + 11.3
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = u - i, v - j
    fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
    at = lambda a, b: table[a & 255, b & 255]
    low = at(i, j) * (1 - fu) + at(i + 1, j) * fu
    high = at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu
    return low * (1 - fv) + high * fv


def fbm(x, y, cell, seed, octaves=4):
    total = sum(noise(x, y, cell / 2 ** k, seed + k) * .55 ** k for k in range(octaves))
    return total / sum(.55 ** k for k in range(octaves))


def step(a, b, value):
    t = np.clip((value - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def warped(x, y, seed, amount=.026):
    """Bend the plan so that no part is a true oval or a straight line."""
    u = x + fbm(x, y, .11, seed + 40) * amount + fbm(x, y, .035, seed + 41) * amount * .35
    v = y + fbm(x, y, .11, seed + 50) * amount + fbm(x, y, .035, seed + 51) * amount * .35
    return u, v


def oval(x, y, cx, cy, rx, ry, soft=.25):
    return 1 - step(1 - soft, 1 + soft, np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))


def split_fields(x, y, seed):
    """Masks from 0 to 1 for the parts of an opened pig."""
    x, y = warped(x, y, seed)
    side = np.abs(y)
    core = np.maximum.reduce([oval(x, y, .02, 0, .4, .2, .12), oval(x, y, .29, 0, .22, .215, .15), oval(x, y, -.31, 0, .21, .18, .15),
                              oval(x, y, .5, 0, .14, .105, .15), oval(x, y, .64, 0, .12, .07, .15)])
    # Ribs sweep back from the spine, thinning to their tips.
    out = np.clip((side - .02) / .15, 0, 1)
    along = x - .05 * out ** 2 - .006 * noise(x, side, .05, seed + 3)
    phase = (along + .06) / .037 + .12 * noise(x, y, .045, seed + 4)
    ribs_area = step(.022, .034, side) * (1 - step(.14, .175, side)) * step(-.075, -.05, x) * (1 - step(.3, .34, x))
    rib = np.clip(1 - np.abs(phase - np.floor(phase) - .5) / (.27 - .08 * out), 0, 1) * ribs_area * (.6 + .4 * step(-.5, .3, noise(x, y, .06, seed + 5)))
    spine = (1 - step(.008, .024, side + .007 * noise(x, y, .02, seed + 6))) * step(-.45, -.4, x) * (1 - step(.42, .47, x))
    joints = np.abs((x / .031 + .22 * noise(x, y, .024, seed + 8)) % 1 - .5) * 2
    loin = (1 - step(.038, .052, side)) * step(.02, .028, side) * step(-.42, -.36, x) * (1 - step(.3, .38, x))
    hams = np.maximum(oval(x, y, -.29, .085, .14, .066), oval(x, y, -.29, -.085, .14, .066))
    shoulders = np.maximum(oval(x, y, .34, .12, .09, .06), oval(x, y, .34, -.12, .09, .06))
    head = step(.46, .52, x) * core
    jaw = head * np.exp(-((side - .052 + (x - .6) * .12) / .008) ** 2) * step(.5, .53, x) * (1 - step(.7, .73, x))
    brain = oval(x, y, .515, 0, .045, .032)
    nose = oval(x, y, .665, 0, .06, .013)
    return dict(core=core, rib=rib, ribs=ribs_area, spine=spine, joints=joints, loin=loin, hams=hams, shoulders=shoulders,
                head=head, jaw=jaw, brain=brain, nose=nose)


def split_relief(x, y, seed, fine=True):
    """Height added to the top of a split pig. The coarse part goes into the mesh, the fine into the normal map."""
    f = split_fields(x, y, seed)
    height = f['core'] * (.012 * f['rib'] - .006 * f['ribs'] * (1 - f['rib']))
    height += f['spine'] * (.01 * f['joints'] - .012) + .011 * f['loin']
    height += .016 * f['hams'] + .011 * f['shoulders'] - .013 * f['brain'] - .016 * f['nose'] + .008 * f['jaw']
    # Hollows where the offal came out, between the ham and the last rib.
    for s in (-1, 1):
        height -= .022 * oval(x, y, -.13, s * .085, .075, .055, .7)
    height += fbm(x, y, .07, seed + 7) * .008 * f['core']
    if fine:
        # Muscle fibres run along the body in the loin and fan across the hams.
        fibre = noise(x * .12, y + .012 * noise(x, y, .06, seed + 9), .0028, seed + 11)
        height += fibre * .0009 * f['core'] * (1 - f['rib']) + fbm(x, y, .012, seed + 13, 3) * .0012
    return height, f
