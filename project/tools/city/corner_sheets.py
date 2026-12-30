"""Index roof checks and make private paired crops from the registered views."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw
from shapely.geometry import MultiPoint

from geodesy import drawing, unrotate
from oblique import A, B
from plan import lots, ring
from planes import DIGESTS, RESTRICTED, X0, Z0, WIDTH, DEPTH

CELL_W, CELL_H = 456, 182
PER_PAGE = 12
INK = "#141719"
PALE = "#f4dfa9"


def original(path, view):
    with path.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != DIGESTS[view]:
            raise ValueError(f"Use the registered original for view {view}")
    with Image.open(path) as photo:
        return photo.convert("RGB")


def reserved_mask(camera):
    # Mask the reserved ground column across the full range of swept elevations.
    outline = [drawing(unrotate(point)) for point in RESTRICTED.exterior.coords]
    return list(MultiPoint([camera.project(uv, pd) for uv in outline for pd in (9, 68)]).convex_hull.exterior.coords)


def classify(row, prior):
    compare = row.get("comparison")
    shifts = {method: round(abs(row[method][0]["pd"] - prior[method][0]["pd"]), 2)
              for method in ("surface", "edge")}
    if compare:
        category = "Two-view estimate" if compare["basis"] == "oblique" else "Elevation estimate"
    elif max(shifts.values()) > 3:
        category = "Candidate shifted"
    elif row["firstPeaksNear"]:
        category = "Compare both photos"
    else:
        category = "Needs another mark"
    return category, shifts


def crop(photo, outline, mask):
    xs, ys = zip(*outline)
    pad = max(8, .36 * max(max(xs) - min(xs), max(ys) - min(ys)))
    l, t = max(0, int(min(xs) - pad)), max(0, int(min(ys) - pad))
    r, b = min(photo.width, int(max(xs) + pad + 1)), min(photo.height, int(max(ys) + pad + 1))
    canvas = Image.new("RGB", (218, 130), INK)
    if r <= l or b <= t:
        ImageDraw.Draw(canvas).text((8, 8), "Outside the photograph", fill=PALE)
        return canvas, None
    tile = photo.crop((l, t, r, b))
    tile.thumbnail(canvas.size, Image.Resampling.LANCZOS)
    scale = min(canvas.width / tile.width, canvas.height / tile.height)
    tile = tile.resize((round(tile.width * scale), round(tile.height * scale)), Image.Resampling.BICUBIC)
    dx, dy = (canvas.width - tile.width) // 2, (canvas.height - tile.height) // 2
    canvas.paste(tile, (dx, dy))
    draw = ImageDraw.Draw(canvas)
    def local(points):
        return [(dx + (x - l) * tile.width / (r-l), dy + (y - t) * tile.height / (b-t)) for x,y in points]
    draw.line(local(outline + outline[:1]), fill="#65d9de", width=1)
    draw.polygon(local(mask), fill=INK)
    return canvas, [l, t, r, b]


def write_index(data, prior, views, path):
    rows = []
    overview = Image.new("RGB", (1520, 1050), INK)
    map_draw = ImageDraw.Draw(overview)
    def map_point(x,z):
        return 38 + (x-X0) * 5.7, 98 + (z-Z0) * 5.7

    def text(draw, xy, words, color=PALE, size=13):
        draw.text(xy, words, fill=color, font_size=size)

    text(map_draw, (38, 20), "Kowloon roof review | 324 resident lots", size=26)
    text(map_draw, (38, 57), "Gold: two-view estimate    Teal: elevation estimate    Grey: no photo-based height    None signed off", size=15)
    map_draw.polygon([map_point(x,z) for x,z in RESTRICTED.exterior.coords], fill="#282729")
    swatches = {"Two-view estimate": "#986b3f", "Elevation estimate": "#3d716e"}

    for i, (key, lot) in enumerate(sorted(data["buildings"].items())):
        n = i + 1
        slot = i % PER_PAGE
        if slot == 0:
            page = Image.new("RGB", (3 * CELL_W, 54 + 4 * CELL_H), INK)
            draw = ImageDraw.Draw(page)
            text(draw, (14, 10), f"Roof pairs {n:03} to {min(n + PER_PAGE - 1,len(data['buildings'])):03}", size=20)
            text(draw, (14, 35), "A: high 1989 aerial   B: 27 March 1989 lower aerial   Blue: projected footprint, not a traced roof edge")
        category, shifts = classify(lot, prior["buildings"][key])
        footprint = lots[key]["at"]
        pd = lot["comparison"]["pd"] if "comparison" in lot else lot["edge"][0]["pd"]
        left, top = slot % 3 * CELL_W, 54 + slot // 3 * CELL_H
        text(draw, (left + 7, top), f"{n:03}  {key} | {pd:.2f} mPD", size=15)
        text(draw, (left + 7, top + 19), category)
        bounds = {}
        for j, (tag, camera, photo, mask) in enumerate(views):
            tile, bounds[tag] = crop(photo, [camera.project(uv,pd) for uv in footprint], mask)
            page.paste(tile, (left + 7 + 223 * j, top + 39))
        if slot == PER_PAGE - 1 or n == len(data["buildings"]):
            page.save(path/f"roof-pairs-{i//PER_PAGE+1:02}.png")
        parcel = ring(footprint)
        map_draw.polygon([map_point(x,z) for x,z in parcel.exterior.coords],
                         fill=swatches.get(category,"#424747"), outline="#a2a19b")
        centre = parcel.representative_point()
        map_draw.text(map_point(centre.x,centre.y), str(n), anchor="mm", fill="white", font_size=9)
        rows.append(dict(number=n, id=key, page=i//PER_PAGE+1, displayPD=pd,
                         status=category, changesM=shifts, bounds=bounds,
                         verified=False, priorReading=lot.get("comparison")))
    overview.save(path/"roof-index.png")
    (path/"roof-index.json").write_text(json.dumps(dict(sources=data["views"], rows=rows), indent=2)+"\n", encoding="ascii")
    print(f"{len(rows)} lots indexed on {(len(rows)+PER_PAGE-1)//PER_PAGE} sheets. No roof heights changed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("high", type=Path)
    parser.add_argument("low", type=Path)
    parser.add_argument("earlier_candidates", type=Path)
    parser.add_argument("candidates", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    views = [(tag, cam, original(file,tag), reserved_mask(cam))
             for tag,cam,file in (("A", A, args.high), ("B", B, args.low))]
    data, prior = (json.loads(file.read_text()) for file in (args.candidates,args.earlier_candidates))
    write_index(data, prior, views, args.output)


if __name__ == "__main__":
    main()
