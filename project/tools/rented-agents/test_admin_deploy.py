"""Exercise the release checks without publishing a game."""
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from admin_builds import Builds, release_head, review_release, run_build


class Deploy(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.git('init', '-b', 'main')
        (self.root / '.gitignore').write_text('.local/\n')
        self.git('add', '.gitignore')
        self.git('commit', '-m', 'test')
        self.head = release_head(self.root)
        self.jobs = Builds(self.root)

    def git(self, *args):
        subprocess.run(['git', '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
                        '-c', 'commit.gpgsign=false', *args], cwd=self.root, check=True, capture_output=True)

    def test_deploy_is_separate_from_builds_and_requires_confirmed_head(self):
        with patch.object(self.jobs, '_start') as start:
            with self.assertRaises(ValueError):
                self.jobs.start('deploy')
            with self.assertRaises(ValueError):
                self.jobs.deploy(None, 'deploy')
            self.git('commit', '--allow-empty', '-m', 'changed')
            with self.assertRaises(ValueError):
                self.jobs.deploy(self.head, 'deploy')
            start.assert_not_called()

    def test_targets_are_explicit_and_separate(self):
        with patch.object(self.jobs, '_start') as start:
            for target in (None, [], 'browser', 'release:site'):
                with self.assertRaises(ValueError):
                    self.jobs.deploy(self.head, target)
            start.assert_not_called()
            for target in ('deploy-prepared', 'deploy', 'deploy-client', 'deploy-site'):
                with self.assertRaises(ValueError):
                    self.jobs.start(target)
                self.jobs.deploy(self.head, target)
                start.assert_called_with(target, self.head, mode='resume')

    def test_missing_build_stops_at_review_without_starting_a_rebuild(self):
        (self.root / 'project').mkdir()
        with patch('admin_builds.release_head', return_value=self.head), patch('admin_builds.subprocess.run') as check:
            check.return_value.returncode = 1
            check.return_value.stderr = 'Missing ready/high.json.'
            with self.assertRaisesRegex(ValueError, 'ready/high.json') as error:
                review_release(self.root, 'deploy-prepared')
            self.assertIn('Deploy requires a completed build', str(error.exception))
            self.assertIn('Browser game and scenery packs', str(error.exception))
            self.assertEqual(check.call_args.args[0], ['node', 'tools/prepared-build.mjs', self.head])
            check.return_value.returncode = 0
            self.assertEqual(review_release(self.root, 'deploy-prepared'), self.head)

    def test_requires_clean_main(self):
        self.git('switch', '-c', 'other')
        with self.assertRaisesRegex(ValueError, 'main worktree'):
            self.jobs.deploy(self.head, 'deploy')
        self.git('switch', 'main')
        (self.root / 'changes.txt').touch()
        with self.assertRaisesRegex(ValueError, 'changes.txt'):
            self.jobs.deploy(self.head, 'deploy')

    def test_build_mode_defaults_to_resume_and_accepts_only_known_modes(self):
        with patch('admin_builds.release_head', return_value=self.head), patch('admin_builds.subprocess.Popen') as run:
            with self.assertRaises(ValueError):
                self.jobs.start('browser-full', 'unknown')
            run.assert_not_called()
            run.return_value.poll.return_value = 0
            self.jobs.start('browser-full')
            self.assertEqual(run.call_args.kwargs['env']['KOWLOON_BUILD_MODE'], 'resume')
            self.jobs.deploy(self.head, 'deploy', 'clean')
            self.assertEqual(run.call_args.kwargs['env']['KOWLOON_BUILD_MODE'], 'clean')
            self.assertEqual(self.jobs.status()['mode'], 'clean')

    def test_release_blocks_other_jobs(self):
        with patch('admin_builds.release_head', return_value=self.head), patch('admin_builds.subprocess.Popen') as run:
            run.return_value.poll.return_value = None
            self.jobs.deploy(self.head, 'deploy')
            self.assertEqual(run.call_args.args[0][-2:], ['deploy', self.head])
            self.assertEqual(self.jobs.status()['state'], 'running')
            with self.assertRaisesRegex(ValueError, 'already running'):
                self.jobs.start('browser')
            with self.assertRaisesRegex(ValueError, 'already running'):
                self.jobs.deploy(self.head, 'deploy')
            run.return_value.poll.return_value = 1
            self.assertEqual(self.jobs.status()['state'], 'failed')

    def test_worker_checks_commit_and_release_marker(self):
        marker = self.root / 'project' / '.local' / 'last-release'
        marker.parent.mkdir(parents=True)
        marker.write_text('previous')
        with patch('admin_builds.release_head', return_value=self.head), patch('admin_builds.shutil.which', return_value='npm'), \
                patch('admin_builds.subprocess.run') as run:
            with self.assertRaisesRegex(ValueError, 'commit changed'):
                run_build(self.root, 'deploy', 'old')
            run.assert_not_called()
            run.return_value.returncode = 0
            with self.assertRaisesRegex(ValueError, 'did not record'):
                run_build(self.root, 'deploy', self.head)
            with self.assertRaisesRegex(ValueError, 'did not record'):
                run_build(self.root, 'deploy-client', self.head)
            self.assertEqual(run_build(self.root, 'deploy-site', self.head), 0)
            self.assertEqual(run.call_args.args[0], ['npm', 'run', 'release:site'])
            with self.assertRaisesRegex(ValueError, 'did not record'):
                run_build(self.root, 'deploy-prepared', self.head)
            marker.write_text(self.head)
            run.reset_mock()
            self.assertEqual(run_build(self.root, 'deploy-prepared', self.head), 0)
            self.assertEqual(run.call_count, 1)
            self.assertEqual(run.call_args.args[0], ['npm', 'run', 'release:prepared'])
            self.assertEqual(run_build(self.root, 'deploy-client', self.head), 0)
            self.assertEqual(run.call_args.args[0], ['npm', 'run', 'release:client'])
            self.assertEqual(run_build(self.root, 'deploy', self.head), 0)
            self.assertEqual(run.call_args.args[0], ['npm', 'run', 'release'])


if __name__ == '__main__':
    unittest.main()
