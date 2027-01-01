import unittest
from choose import choose, plan


class ChoiceTests(unittest.TestCase):
    def test_site_always_wins(self):
        self.assertEqual(choose("a","chair","1",["site"],["other"],100)["mode"],"site")

    def test_fallback_and_replay(self):
        self.assertEqual(choose("a","chair","1",[],[],100)["mode"],"new-study")
        results = [choose("a","chair",str(i),[],["b","c"]) for i in range(1000)]
        self.assertTrue(600 < sum(r["mode"]=="comparison" for r in results) < 700)
        self.assertEqual(results,[choose("a","chair",str(i),[],["c","b"]) for i in range(1000)])

    def test_comparison_requires_approved_ready_asset(self):
        rules = {"percent":100,"families":{"chair":["approved","missing"]}}
        batch = [dict(object=k,family="chair",generation="1") for k in ("one","two")]
        def query(sql):
            return [("approved","{}"),("other","{}")] if "library" in sql else [("one","site")]
        picks = list(plan(batch,rules,query))
        self.assertEqual([r["source"] for r in picks],["site","approved"])
