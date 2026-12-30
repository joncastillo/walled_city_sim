"""Exercise the real contributor loop with local files, a fake clock and no paid calls."""
import io
import json
import shutil
import sys
import tempfile
import unittest
import uuid
from contextlib import redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'public'))
import contribute as helper


class DraftQueueTests(unittest.TestCase):
    def setUp(self):
        location = tempfile.TemporaryDirectory()
        self.addCleanup(location.cleanup)
        home = Path(location.name)
        self.account = {'name': 'reviewer', 'token': 'a-private-key'}
        self.args = SimpleNamespace(command='start', yes=True, task='', model='', minutes=10)
        self.wallet = {'weekly_cap': 10000, 'used_this_week': 0}
        self.questions = {}
        self.answers = []
        self.paused = False
        self.failed_post = False
        self.revision = 'a' * 40
        self.claims = 0
        self.submitted = {}
        self.runs = []
        overrides = patch.multiple(
            helper, HOME=home, SLOT=0, COPY=home / 'files', KEPT=home / 'originals', OUTBOX=home / 'outbox',
            ME={}, SAID='', TURN=0, TRUST={}, IN_HAND={'task': ''},
            agent=self.agent, hardware=dict, call=self.request, tell=lambda *args: None, download=self.download,
            limited=lambda *args: (None, None), quietly=lambda *args, **kwargs: {'held': True},
            ticking=lambda *_: lambda: None,
        )
        overrides.start()
        self.addCleanup(overrides.stop)
        helper.GIVEN_UP.clear()
        helper.STOPPED.clear()

    def request(self, method, path, token, body=None, files=None, **kwargs):
        self.assertEqual(token, self.account['token'])
        if path == 'me':
            return 200, self.wallet
        if path == 'claim':
            self.assertTrue(body['review_queue'])
            self.claims += 1
            return 200, {'id': str(uuid.uuid4()), 'title': 'Bell %s' % self.claims, 'brief': 'Build a bell',
                         'kind': 'rendering', 'needs': 'any', 'interactive': True, 'review_queue': True}
        if path == 'question':
            self.assertEqual(body['queued'], '1')
            self.assertEqual(files['preview'][1], b'\xff\xd8draft')
            self.assertEqual(json.loads(body['options']), ['shape', 'tone', 'size'])
            self.assertNotIn('option 1', body['draft'])
            task = body['task']
            if task not in self.questions:
                row = dict(id=str(uuid.uuid4()), task=task, expires='2026-12-31T03:00:00Z', accuracy=None, correction=None)
                self.questions[task] = row
                self.answers.append(row)
            if self.failed_post:
                self.failed_post = False
                raise helper.Trouble('connection interrupted after the server accepted the draft')
            return 201, dict(id=self.questions[task]['id'], until='2026-12-31T03:00:00Z')
        if path == 'question/reviews':
            return 200, dict(reviews=list(self.questions.values()), paused=self.paused)
        if path == 'question/resume':
            row = next(row for row in self.questions.values() if row['id'] == body['id'])
            self.assertTrue(row.get('timed_out'))
            row['accuracy'] = 'Automatic continuation'
            return 200, row
        if path == 'submit':
            task = body['task']
            self.assertNotIn(task, self.submitted)
            self.submitted[task] = (body, files)
            del self.questions[task]
            return 201, {}
        self.fail(path)

    def agent(self, name, path, prompt, model, minutes, dollars):
        self.runs.append(prompt)
        render = helper.COPY / '.local' / 'contribution-result.jpg'
        model_file = helper.COPY / 'model.txt'
        if 'private review' in prompt:
            self.assertIn('Bell 3', model_file.read_text())
            self.assertIn('Fix clapper', prompt)
            self.assertIn('Requested change: shape', prompt)
            model_file.write_text('Revised Bell 3\n')
            render.write_bytes(b'\xff\xd8revised')
            return True, 'Corrected.', 'sonnet', 25, .05
        model_file.write_text('Bell %s\n' % self.claims)
        render.write_bytes(b'\xff\xd8draft')
        return True, 'Initial build.\noption 1: shape\noption 2: tone\noption 3: size', 'sonnet', 100, .1

    def download(self):
        helper.KEPT.mkdir(exist_ok=True)
        (helper.KEPT / '.listing.json').write_text('{"model.txt":"original"}')
        (helper.KEPT / 'model.txt').write_text(self.revision[:4] + '\n')
        shutil.copytree(helper.KEPT, helper.COPY, ignore=shutil.ignore_patterns('.listing.json'))
        (helper.COPY / '.local').mkdir()
        return self.revision

    def step(self):
        with redirect_stdout(io.StringIO()):
            return helper.one(self.args, self.account, {'claude': 'local'}, {})

    def test_ten_drafts_survive_between_runs_and_keep_their_own_base_patch_and_preview(self):
        for number in range(10):
            if number == 5:
                self.revision = 'b' * 40
            self.assertEqual(self.step(), 'queued')
        self.assertEqual(self.step(), 'review')
        self.assertEqual(len(self.runs), 10)
        self.assertEqual(self.claims, 10)
        root = helper.review_root(self.account)
        self.assertEqual(len(list(root.glob('base-*'))), 2)
        for file in root.glob('*/pending.json'):
            self.assertNotIn(self.account['token'], file.read_text())
        self.assertEqual(len(list(root.glob('*/pending.json'))), 10)
        self.answers[2].update(accuracy='Needs a correction\nFix clapper')
        self.assertEqual(self.step(), 'review')
        self.answers[7].update(accuracy='Looks accurate')
        self.paused = True
        self.assertEqual(self.step(), 'review')
        self.paused = False
        self.assertEqual(self.step(), 'done')
        job, files = self.submitted[self.answers[7]['task']]
        self.assertIn(b'-bbbb\n+Bell 8', files['patch'][1].replace(b'\r\n', b'\n'))
        self.assertEqual(files['image'][1], b'\xff\xd8draft')
        self.assertEqual(job['tokens'], 100)
        self.assertEqual(len(self.runs), 10)
        self.answers[2].update(correction='shape')
        self.assertEqual(self.step(), 'done')
        job, files = self.submitted[self.answers[2]['task']]
        self.assertEqual(job['tokens'], 125)
        self.assertIn(b'-aaaa\n+Revised Bell 3', files['patch'][1].replace(b'\r\n', b'\n'))
        self.assertEqual(files['image'][1], b'\xff\xd8revised')
        self.assertEqual(len(self.runs), 11)
        self.assertEqual(self.step(), 'queued')
        self.assertEqual(self.claims, 11)

    def test_draft_cost_reserves_the_budget_and_a_late_approval_can_still_ship(self):
        self.wallet['weekly_cap'] = 100
        self.assertEqual(self.step(), 'queued')
        self.assertEqual(self.step(), 'review')
        self.assertEqual(self.claims, 1)
        self.answers[0].update(accuracy='Looks accurate')
        self.assertEqual(self.step(), 'done')
        self.assertEqual(len(self.runs), 1)
        self.assertEqual(list(helper.review_root(self.account).iterdir()), [])

    def test_failed_upload_retries_without_running_another_agent_or_duplicating_a_question(self):
        self.failed_post = True
        with self.assertRaises(helper.Trouble):
            self.step()
        self.wallet['weekly_usd'] = .1
        self.assertEqual(self.step(), 'review')
        self.assertEqual(len(self.answers), 1)
        self.assertEqual(len(self.runs), 1)
        self.assertEqual(self.claims, 1)

    def test_timeout_submits_saved_draft_without_another_agent_call(self):
        self.assertEqual(self.step(), 'queued')
        self.answers[0]['timed_out'] = True
        self.assertEqual(self.step(), 'done')
        self.assertEqual(len(self.runs), 1)
        self.assertIn(self.answers[0]['task'], self.submitted)

    def test_do_not_submit_or_reuse_a_cancelled_review(self):
        self.assertEqual(self.step(), 'queued')
        folder = helper.review_dir(self.account, self.answers[0]['task'])
        self.questions.clear()
        self.assertEqual(self.step(), 'queued')
        self.assertFalse(folder.exists())
        self.assertFalse(self.submitted)
        self.assertEqual(self.claims, 2)


if __name__ == '__main__':
    unittest.main()
