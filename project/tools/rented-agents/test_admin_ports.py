"""Check that each Admin page gets its own listener and can load build targets."""
import http.client
import json
import re
import threading
import unittest
from unittest.mock import patch

import admin


class AdminPorts(unittest.TestCase):
    def test_busy_default_serves_build_list_on_another_port(self):
        with admin.ThreadingHTTPServer((admin.HOST, 0), admin.Panel) as old:
            with patch.object(admin, 'ADMIN_PORT', old.server_port), admin.open_panel() as panel:
                self.assertNotEqual(panel.server_port, old.server_port)
                self.assertEqual(panel.server_address[0], admin.HOST)
                thread = threading.Thread(target=panel.serve_forever, daemon=True)
                thread.start()
                connection = http.client.HTTPConnection(*panel.server_address, timeout=5)
                try:
                    connection.request('GET', '/')
                    page = connection.getresponse().read().decode()
                    token = re.search(r"const token = '([^']+)'", page).group(1)
                    connection.request('GET', '/api/build', headers={'X-Token': token})
                    response = connection.getresponse()
                    self.assertEqual(response.status, 200)
                    self.assertEqual(set(json.loads(response.read())['targets']), set(admin.RECIPES))
                finally:
                    connection.close()
                    panel.shutdown()
                    thread.join()

    def test_explicit_port_never_silently_switches(self):
        with admin.open_panel(0) as first:
            with self.assertRaisesRegex(SystemExit, 'unavailable'):
                admin.open_panel(first.server_port)


if __name__ == '__main__':
    unittest.main()
