"""Run with python project/tools/rented-agents/test_codex_download.py. No access to rentals needed."""
import http.client
import io
import json
import subprocess
import threading
import unittest
from unittest.mock import Mock, patch

import merge_page as page

MACHINE = {'id': 12345678, 'ssh_host': 'rental.example.org', 'ssh_port': 2345, 'actual_status': 'running'}
REQUEST = {'id': '12345678', 'platform': 'windows', 'method': 'device'}


class LoginDownload(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = page.ThreadingHTTPServer(('127.0.0.1', 0), page.Page)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def setUp(self):
        self.ssh = Mock(return_value=subprocess.CompletedProcess([], 0))
        self.arm = Mock()
        self.machines = Mock(return_value=[MACHINE])
        self.settings = self.enterContext(patch.object(page.manage, 'settings', return_value={'model': 'astra'}))
        self.enterContext(patch.dict(page.manage.fleet, ssh=self.ssh, arm=self.arm, machines=self.machines))
        self.run = self.enterContext(patch.object(page, 'run_manage', side_effect=AssertionError('Never log sign-in.')))

    def request(self, body=REQUEST, token=page.TOKEN, origin='http://127.0.0.1:8791'):
        connection = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        try:
            connection.request('POST', '/api/fleet/codex-download', json.dumps(body), {'X-Token': token, 'Origin': origin})
            reply = connection.getresponse()
            return reply.status, reply.headers, reply.read().decode('ascii')
        finally:
            connection.close()

    def test_windows_device_download(self):
        status, headers, text = self.request()
        self.assertEqual(status, 200)
        self.assertEqual(headers['Content-Disposition'], 'attachment; filename="codex-login-12345678.cmd"')
        self.assertEqual(headers['Content-Type'], 'application/octet-stream')
        self.assertEqual(headers['Cache-Control'], 'no-store')
        self.assertTrue(text.startswith('@echo off\r\n'))
        self.assertIn('StrictHostKeyChecking=yes', text)
        self.assertIn('-p 2345 root@rental.example.org bash /workspace/codex/login-12345678.sh device', text)
        self.assertNotIn('-L ', text)
        for value in [page.TOKEN, 'python', 'manage.py', 'API_KEY', 'auth.json', 'TOKEN', 'https://']:
            self.assertNotIn(value, text)
        self.arm.assert_called_once_with(MACHINE)
        self.assertEqual(self.ssh.call_count, 2)
        script = self.ssh.call_args.args[2]
        self.assertIn(b'codex login --device-auth', script)
        self.assertIn(b'flock -n 9', script)
        self.assertIn(b'test -s /root/wipe.sh', script)
        self.run.assert_not_called()

    def test_navigation_and_assets_need_no_provider_request(self):
        for path, expected in [('/', 'href="/fleet"'), ('/machines', 'href="/fleet"'),
                               ('/fleet', 'id="startAll"'), ('/fleet.css', '.scroll'),
                               ('/fleet.js', '/api/fleet/status'), ('/fleet-robot.js', 'function robot')]:
            connection = http.client.HTTPConnection(*self.server.server_address, timeout=5)
            try:
                connection.request('GET', path)
                reply = connection.getresponse()
                self.assertEqual(reply.status, 200)
                self.assertIn(expected, reply.read().decode('utf-8'))
            finally:
                connection.close()
        self.machines.assert_not_called()
        self.run.assert_not_called()

    def test_unix_browser_download(self):
        status, headers, text = self.request(dict(REQUEST, platform='unix', method='browser'))
        self.assertEqual(status, 200)
        self.assertIn('codex-login-12345678.sh', headers['Content-Disposition'])
        self.assertTrue(text.startswith('#!/bin/sh\n'))
        self.assertIn('ExitOnForwardFailure=yes -L 127.0.0.1:1455:127.0.0.1:1455', text)
        self.assertIn('login-12345678.sh browser', text)
        self.assertNotIn(page.TOKEN, text)

    def test_only_the_local_fleet_and_selected_rental(self):
        self.assertEqual(self.request(token='invalid')[0], 403)
        self.assertEqual(self.request(origin='https://example.org')[0], 403)
        for body in [[], {}, dict(REQUEST, id='12345&who'), dict(REQUEST, platform='exe'), dict(REQUEST, method='custom')]:
            self.assertEqual(self.request(body)[0], 400)
        self.machines.assert_not_called()
        self.assertEqual(self.request(dict(REQUEST, id='12345679'))[0], 409)
        self.machines.return_value = [dict(MACHINE, actual_status='stopped')]
        self.assertEqual(self.request()[0], 409)
        self.settings.return_value = {'model': 'sonnet'}
        self.assertEqual(self.request()[0], 409)
        self.ssh.assert_not_called()
        self.arm.assert_not_called()

    def test_invalid_ssh_details_never_reach_a_shell(self):
        for change in [dict(ssh_host='example.org & invalid'), dict(ssh_host='host\nbad'),
                       dict(ssh_port=70000), dict(ssh_port='2323;bad')]:
            self.machines.return_value = [dict(MACHINE, **change)]
            self.assertEqual(self.request()[0], 503)
        self.ssh.assert_not_called()
        self.arm.assert_not_called()

    def test_no_download_on_failed_preparation(self):
        self.ssh.return_value.returncode = 1
        self.assertEqual(self.request()[0], 503)
        self.arm.assert_not_called()
        self.ssh.return_value.returncode = 0
        self.arm.side_effect = RuntimeError('private diagnostic')
        status, headers, body = self.request()
        self.assertEqual(status, 503)
        self.assertNotIn('private diagnostic', body)
        self.assertNotIn('Content-Disposition', headers)
        self.arm.side_effect = None
        self.ssh.side_effect = [subprocess.CompletedProcess([], 0), subprocess.CompletedProcess([], 1)]
        self.assertEqual(self.request()[0], 503)


    def device(self, mid='12345678', origin='http://127.0.0.1:8791', token=page.TOKEN, host='127.0.0.1:8791'):
        connection = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        try:
            connection.request('POST', '/api/fleet/codex-device', json.dumps({'id': mid}),
                               {'X-Token': token, 'Origin': origin, 'Host': host})
            reply = connection.getresponse()
            return reply.status, reply.headers, [json.loads(line) for line in reply.read().splitlines()]
        finally:
            connection.close()

    def test_device_prompt_is_private_and_fixed(self):
        output = (b'not for the log\nHIDE-THIS\n\x1b[94mhttps://auth.openai.com/codex/device\x1b[0m\r\n'
                  b'2. Enter this one-time code (expires in 15 minutes)\r\n   \x1b[94mDEMO-CODE\x1b[0m\r\n'
                  b'auth.json private diagnostic\n')
        with patch.object(page.codex_device.subprocess, 'Popen') as ssh:
            proc = ssh.return_value.__enter__.return_value
            proc.stdout = io.BytesIO(output)
            proc.wait.return_value = 0
            status, headers, stream = self.device()
            self.assertEqual(status, 200)
            self.assertEqual(headers['Cache-Control'], 'no-store')
            self.assertEqual(headers['Content-Type'], 'application/x-ndjson')
            self.assertEqual(stream, [{'state': 'preparing'}, {'state': 'connecting'},
                                      {'state': 'waiting', 'code': 'DEMO-CODE'}, {'state': 'approved'}])
            args = ssh.call_args.args[0]
            self.assertIn('StrictHostKeyChecking=yes', args)
            self.assertIn('ForwardAgent=no', args)
            self.assertEqual(args[-4:], ['root@rental.example.org', 'bash', '/workspace/codex/login-12345678.sh', 'device'])
            self.assertNotIn('DEMO-CODE', str(args))
            self.assertIn(b'codex login status', self.ssh.call_args.args[2])
        self.run.assert_not_called()

    def test_device_requires_the_same_page_and_a_valid_rental(self):
        self.assertEqual(self.device(origin='')[0], 403)
        self.assertEqual(self.device(origin='https://example.org')[0], 403)
        self.assertEqual(self.device(host='example.org')[0], 403)
        self.assertEqual(self.device(token='wrong')[0], 403)
        self.assertEqual(self.device(mid='1234;exit')[0], 400)
        self.assertEqual(self.device(mid='99999999')[2][-1], {'state': 'unavailable'})
        self.settings.return_value = {'model': 'sonnet'}
        self.assertEqual(self.device()[0], 409)
        self.ssh.assert_not_called()
        self.run.assert_not_called()

    def test_untrusted_ssh_output_is_discarded(self):
        for line, state in [(b'https://example.org/codex/device\nEnter this one-time code\nDEMO-CODE', 'failed'),
                            (b'https://auth.openai.com/codex/device\nEnter this one-time code\nprivate data', 'failed'),
                            (b'npm error code ETIMEDOUT\n', 'network'),
                            (b'Enable device code sign-in for Codex', 'disabled'),
                            (b'A sign-in is already open.', 'busy')]:
            process, outputs = Mock(stdout=io.BytesIO(line)), []
            process.wait.return_value = 1
            page.codex_device.watch(process, lambda *args: outputs.append(args))
            self.assertEqual(outputs, [(state,)])

    def test_device_session_excludes_a_second_start_and_releases_on_disconnect(self):
        mid = '12345678'
        entered, stopped = threading.Event(), threading.Event()

        def mock_session(selected, report, cancelled):
            self.assertEqual(selected, mid)
            entered.set()
            report('connecting')
            if cancelled.wait(2):
                stopped.set()

        def send(event):
            if event['state'] != 'connecting':
                return
            duplicate = []
            page.codex_device.run(mid, duplicate.append)
            self.assertEqual(duplicate, [{'state': 'busy'}])
            raise BrokenPipeError

        with patch.object(page.codex_device, 'connect', mock_session):
            with self.assertRaises(BrokenPipeError):
                page.codex_device.run(mid, send)
            self.assertTrue(entered.is_set())
            self.assertTrue(stopped.wait(1))
            self.assertNotIn(mid, page.codex_device._BUSY)

    def test_device_preparation_does_not_return_a_diagnostic(self):
        self.arm.side_effect = RuntimeError('private diagnostic')
        self.assertEqual(self.device()[2], [{'state': 'preparing'}, {'state': 'failed'}])
        self.run.assert_not_called()


if __name__ == '__main__':
    unittest.main()
