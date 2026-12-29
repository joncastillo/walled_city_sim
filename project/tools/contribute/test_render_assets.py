"""Render dependencies are opt-in, pinned to a task and excluded from its patch."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'public'))
import contribute
import render_assets as art


def blob(data):
    return hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest()


class RenderAssets(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.home = Path(folder.name).resolve()
        self.copy = self.home / 'files'
        self.contents = {'script.ts': b'input', 'art/a.glb': b'\0abc', 'art/b.jpg': b'\0other'}
        self.commit = '1' * 40
        for change in (patch.multiple(contribute, HOME=self.home, COPY=self.copy, KEPT=self.home / 'files-as-sent',
                                      REPO='https://github.com/example/project.git', fetch=self.download),
                       patch.object(art, 'ROOT', self.copy), patch.object(art, 'read_url', self.download)):
            change.start()
            self.addCleanup(change.stop)

    def download(self, url, *args):
        if '/info/refs?' in url:
            return (self.commit + ' refs/heads/main\n').encode()
        if '/git/trees/' in url:
            return json.dumps({'tree': [{'path': name, 'sha': blob(data), 'type': 'blob', 'mode': '100644'}
                                        for name, data in self.contents.items()]}).encode()
        return self.contents[url.split(self.commit + '/')[1]]

    def test_pinned_assets_and_cache_never_enter_patch(self):
        self.assertEqual(contribute.download(), self.commit)
        self.assertFalse((self.copy / 'art').exists())
        (self.home / 'listing.json').write_text('{}')
        files, get, cache = art.source()
        names = art.requested(['art/a.glb'], False, [], files)
        art.restore(names, files, get, cache)
        self.assertFalse((self.copy / 'art/b.jpg').exists())
        self.assertEqual(contribute.compare(), b'')
        path = self.copy / names[0]
        self.assertEqual(path.read_bytes(), self.contents[names[0]])
        path.unlink()
        art.restore(names, files, lambda _: self.fail('Expected a cache hit'), cache)
        path.write_bytes(b'edited')
        with self.assertRaisesRegex(ValueError, 'local edit'):
            art.restore(names, files, get, cache)
        self.assertEqual(path.read_bytes(), b'edited')

    def test_old_download_uses_its_original_revision_only(self):
        contribute.download()
        (self.copy / '.local/contribution-source.json').unlink()
        listing = self.home / 'listing.json'
        data = json.loads(listing.read_text())
        del data['art']
        listing.write_text(json.dumps(data))
        files, get, cache = art.source()
        art.restore(['art/b.jpg'], files, get, cache)
        self.assertEqual(contribute.compare(), b'')
        (self.home / 'files-as-sent/.listing.json').write_text('{}')
        with self.assertRaisesRegex(ValueError, 'matching source'):
            art.source()

    def test_rejects_corrupt_files_and_invalid_requests(self):
        contribute.download()
        files, _, cache = art.source()
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            art.restore(['art/a.glb'], files, lambda _: b'bad', cache)
        self.assertFalse((self.copy / 'art/a.glb').exists())
        for path in ('../a.glb', '/a.glb', 'a.glb', 'script.ts', 'folder/fable-zone/a.glb'):
            with self.assertRaisesRegex(ValueError, 'Not a tracked'):
                art.requested([path], False, [], files)

    def test_cast_includes_required_loads_and_only_requested_portraits(self):
        paths = ['people/' + name + '.glb' for name in ('people', 'mum', 'clinic', 'crowd')]
        paths += ['worker/customer-head.glb', 'faces/face-mei.bin', 'faces/face-mei.webp', 'faces/shade-mei.bin',
                  'faces/face-tester.bin', 'faces/face-tester.webp', 'faces/face-tester-n.webp', 'faces/face-extra.bin']
        files = {art.PEOPLE + path: blob(b'model') for path in paths}
        self.assertEqual(art.requested([], False, ['tester'], files), sorted(list(files)[:-1]))
        self.assertFalse(any('tester' in name for name in art.requested([], True, [], files)))


if __name__ == '__main__':
    unittest.main()
