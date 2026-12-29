"""A checked CPU result should feed the same salon pose pass as a local take."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('salon', Path(__file__).with_name('salon-walks.py'))
salon = importlib.util.module_from_spec(spec)
spec.loader.exec_module(salon)


class SalonWalks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.plan = dict(stations={'a': dict(at=[0, 0], face=[0, 1]), 'b': dict(at=[0, 1], face=[0, 1])},
                         routes={'a-b': dict(via=[], tuck=True)})
        self.joints = [[[0, 0, 0]] * 30] * 32
        self.take = {'name': 'salon-a-b', 'spec': {'from': [0, 0, 0], 'keys': [{'at': [0, 1, 0]}]},
                     'total': 1.25, 'clip': {'joints': self.joints}}
        self.check = dict(name='salon-a-b', source='a' * 64, total=1.25, table=[[0] * 23] * 32)

    def read(self):
        (self.folder / ('a' * 64 + '.json')).write_text(json.dumps(self.take))
        (self.folder / 'check.json').write_text(json.dumps(self.check))
        return salon.checked_walks(self.folder, self.plan)

    def test_keeps_the_tuck_and_uses_the_original_joints(self):
        with patch.object(salon, 'bake_joints', return_value='salon table') as bake:
            self.assertEqual(self.read(), {'a-b': 'salon table'})
            self.assertEqual(bake.call_args.args[0].tolist(), self.joints)
            self.assertEqual(bake.call_args.args[3:], ('a-b', True))

    def test_mismatched_validation(self):
        self.check['total'] = 1.0
        with self.assertRaisesRegex(ValueError, 'disagree'):
            self.read()

    def test_changed_station(self):
        self.plan['stations']['a']['at'] = [0, 2]
        with self.assertRaisesRegex(ValueError, 'Station changed'):
            self.read()

    def test_restrict_source_to_a_result_id(self):
        self.check['source'] = '../other'
        with self.assertRaisesRegex(ValueError, 'Invalid motion ID'):
            self.read()


if __name__ == '__main__':
    unittest.main()
