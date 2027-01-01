"""Exercise the pilot without the private archive or third-party data."""
import unittest

import numpy as np

from height_pilot import bands, choose, correlation_ab, matches
from plan import lots, ring


class TestHeightPilot(unittest.TestCase):
    def test_band_period(self):
        # Synthesise a facade with an arbitrary phase and no labelled floor rows.
        y, x = np.indices((694, 1395), dtype=np.float32)
        image = 120 + 70*np.sin((y+9)*2*np.pi/33) + x*.01
        self.assertEqual(bands('lung-chun-78', image)['period_px'], 33)

    def test_weak_and_matching_patches(self):
        flat = np.ones((41,41), np.float32)*100
        self.assertFalse(correlation_ab(flat, flat).any())
        image = np.random.default_rng(19).uniform(0,255,flat.shape).astype(np.float32)
        self.assertGreater(correlation_ab(image, image).mean(), .98)
        self.assertLess(correlation_ab(image, 255-image).mean(), -.98)

    def test_both_polygons_must_match(self):
        key = 'lung-chun-78'
        footprint = ring(lots[key]['at'])
        plots = [{'poly': list(p.exterior.coords)} for p in (footprint, footprint.buffer(10))]
        result = list(matches(plots, {key: {}}, (1,0,0,1,0,0)))
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0][:2], (key,0))
        self.assertAlmostEqual(result[0][2], 1)

    def test_incomplete_pool(self):
        with self.assertRaises(ValueError):
            choose([])


if __name__ == '__main__':
    unittest.main()
