"""Exercise a local variation without opening a shared catalog or issuing work."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parent))
import run
import variations


class Choices(unittest.TestCase):
    def setUp(self):
        self.pool = {"a":dict(hash="a"*64,role="comparison"),"b":dict(hash="b"*64,role="comparison")}
        self.enterContext(patch("variations.options",return_value=self.pool))
        rules = patch("variations.RULES")
        override = self.enterContext(rules)
        override.read_text.return_value = '{"families":{"cup":["a","b"]},"percent":100}'
        self.spec = dict(id="one/cup",family="cup",variation=True,sources=["a"],basis="inferred")
        self.direct = dict(id="book",type="image",role="primary",area="one",start=1987,end=1990,
                           claim="Address",locator="page one",hash="c"*64,supports=["place/one/cup"])
        self.request = dict(area="one",objects=[self.spec],evidence=[self.direct],attempt=1)

    def test_location_does_not_supply_appearance(self):
        pick = variations.select(self.request,["a"])[0]
        self.assertEqual(pick["source"],"b")
        self.direct["supports"].append("look/one/cup")
        self.assertEqual(variations.select(self.request,["a"])[0]["source"],"book")

    def test_recheck_the_final_choice(self):
        pick = variations.select(self.request,["b"])[0]
        with self.assertRaisesRegex(ValueError,"hash"):
            variations.select(self.request,["b"],True)
        self.request["evidence"].append(dict(pick["evidence"],id="a",type="image",locator="museum",claim="shape"))
        self.assertEqual(variations.select(self.request,["b"],True)[0]["source"],"a")
        self.spec["comparisons"] = ["unverified"]
        with self.assertRaisesRegex(ValueError,"approved"):
            variations.select(self.request,[],True)

    def test_no_match_does_not_turn_into_evidence(self):
        self.spec.update(family="other")
        with self.assertRaisesRegex(ValueError,"fictional"):
            variations.select(self.request,[],True)
        self.spec["basis"] = "fictional"
        self.assertEqual(variations.select(self.request,[],True)[0]["mode"],"new-study")
