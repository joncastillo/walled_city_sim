"""Run with python project/tools/rented-agents/test_codex_download.py. No access to rentals needed."""
import http.client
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


if __name__ == '__main__':
    unittest.main()
