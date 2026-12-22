import hashlib
import io
import json
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

import model
import shared
from progress import build, build_map


def glb(doc, binary):
    text = model.pad(json.dumps(doc).encode(), b" ")
    return (b"glTF" + struct.pack("<II", 2, 28 + len(text) + len(binary)) + struct.pack("<I", len(text)) + b"JSON"
            + text + struct.pack("<I", len(binary)) + b"BIN\0" + binary)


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


    def test_models(self):
        texture = io.BytesIO()
        Image.effect_noise((2048, 1024), 80).convert("RGB").save(texture, "PNG")
        picture = model.pad(texture.getvalue(), b"\0")
        views = [{"buffer": 0, "byteOffset": 0, "byteLength": len(texture.getvalue())},
                 {"buffer": 0, "byteOffset": len(picture), "byteLength": 5}]
        doc = {"asset": {"version": "2.0"}, "buffers": [{"byteLength": len(picture) + 8}], "bufferViews": views,
               "images": [{"bufferView": 0, "mimeType": "image/png"}]}
        source = glb(doc, picture + b"shape\0\0\0")
        small = model.shrink(source)
        self.assertLess(len(small), len(source) / 2)
        self.assertEqual(struct.unpack_from("<I", small, 8)[0], len(small))
        size = struct.unpack_from("<I", small, 12)[0]
        result, binary = json.loads(small[20:20 + size]), small[28 + size:]
        self.assertEqual(result["buffers"][0]["byteLength"], len(binary))
        parts = [binary[v["byteOffset"]:v["byteOffset"] + v["byteLength"]] for v in result["bufferViews"]]
        self.assertEqual(Image.open(io.BytesIO(parts[0])).size, (1024, 512))
        self.assertEqual(result["images"][0]["mimeType"], "image/jpeg")
        self.assertEqual(parts[1], b"shape")
        for bad in (b"not a model", glb({"images": [{"uri": "https://example.com/a.png"}]}, b"")):
            with self.assertRaises(ValueError):
                model.shrink(bad)
        with tempfile.TemporaryDirectory() as tmp:
            board = Path(tmp)
            Image.new("RGB", (32, 32)).save(board / "front.png")
            (board / "shape.glb").write_bytes(source)
            (board / "batch.json").write_text(json.dumps([{
                "id": "model-1", "key": "phone", "group": "Models", "title": "Phone",
                "shot": {"view": "Front", "stage": "Shape", "src": str(board / "front.png"),
                         "glb": str(board / "shape.glb"), "model": "Hunyuan3D 2.1"}}]))
            build(board, board / "batch.json")
            event = json.loads((board / "attempts.json").read_text())[0]
            self.assertEqual((board / event["shot"]["glb"]).read_bytes(), small)
            with patch.object(shared.service, "upload") as upload, patch.object(shared.service, "query"):
                shared.publish(board, [event])
            self.assertEqual([c.args[1] for c in upload.call_args_list],
                             [Path(event["shot"][k]).stem for k in ("src", "glb")])
            files = {hashlib.sha256(d).hexdigest(): d for d in (small, (board / event["shot"]["src"]).read_bytes())}
            old = json.loads(json.dumps(event))
            old["shot"]["glb"] = ".local/shape.glb"
            rows = [None, {"rows": [[json.dumps(event)], [json.dumps(old)]]}]
            with patch.object(shared.service, "query", return_value=rows), \
                    patch.object(shared.service, "download", side_effect=files.__getitem__):
                new, kept = shared.fetch(board / "host")
            self.assertEqual((board / "host" / new["shot"]["glb"]).read_bytes(), small)
            self.assertNotIn("glb", kept["shot"])
            self.assertEqual(kept["shot"]["model"], "Hunyuan3D 2.1")


if __name__ == "__main__":
    unittest.main()
