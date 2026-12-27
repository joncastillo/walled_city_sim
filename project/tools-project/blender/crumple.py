"""Surface detail images shared by asset scripts."""
import bpy
import numpy as np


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
