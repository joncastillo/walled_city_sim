"""Fleet cards, sign-in and registration without network access or live credentials."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

import manage


RENTAL = {'id': 68507273, 'geolocation': 'South Korea, KR', 'actual_status': 'running', 'ssh_host': 'test.invalid'}
NAME = '(vast-astra-kr) Elephangaroo'


class FleetTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(manage.fleet, lane_enabled=lambda: True))
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.names = root / 'names.json'
        self.ssh = Mock()
        self.enterContext(patch.dict(manage.fleet, NAMES=self.names, HELPERS=root / 'helpers.json',
                                     machines=lambda: [RENTAL], ssh=self.ssh, arm=Mock()))
        self.enterContext(patch.object(manage, 'LOG', root / 'log'))
        self.enterContext(patch.object(manage, 'api', return_value={}))
        self.enterContext(patch.object(manage, 'settings', return_value=dict(manage.DEFAULTS, model='astra')))
        self.nickname = manage.fleet['nickname']

    def test_same_name_on_another_controller_and_old_roster(self):
        self.names.write_text(json.dumps({'68507273:astra': 'Vast Korea (Astra)'}))
        self.assertEqual(self.nickname(RENTAL, 'Astra'), NAME)
        self.assertEqual(self.nickname(RENTAL, 'astra', roster={}), NAME)
        self.assertEqual(manage.fleet['known_names']()['68507273:astra'], NAME)
        self.assertEqual(self.nickname(RENTAL, 'sonnet'), NAME.replace('astra', 'sonnet'))
        self.assertEqual(self.nickname({'id': 68507273}, 'astra', roster={}), NAME.replace('-kr', '-xx'))

    def test_name_collision_on_this_pc(self):
        roster = {'123:astra': NAME}
        other = self.nickname(RENTAL, 'astra', roster=roster)
        self.assertNotEqual(NAME, other)
        self.assertEqual(other, self.nickname(RENTAL, 'astra', roster=roster))
        for mid in range(500):
            self.nickname(dict(RENTAL, id=mid + 1000), 'astra', roster=roster)
        self.assertEqual(len(set(roster.values())), 502)
        for name in roster.values():
            self.assertRegex(name, r'^\(vast-astra-kr\) [A-Z][a-z]+$')
            self.assertLessEqual(len(name), 48)

    def test_overview_reads_running_model_and_actual_idle_limit_without_writing(self):
        self.ssh.return_value = SimpleNamespace(stdout=b'ready=1\ncodex_ready=1\nidle_seconds=900\nline=\n')
        machine, = manage.overview()['machines']
        self.assertEqual((machine['nick'], machine['idle_seconds'], machine['helper']), (NAME, 900, False))
        self.ssh.return_value = SimpleNamespace(stdout=b'helper=1\nmodel=opus\nline=ok\n')
        working, = manage.overview()['machines']
        self.assertEqual(working['nick'], NAME.replace('astra', 'opus'))
        self.assertNotIn('idle_seconds', working)
        self.assertFalse(self.names.exists())

    def test_running_helpers_distinguish_real_work_from_a_wait(self):
        for detail, text, activity in [
            (b'computing=1\n', b'', 'working'),
            (b'', b'No task is waiting right now.', 'waiting'),
            (b'', b'Tasks are waiting, but none fits this computer.', 'waiting'),
            (b'', b'At the AI limit: try again in 15 minutes.', 'limit'),
            (b'', b'Trying again in 30 seconds.', 'retry'),
            (b'model=astra\nweekly_reserve=1\n', b'Trying again in a minute.', 'reserve'),
            (b'model=sonnet\nweekly_reserve=1\n', b'Trying again in a minute.', 'retry'),
            (b'model=astra\nweekly_reserve=1\ncomputing=1\n', b'', 'working'),
            (b'', b'Between tasks', 'running'),
        ]:
            self.ssh.return_value = SimpleNamespace(stdout=b'helper=1\nsubmitted=4\ntask=Improve the awning\n' +
                                                          detail + b'line=' + text + b'\n')
            working, = manage.overview()['machines']
            self.assertEqual((working['activity'], working['submitted']), (activity, 4))
            self.assertEqual(working.get('task'), 'Improve the awning' if activity == 'working' else None)

    def test_stopped_rentals_are_visible_and_do_not_count_towards_the_active_rate(self):
        running = dict(RENTAL, dph_total=.047)
        stopped = dict(RENTAL, id=68507274, actual_status='stopped', dph_total=.060)
        manage.fleet['machines'] = lambda: [running, stopped]
        self.ssh.return_value = SimpleNamespace(stdout=b'helper=1\nline=ready\n')
        result = manage.overview()
        self.assertEqual(result['hourly'], .047)
        self.assertEqual([m['state'] for m in result['machines']], ['running', 'stopped'])
        self.ssh.assert_called_once()
        self.assertEqual(self.ssh.call_args.args[0]['id'], running['id'])

    def test_owner_collision_gets_a_new_name_before_starting(self):
        registrations = []

        def register(method, path, body):
            self.assertEqual((method, path), ('POST', 'machines'))
            registrations.append(body.copy())
            if len(registrations) == 1:
                raise SystemExit('409: Someone else uses that name')
            return dict(body, key='test-only')

        self.ssh.side_effect = lambda _, cmd, *args, **kwargs: subprocess.CompletedProcess(
            [], int(cmd.startswith('tmux -L helper ls')), stdout=b'')
        with patch.dict(sys.modules, owner=SimpleNamespace(call=register)), patch.object(sys, 'path', sys.path.copy()), patch('builtins.print'):
            manage.fleet['helper']('68507273', model='astra')
        self.assertEqual(registrations[0], {'vast_id': '68507273', 'country': 'kr', 'nick': NAME})
        self.assertNotEqual(registrations[1]['nick'], NAME)
        self.assertEqual(registrations[1]['nick'], self.nickname(RENTAL, 'astra'))
        self.assertEqual(manage.fleet['on_helper'](), {'68507273'})

    def test_waiting_for_login_is_never_reported_as_started(self):
        helper = Mock()
        self.ssh.side_effect = [SimpleNamespace(stdout=b'yes'), SimpleNamespace(returncode=1)]
        with patch.dict(manage.fleet, helper=helper, setup=Mock()), patch.object(manage, 'hold_back'), \
                patch.object(manage, 'timers'), patch.object(manage, 'say') as say:
            manage.start(['68507273'])
        helper.assert_not_called()
        self.assertIn('Idle until sign-in', say.call_args.args[0])
        self.assertEqual(say.call_args.args[1], '68507273')

    def run_wait(self, *, sign_in=True, cancel=False):
        clock = [1000]
        helper, timers, setup = Mock(return_value=True), Mock(), Mock()
        self.ssh.side_effect = [SimpleNamespace(stdout=b'yes'), SimpleNamespace(returncode=1)]
        if sign_in:
            self.ssh.side_effect = [SimpleNamespace(stdout=b'yes'), SimpleNamespace(returncode=1),
                                    SimpleNamespace(returncode=1), SimpleNamespace(returncode=0)]

        def advance(seconds):
            clock[0] += seconds if sign_in else 901
            if cancel:
                manage.settings.return_value['held'] = ['68507273']

        with patch.dict(manage.fleet, helper=helper, setup=setup), patch.object(manage, 'hold_back'), \
                patch.object(manage, 'timers', timers), patch.object(manage, 'say'), \
                patch.object(manage, 'progress') as report, patch.object(manage.time, 'sleep', advance), \
                patch.object(manage.time, 'time', lambda: clock[0]):
            manage.start(['68507273'], after_login=True, requested=1)
        self.assertTrue(any(c.kwargs.get('waiting') == {'68507273': 1900} for c in report.call_args_list))
        setup.assert_called_once()
        manage.fleet['arm'].assert_called_once()
        return helper, timers, report.call_args

    def test_approval_starts_exactly_one_helper(self):
        helper, timers, final = self.run_wait()
        helper.assert_called_once_with('68507273', 'on', 'astra', 'destroy')
        self.assertEqual(final.args[1], 'done')
        self.assertEqual(final.kwargs['started'], 1)

    def test_missing_approval_does_not_keep_an_idle_rental_alive(self):
        helper, timers, final = self.run_wait(sign_in=False)
        helper.assert_not_called()
        timers.assert_called_once()
        self.assertEqual(final.args[1], 'attention')

    def test_owner_can_stop_a_pending_start(self):
        helper, timers, final = self.run_wait(cancel=True)
        helper.assert_not_called()
        timers.assert_called_once()
        self.assertIn('cancelled', final.args[0])

    def test_explicit_rent_model_leaves_default_model_unchanged(self):
        before = [{'id': 1}]
        after = [*before, {'id': 2}]
        with patch.dict(manage.fleet, machines=Mock(side_effect=[before, after])), \
                patch.object(manage.subprocess, 'run', return_value=SimpleNamespace(stdout='', stderr='')), \
                patch.object(manage, 'start') as start, patch.object(manage, 'progress'), patch.object(manage, 'say'):
            manage.rent(1, model='sonnet')
        start.assert_called_once()
        self.assertEqual(start.call_args.args, ({'2'},))
        self.assertEqual(start.call_args.kwargs['config']['model'], 'sonnet')
        self.assertEqual(manage.settings()['model'], 'astra')

    def test_saved_openai_rental_starts_under_a_claude_default(self):
        manage.settings.return_value['model'] = 'sonnet'
        self.ssh.side_effect = [SimpleNamespace(stdout=b'yes\nastra\n'), SimpleNamespace(returncode=0)]
        helper = Mock(return_value=True)
        with patch.dict(manage.fleet, helper=helper, setup=Mock()), patch.object(manage, 'hold_back'), \
                patch.object(manage, 'timers'), patch.object(manage, 'progress'), patch.object(manage, 'say'):
            manage.start(['68507273'], after_login=True)
        helper.assert_called_once_with('68507273', 'on', 'astra', 'destroy')

    def test_negative_and_missing_confirmations_are_not_successes(self):
        with patch.object(manage, 'progress') as report, patch.object(manage, 'say'):
            manage.report_results(['12345', '56789'], ['12345 NOT destroyed'], 'destroyed')
            self.assertEqual(report.call_args.args[1], 'attention')
            self.assertIn('12345', report.call_args.args[0])
            self.assertIn('56789', report.call_args.args[0])


if __name__ == '__main__':
    unittest.main()
