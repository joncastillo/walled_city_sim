"""Fill in the web page that each reference picture came from.

It compares each unsourced picture in the scene database with the gallery list,
project/progress/references.js, and with the research records. Both hold a page
beside the original file. A source is written only
when the pictures look the same. Everything else stays empty and is listed.

  python project/tools/city/provenance.py RECORDS [RECORDS ...]           show the matches
  python project/tools/city/provenance.py RECORDS [RECORDS ...] --write   store them
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/workflow"))
import d1, storage
from service import query

NEAR = .9       # the least likeness, from -1 to 1, that counts as the same picture
# Pages that project/docs/research/photo-guide.md gives for a picture by name.
STATED = {"mei-tung-1989": ("Ian Lambot, 1989",
          "https://commons.wikimedia.org/wiki/File:Kowloon_Walled_City_-_1989_Aerial.jpg")}
PAGE = re.compile(r"https?://\S+")


def look(path):
    """A small grey copy with its own brightness and contrast taken out, and its shape."""
    with Image.open(path) as image:
        shape = image.width / image.height
        small = np.asarray(image.convert("L").resize((24, 24), Image.LANCZOS), float).ravel()
    small -= small.mean()
    return small / (np.linalg.norm(small) or 1), shape


def field(text, name):
    found = re.search(rf"^- {name}:\s*(.+)$", text, re.M)
    return found[1].strip() if found else ""


def records(folders):
    """Every research record that names a page or a picture on the web."""
    for folder in folders:
        for note in sorted(Path(folder).glob("*/record.md")):
            text = note.read_text(encoding="utf8")
            page = PAGE.search(field(text, "Page")) or PAGE.search(field(text, "Image link"))
            # Some links were worked out from a photo number in the file name. The source says so.
            guess = None if page else re.search(r"link inferred from filename: (https?://\S+)", text)
            page = page or guess and PAGE.search(guess[1])
            original = next(iter(sorted(note.parent.glob("original.*"))), None)
            if page and original:
                credit = field(text, "Creator")
                known = credit and not re.match(r"not |unknown", credit, re.I)
                yield {"name": note.parent.name, "page": page[0], "inferred": bool(guess),
                       "credit": credit if known else "", "look": look(original)}


def gallery():
    """The pictures of the public References page, with the page each came from."""
    code = "import('./project/progress/references.js').then(m => console.log(JSON.stringify(m.photos)))"
    told = subprocess.run(["node", "--no-warnings", "-e", code], cwd=ROOT, capture_output=True, check=True)
    for one in json.loads(told.stdout):
        picture = ROOT / "project/public" / one["src"].lstrip("/")
        if str(one.get("source", "")).startswith("http") and picture.is_file():
            yield {"name": picture.stem, "page": one["source"], "inferred": False, "credit": one.get("credit", ""),
                   "title": one.get("title", ""), "look": look(picture), "gallery": True}


def best(picture, known):
    view, shape = look(picture)
    scored = [(float(view @ one["look"][0]), one) for one in known if abs(one["look"][1] / shape - 1) < .04]
    return max(scored, key=lambda pair: pair[0] + (.05 if pair[1].get("gallery") else 0), default=(0, None))


OURS = re.compile(r"/(captures|reviews|studies|graphics|welcome|sweep-[^/]*|astra-[^/]*)/")


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("records", nargs="+")
    ask.add_argument("--write", action="store_true")
    args = ask.parse_args()
    known = [*gallery(), *records(args.records)]
    print(len(known), "pictures with a known page")
    photos, library = query(
        "SELECT p.id,p.description,p.source,a.path,a.hash FROM photos p JOIN assets a ON a.id=p.asset;"
        "SELECT l.id,l.description,l.metadata,a.path,a.hash FROM library l JOIN assets a ON a.id=l.asset")
    found, unknown, lost, own = [], [], [], 0
    for table, rows in (("photos", photos["rows"]), ("library", library["rows"])):
        for key, text, held, path, digest in rows:
            notes = json.loads(held or "{}") if table == "library" else held or ""
            if "http" in str(notes) or (table == "library" and notes.get("book")):
                continue
            # A book page or plate, or a small copy of a gallery picture, follows the picture it was made from.
            book = table == "library" and (notes.get("source_metadata") or {}).get("book")
            parent = re.match(r"thumb-(.+)", text or "") if table == "library" else None
            parent = parent and next((one for one in known if one["name"] == parent[1] and one.get("gallery")), None)
            told = next((page for name, page in STATED.items() if name in f"{key} {text}"), None)
            if told:
                parent = {"name": "photo guide", "credit": told[0], "page": told[1], "inferred": False}
            if book or parent:
                if parent:
                    found.append((table, key, text, notes, 1, parent))
                continue
            # Pictures of our own game and pages need no source.
            if "/references" not in path.replace("\\", "/") and OURS.search("/" + path.replace("\\", "/").lstrip("@/")):
                own += 1
                continue
            try:
                score, one = best(storage.locate(path, digest), known)
            except (OSError, ValueError) as why:
                lost.append((table, key, path, type(why).__name__))
                continue
            (found if score >= NEAR else unknown).append((table, key, text or "", notes, score, one))
    for table, key, text, _, score, one in found:
        print(f"{score:.3f} {table} {key[-40:]} | {text[:40]} -> {one['name']}")
    print(len(found), "matched,", len(unknown), "without a match,", len(lost), "could not be read,", own, "our own")
    for row in lost:
        print("  lost", *row)
    for table, key, text, _, score, one in unknown:
        print(f"  none {score:.2f} {table} {key[-44:]} | {text[:50]} | {one['name'] if one else ''}")
    if not args.write:
        return
    with d1.Connection() as db:
        for table, key, _, notes, _, one in found:
            if table == "photos":
                where = "Link inferred from the file name: " if one["inferred"] else "Same picture at "
                source = ". ".join(part for part in (one["credit"], where + one["page"], notes) if part)
                db.execute("UPDATE photos SET source=? WHERE id=?", (source, key))
            else:
                more = {**notes, "url": one["page"], "urlBasis": "file name" if one["inferred"] else "same picture"}
                if one["credit"]:
                    more.setdefault("credit", one["credit"])
                db.execute("UPDATE library SET metadata=? WHERE id=?", (json.dumps(more, ensure_ascii=False), key))
        db.commit()
    print("Stored", len(found), "sources")


if __name__ == "__main__":
    main()
