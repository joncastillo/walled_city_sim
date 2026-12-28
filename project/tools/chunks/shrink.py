"""Shrinks the pictures of a light copy. Called by light.mjs: shrink.py FROM TO, with {name: largest side} as input.

Prints the average colour of each picture, in linear light. A side of 0 asks for the average only.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

source, target = map(Path, sys.argv[1:3])


def linear(value):
    value /= 255
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def shrink(job):
    name, side = job
    with Image.open(source / name) as picture:
        picture = picture.convert('RGBA')
    if side:
        small = picture.copy()
        small.thumbnail((side, side), Image.LANCZOS)
        if small.getextrema()[3][0] == 255:
            small = small.convert('RGB')
        small.save((target / name).with_suffix('.webp'), quality=82)
    return name, [round(linear(v), 4) for v in picture.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))]


# Pillow lets go of Python's lock while it works, so threads do share the load.
with ThreadPoolExecutor(6) as pool:
    print(json.dumps(dict(pool.map(shrink, json.load(sys.stdin).items()))))
