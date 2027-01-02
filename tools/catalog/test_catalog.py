"""Verify directory coverage, linked examples, aliases and terminal search."""
import json
import re
import unittest

from build import PREFIX, outputs, search
from indexer import MARK, OUTPUT, ROOT, before_marker, index, paths, program, tracked


class DirectoryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = index()
        cls.rows = {r["path"]:r for r in cls.data["files"]}
        cls.groups = {f["path"]:f for f in cls.data["folders"]}

    def test_complete(self):
        self.assertEqual({p for p in tracked() if program(p)},self.rows.keys())
        self.assertEqual(len(self.rows),len(self.data["files"]))
        self.assertEqual(self.groups.keys(),{r["folder"] for r in self.rows.values()})
        self.assertNotIn(OUTPUT,self.rows)
        self.assertFalse(any("fable-zone" in p for p in self.rows))

    def test_rebuild(self):
        for path,value in outputs(self.data):
            self.assertEqual(path.read_text("utf8"),value,str(path))
        source = (ROOT/OUTPUT).read_text("ascii")
        self.assertEqual(json.loads(source.removeprefix(PREFIX)),self.data)

    def test_hand_written_notes(self):
        note = "Use the "+MARK+" marker on its own line.\n"
        self.assertEqual(before_marker(note+MARK+"\n# Generated\n"),note)
        self.assertEqual(before_marker(note),note)

    def test_guides_and_examples(self):
        scripts = json.loads((ROOT/"package.json").read_text("utf8"))["scripts"]
        for group in self.groups.values():
            base = ROOT/group["path"]
            content = (base/"README.md").read_text("utf8").split(MARK+"\n")[-1]
            for path in re.findall(r"\]\(([^)]+)\)",content):
                self.assertTrue((base/path.split("#")[0]).is_file(),path)
            command = group["example"].removeprefix("cd project && ")
            if command.startswith("npm run "):
                self.assertIn(command.split()[2],scripts)
            elif command.startswith(("node ","python ")):
                start = ROOT/"project" if group["example"].startswith("cd project && ") else ROOT
                file = next(arg for arg in command.split()[1:] if not arg.startswith("-"))
                self.assertTrue((start/file).is_file(),command)

    def test_usage(self):
        for path,row in self.rows.items():
            self.assertTrue(row["description"].strip() and row["description"].isascii(),path)
            self.assertNotRegex(row["description"],r"(?i)(?:https?://|[CD]:[/\\]|\.local/|never )")
            if row["status"]=="Package":
                self.assertTrue(row["commands"][0].startswith("npm run "),path)
            if row["kind"]=="Alias":
                self.assertNotEqual(self.rows[row["redirect"]]["kind"],"Alias")
                self.assertEqual(row["status"],"Compatibility")
            if row["status"]=="Restricted":
                self.assertFalse(row.get("commands"))
            for source in row.get("links",[]):
                self.assertTrue((ROOT/source).is_file(),source)
                self.assertNotEqual(path,source)
                self.assertNotIn(source,[OUTPUT,"tools/catalog/descriptions.txt","project/tools/catalog/descriptions.txt"])

    def test_sources(self):
        match = paths(["tools/a/check-route.mjs","tools/a/road.py","tools/b/road.py"])
        self.assertEqual(list(match("tools/a/run.py","from road import area")),["tools/a/road.py"])
        self.assertEqual(list(match("tools/a/report.py","road.py.bak or check-route.mjs.old")),[])
        self.assertEqual(list(match("docs/file.md","[Check](../tools/a/check-route.mjs)")),["tools/a/check-route.mjs"])
        self.assertEqual(list(match("tools/a/road.py","import road")),[])

    def test_search(self):
        self.assertEqual(search(self.data,"CHECK-OBJECTS.mjs")[0]["path"],"project/tools/city/check-objects.mjs")
        self.assertEqual(search(self.data,"bake-surfaces.mjs")[0]["path"],"project/tools/lighting/bake-surfaces.mjs")
        self.assertEqual(search(self.data,"npm run check:worn")[0]["path"],"tools/scene-checks/check-worn.mjs")
        self.assertEqual(search(self.data,"nonsense-without-a-match"),[])


if __name__=="__main__":
    unittest.main()
