"""Progress checks use local logs and never start a build or release."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from admin_builds import DEPLOYMENTS, RECIPES
from admin_progress import Progress


class ProgressTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.log = Path(folder.name) / 'test.log'
        self.log.touch()

    def observe(self, tracker, seconds, output='', code=None):
        with self.log.open('a') as stream:
            stream.write(output)
        with patch('admin_progress.time.time', return_value=seconds):
            return tracker.read(self.log, code)

    def test_plans_cover_menu(self):
        for _, scripts in RECIPES.values():
            self.assertTrue(Progress(scripts).steps)
        for _, script in DEPLOYMENTS.values():
            self.assertTrue(Progress([script]).steps)

    def test_resume_reports_reused_stages(self):
        job = Progress(['build', 'ready:all'], 0)
        p = self.observe(job, 15, 'Reused checkpoint: browser\nReused checkpoint: low\n'
                                  '> cd project && node tools/make-ready.mjs --tier=mid\n')
        self.assertEqual(p['steps'][p['index']], 'Mid scenery')
        self.assertCountEqual(p['reused'], ['Bake lighting', 'Build browser game', 'Phone scenery'])

    def test_prepared_plan_excludes_exports(self):
        job = Progress(['release:prepared'], 0)
        p = self.observe(job, 10, '[....] Step 1 of 5: npm --prefix .. run check:seams -- --reuse-passed (0m03s so far)\n')
        self.assertEqual(p['steps'], ['Check existing build', 'Validate world', 'Update daily tracker',
                                      'Prepare public board', 'Upload game', 'Verify live game'])
        self.assertEqual(p['index'], 1)

    def test_release_clock_and_room_count(self):
        job = Progress(['release'], 0)
        p = self.observe(job, 780, '[##..] Step 4 of 8: npm --prefix .. run build (12m00s so far)\n'
                                  '[3/8] world/example\n')
        self.assertEqual(p['steps'][p['index']], 'Bake lighting')
        self.assertEqual(p['stepPercent'], 25)
        self.assertEqual(p['stepElapsed'], 60)
        p = self.observe(job, 805, '> npm run check:modules && cd project && tsc && vite build\n')
        self.assertEqual(p['steps'][p['index']], 'Build browser game')
        self.assertEqual(p['detail'], '')
        p = self.observe(job, 910, '> npm run ready:all\n> cd project && node tools/make-ready.mjs --tier=mid\n')
        self.assertEqual(p['steps'][p['index']], 'Mid scenery')
        p = self.observe(job, 920, 'node tools/make-ready.mjs --tier=high\n')
        self.assertEqual(p['steps'][p['index']], 'Ultra scenery')

    def test_partial_line_and_failure_after_long_output(self):
        job = Progress(['build'], 0)
        self.assertEqual(self.observe(job, 5, '> npm run check:mod')['index'], 0)
        p = self.observe(job, 10, 'ules\n' + 'a' * 25000 + '\n')
        self.assertEqual(p['index'], 1)
        p = self.observe(job, 600)
        self.assertTrue(p['overdue'])
        self.assertLess(p['percent'], 100)
        self.assertGreater(p['remaining'], 0)
        failed = self.observe(job, 610, 'error', 1)
        self.assertIsNone(failed['remaining'])
        self.assertLess(failed['percent'], 100)
        self.assertEqual(failed, self.observe(job, 700, code=1))

    def test_dry_run_and_live_verification(self):
        dry = Progress(['release:client:check'], 0)
        p = self.observe(dry, 10, 'npx --offline wrangler deploy --dry-run\n')
        self.assertEqual(p['steps'][-1], 'Check game package')
        self.assertEqual(p['index'], len(p['steps']) - 1)
        live = Progress(['release:client'], 0)
        p = self.observe(live, 11, 'node tools/check-ready.mjs --match-dist=dist\n')
        self.assertEqual(p['steps'][p['index']], 'Verify live game')
        self.assertLess(p['percent'], 100)
        p = self.observe(live, 20, code=0)
        self.assertEqual(p['percent'], 100)
        self.assertIsNone(p['remaining'])

    def test_pack_timer_and_upload_counts(self):
        job = Progress(['release'], 0)
        p = self.observe(job, 1600, 'node tools/make-ready.mjs --tier=mid\n215 s: the street stands\n')
        self.assertEqual(p['stepElapsed'], 215)
        p = self.observe(job, 4300, 'npx --offline wrangler deploy --config wrangler.jsonc\n')
        p = self.observe(job, 4360, 'Uploaded 120 of 200 assets\n')
        self.assertEqual(p['stepPercent'], 60)
        self.assertEqual(p['detail'], 'Uploaded 120 of 200 assets')

    def test_combined_website_and_unreal(self):
        job = Progress(['release:site:check', 'build:windows'], 0)
        p = self.observe(job, 60, 'python tools/daily_board.py --release\n')
        self.assertEqual(p['steps'][p['index']], 'Update daily tracker')
        for platform in ('Win64', 'Linux'):
            p = self.observe(job, 90, f'Parsing command line: BuildCookRun -targetplatform={platform}\n')
            self.assertIn(platform[:3], p['steps'][p['index']])
