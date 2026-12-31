import unittest

from fit import RESTRICTED
from shells import FILM, ROOFLINE, SCULPTURE, Model, photographed


class Film(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = Model()

    def test_film_only_replaces_a_guess(self):
        for key,row in FILM.items():
            b = self.model.buildings[key]
            self.assertEqual((b.kind,ROOFLINE[key]["was"]),("film",row["height"]),key)
            self.assertEqual(b.h,ROOFLINE[key]["height"])
            self.assertFalse(photographed(key) or key in SCULPTURE,key)
            self.assertFalse(b.plan.intersects(RESTRICTED),key)
            self.assertTrue(b.lo <= b.h <= b.hi)

    def test_east_sheds_are_low(self):
        for key in ("tt-15","tt-31","tt-47"):
            self.assertLess(self.model.buildings[key].h,15)


if __name__ == "__main__":
    unittest.main()
