"""Draw the full-city survey coverage for the private layout review."""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


PROJECT = Path(__file__).resolve().parents[1]
SURVEY = PROJECT / "world/kowloon/survey"
SCALE = 2
RUN_DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_"


def read(name):
    return json.loads((SURVEY / name).read_text(encoding="ascii"))


def pixels(points):
    return [(round(x * SCALE), round(y * SCALE)) for x, y in points]


def park_trace(path, points, size):
    """Warp the separately licensed park trace for comparison only."""
    data = json.loads(path.read_text(encoding="utf-8"))
    colors = {
        0: (0, 0, 0, 0),
        1: (25, 143, 67, 190),
        2: (25, 143, 67, 100),
        3: (0, 0, 0, 0),
    }
    rgba = []
    for row in data["rows"]:
        line = []
        for i in range(0, len(row), 4):
            code, length = [
                64 * RUN_DIGITS.index(a) + RUN_DIGITS.index(b)
                for a, b in (row[i:i + 2], row[i + 2:i + 4])
            ]
            block = (40 + code * 31 % 150, 30 + code * 53 % 145, 50 + code * 23 % 130, 61)
            line.extend([colors.get(code, block)] * length)
        if len(line) != data["W"]:
            raise ValueError("Invalid park trace row width")
        rgba.extend(line)

    source = Image.new("RGBA", (data["W"], data["D"]))
    if len(rgba) != source.width * source.height:
        raise ValueError("Invalid park trace height")
    source.putdata(rgba)
    (x0, y0), (x1, y1), (x2, y2) = pixels(point["resident"] for point in points)
    ax, ay, bx, by = x1 - x0, y1 - y0, x2 - x0, y2 - y0
    area = ax * by - ay * bx
    transform = []
    for p0, p1, p2 in zip(*(point["parkTrace"] for point in points)):
        a = ((p1 - p0) * by - (p2 - p0) * ay) / area
        b = ((p2 - p0) * ax - (p1 - p0) * bx) / area
        transform.extend((a, b, p0 - a * x0 - b * y0))
    return source.transform(size, Image.Transform.AFFINE, transform, Image.Resampling.NEAREST)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    parser.add_argument("--park-trace", type=Path, help="Optional plan_fine.json from the pinned second plan")
    args = parser.parse_args()
    control = read("control-points.json")
    tai_chang = read("tai-chang.json")
    kwong_ming = read("trace.json")
    plan = Image.open(PROJECT / control["residentPlan"]).convert("RGBA")
    width, height = plan.size
    plan = plan.resize((width * SCALE, height * SCALE))
    if args.park_trace:
        plan = Image.alpha_composite(plan, park_trace(args.park_trace, control["points"], plan.size))
    layer = Image.new("RGBA", plan.size)
    ink = ImageDraw.Draw(layer)

    for lot in kwong_ming["lots"]:
        ink.polygon(pixels(lot["at"]), outline="#475569", width=2)
    for lot in tai_chang["footprints"]:
        ink.polygon(pixels(lot["at"]), fill=(41, 159, 155, 82), outline="#006761", width=2)
    for route in tai_chang["groundRoutes"]:
        ink.line(pixels(route["at"]), fill="#174cb9", width=4, joint="curve")
    for approach in tai_chang["stairApproaches"]:
        ink.line(pixels(approach["at"]), fill="#905221", width=4, joint="curve")

    for entrance in tai_chang["entrances"]:
        x, y = pixels([entrance["wallAt"]])[0]
        ink.rectangle((x - 4, y - 4, x + 4, y + 4), outline="#870032", width=2)
    x, y = pixels([tai_chang["tap"]["at"]])[0]
    ink.ellipse((x - 16, y - 20, x + 16, y + 20), outline="#9c5800", width=3)
    for point in control["points"]:
        x, y = pixels([point["resident"]])[0]
        ink.ellipse((x - 7, y - 7, x + 7, y + 7), fill="#efc547", outline="#241f16", width=2)

    # The survey shares the plan with the existing route shown on the shop map.
    ink.line(pixels([[746, 454], [789, 451], [798, 454], [823, 474]]), fill="#7d39b8", width=4)
    plan = Image.alpha_composite(plan, layer).convert("RGB")
    image = Image.new("RGB", (plan.width, plan.height + (130 if args.park_trace else 100)), "#fbfaf4")
    image.paste(plan)
    legend = ImageDraw.Draw(image)
    legend.text((18, plan.height + 10), "Kowloon ground layout | Partial source overlay", fill="#171719", font_size=24)
    legend.text(
        (18, plan.height + 43),
        "Slate: existing Kwong Ming trace   Teal: Tai Chang lot leads   Blue: proposed ground route   Purple: existing A-D route",
        fill="#171719", font_size=18,
    )
    legend.text(
        (18, plan.height + 70),
        "Brown: stair leads   Red squares: draft wall anchors   Gold: survey controls   Amber oval: tap area, mounting unknown",
        fill="#171719", font_size=18,
    )
    if args.park_trace:
        legend.text(
            (18, plan.height + 100),
            "Translucent plots and green lanes: Hoeksema / Lord Jaraxxus park plan trace, CC BY-SA 4.0. Draft alignment.",
            fill="#171719", font_size=18,
        )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    image.save(args.out)


if __name__ == "__main__":
    main()
