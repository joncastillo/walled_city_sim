"""Contact and cue tests on short synthetic takes, without an ONNX model."""

import unittest

import numpy as np

from footwork import body, fit, guides


class FittingTest(unittest.TestCase):
    def setUp(self):
        self.clip = np.zeros((91, 23))
        self.clip[:, 2] = np.pi
        self.clip[:, 1] = np.linspace(0, 1.8, len(self.clip))
        self.walk = {
            'from': [0, 0, 0],
            'keys': [
                {'at': [0.15, 1.0, 0.1], 'seconds': 1.6},
                {'at': [0, 1.8, 0], 'seconds': 1.35, 'body': {'head': -0.19}},
            ],
        }

    def test_fixed_cue_cannot_override_the_chair_or_hands(self):
        # The original moves almost two metres. Only the torso and head may pass.
        pose = {
            'from': [0, 0, 0],
            'body': {'head': 0.11},
            'keys': [
                {'at': [0, 0, 0], 'seconds': 0.93, 'body': {'lean': 0.09, 'turn': 0.31}},
                {'at': [0, 0, 0], 'seconds': 1.28, 'body': {'head': 0.11}},
            ],
        }
        guide = fit(pose, self.clip, 'operating-patient')
        self.assertNotIn('walk', guide)
        marks = np.array(guide['upper'])[guide['marks']]
        np.testing.assert_allclose(marks, [body(key) for key in [pose, *pose['keys']]], atol=0.00001)
        self.assertEqual(guide['upper'][0], guide['upper'][-1])

    def test_shorter_stride_and_synchronised_arrival(self):
        names = ['street-front-b5-continue', 'street-front-b6-continue']
        cues = [dict(actor=n.rsplit('-', 1)[0], name=n, action='continue', space='strip') for n in names]
        fitted = guides(dict.fromkeys(names, self.walk), dict.fromkeys(names, self.clip), cues)
        child, adult = (np.array(fitted[name]['walk']) for name in names)
        self.assertEqual(len(child), len(adult))

        def steps(table):
            up = table[:, [11, 15]] > 0
            return np.sum(up[1:] & ~up[:-1])

        self.assertGreater(steps(child), steps(adult))
        for name in names:
            self.assertEqual(fitted[name]['check']['review'], [])
            t = np.array(fitted[name]['walk'])
            np.testing.assert_allclose(t[fitted[name]['marks'][1], :2], [0.15, 1])
            for col in (9, 13):
                down = t[:, col + 2] == 0
                change = np.diff(t[:, [col, col + 1, col + 3]], axis=0)
                self.assertLess(np.max(np.abs(change[down[1:] & down[:-1]])), 0.0001)

    def test_side_step_and_heading_wrap(self):
        spec = {'from': [0, 0, 3.07], 'keys': [{'at': [-0.42, 0, -3.05], 'seconds': 1.45}]}
        t = np.array(fit(spec, self.clip, 'keung')['walk'])
        self.assertLess(np.ptp(t[:, 2]), 0.3)
        self.assertGreater(np.min(np.linalg.norm(t[:, 9:11] - t[:, 13:15], axis=1)), 0.12)
        self.assertFalse(np.any((t[:, 11] > 0) & (t[:, 15] > 0)))

    def test_different_or_stale_cues_are_rejected(self):
        with self.assertRaisesRegex(ValueError, 'different batch'):
            guides({'one': self.walk}, {'one': self.clip}, [])
        with self.assertRaisesRegex(ValueError, 'fixed support'):
            guides({'a-b': self.walk}, {'a-b': self.clip}, [dict(name='a-b', actor='a', action='b', space='seat')])


if __name__ == '__main__':
    unittest.main()
