"""Offline checks, without downloading a model or contacting a worker."""
import copy
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np

from audit import review
from checked import bake, pairs, sweep, verified
from collect import collect


class ResultTest(unittest.TestCase):
    def setUp(self):
        self.spec = {'from': [0, 0, 0], 'keys': [dict(at=[0, 0, 0], seconds=1)]}
        self.table = np.zeros((30, 23))
        self.table[:, [9, 13]] = [.11, -.11]
        score, parts = sweep.score(self.table)
        clip = dict(joints=np.zeros((30, 30, 3)).tolist(), quats=np.tile([0, 0, 0, 1], (30, 30, 1)).tolist())
        self.take = dict(name='head', index=0, total=score, parts=parts, spec=copy.deepcopy(self.spec), clip=clip)
        self.check = dict(name='head', source='b' * 64, total=score, table=self.table.tolist())

    def read(self):
        with patch.object(bake, 'bake', return_value=self.table.tolist()):
            return verified(self.spec, 'head', self.take, self.check)

    def test_paired_take(self):
        np.testing.assert_equal(self.read(), self.table)
        metrics = review(self.spec, self.read())
        self.assertEqual(metrics['use'], 'upper body')
        self.assertEqual(metrics['measurements']['slide'], 0)

    def test_waits_for_bake_then_recovers_both_once(self):
        jobs = [dict(name='head', motion='b' * 64, bake='a' * 64)]
        specs = {'head': self.spec}
        with tempfile.TemporaryDirectory() as folder, patch('collect.call') as api:
            api.side_effect = [SystemExit('404: No saved take'), self.check, self.take]
            path = Path(folder)
            self.assertEqual(collect(path, specs, jobs), 0)
            self.assertEqual(list(path.iterdir()), [])
            with patch.object(bake, 'bake', return_value=self.table.tolist()):
                for _ in range(2):
                    self.assertEqual(collect(path, specs, jobs), 1)
                self.assertIn('head', pairs(path, specs))
            self.assertEqual(api.call_count, 3)
            self.assertEqual(len(list(path.glob('*.json'))), 2)

    def test_different_source_is_never_downloaded(self):
        jobs = [dict(name='head', motion='c' * 64, bake='a' * 64)]
        with tempfile.TemporaryDirectory() as folder, patch('collect.call', return_value=self.check) as api:
            with self.assertRaisesRegex(ValueError, 'different source'):
                collect(Path(folder), {'head': self.spec}, jobs)
            api.assert_called_once()
            self.assertFalse(list(Path(folder).iterdir()))

    def test_altered_pose(self):
        self.take['spec']['keys'][0]['body'] = {'lean': .23}
        with self.assertRaisesRegex(ValueError, 'request'):
            self.read()

    def test_wrong_rotation(self):
        self.take['clip']['quats'][2][4] = [0] * 4
        with self.assertRaisesRegex(ValueError, 'rotation'):
            self.read()

    def test_different_bake(self):
        self.check['table'][1][3] += .01
        with self.assertRaisesRegex(ValueError, 'foot locks'):
            self.read()

    def test_wrong_score(self):
        self.take['total'] = self.check['total'] = 0
        with self.assertRaisesRegex(ValueError, 'score mismatch'):
            self.read()

    def test_no_paths_from_results(self):
        with tempfile.TemporaryDirectory() as folder:
            entry = Path(folder) / ('a' * 64 + '.json')
            entry.write_text(json.dumps(dict(self.check, source='../not-a-job')), encoding='utf8')
            with self.assertRaisesRegex(ValueError, 'invalid source'):
                pairs(folder, {'head': self.spec})

    def test_offline_restarts_with_no_model_or_network(self):
        from offline import finish
        specs = {'head': self.spec, 'nod': self.spec}
        take = dict(self.take, name='nod')
        with tempfile.TemporaryDirectory() as folder, patch.object(bake, 'bake', return_value=self.table.tolist()), \
                patch.object(sweep, 'evaluate', return_value=(take, take['clip'])) as evaluate:
            source, local = Path(folder) / 'downloads', Path(folder) / 'local'
            source.mkdir()
            (source / ('b' * 64 + '.json')).write_text(json.dumps(self.take), encoding='utf8')
            (source / ('a' * 64 + '.json')).write_text(json.dumps(self.check), encoding='utf8')
            report = finish(specs, local, source, lambda: (None, None))
            self.assertEqual(evaluate.call_count, 4)
            self.assertEqual(report['head']['source'], 'fleet')
            self.assertEqual(report['nod']['source'], 'pc')
            self.assertEqual(len(list(local.glob('*.json'))), 2)
            self.assertEqual(finish(specs, local, source, lambda: self.fail('opened model')), report)
            self.assertEqual(evaluate.call_count, 4)
            with self.assertRaisesRegex(ValueError, 'separate'):
                finish(specs, source, source, lambda: self.fail('opened model'))

    def test_keeps_length_and_contact_separate(self):
        spec = {'from': [0, 0, 0], 'keys': [{'at': [0, 1, 0]}]}
        self.table[:, 1] = np.linspace(0, 1, len(self.table))
        self.table[:, 10] = self.table[:, 1]
        self.table[5, [11, 15]] = .02
        metrics = review(spec, self.table)
        self.assertEqual(metrics['use'], 'route')
        self.assertAlmostEqual(metrics['measurements']['metres'], 1)
        for key in ('reach', 'slide', 'airborne'):
            self.assertIn(key, metrics['review'])


if __name__ == '__main__':
    unittest.main()
