"""Serve only captured model files and previewable pictures. Never return a project path to the client."""
from pathlib import Path
import re
import tempfile

from object_packet import check
from object_records import first
import storage
import service


def resolve(db, asset, sha):
    check(re.fullmatch("[a-zA-Z0-9_.:/-]{1,230}", asset) and re.fullmatch("[a-f0-9]{64}", sha),
          "Invalid review asset")
    row = first(db, "select path from assets where id=? and status='ready'", asset)
    check(row and "fable-zone" not in row["path"].lower(), "Unavailable review file")
    suffix = Path(row["path"]).suffix.lower()
    check(suffix in {".glb", ".jpg", ".jpeg", ".png", ".webp", ".tiff", ".tif", ".avif"},
          "Unsupported review file")
    root = storage.HOME / "cache" / "object-views"
    root.mkdir(parents=True, exist_ok=True)
    path = storage.locate(row["path"], sha, fetch=False)
    if not path.is_file() or storage.digest(path) != sha:
        path = root / (sha + suffix)
        if not path.is_file() or storage.digest(path) != sha:
            with tempfile.NamedTemporaryFile(dir=root, delete=False) as temp:
                temp.write(service.download(sha))
            Path(temp.name).replace(path)
    if suffix in {".tif", ".tiff"}:
        from PIL import Image

        preview = root / (sha + "-preview.png")
        if not preview.is_file():
            with Image.open(path) as image:
                image.thumbnail((2048,2048))
                with tempfile.NamedTemporaryFile(dir=root, delete=False) as temp:
                    image.convert("RGB").save(temp, "PNG")
                Path(temp.name).replace(preview)
        path = preview
    return str(path)
