import json
import unittest

import build
import finishes


class Finishes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rows = json.loads((build.OUT/"floors.json").read_text())
        cls.rows = {r["lot"]:r["rows"] for r in rows if not r["lot"].startswith("over-")}
        cls.found = {f["lot"]:f for f in finishes.finishes(cls.rows)}

    def test_photographs_win(self):
        for lot,(_,base,top) in finishes.FRONTS.items():
            if lot in self.found:
                self.assertEqual((self.found[lot]["base"],self.found[lot]["basis"]),(base,"photo"))
                self.assertEqual(self.found[lot]["top"],top)

    def test_an_older_part_always_remains(self):
        for lot,f in self.found.items():
            self.assertLess(sum(n for n,_ in f["top"]),max(1,self.rows[lot]),lot)

    def test_estimates_match_the_share_in_the_photographs(self):
        guess = [bool(f["top"]) for lot,f in self.found.items() if f["basis"] == "estimate" and self.rows[lot] >= finishes.LEAST]
        seen = [bool(v[2]) for v in finishes.FRONTS.values()]
        self.assertAlmostEqual(sum(guess)/len(guess),sum(seen)/len(seen),delta=.1)


if __name__ == "__main__":
    unittest.main()
