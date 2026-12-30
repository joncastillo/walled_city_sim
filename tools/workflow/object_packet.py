"""Validate an object viewer export without unpacking arbitrary paths."""

import hashlib
import io
import json
import math
from pathlib import Path
import re
import struct
import zipfile

MAX_PACKET = 160 * 1024**2
SIZE = (1920, 1080)
MODES = ("current", "neutral", "grazing")
ID = re.compile(r"[\w./@:+ -]{1,220}", re.ASCII)


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def identifier(value):
    check(isinstance(value, str) and ID.fullmatch(value) and value == value.strip()
          and ".." not in value and "fable-zone" not in value.lower(), "Invalid record ID")
    return value


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def vector(v):
    check(isinstance(v, list) and len(v) == 3 and all(number(n) for n in v),
          "Three finite coordinates required")


def number(n):
    return type(n) in (float, int) and -1000000 <= n <= 1000000


def setup(state):
    check(isinstance(state, dict) and set(state) == {"eye", "at", "fov", "lights", "grid", "exposure",
          "azimuth", "elevation", "strength"}, "Invalid camera or lighting settings")
    vector(state["eye"])
    vector(state["at"])
    check(math.dist(state["eye"], state["at"]) > 0, "Camera is on its target")
    for key, lo, hi in [("fov", 8, 90), ("exposure", .1, 4), ("azimuth", -180, 180),
                         ("elevation", 0, 90), ("strength", 0, 5)]:
        check(number(state[key]) and lo <= state[key] <= hi, "Invalid " + key)
    check(type(state["grid"]) is bool and isinstance(state["lights"], dict) and
          set(state["lights"]) == {"key", "fill", "edge", "sky"} and
          all(type(v) is bool for v in state["lights"].values()), "Invalid light switches")


def manifest(data):
    check(isinstance(data, dict) and set(data) == {"format", "scene", "subject", "stage", "title",
          "note", "reference", "cutout", "models", "views", "version", "parent"},
          "Incomplete review manifest")
    check(data["format"] == 1 and data["stage"] in ("cutouts", "refine", "layout"),
          "Unknown stage or format")
    for key in ("scene", "subject"):
        identifier(data[key])
    for key in ("reference", "cutout", "parent"):
        if data[key] is not None:
            identifier(data[key])
    for key, length in [("title", 180), ("note", 2000), ("version", 120)]:
        check(isinstance(data[key], str) and len(data[key]) <= length, "Invalid " + key)
    check(data["title"].strip() and data["version"].strip(), "Name and version required")
    models = data["models"]
    check(isinstance(models, dict) and set(models) in ({"after"}, {"before", "after"}),
          "Provide a current model")
    for info in models.values():
        check(isinstance(info, dict) and set(info) == {"name", "min", "max"} and
              isinstance(info["name"], str) and 0 < len(info["name"]) <= 160, "Invalid model label")
        vector(info["min"])
        vector(info["max"])
        check(all(a <= b for a,b in zip(info["min"],info["max"])) and
              info["min"] != info["max"], "Invalid model bounds")
    check(isinstance(data["views"], dict) and set(data["views"]) == set(MODES),
          "Missing review angle")
    for state in data["views"].values():
        setup(state)


def glb(raw):
    check(len(raw) >= 24, "Missing GLB data")
    magic, version, length, size, kind = struct.unpack_from("<4sIII4s", raw)
    check(magic == b"glTF" and version == 2 and length == len(raw) and kind == b"JSON"
          and 0 < size <= min(length-20, 16 * 1024**2), "Expected a GLB 2.0 file")
    header = json.loads(raw[20:20+size])
    check(isinstance(header, dict) and header.get("meshes"), "GLB has no meshes")
    for key in ("images", "buffers"):
        for item in header.get(key, []):
            check(isinstance(item, dict) and "uri" not in item, "Embed all textures and buffers in the GLB")


def png(raw):
    from PIL import Image

    with Image.open(io.BytesIO(raw), formats=["PNG"]) as image:
        check(image.size == SIZE, "Use the 1920 by 1080 review camera")
        image.verify()


def read(path):
    check(Path(path).stat().st_size <= MAX_PACKET, "Capture exceeds the upload limit")
    try:
        with zipfile.ZipFile(path) as bundle:
            entries = bundle.infolist()
            check(1 < len(entries) <= 9 and sum(f.file_size for f in entries) <= MAX_PACKET and
                  all(f.compress_type == zipfile.ZIP_STORED for f in entries), "Invalid capture size")
            check(bundle.getinfo("record.json").file_size <= 16384, "Manifest is too large")
            data = json.loads(bundle.read("record.json"))
            manifest(data)
            names = [side + ".glb" for side in data["models"]]
            names += [side + "-" + view + ".png" for view in MODES for side in data["models"]]
            check(sorted(bundle.namelist()) == sorted(names + ["record.json"]), "Unexpected capture file")
            files = {}
            for name in names:
                blob = bundle.read(name)
                (glb if name.endswith(".glb") else png)(blob)
                files[name] = blob
            return data, files
    except (zipfile.BadZipFile, KeyError, OSError, TypeError, UnicodeError, json.JSONDecodeError,
            RuntimeError, RecursionError) as exc:
        raise ValueError("Unreadable object review packet") from exc
