"""Read the existing per-edition study manifests without changing them."""
import hashlib
import json
from pathlib import Path


def asset(root, url):
    relative = url.lstrip("/")
    if relative.startswith("references/"):
        relative = "public/" + relative
    elif relative.startswith("docs/research/photos/") and not (root / relative).is_file():
        relative = "docs-project/" + relative.removeprefix("docs/")
    path = (root / relative).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError(f"Missing or invalid study asset: {url}")
    return str(path)


def records(root):
    root = root.resolve()
    for manifest in sorted((root / ".local/reviews").glob("*/studies-*.json")):
        for study in json.loads(manifest.read_text(encoding="utf-8-sig")):
            if not study.get("cutout"):
                continue
            crop = asset(root, study["cutout"])
            row = {
                "id": f"{manifest.parent.name}/{study['id']}",
                "object": study["object"],
                "photo_name": study.get("photoName", ""),
                "photo": asset(root, study["photo"]),
                "crop": crop,
                "box": study.get("box"),
                "manifest": str(manifest),
                "digest": hashlib.sha256(Path(crop).read_bytes()).hexdigest(),
            }
            if study.get("component"):
                row["component"] = asset(root, study["component"])
            yield row
