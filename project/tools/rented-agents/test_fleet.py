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


if __name__ == '__main__':
    unittest.main()
