"""Run with python tools/textures/test_judge.py."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image

import judge
from review import painting_sources, prepare, rubric


class PaintingCheck(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.image = Image.new('RGB', (32, 32), 'red')
        self.seeds = []

    def render(self, folder, seed):
        self.seeds.append(seed)
        path = folder / 'colour.webp'
        self.image.save(path)
        return path

    def verdict(self, score):
        return {key: dict(score=score if key == 'lighting' else 5,
                          evidence='Even light across the whole image')
                for key in [*judge.RULES['surface'], 'lighting']}

    def generate(self, *answers):
        with patch.object(judge, 'vision', side_effect=answers) as model:
            path = judge.screen('surface', self.image, 'brick', 12, self.render, folder=self.root)
            self.assertEqual(len(model.call_args.args[1]), 3)
            return path

    def test_retry_and_bind_to_review(self):
        path = self.generate(self.verdict(3), self.verdict(4))
        self.assertEqual(self.seeds, [12, 13])
        self.assertIn(path.with_name('judge.json').resolve(), painting_sources([path], 'objects'))
        with self.assertRaises(SystemExit):
            painting_sources([self.root / 'attempt-1/colour.webp'], 'objects')
        path.write_bytes(b'changed')
        with self.assertRaises(SystemExit):
            painting_sources([path], 'objects')

    def test_blind_packet_keeps_scores_private(self):
        path = self.generate(self.verdict(4))
        views, _, _ = rubric('objects')
        for index, side in enumerate(['before', 'candidate']):
            folder = self.root / side
            folder.mkdir()
            for number, view in enumerate(views):
                Image.new('RGB', (32, 32), (index, number, 0)).save(folder / (view + '.png'))
        for name, colour in [('target', 'blue'), ('reference', 'green')]:
            Image.new('RGB', (32, 32), colour).save(self.root / (name + '.png'))
        prepare(self.root, 'objects', 'painter', [path])
        inputs = json.loads((self.root / 'key.json').read_text())['inputs']
        self.assertIn(str(path.with_name('judge.json').resolve()), inputs)
        self.assertFalse((self.root / 'blind/judge.json').exists())

    def test_retry_limit(self):
        with self.assertRaises(SystemExit):
            self.generate(*[self.verdict(2)] * 3)
        self.assertEqual(self.seeds, [12, 13, 14])

    def test_unrated(self):
        for answer in [OSError('offline'), {}, self.verdict(True), self.verdict(6)]:
            self.root = self.root / 'run'
            with self.assertRaises(SystemExit):
                self.generate(answer)
            report = json.loads((self.root / 'attempt-1/judge.json').read_text())
            self.assertEqual(report['status'], 'unrated')
            self.assertFalse((self.root / 'attempt-2').exists())


if __name__ == '__main__':
    unittest.main()
