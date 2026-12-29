"""Routing tests with synthetic records. Never read or change a live queue."""
import unittest
import refine_queue


def record(model, group):
    return dict(model=model, state='open', group=group, title='Pipe',
                tries=[dict(own=40, checked=None, weakest='seam', changed='size')])


class RefinementTest(unittest.TestCase):
    def test_only_the_three_reserved_places_name_a_model(self):
        records = {'lane-pipe': record('sonnet', 1), 'b1-pipe': record('sonnet', 1),
                   'wing-pipe': record('astra', 2), 'zone-pipe': record('fable', 3),
                   'other': dict(record('sonnet', 4), via='service')}
        batches = {row['model']: row for row in refine_queue.batches(records, set())}
        self.assertEqual({k: b['keys'] for k, b in batches.items()},
                         dict(any=['lane-pipe'], sonnet=['b1-pipe'], astra=['wing-pipe'], fable=['zone-pipe']))
        self.assertIn('Any helper', batches['any']['lines'][0])
        self.assertNotIn('Sonnet only', batches['any']['lines'][0])
        self.assertIn('work only in world/kowloon/buildings/kwong-wing', batches['astra']['lines'][0])
        self.assertIn('Claude Sonnet only', batches['sonnet']['lines'][0])
        self.assertIn('Claude Fable only', batches['fable']['lines'][0])
        self.assertEqual(sorted(b['model'] for b in refine_queue.batches(records, {'b1-pipe'})), ['astra', 'fable'])

    def test_only_consecutive_valid_checks_finish_an_object(self):
        from unittest.mock import patch
        with patch.object(refine_queue, 'TRIES_WITHOUT_GAIN', 10):
            item = {'tries': [{'checked': n} for n in [None] * 12 + [0, 0, 88] + [87] * 9]}
            refine_queue.judge(item)
            self.assertEqual(item['state'], 'open')
            item['tries'].append({'checked': 88})
            refine_queue.judge(item)
            self.assertEqual((item['state'], item['best']), ('done', 88))
