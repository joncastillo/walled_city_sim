"""Draw the game's road lines over the resident plan and print how far they differ.

Run from the repository root:  python3 -I tools-project/map-trace/road-overlay.py [out.png]
The plan is public/references/study-3.png. The picture it writes holds the plan, so keep it local.
Transform and scale match world/kowloon/north-block/plan.ts.
"""
import math
import sys

from PIL import Image, ImageDraw

SCALE = 0.27  # metres per plan pixel, about 10 percent
MOUTH = (462, 112)
ANGLE = math.atan2(60, 136)

# Read by eye from the plan, in plan pixels, west to east. Good to about 2 px (0.5 m).
PLAN = {
    'old road edge': ('orange', [(18, 210), (120, 203), (197, 194), (290, 182), (360, 164), (395, 147), (425, 130), (462, 108), (520, 67), (615, 9)]),
    'old far kerb': ('magenta', [(0, 156), (110, 148), (200, 140), (272, 131), (330, 110), (410, 75), (472, 39), (530, 8)]),
    'old slab face': ('red', [(0, 135), (128, 127), (256, 118), (313, 100), (410, 38)]),
}
# Game lines in metres: (x from, x to, z). North is -z.
GAME = {
    'kerb': ('blue', [(-70, 70, -2.66)]),
    'far kerb': ('cyan', [(-100, 100, -29.3)]),
    'slab face': ('purple', [(-40, 4, -38.0), (4, 52, -40.2), (52, 100, -38.0)]),
    # Fronts of the road lots, from build.ts and the infill table.
    'building line': ('green', [(-70, -59.1, 1.5), (-59.1, -37.4, 1.5), (-37.4, -29.5, 1.5), (-27.2, -20, 2.4), (-18.7, -11.7, 2.2),
                                (-11.3, -1.3, 0.72), (0.7, 11.3, 0.72), (12, 22.9, 1.7), (22.9, 45.8, 1.5), (45.8, 70, 1.4)]),
}


def to_plan(x, z):
    u, v = x / SCALE, z / SCALE
    return (MOUTH[0] + u * math.cos(ANGLE) + v * math.sin(ANGLE), MOUTH[1] - u * math.sin(ANGLE) + v * math.cos(ANGLE))


def to_metres(point):
    dx, dy = point[0] - MOUTH[0], point[1] - MOUTH[1]
    return ((dx * math.cos(ANGLE) - dy * math.sin(ANGLE)) * SCALE, (dx * math.sin(ANGLE) + dy * math.cos(ANGLE)) * SCALE)


def plan_z(name, x):
    """The z of a plan line at game x, or None beyond its ends."""
    points = [to_metres(p) for p in PLAN[name][1]]
    for (ax, az), (bx, bz) in zip(points, points[1:]):
        if ax <= x <= bx:
            return az + (bz - az) * (x - ax) / (bx - ax)
    return None


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else '.local/road-overlay.png'
    zoom = 3
    image = Image.open('public/references/study-3.png').convert('RGB')
    image = image.resize((image.width * zoom, image.height * zoom), Image.LANCZOS)
    draw = ImageDraw.Draw(image)
    for colour, points in PLAN.values():
        draw.line([(x * zoom, y * zoom) for x, y in points], fill=colour, width=3)
    for colour, spans in GAME.values():
        for x0, x1, z in spans:
            draw.line([tuple(c * zoom for c in to_plan(x, z)) for x in (x0, x1)], fill=colour, width=3)
    image.crop((0, 0, image.width, 240 * zoom)).save(out)
    print('x      old edge  far kerb  slab face  carriageway')
    for x in range(-90, 41, 10):
        row = [plan_z(n, x) for n in PLAN]
        width = row[0] - row[1] if None not in row[:2] else None
        print(f'{x:5d}' + ''.join(f'{"-":>10}' if v is None else f'{v:10.1f}' for v in row + [width]))


main()
