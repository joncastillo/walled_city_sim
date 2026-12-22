"""Prepare a GLB model for the review page."""
import io
import json
import struct

from PIL import Image

LIMIT = 40_000_000


def pad(data, fill):
    return data + fill * (-len(data) % 4)


def shrink(data, edge=1024):
    """Return a self-contained GLB with its textures reduced to the given edge."""
    if len(data) < 20 or data[:4] != b"glTF" or struct.unpack_from("<I", data, 4)[0] != 2:
        raise ValueError("Use a binary glTF 2.0 file (.glb)")
    size = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + size])
    if any("uri" in item for item in doc.get("buffers", []) + doc.get("images", [])):
        raise ValueError("Pack the buffers and textures inside the GLB")
    # Compressed buffers refer to the binary data in other ways, so keep those files as they are.
    if doc.get("images") and "EXT_meshopt_compression" not in doc.get("extensionsUsed", []):
        source = data[28 + size:]
        pictures = {item["bufferView"]: item for item in doc["images"]}
        binary = b""
        for index, view in enumerate(doc["bufferViews"]):
            start = view.get("byteOffset", 0)
            part = source[start:start + view["byteLength"]]
            if index in pictures:
                with Image.open(io.BytesIO(part)) as image:
                    image.thumbnail((edge, edge))
                    solid = "A" not in image.getbands() and "transparency" not in image.info
                    out = io.BytesIO()
                    if solid:
                        image.convert("RGB").save(out, "JPEG", quality=88)
                    else:
                        image.convert("RGBA").save(out, "PNG")
                if len(out.getvalue()) < len(part):
                    part = out.getvalue()
                    pictures[index]["mimeType"] = "image/jpeg" if solid else "image/png"
            view["byteOffset"], view["byteLength"] = len(binary), len(part)
            binary += pad(part, b"\0")
        doc["buffers"][0]["byteLength"] = len(binary)
        text = pad(json.dumps(doc, separators=(",", ":")).encode(), b" ")
        data = (b"glTF" + struct.pack("<II", 2, 28 + len(text) + len(binary))
                + struct.pack("<I", len(text)) + b"JSON" + text
                + struct.pack("<I", len(binary)) + b"BIN\0" + binary)
    if len(data) > LIMIT:
        raise ValueError("Reduce the model below 40 MB")
    return data
