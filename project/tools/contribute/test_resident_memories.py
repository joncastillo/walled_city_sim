import subprocess
import tempfile
import unittest
from pathlib import Path

import resident_memories as memories


def row(**more):
    return {'at': '2027-01-02T10:00:00', 'person': 'likely', 'digest': '', 'sender': '', 'verdict': None, **more}


class Doubts(unittest.TestCase):
    def reasons(self, rows):
        senders, digests = memories.counts(rows)
        return [memories.doubts(one, senders, digests) for one in rows]

    def test_an_ordinary_memory_has_no_doubt(self):
        self.assertEqual(self.reasons([row(sender='a', digest='1'), row(sender='a', digest='2')]), [[], []])

    def test_copies_bursts_and_failed_checks_are_doubtful(self):
        self.assertEqual(self.reasons([row(digest='1'), row(digest='1')]), [['sent more than once']] * 2)
        self.assertTrue(all(self.reasons([row(sender='a') for _ in range(memories.MANY)])))
        self.assertEqual(self.reasons([row(person='doubtful')]), [['the person check failed']])

    def test_many_pictures_that_look_right_are_normal(self):
        rows = [row(sender='a', verdict='right') for _ in range(12)] + [row(sender='a')]
        self.assertEqual(self.reasons(rows)[-1], [])


class Sound(unittest.TestCase):
    def fault(self, source):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'sound.webm'
            subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', source, '-c:a', 'libopus', str(path)], check=True)
            return memories.sound_fault(path)

    def test_silent_short_and_good_recordings(self):
        self.assertEqual(self.fault('anullsrc=d=4'), 'silent recording')
        self.assertEqual(self.fault('sine=duration=1'), 'very short recording')
        self.assertIsNone(self.fault('sine=duration=4'))


if __name__ == '__main__':
    unittest.main()
