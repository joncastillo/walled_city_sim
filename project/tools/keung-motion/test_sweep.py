"""The standalone sweep and queue use the same unrounded, lower-is-better scores."""
import unittest

import sweep


class SweepTests(unittest.TestCase):
    def run_scores(self, scores, tries=3):
        kept = []

        def attempt(i):
            return dict(total=scores[i], index=i), 'take-%d' % i

        result = sweep.refine(tries, attempt, lambda row, clip: kept.append(clip))
        return kept, result

    def test_no_pass_mark_and_ties_do_not_displace_the_first_best(self):
        kept, result = self.run_scores([0, 0, 1, 0, 2])
        self.assertEqual(kept, ['take-0'])
        self.assertEqual(result['trials'], 4)
        self.assertEqual(result['without_gain'], 3)

    def test_even_a_small_gain_restarts_the_streak(self):
        kept, result = self.run_scores([10, 12, 10, 9.99999, 20, 21, 2, 3, 4, 5])
        self.assertEqual(kept, ['take-0', 'take-3', 'take-6'])
        self.assertEqual(result['top'][0]['index'], 6)
        self.assertEqual(result['base']['index'], 0)
        self.assertEqual(result['trials'], 10)

    def test_uses_the_selected_streak_and_no_trial_ceiling(self):
        kept, result = self.run_scores([*range(1501, 0, -1), *([2] * 10)], 10)
        self.assertEqual(len(kept), 1501)
        self.assertEqual(result['trials'], 1511)
        self.assertEqual(len(result['top']), 10)

    def test_invalid_scores_and_streaks_are_not_finished_takes(self):
        for invalid in [float('nan'), float('inf')]:
            with self.assertRaises(ValueError):
                self.run_scores([1, invalid, 1, 1])
        for tries in (0, 2, 11):
            with self.assertRaises(ValueError):
                self.run_scores([], tries)

    def test_resuming_a_numbered_attempt_preserves_its_route_and_pose(self):
        route = dict(keys=[dict(at=[1, 2, 3], body=dict(head=.2), seconds=1)])
        self.assertEqual(sweep.candidate(route, 'walk', 0), route)
        trial = sweep.candidate(route, 'walk', 7)
        self.assertEqual(trial, sweep.candidate(route, 'walk', 7))
        self.assertNotEqual(trial, sweep.candidate(route, 'walk', 8))
        self.assertEqual(trial['keys'][0]['body']['head'], .2)
        self.assertEqual(trial['keys'][-1]['at'], route['keys'][-1]['at'])
        self.assertEqual(route['keys'][0]['body'], dict(head=.2))


if __name__ == '__main__':
    unittest.main()
