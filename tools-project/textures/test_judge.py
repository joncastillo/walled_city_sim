"""Run with python tools-project/textures/test_judge.py."""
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
        replies = iter(answers)

        def respond(dest):
            self.assertTrue((dest / 'repeat.png').exists())
            reply = json.loads((dest / 'request.json').read_text())['response']
            scores = next(replies)
            if isinstance(scores, Exception):
                raise scores
            reply.update(reviewer='codex', criteria=scores)
            return reply

        with patch.object(judge, 'wait_for_review', side_effect=respond):
            return judge.screen('surface', self.image, 'brick', 12, self.render, folder=self.root)

    def test_session_verdict(self):
        for reviewer in ('codex', 'claude-code', 'unknown'):
            self.root = self.root / reviewer
            def submit(seconds):
                dest = self.root / 'attempt-1'
                verdict = json.loads((dest / 'request.json').read_text())['response']
                verdict.update(reviewer=reviewer, criteria=self.verdict(5))
                (dest / 'verdict.json').write_text(json.dumps(verdict))

            with patch.object(judge.time, 'sleep', side_effect=submit):
                if reviewer == 'unknown':
                    with self.assertRaises(SystemExit):
                        judge.screen('surface', self.image, 'brick', 1, self.render, folder=self.root)
                else:
                    path = judge.screen('surface', self.image, 'brick', 1, self.render, folder=self.root)
                    self.assertEqual(json.loads(path.with_name('judge.json').read_text())['reviewer'], reviewer)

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
