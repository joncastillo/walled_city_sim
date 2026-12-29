import unittest
from unittest.mock import call, patch

import push_loop


class MergeRetryTest(unittest.TestCase):
    def test_rechecks_same_approved_batch_without_another_request(self):
        with patch.object(push_loop, 'say') as log, patch.object(
            push_loop, 'check_and_push', side_effect=[push_loop.MAIN_ADVANCED, None]
        ) as work:
            push_loop.round_(reviewed=True, retry_limit=8)
        self.assertEqual(work.call_args_list, [call(False, True, 8), call(False, True, 8)])
        self.assertEqual(log.call_args.args[0], 'retrying main:')

    def test_retries_are_bounded(self):
        with patch.object(push_loop, 'say') as log, patch.object(
            push_loop, 'check_and_push', return_value=push_loop.MAIN_ADVANCED
        ) as work:
            push_loop.round_(reviewed=True)
        self.assertEqual(work.call_count, push_loop.MAX_MAIN_RETRIES + 1)
        self.assertIn('Accepted patches are still staged', log.call_args.args[0])

    def test_regular_validation_failures_do_not_retry(self):
        with patch.object(push_loop, 'say') as log, patch.object(push_loop, 'check_and_push') as work:
            work.return_value = None
            push_loop.round_()
        work.assert_called_once_with(False, False, None)
        log.assert_not_called()


if __name__ == '__main__':
    unittest.main()
