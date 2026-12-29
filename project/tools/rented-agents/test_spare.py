"""Offline safety checks for background work on an existing rental."""
import io
import json
from pathlib import Path
import sys
import tarfile
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

import manage
import spare_install

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'public'))
import capacity
import spare_worker as worker


def cpu(stamp, busy, idle):
    return stamp, busy, {i: (100 * stamp, idle) for i in range(8)}


def sample(quota=5.76, busy=1.25, idle=85, free=7, disk=10):
    samples = [cpu(i, busy * i, idle * i) for i in range(4)]
    with patch.object(capacity, 'cpu_sample', side_effect=samples), \
            patch.object(capacity, 'resources', return_value=(quota, 15, free, disk)):
        meter = capacity.Headroom('.')
        for _ in range(3):
            meter.sample()
        return meter


def job():
    return dict(id='task', lease='secret lease', recipe='soma-walk', name='test', input={}, best=None, index=0,
                misses=0, tries=3, requires=dict(runner='cpu', cores=2, ram=2, vram=0, gpu=False, disk=1,
                                                programs=['python', 'numpy', 'scipy', 'onnxruntime']))


class CapacityTest(unittest.TestCase):
    def test_quota_and_host_pressure_are_both_enforced(self):
        self.assertEqual(sample().offered, 3)
        for meter in (sample(quota=3), sample(busy=4), sample(idle=25), sample(free=3), sample(disk=2)):
            self.assertFalse(worker.valid(job(), meter))
        self.assertTrue(worker.valid(job(), sample()))
        self.assertTrue(sample(busy=5).pressure())
        self.assertTrue(sample(free=1).pressure())

    def test_unusable_readings_fail_closed(self):
        for current in (cpu(2, 1, 40), cpu(1, 3, 40), (2, 3, {})):
            with self.assertRaises(ValueError):
                capacity.measure(cpu(1, 2, 20), current)

    def test_wait_for_three_samples_and_recover_after_a_spike(self):
        history = [cpu(i, n, 90 * i) for i, n in enumerate([0, 1, 6, 7, 8, 9])]
        with patch.object(capacity, 'cpu_sample', side_effect=history), \
                patch.object(capacity, 'resources', return_value=(6, 15, 10, 10)):
            meter = capacity.Headroom('.')
            for _ in range(4):
                self.assertEqual(meter.sample().offered, 0)
            self.assertEqual(meter.sample().offered, 3)

    def test_no_other_recipe_or_gpu_work_can_enter_the_cpu_process(self):
        for field in (dict(gpu=True), dict(vram=1), dict(cores=8), dict(runner='assistant'), dict(programs=['shell'])):
            task = job()
            task['requires'].update(field)
            self.assertFalse(worker.valid(task, sample()))
        self.assertFalse(worker.valid(dict(job(), recipe='../other'), sample()))

    def test_primary_pause_and_pressure_return_unscored_work(self):
        for alive in (False, True):
            meter = sample()
            task = job()
            update = Mock()
            with patch.object(worker, 'child') as child, patch.object(worker, 'status'), \
                    patch.object(worker, 'SAMPLE', 0), patch.object(meter, 'sample', return_value=sample(free=1)):
                child.return_value.__enter__.return_value = (Mock(**{'poll.return_value': None}), Mock(**{'exists.return_value': False}))
                self.assertEqual(worker.complete(task, meter, update, lambda: alive), 'release')
                if not alive:
                    child.assert_not_called()
                update.assert_not_called()

    def test_recipe_has_no_inherited_credentials_and_stops_when_its_parent_leaves(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(worker, 'BASE', Path(folder)), \
                patch.object(worker.subprocess, 'Popen') as start, patch.dict(worker.os.environ, HELPER_KEY='test-helper-key'):
            start.return_value.poll.return_value = None
            with worker.child(job(), [1, 2]) as (_, path):
                self.assertNotIn('secret lease', (path.parent / 'input.json').read_text())
                self.assertNotIn('HELPER_KEY', start.call_args.kwargs['env'])
                self.assertEqual(start.call_args.kwargs['env']['CUDA_VISIBLE_DEVICES'], '')
                self.assertEqual(start.call_args.args[0][-1], '1,2')
            self.assertFalse(path.parent.exists())
            start.return_value.terminate.assert_called_once()
            start.return_value.wait.assert_called_once()

    def test_only_the_installed_scripts_are_sent(self):
        _, data = spare_install.package()
        with tarfile.open(fileobj=io.BytesIO(data)) as files:
            self.assertEqual(set(files.getnames()), {'contribute.py', 'capacity.py', 'cpu_recipe.py', 'spare_worker.py',
                                                     'generate.py', 'sweep.py', 'bake.py'})
        ssh = Mock()
        ssh.return_value.returncode = 0
        ssh.return_value.stdout = b'attached'
        self.assertEqual(spare_install.attach({}, dict(ssh=ssh)), 'attached')
        command = ssh.call_args.args[1]
        self.assertIn('run-shell -b', command)
        self.assertNotIn('HELPER_KEY', command)
        self.assertNotIn('kill-server', command)

    def test_fleet_only_shows_live_capacity(self):
        machine = dict(id=123, actual_status='running', ssh_host='test.invalid')
        with patch.dict(manage.fleet, ssh=Mock()) as fleet:
            for age in (0, 600):
                info = json.dumps(dict(at=int(time.time()) - age, state='running', cores=2, ignored='secret'))
                fleet['ssh'].return_value.stdout = ('helper=1\ncpu=' + info + '\nline=ok\n').encode()
                cpu_info = manage.check_machine(machine, 'astra').get('cpu')
                self.assertEqual(cpu_info, None if age else dict(state='running', cores=2))


if __name__ == '__main__':
    unittest.main()
