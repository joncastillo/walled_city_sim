"""Exercise the helper without a real rental or a GPU."""
import subprocess
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'public'))
import contribute


class HardwareTests(unittest.TestCase):
    def limits(self, values):
        def read(*names):
            return next((values[key] for key in names if key in values), '')
        return contribute.container_limits(8, 64, 20, read)

    def test_cgroup_limits_and_actual_usage_override_the_host(self):
        self.assertEqual(self.limits({'cpu.max': '576000 100000', 'memory.max': '16', 'memory.current': '12'}),
                         (5.76, 16, 4))
        self.assertEqual(self.limits({'cpu.max': 'max 100000', 'memory.max': 'max'}), (8, 64, 20))
        self.assertEqual(self.limits({'cpu.max': '1600000 100000', 'memory.max': '16', 'memory.current': '17'}),
                         (8, 16, 0))

    def test_oldest_supported_rentals(self):
        self.assertEqual(self.limits({'cpu,cpuacct/cpu.cfs_quota_us': '250000',
                                      'cpu,cpuacct/cpu.cfs_period_us': '100000',
                                      'memory/memory.limit_in_bytes': '8', 'memory/memory.usage_in_bytes': '3'}),
                         (2.5, 8, 5))

    def test_memory_pressure_is_not_an_empty_queue(self):
        args = SimpleNamespace(command='work', agents=None, yes=True, stop_when_empty=True)
        with patch.object(contribute, 'account', return_value={'token': 'test'}), \
                patch.object(contribute, 'choose', return_value={}), \
                patch.object(contribute, 'hardware', return_value={}), \
                patch.object(contribute, 'SLOT', 1), patch.object(contribute, 'COPY'), \
                patch.object(contribute, 'stay_in_touch'), patch.object(contribute, 'STOPPED') as stopped, \
                patch.object(contribute, 'one', side_effect=['capacity', 'capacity', 'capacity', 'stopped']) as take:
            stopped.is_set.return_value = False
            contribute.run(args)
            self.assertEqual(take.call_count, 4)
            self.assertEqual([call.args[0] for call in stopped.wait.call_args_list], [60, 60, 60])

    def test_free_memory_is_for_one_card(self):
        with patch.object(subprocess, 'run') as probe:
            probe.return_value.stdout = b'Big, 24576, 4096\nNot supported, N/A, N/A\nFree, 16384, 13400\n'
            self.assertEqual(contribute.gpu_memory('smi'), ('Free', 16384, 13400))
            probe.side_effect = subprocess.TimeoutExpired('smi', 5)
            self.assertEqual(contribute.gpu_memory('smi'), ('', 0, 0))
            self.assertEqual(contribute.gpu_memory(None), ('', 0, 0))


if __name__ == '__main__':
    unittest.main()
