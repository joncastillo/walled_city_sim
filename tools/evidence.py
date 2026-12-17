"""Reviewed public catalogue and private research queue."""
from hashlib import sha256
import json
import re
from urllib.parse import urldefrag


def reviewed(root, view, cycle):
    rows = json.loads((root / "progress/archive.json").read_text(encoding="ascii"))
    candidates = []
    for row in rows:
        if view not in row["topics"]:
            continue
        path = root / ".local/refs" / row["file"]
        if path.is_file() and sha256(path.read_bytes()).hexdigest() == row["sha256"]:
            candidates.append((path, row))
    if not candidates:
        return [], ""
    index = cycle % len(candidates)
    selected = (candidates[index:] + candidates[:index])[:2]
    notes = " ".join(f"{path.name} {item['credit']} {item['year']} {item['note']} {item['source']}"
                     for path, item in selected)
    return [path for path, _ in selected], notes


def remember(store, topic, text):
    archive = store / "leads.jsonl"
    known = set()
    if archive.exists():
        for line in archive.read_text(encoding="ascii").splitlines():
            known.add(json.loads(line)["url"])
    before = len(known)
    with archive.open("a", encoding="ascii") as out:
        for paragraph in text.split("\n\n"):
            for raw in re.findall(r"https://[^\s)\]<>]+", paragraph):
                url = urldefrag(raw.rstrip(".,")).url.rstrip("/")
                if url in known:
                    continue
                known.add(url)
                print(json.dumps(dict(url=url, topic=topic, lead=paragraph[:1800])), file=out)
    return len(known)-before, len(known)


def exclusions(store, topic):
    archive = store / "leads.jsonl"
    if not archive.exists():
        return ""
    rows = map(json.loads, archive.read_text(encoding="ascii").splitlines())
    return " ".join([r["url"] for r in rows if r["topic"] == topic][-12:])[:1200]
