"""Write people-phone.glb, the same people with small pictures. Phones stop a page that uses too much texture memory.
Run after people.py --phone: python components/characters/people/phone.py"""
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image

here = Path(__file__).parent
if len(sys.argv) > 1:
    raise SystemExit('Only run phone.py on the simplified base cast. Vite handles Mum and crowd tiers.')
name = 'people-phone'
data = (here / (name + '.glb')).read_bytes()
size = struct.unpack('<I', data[12:16])[0]
book = json.loads(data[20:20 + size])
body = data[28 + size:]
images = {image['bufferView']: image for image in book['images']}
packed = bytearray()
for number, view in enumerate(book['bufferViews']):
    start = view.get('byteOffset', 0)
    piece = body[start:start + view['byteLength']]
    if number in images:
        picture, out = Image.open(io.BytesIO(piece)), io.BytesIO()
        limit = 1024 if images[number].get('name', '').endswith('head') else 512
        picture.thumbnail((limit, limit), Image.Resampling.LANCZOS)
        kind = images[number]['mimeType'].split('/')[1]
        picture.save(out, kind, quality=86)
        piece = out.getvalue()
    packed += b'\0' * (-len(packed) % 4)
    view.update(byteOffset=len(packed), byteLength=len(piece))
    packed += piece
packed += b'\0' * (-len(packed) % 4)
book['buffers'][0]['byteLength'] = len(packed)
text = json.dumps(book, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
(here / (name + '.glb')).write_bytes(
    struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(packed)) + struct.pack('<I4s', len(text), b'JSON') + text
    + struct.pack('<I4s', len(packed), b'BIN\0') + packed)
