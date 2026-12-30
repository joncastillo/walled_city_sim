"""Print an inspection sheet from the same rings the compiler reads."""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from plan import IMAGE, approaches, covers, entrances, lots, read, routes, stairs, uncertain


def draw(path, scale, numbers=False):
    source = Image.open(IMAGE).convert("RGB")
    assert source.size == (850, 672)
    width, height = (i * scale for i in source.size)
    paper = Image.new("RGB", (width, height + 34 * scale), "#13272b")
    paper.paste(source.resize((width, height), Image.Resampling.LANCZOS))
    d = ImageDraw.Draw(paper, "RGBA")

    def xy(pair):
        return tuple(round(scale * v) for v in pair)

    def points(row):
        return [xy(p) for p in row["at"]]

    def key(row):
        return "#ba5511" if row["boundary"] != "traced" else "#087991"

    for lot in lots.values():
        p = points(lot)
        d.polygon(p, fill=(23, 155, 164, 39))
        d.line(p + p[:1], fill=key(lot), width=max(1, round(scale*.49)))
    for c in covers.values():
        d.polygon(points(c), fill=(225, 145, 33, 85), outline="#b06500")
    for collection, colour, weight in [(routes, "#00653a", .94), (uncertain, "#ea580c", .8),
                                       (approaches, "#7e36b0", .65)]:
        for track in collection.values():
            d.line(points(track), fill=colour, width=max(1, round(weight*scale)))
    for stair in stairs.values():
        d.circle(xy(stair["at"]), 1.7 * scale, fill="#181223", outline="#e6a3fc")
    for mark in entrances.values():
        origin = xy(mark["arrow"])
        d.line((origin, xy(mark["tip"])), fill="#ce2942", width=max(1, scale//3))
        d.circle(xy(mark["tip"]), .7*scale, fill="#ffc42c", outline="#9d0830")
        if mark["at"]:
            tone = "#002e7e" if mark["access"] == "candidate" else "#aa116d"
            d.line((origin, xy(mark["at"])), fill=tone, width=max(1, round(.6 * scale)))
            d.circle(xy(mark["at"]), scale, fill="#b1eeff", outline=tone, width=max(1, scale//3))
        else:
            d.circle(origin, scale*3.2, outline="#ae043e", width=max(1, scale//2))
        if numbers:
            d.text((origin[0]+scale, origin[1]-scale), mark["id"][1:],
                   font=ImageFont.load_default(size=round(2.95*scale)), anchor="lm",
                   fill="#630722", stroke_width=1, stroke_fill="white")
    tap = xy(read("../tai-chang")["tap"]["at"])
    d.circle(tap, 3 * scale, outline="#148fc9", width=max(1, scale//2))
    d.text((tap[0]-4*scale, tap[1]), "Tap?", anchor="rm", fill="#025174",
           font=ImageFont.load_default(size=round(4*scale)), stroke_width=1, stroke_fill="white")
    d.text(xy((10, 676)), "KOWLOON    /    Resident plan    +    ground survey     /     readings in plan pixels",
           fill="#ffffff", font=ImageFont.load_default(size=8*scale))
    for i,(colour, label) in enumerate([("#40c1d8","base"),("#ffa745","unclear edge / cover"),
            ("#52d692","route"),("#da9bff","walk to stair"),("#a4e7ff","arrow to wall"),
            ("#ff99cd","unclear door"),("#ff865d","unresolved path")]):
        x = 10 + i*120
        d.rectangle((xy((x, 692)), xy((x+5,697))), fill=colour)
        d.text(xy((x+8,690)), label, fill="#eeeeee", font=ImageFont.load_default(size=7*scale))
    path.parent.mkdir(exist_ok=True, parents=True)
    paper.save(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--scale", type=int, default=4)
    parser.add_argument("--numbers", action="store_true")
    args = parser.parse_args()
    draw(args.path, args.scale, args.numbers)
