import json
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from progress import build, build_map


class PrivateReview(unittest.TestCase):
    def test_map_credits_and_optional_cuts(self):
        with tempfile.TemporaryDirectory() as tmp:
            board = Path(tmp)
            build_map(board)
            page = board / "wing-map.html"
            guide = page.read_text()
            for credit in ("unnamed resident", "Hitomi Terasawa", "Greg Jensen", "Adolfo Arranz"):
                self.assertIn(credit, guide)
            self.assertNotIn("../../public/", guide)
            self.assertNotIn("wing-rooms.jpg", guide)
            for image in ("study-3.png", "grand-panorama-1.jpg", "arranz.jpg"):
                self.assertTrue((board / "references" / image).is_file())
            self.assertTrue((board / "footprint.svg").is_file())
            Image.new("RGB", (12, 25)).save(board / "wing-rooms.jpg")
            build_map(board)
            self.assertIn('href="wing-rooms.jpg"', page.read_text())
            self.assertIn("Walled City Sim model", page.read_text())

    def test_archive_and_new_cameras(self):
        with tempfile.TemporaryDirectory() as tmp:
            board = Path(tmp)
            original = board / "initial.jpg"
            Image.new("RGB", (24, 10), "green").save(original)
            (board / "data.json").write_text(json.dumps([{
                "key": "passage2", "title": "Corridor", "level": 2, "status": "Done",
                "frames": [{"phase": "original", "files": [None, original.name]}],
            }]))
            build(board)

            def row():
                return json.loads((board / "gallery.json").read_text())[0]

            self.assertEqual(row()["status"], "Pending")
            self.assertEqual(row()["placement"], "Done")
            self.assertEqual(len(row()["shots"]), 1)
            self.assertIsNone(row()["shots"][0]["score"])
            path = board / "batch.json"
            sample = board / "capture.jpg"
            ref = {"stage": "P38 / Rail", "src": str(original)}
            for n, view in enumerate(["Rail", "Rail", "Landing"]):
                Image.new("RGB", (32, 32), ("red", "green", "blue")[n]).save(sample)
                path.write_text(json.dumps([{
                    "id": f"event-{n}", "key": "passage2", "refs": [ref],
                    "status": "Processing" if n < 2 else "Done",
                    "shot": {"view": view, "stage": f"Pass {n}", "src": str(sample), "score": n},
                }]))
                build(board, path)
            build(board, path)
            state = row()
            self.assertEqual(state["status"], "Done")
            self.assertEqual(len(state["refs"]), 1)
            self.assertEqual(len(state["shots"]), 4)
            self.assertEqual(state["pair"], [s["src"] for s in state["shots"][1:3]])
            self.assertEqual(len(set(state["pair"])), 2)
            self.assertEqual(state["shots"][1]["score"], 0)
            for image in state["shots"] + state["refs"]:
                self.assertTrue((board / image["src"]).is_file())
                self.assertTrue((board / image["thumb"]).is_file())


if __name__ == "__main__":
    unittest.main()
