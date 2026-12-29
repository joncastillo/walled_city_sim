"""Run with python tools/textures/test_h3.py. No model server required."""
import json
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import h3


class PortraitTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.out = Path(temp.name)
        self.command = ["--out", temp.name, "--prompt", "Neutral portrait", "--seed", "702019"]

    def run_cli(self, *args):
        replies = [b'{"prompt_id":"job"}', json.dumps({
            "job": {"status": {"completed": True}, "outputs": {"save": {"images": [{"filename": "out.png"}]}}}
        }).encode(), b"result"]
        output = StringIO()
        with patch.object(h3, "call", side_effect=replies) as call, redirect_stdout(output):
            h3.main([*self.command, *args])
        self.assertEqual(call.call_count, 3)
        graph = json.loads(call.call_args_list[0].args[1])["prompt"]
        image = Path(output.getvalue().strip())
        self.assertEqual(image.read_bytes(), b"result")
        return image.parent, graph

    def test_original_has_no_starting_image(self):
        with patch.object(h3, "upload") as upload:
            folder, graph = self.run_cli("--text-only")
        upload.assert_not_called()
        self.assertFalse(any(n["class_type"] == "LoadImage" for n in graph.values()))
        self.assertEqual(json.loads((folder / "workflow.json").read_text()), graph)
        self.assertEqual(graph["noise"]["inputs"]["noise_seed"], 702019)
        edit = graph["edit"]["inputs"]
        self.assertEqual((edit["width"], edit["height"]), (1216, 1344))
        self.assertFalse(any(key.startswith("images.") for key in edit))

    def test_text_size(self):
        _, graph = self.run_cli("--text-only", "--size", "768", "1024")
        edit = graph["edit"]["inputs"]
        self.assertEqual((edit["width"], edit["height"]), (768, 1024))

    def test_guided_edit_keeps_picture_order_and_size(self):
        guide = self.out / "head.png"
        reference = self.out / "side.png"
        guide.write_bytes(b"head")
        reference.write_bytes(b"side")
        with patch.object(h3.Image, "open") as opened, patch.object(h3, "upload", side_effect=["a", "b"]) as upload:
            opened.return_value.__enter__.return_value.size = (1026, 993)
            folder, graph = self.run_cli(str(guide), "--reference", str(reference))
        self.assertEqual([c.args[1] for c in upload.call_args_list], [guide, reference])
        edit = graph["edit"]["inputs"]
        self.assertEqual((edit["width"], edit["height"]), (1024, 992))
        for n, name in enumerate(("a", "b"), 1):
            key, _ = edit[f"images.image_{n}"]
            self.assertEqual(graph[key]["inputs"]["image"], name)
        self.assertEqual((folder / "guide.png").read_bytes(), b"head")
        self.assertEqual((folder / "reference.png").read_bytes(), b"side")

    def test_ambiguous_input_never_starts_a_job(self):
        for args in ([], ["--text-only", "old.png"], ["--text-only", "--reference", "old.png"]):
            with self.subTest(args=args), patch.object(h3, "call") as call, redirect_stderr(StringIO()):
                with self.assertRaises(SystemExit) as error:
                    h3.main([*self.command, *args])
                self.assertEqual(error.exception.code, 2)
                call.assert_not_called()


if __name__ == "__main__":
    unittest.main()
