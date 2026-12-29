import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import call, patch

import push_loop
from merge_status import failure_line, progress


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

    def test_main_advance_skips_the_bake_after_seams(self):
        staged = [(1, ''), (1, ''), (0, 'abc'), (0, ''), (0, ''), (0, '')]
        with patch.object(push_loop, 'prepare', return_value=True), patch.object(
            push_loop, 'main_is_current', side_effect=[True, False]
        ) as current, patch.object(push_loop, 'say'), patch.object(push_loop, 'run', side_effect=staged) as commands:
            result = push_loop.check_and_push(reviewed=True)
        self.assertIs(result, push_loop.MAIN_ADVANCED)
        self.assertEqual(current.call_args_list, [call('abc'), call('abc')])
        self.assertIn(call('npm run -s check:seams'), commands.call_args_list)
        self.assertNotIn(call('npm run -s build'), commands.call_args_list)

    def test_regular_validation_failures_do_not_retry(self):
        with patch.object(push_loop, 'say') as log, patch.object(push_loop, 'check_and_push') as work:
            work.return_value = None
            push_loop.round_()
        work.assert_called_once_with(False, False, None)
        log.assert_not_called()


class MergeRecoveryTest(unittest.TestCase):
    timeout = ("    throw Error('ERROR: the game did not start: ' + problem.message)\n"
               "Error: ERROR: the game did not start: page.waitForSelector: Timeout 360000ms exceeded.\n")

    def test_startup_timeout_shows_recovery_even_with_old_source_line(self):
        status = progress('14:56:46 NOT PUSHED, seams fails: ERROR: the game did not start:', [],
                          False, True, '', self.timeout)
        self.assertEqual(status['state'], 'failed')
        self.assertEqual(status['title'], 'The scene check ran out of startup time')
        self.assertIn('Retry checks', status['next'])
        self.assertTrue(status['details'])
        self.assertTrue(failure_line(self.timeout).startswith('Error: ERROR:'))

    def test_an_idle_worker_after_a_failure_is_not_shown_as_ready(self):
        status = progress('14:56:46 NOT PUSHED, build fails: Type checking failed', [],
                          False, True, '', 'Error: Build failed')
        self.assertEqual(status['state'], 'failed')
        self.assertIn('fix', status['next'])

    def test_history_only_does_not_prevent_approved_patch_application(self):
        diff = ['git', 'diff', '--quiet', 'origin/main', 'HEAD']
        with patch.object(push_loop, 'prepare', return_value=True), patch.object(push_loop, 'say'), patch.object(
            push_loop, 'run', side_effect=[(0, ''), (0, 'No patch applied'), (0, '')]
        ) as commands:
            push_loop.check_and_push(reviewed=True)
        self.assertEqual(commands.call_args_list, [
            call(diff), call([push_loop.sys.executable, push_loop.PATCH_TOOL, '--bulk', '--all', '--reviewed']), call(diff),
        ])

    def test_reviewed_overlap_preserves_staged_patches(self):
        staged = [(1, ''), (1, ''), (0, 'abc'), (0, ''), (0, ''), (1, 'Error: Overlapping two faces')]
        with TemporaryDirectory() as folder, patch.object(push_loop, 'prepare', return_value=True), patch.object(
            push_loop, 'FAILED', Path(folder) / 'failure.txt'
        ), patch.object(push_loop, 'main_is_current', return_value=True), patch.object(
            push_loop, 'say'
        ), patch.object(push_loop, 'run', side_effect=staged) as commands:
            push_loop.check_and_push(reviewed=True)
            self.assertEqual(commands.call_count, len(staged))
            self.assertEqual(push_loop.FAILED.read_text(), 'Error: Overlapping two faces')


if __name__ == '__main__':
    unittest.main()
