"""Embed scene descriptions with Ollama."""
import json
from urllib.request import Request, urlopen

import numpy as np

TEXT = "qwen3-embedding:0.6b"
def api(endpoint, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    request = Request("http://127.0.0.1:11434/api/" + endpoint, data,
                      headers={"Content-Type": "application/json"})
    with urlopen(request, timeout=300) as response:
        return json.load(response)


def version():
    models = {m["name"]: m["digest"] for m in api("tags")["models"]}
    if TEXT not in models:
        raise ValueError(f"Install the local Ollama model {TEXT}")
    return "agent-caption-v1:" + models[TEXT]


def embed(text):
    values = api("embed", {"model": TEXT, "input": text})["embeddings"]
    array = np.asarray(values, dtype=np.float32)
    return array / np.linalg.norm(array, axis=1, keepdims=True)
