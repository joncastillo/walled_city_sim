"""Verify the shipped phone variants against their source meshes."""
import unittest
from texture_tiers import Image, BytesIO, root, cache, generate, json, struct


def unpack(path):
    raw = path.read_bytes()
    length = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+length])
    payload = memoryview(raw)[28+length:]
    images = {image['bufferView'] for image in doc['images']}
    sizes, parts = [], []
    for i, view in enumerate(doc['bufferViews']):
        start = view.get('byteOffset', 0)
        data = payload[start:start+view['byteLength']]
        if i in images:
            with Image.open(BytesIO(data)) as image:
                sizes.append(image.size)
        else:
            parts.append(data)
    return parts, sizes


class PhoneModels(unittest.TestCase):
    def test_low(self):
        files = generate()
        sources = [*root.glob('world/kowloon/studies/shops/noodle2*/*.glb'),
                   *root.glob('world/kowloon/shops/shared/original/*.glb'),
                   *root.glob('components/retail/*/*.glb')]
        for path in sources:
            if path.stem.endswith(('-phone', '-mid')):
                continue  # Prebuilt variants are not sources for the generator.
            with self.subTest(path.name):
                original, full = unpack(path)
                variant = files[path.name].get('low')
                mobile, low = unpack(cache / variant if variant else path)
                self.assertEqual(original, mobile)
                self.assertEqual(len(full), len(low))
                self.assertLessEqual(max(max(size) for size in low), 512)


if __name__ == '__main__':
    unittest.main()
