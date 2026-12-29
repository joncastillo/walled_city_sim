"""Exercise the fleet page without contacting Vast, SSH or the contributor service."""
import json
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import manage
import merge_page
from fleet_status import FleetStatus


class DashboardTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.object(manage, 'LOG', root / 'manage.log'))
        self.enterContext(patch.object(manage, 'settings', return_value=dict(manage.DEFAULTS, model='astra')))
        self.enterContext(patch.object(manage, 'credit', return_value=5.55))
        self.rentals = [dict(id=mid, actual_status='running', ssh_host='private.invalid', dph_total=.041,
                             geolocation='South Korea, KR') for mid in (68507273, 68507274)]
        self.provider = Mock(return_value=self.rentals)
        self.enterContext(patch.dict(manage.fleet, machines=self.provider, known_names=lambda: {}))
        self.check = self.enterContext(patch.object(manage, 'check_machine', return_value={'reached': True}))
        self.status = FleetStatus()
        self.enterContext(patch.object(merge_page, 'dashboard', self.status))
        self.launch = self.enterContext(patch.object(merge_page, 'run_manage'))
        self.launch.return_value.poll.return_value = None
        self.addCleanup(self.status.pool.shutdown)

    def until(self, ready):
        end = time.monotonic() + 3
        while time.monotonic() < end:
            snapshot = self.status.snapshot()
            if ready(snapshot):
                return snapshot
            time.sleep(.01)
        self.fail('No matching status received')

    def test_paused_helper_is_billed_but_a_stopped_instance_is_outside_the_active_rate(self):
        self.rentals[1]['actual_status'] = 'stopped'
        self.check.return_value = dict(reached=True, helper=True, paused=True)
        data = self.until(lambda s: len(s['machines']) == 2 and s['machines'][0].get('paused'))
        self.assertEqual(data['hourly'], .041)
        self.assertEqual(data['machines'][1]['state'], 'stopped')
        self.assertFalse(data['machines'][1]['helper'])
        self.assertTrue(all(call.args[0]['id'] == 68507273 for call in self.check.call_args_list))

    def test_first_card_precedes_slow_ssh_and_credit_and_shares_work_between_tabs(self):
        wait, arrived = threading.Event(), threading.Event()
        self.addCleanup(wait.set)
        def probe(machine, model):
            if machine['id'] == 68507274:
                arrived.set()
                wait.wait(5)
            return dict(reached=True, helper=True, model=model)
        self.check.side_effect = probe
        manage.credit.side_effect = lambda: 4.35 if wait.wait(5) else None
        first = self.status.snapshot()
        self.assertFalse(first['inventory_at'])
        self.assertTrue(arrived.wait(2))
        partial = self.until(lambda s: s['machines'][0].get('helper'))
        self.assertTrue(partial['machines'][1]['checking'])
        self.assertIsNone(partial['credit'])
        self.assertEqual(partial['hourly'], .082)
        self.assertNotIn('private.invalid', json.dumps(partial))
        wait.set()
        full = self.until(lambda s: s['credit'] and all(m['helper'] for m in s['machines']))
        self.assertEqual(full['machines'][0]['nick'], '(vast-astra-kr) Elephangaroo')
        self.provider.assert_called_once()
        self.assertEqual(self.check.call_count, 2)

    def test_provider_failure_keeps_list_and_does_not_leak_diagnostics(self):
        self.until(lambda s: s['inventory_at'])
        self.provider.side_effect = ValueError('private diagnostic')
        self.status.attempt = 0
        latest = self.until(lambda s: s['error'])
        self.assertEqual(len(latest['machines']), 2)
        self.assertNotIn('private diagnostic', json.dumps(latest))

    def test_rental_receipts_survive_refresh_and_block_duplicate_submissions(self):
        body = dict(count=2, after_login=True, request_id='first')
        status, data = merge_page.manage_fleet('rent', body)
        self.assertEqual(status, 202)
        self.assertEqual(self.launch.call_args.args, ('rent', ['2', '--after-login']))
        self.assertEqual(merge_page.manage_fleet('rent', body)[1]['action']['key'], data['action']['key'])
        self.assertEqual(merge_page.manage_fleet('rent', dict(body, request_id='second'))[0], 409)
        self.launch.assert_called_once()
        receipt = self.launch.call_args.kwargs['receipt']
        with patch.dict('os.environ', KOWLOON_FLEET_RECEIPT=str(receipt)):
            manage.progress('Waiting for sign-in.', ids=['68507273'], pending=['68507273'], waiting={'68507273': 2000})
            self.assertEqual(self.status.snapshot()['actions'][0]['waiting'], {'68507273': 2000})
            self.assertEqual(merge_page.manage_fleet('start', dict(ids=['68507273']))[0], 409)
            manage.progress('1 running.', 'done', pending=[], waiting={})
        self.launch.return_value.poll.return_value = 0
        self.assertEqual(self.status.snapshot()['actions'][0]['state'], 'done')
        self.assertFalse(receipt.exists())

    def test_failure_or_absent_receipt_cannot_be_reported_as_success(self):
        merge_page.manage_fleet('pause', dict(ids=['68507273']))
        self.launch.return_value.poll.return_value = 0
        self.assertEqual(self.status.snapshot()['actions'][0]['state'], 'attention')

    def test_cancel_only_withdraws_a_pending_start(self):
        body = dict(ids=['68507273'], after_login=True)
        self.assertEqual(merge_page.manage_fleet('cancel-start', body)[0], 409)
        merge_page.manage_fleet('start', body)
        receipt = self.launch.call_args.kwargs['receipt']
        with patch.dict('os.environ', KOWLOON_FLEET_RECEIPT=str(receipt)), patch.object(manage, 'hold_back') as hold:
            manage.progress('Waiting for sign-in.', waiting={'68507273': 1900})
            self.assertEqual(merge_page.manage_fleet('cancel-start', body)[0], 200)
            hold.assert_called_once_with(['68507273'])
        self.launch.assert_called_once()

    def test_invalid_commands_never_spawn(self):
        for command, body in [('rent', dict(count=n)) for n in [0, True, 16, '3']] + [
            ('start', dict(ids=['68507273', 'oops'])), ('destroy', dict(ids='68507273')), ('pause', []),
            ('rent', dict(count=2, request_id='../oops')), ('unknown', {})]:
            self.assertGreaterEqual(merge_page.manage_fleet(command, body)[0], 400)
        self.launch.assert_not_called()


if __name__ == '__main__':
    unittest.main()
