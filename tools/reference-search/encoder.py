"""Local inference only. The pinned revision also identifies cached vectors."""
import numpy as np

MODEL = "facebook/dinov2-base"
REVISION = "f9e44c814b77203eaa57a6bdbbd535f21ede1415"
ENCODER = MODEL + "@" + REVISION + ":rgb-v1"


class Encoder:
    def __init__(self):
        import torch
        from transformers import AutoImageProcessor, AutoModel

        self.torch = torch
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        if self.device == "cpu":
            torch.set_num_threads(min(4, torch.get_num_threads()))
        options = dict(revision=REVISION, local_files_only=True)
        self.processor = AutoImageProcessor.from_pretrained(MODEL, **options)
        self.model = AutoModel.from_pretrained(MODEL, **options).eval().to(self.device)

    def encode(self, paths):
        from PIL import Image, ImageOps

        images = []
        for path in paths:
            with Image.open(path) as image:
                images.append(ImageOps.exif_transpose(image).convert("RGB"))
        inputs = self.processor(images=images, return_tensors="pt").to(self.device)
        with self.torch.inference_mode():
            cls = self.model(**inputs).last_hidden_state[:, 0]
            vectors = self.torch.nn.functional.normalize(cls, dim=1)
        return vectors.cpu().numpy().astype(np.float32)
