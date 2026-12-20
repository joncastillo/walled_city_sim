"""One searchable snapshot. Reuse it for single queries or a batch."""
from contextlib import closing
from collections import Counter, defaultdict
import json
import math
import re
import sqlite3
from time import perf_counter

import numpy as np

import captions
from encoder import ENCODER, Encoder


def words(text):
    return set(re.findall(r"\w+", text.casefold()))


class SearchIndex:
    def __init__(self, path, semantic=False):
        started = perf_counter()
        self.encoder = None
        self.caption_vectors = None
        with closing(sqlite3.connect(path)) as db:
            entries = db.execute("SELECT record,data FROM studies JOIN vectors USING(digest) WHERE encoder=? ORDER BY id", (ENCODER,)).fetchall()
            if not entries:
                raise ValueError("Build the reference index first")
            self.rows = [json.loads(record) for record, _ in entries]
            self.images = np.stack([np.frombuffer(blob, dtype=np.float32) for _, blob in entries])
            if semantic:
                descriptions, self.caption_vectors = captions.load(db, self.rows)
                for row, description in zip(self.rows, descriptions):
                    row["generated_caption"] = description
        self.labels = [words(r["object"] + " " + r["photo_name"]) for r in self.rows]
        self.frequency = Counter(word for label in self.labels for word in label)
        self.by_crop = defaultdict(list)
        for row in self.rows:
            self.by_crop[row["digest"]].append(row)
        self.load_seconds = perf_counter() - started

    def search(self, text="", image=None, limit=5):
        terms = words(text or "")
        if not terms and not image:
            raise ValueError("Supply text, an image, or both")
        if not isinstance(limit, int) or limit < 1:
            raise ValueError("limit must be a positive integer")
        start = perf_counter()
        if image and self.encoder is None:
            self.encoder = Encoder()
        loaded = perf_counter()
        image_query = self.encoder.encode([image])[0] if image else None
        caption_query = captions.embed(text)[0] if terms and self.caption_vectors is not None else None
        encoded = perf_counter()
        signals = []
        if terms:
            weights = {t: math.log1p(len(self.rows) / (1 + self.frequency[t])) for t in terms}
            total = sum(weights.values())
            signals.append(np.array([sum(weights[t] for t in terms & label) / total for label in self.labels]))
        if caption_query is not None:
            signals.append(self.caption_vectors @ caption_query)
        if image_query is not None:
            signals.append(self.images @ image_query)
        scores = np.mean(signals, axis=0)
        hits = []
        seen = set()
        for i in np.argsort(-scores, kind="stable"):
            if image_query is None and caption_query is None and scores[i] <= 0:
                break
            row = self.rows[i]
            if row["digest"] in seen:
                continue
            seen.add(row["digest"])
            related = self.by_crop[row["digest"]]
            hits.append(dict(row, retrieval_score=round(float(scores[i]), 4),
                             study_ids=[r["id"] for r in related],
                             components=sorted({r["component"] for r in related if r.get("component")})))
            if len(hits) == limit:
                break
        timings = {"encoder_load": loaded - start, "encode": encoded - loaded,
                   "lookup": perf_counter() - encoded}
        return hits, timings
