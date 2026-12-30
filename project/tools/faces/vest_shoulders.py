"""Flatten the turned shirt collar for the street porters' work vests."""
import json
import numpy as np
from necklines import PEOPLE, border, part
from metahuman import glb


def alter(doc, buf):
    # The open edge is held by the neck seam. Move the front of it up
    # the old V, then relax the folded collar between there and the
    # shoulders without moving the shoulders or the armholes.
    shirt, triangles = part(doc, buf, "porterTop")
    throat, _ = part(doc, buf, "porterHead")
    edge = np.array(border(shirt, triangles, throat[:, 1].min()))[:, 0]
    xyz, inverse = np.unique(shirt.round(5), axis=0, return_inverse=True)
    inverse = inverse.ravel()
    rim = np.unique(inverse[edge])
    free = np.nonzero((xyz[:, 1] > 1.294) & (abs(xyz[:, 0]) < .144))[0]
    active = np.setdiff1d(free, rim)
    original = xyz.copy()
    xyz[rim, 1] += np.clip((1.39 - xyz[rim, 1]) * .46, 0, .02)
    # Laplace relaxation with fixed boundary vertices. Work on the welded
    # surface, then return all of the original UV copies in the same pose.
    edges = inverse[triangles]
    links = np.concatenate([edges[:, [i, (i + 1) % 3]] for i in range(3)])
    links = np.unique(np.concatenate([links, links[:, ::-1]]), axis=0)
    links = links[np.isin(links[:, 0], active)]
    weights = np.bincount(links[:, 0], minlength=len(xyz))[active, None]
    assert weights.min() > 0
    for _ in range(85):
        target = np.zeros_like(xyz)
        np.add.at(target, links[:, 0], xyz[links[:, 1]])
        xyz[active] = .46 * xyz[active] + .54 * target[active] / weights
    # The neckline sits just inside the old raised collar. Blend the
    # outermost row back into the unchanged slope of the deltoid.
    x, y, _ = original[active].T
    blend = np.clip((.144 - abs(x)) / .067, 0, 1) * np.clip((y - 1.294) / .034, 0, 1)
    blend = blend * blend * (3 - 2 * blend)
    xyz[active] = original[active] + blend[:, None] * (xyz[active] - original[active])
    points = np.flatnonzero(np.isin(inverse, free))
    return [[int(i), *(xyz[inverse[i]] * 10000).round().astype(int).tolist()] for i in points]


if __name__ == "__main__":
    fit = alter(*glb.read(PEOPLE / "crowd.glb"))
    with (PEOPLE / "vest-shoulders.json").open("w", encoding="ascii", newline="\n") as stream:
        stream.write(json.dumps(fit, separators=(",", ":")) + "\n")
    print(len(fit), "vertices around the neck")
