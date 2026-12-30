"""Only serve allowlisted scene files. Never return their paths to a browser."""
from pathlib import Path
import re
import tempfile

from object_packet import check
from object_records import first
import picture_text
import storage
import service

WINDOW = re.compile(r"pixel-(\d{1,5})-(\d{1,5})")


def preview(path, target, size, center):
    from PIL import Image, ImageOps

    with Image.open(path) as image:
        if center:
            ImageOps.exif_transpose(image, in_place=True)
            def bounds(n, ratio):
                left = max(0, min(n - 1536, round(n * ratio / 10000) - 768))
                return left, min(n, left + 1536)

            x, r = bounds(image.width, center[0])
            y, b = bounds(image.height, center[1])
            out = image.crop((x, y, r, b))
        else:
            # Downsample before copying large greyscale survey sheets.
            n = 420 if size == "thumb" else 2560
            image.thumbnail((n, n))
            out = ImageOps.exif_transpose(image)
        if out.mode not in {"RGB", "RGBA", "L"}:
            out = out.convert("RGBA" if "transparency" in out.info else "RGB")
        out.info.clear()
        with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as temp:
            name = Path(temp.name)
        try:
            if size == "thumb":
                out.save(name, "WEBP", quality=82)
            else:
                out.save(name, "PNG", compress_level=2)
            name.replace(target)
        finally:
            name.unlink(missing_ok=True)


def resolve(db, asset, sha, size="view"):
    check(re.fullmatch("[a-zA-Z0-9_.:/-]{1,230}", asset) and re.fullmatch("[a-f0-9]{64}", sha),
          "Invalid review asset")
    window = WINDOW.fullmatch(size)
    center = tuple(map(int, window.groups())) if window else None
    check(size in {"view", "thumb", "preview", "original"} or (center and max(center) <= 10000),
          "Invalid image size")
    row = first(db, "select path from assets where id=? and status='ready'", asset)
    check(row and "fable-zone" not in row["path"].lower(), "Unavailable review file")
    suffix = Path(row["path"]).suffix.lower()
    check(suffix in picture_text.FORMATS or (suffix == ".glb" and size == "view"), "Unsupported review file")
    root = storage.HOME / "cache" / "object-views"
    root.mkdir(parents=True, exist_ok=True)
    if size == "view" and suffix in {".tif", ".tiff", ".bmp"}:
        size = "preview"
    target = root / (sha + "-" + size + (".webp" if size == "thumb" else ".png"))
    render = size not in {"view", "original"}
    if render and target.is_file():
        return str(target)
    path = storage.locate(row["path"], sha, fetch=False)
    if not path.is_file() or storage.digest(path) != sha:
        path = root / (sha + suffix)
        if not path.is_file() or storage.digest(path) != sha:
            with tempfile.NamedTemporaryFile(dir=root, delete=False) as temp:
                temp.write(service.download(sha))
            Path(temp.name).replace(path)
    if render:
        preview(path, target, size, center)
        path = target
    return str(path)
