from copy import deepcopy
import json
import unittest

from scene import run
import storage
import test_workflow


class AdditiveImport(unittest.TestCase):
    setUp = test_workflow.Workflow.setUp
    put = test_workflow.Workflow.put

    def setup_tree(self):
        self.path = self.home / "tree.json"
        self.path.write_text(json.dumps([dict(id="demo/old", kind="object", name="Keep me")]))
        run("hierarchy", "load", "demo", str(self.path))
        run("hierarchy", "register", "demo/old", "demo")
        return [
            dict(id="demo/lot", kind="building", name="Lot"),
            dict(id="demo/lot/roof", parent="demo/lot", kind="roof", name="Roof", level=11),
            dict(id="demo/lot/roof/rail", parent="demo/lot/roof", kind="fixture", name="Rail",
                 draft="prop", module="rails.ts"),
        ]

    def extend(self, data):
        self.path.write_text(json.dumps(data))
        return run("hierarchy", "extend", "demo", str(self.path))

    def test_repeats_and_large_batch(self):
        data = self.setup_tree()
        old = run("hierarchy", "tree", "demo/old")
        data.extend(dict(data[-1], id="demo/lot/roof/rail-" + str(i)) for i in range(76))
        self.assertEqual(self.extend(data), dict(nodes=79, objects=77))
        self.assertEqual(self.extend(data), dict(nodes=0, objects=0))
        self.assertEqual(run("hierarchy", "tree", "demo/old"), old)
        self.assertEqual(len(run("hierarchy", "tree", "demo/lot")), 79)
        rail = data[2]["id"]
        with storage.connect() as db:
            row = db.execute("""select n.object, o.status, i.kind, i.owner, o.component
 from nodes n join objects o on o.id=n.object join inventory i on i.object=o.id where n.id=?""",
                             (rail,)).fetchone()
            self.assertEqual(tuple(row), (rail, "draft", "prop", data[1]["id"], "rails.ts"))

    def test_refuses_reassignment_or_bad_parents(self):
        data = self.setup_tree()
        self.extend(data)
        before = run("hierarchy", "tree", "demo")
        for change in (dict(name="Other"), dict(draft="person"), dict(parent="demo/old"),
                       dict(id="other/lot/roof/rail"), dict(id="demo/lot/roof/.."),
                       dict(module="different.ts"), dict(object="demo/old")):
            edited = deepcopy(data)
            edited[2].update(change)
            with self.assertRaises(ValueError):
                self.extend(edited)
        with self.assertRaises(ValueError):
            self.extend([data[0], data[0]])
        with self.assertRaisesRegex(ValueError, "parent"):
            self.extend([dict(id="demo/missing/item", parent="demo/missing", kind="object", name="Loose")])
        self.assertEqual(before, run("hierarchy", "tree", "demo"))

    def test_no_adoption_of_detached_objects(self):
        data = self.setup_tree()
        self.put("objects", id=data[-1]["id"], scene="demo", description="Other maker")
        with self.assertRaises(ValueError):
            self.extend(data)
        self.assertEqual(len(run("hierarchy", "tree", "demo")), 2)
