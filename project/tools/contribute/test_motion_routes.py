import json
from math import atan2, cos, isfinite, sin
import unittest

from motion_routes import KEUNG, SALON, SPEED, walks


class Routes(unittest.TestCase):
    def test_explicit_route_file_remains_an_independent_batch(self):
        self.assertEqual(walks(KEUNG), json.loads(KEUNG.read_text(encoding='utf-8')))
        self.assertEqual(walks(), walks(KEUNG) | {k: v for k, v in walks().items() if k.startswith('salon-')})

    def test_all_salon_walks_arrive_at_the_original_station_and_pass_the_waypoints(self):
        plan = json.loads(SALON.read_text(encoding='utf-8'))
        batch = walks()
        self.assertEqual(set(batch) - set(walks(KEUNG)), {'salon-' + name for name in plan['routes']})
        for name, route in plan['routes'].items():
            with self.subTest(route=name):
                spec = batch['salon-' + name]
                start, end = (plan['stations'][place] for place in name.split('-'))
                self.assertEqual(spec['from'], [*start['at'], atan2(*start['face'])])
                steps = spec['keys']
                self.assertEqual(len(steps), len(route['via']) + 1)
                self.assertTrue(all(0 < key['seconds'] <= 10 for key in steps))
                for key, via in zip(steps, route['via']):
                    x, z, h = key['at']
                    self.assertTrue(isfinite(h))
                    self.assertEqual(key['speed'], SPEED)
                    self.assertAlmostEqual(x - sin(h) * SPEED * 1.5 / 30, via[0])
                    self.assertAlmostEqual(z - cos(h) * SPEED * 1.5 / 30, via[1])
                self.assertNotIn('speed', steps[-1])
                self.assertEqual(steps[-1]['at'], [*end['at'], atan2(*end['face'])])


if __name__ == '__main__':
    unittest.main()
