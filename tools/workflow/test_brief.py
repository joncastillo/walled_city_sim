import json
import unittest

from brief import brief, options


def row(key,target=None,status="open"):
    return dict(id=key,target=target,status=status,kind="layout",phase=None,blocker="Check the source" if status=="blocked" else None)


class Brief(unittest.TestCase):
    def run_scan(self, *args):
        items = [row("c","10"),row("b","1","blocked"),row("a","1"),row("d"),row("e","1","working")]
        return brief(items,**options(("--brief",*args)))

    def test_exact_scope(self):
        result = self.run_scan("--target","1","--limit","1")
        self.assertEqual(result["states"],{"open":1,"blocked":1,"working":1})
        self.assertEqual((result["outside"],result["remaining"],result["after"]),(2,2,"a"))
        self.assertNotIn("phase",result["tasks"][0])
        other = self.run_scan("--target","1","--target","10","--after",result["after"])
        self.assertEqual([r["id"] for r in other["tasks"]],["b","c","e"])
        self.assertNotIn("after",other)
        self.assertEqual(other["tasks"][0]["blocker"],"Check the source")

    def test_no_fallback(self):
        self.assertEqual(self.run_scan("--target","x")["tasks"],[])
        self.assertEqual(self.run_scan("--task","missing")["in_scope"],0)
        self.assertEqual(self.run_scan("--task","d")["tasks"][0]["id"],"d")
        self.assertEqual(self.run_scan("--status","blocked")["in_scope"],5)
        self.assertEqual(len(self.run_scan("--status","blocked")["tasks"]),1)

    def test_reject_unsafe_filter(self):
        for args in [("--target",""),("--limit","0"),("--limit","100"),("--task","a","--target","1"),
                     ("--after",),("--mystery","yes"),("--status","open","--status","working")]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                self.run_scan(*args)

    def test_short_report_preserves_total(self):
        rows = [row(str(n),"room") for n in range(500)]
        result = brief(rows,**options(["--brief"]))
        self.assertLess(len(json.dumps(result)),len(json.dumps(rows))//25)
        self.assertEqual(len(result["tasks"])+result["remaining"],len(rows))
