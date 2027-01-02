"""List the website behind each photo on the guide's reference wall.

Run: python project/tools/website/study_sources.py RECORDS [RECORDS ...]
It finds each tile of build-study/library.webp in the scene studies, then the page in the gallery list and the
research records, as tools/city/provenance.py does. A tile with no known page is left out.
"""
import json, sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "project/tools/city"))
from provenance import best, gallery, look, records

STUDY = ROOT / "project/progress/build-study"
WIDE, TALL, ACROSS, TILES = 160, 120, 8, 48


def main():
    known = [*gallery(), *records(sys.argv[1:])]
    studies = json.loads((ROOT / "project/progress/data/studies/studies.json").read_text(encoding="utf8"))
    photos = {ROOT / "project" / one["photo"].lstrip("/") for one in studies}
    wall, found = Image.open(STUDY / "library.webp").convert("RGB"), {}
    with TemporaryDirectory() as folder:
        cropped = []
        for photo in sorted(photos):
            small = Path(folder) / (photo.stem + ".png")
            with Image.open(photo) as image:
                ImageOps.fit(image.convert("RGB"), (WIDE, TALL), Image.LANCZOS).save(small)
            cropped.append((photo, look(small)[0]))
        for tile in range(TILES):
            x, y = tile % ACROSS * WIDE, tile // ACROSS * TALL
            part = Path(folder) / "tile.png"
            wall.crop((x, y, x + WIDE, y + TALL)).save(part)
            view = look(part)[0]
            near, photo = max(((float(view @ one), photo) for photo, one in cropped), key=lambda pair: pair[0])
            if near < .95:
                continue
            sure, one = best(photo, known)
            if sure > .9 and one:
                found[tile] = urlparse(one["page"]).netloc.removeprefix("www.")
    (STUDY / "sources.json").write_text(json.dumps(found, separators=(",", ":")) + "\n", encoding="ascii", newline="\n")
    print(len(found), "of", TILES, "tiles have a website:", ", ".join(sorted(set(found.values()))))


if __name__ == "__main__":
    main()
