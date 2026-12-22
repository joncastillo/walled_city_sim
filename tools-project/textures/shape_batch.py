"""Dispatch one local GPU batch. Use an active scene worker and trusted private job folders."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
import time
from uuid import uuid4

from PIL import Image
import requests

from shape_models import h3_image, hunyuan

ROOT = Path(__file__).resolve().parents[2]
COMFY = "http://127.0.0.1:8188"
BATCH = 3


def scene(*args):
    result = subprocess.run([sys.executable, "tools/workflow/scene.py", *args],
                            cwd=ROOT, check=True, capture_output=True, text=True)
    return json.loads(result.stdout)


def stamp():
    return datetime.now(timezone.utc).isoformat()


def write(path, obj):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(obj, indent=2), encoding="utf8")
    temp.replace(path)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def prepare(path):
    spec = json.loads((path / "job.json").read_text(encoding="utf8"))
    if not spec.get("source") or not isinstance(spec.get("seed"), int):
        raise ValueError(f"{path.name}: supply a source ID and seed")
    if spec["phase"] not in ("hunyuan", "h3"):
        raise ValueError(f"{path.name}: unknown model")
    with Image.open(path / "masked.png") as im:
        im.verify()
    if spec["phase"] == "h3":
        signoff = json.loads((path / "approved.json").read_text(encoding="utf8"))
        if not signoff.get("checker") or len(set(signoff["views"])) < 2:
            raise ValueError(f"{path.name}: two independent views and checker required")
        for key in ("silhouette", "scale", "contact", "uv", "print_mask"):
            if signoff.get(key) is not True:
                raise ValueError(f"{path.name}: {key} still open")
        for key in ("mesh.glb", "clay.png", "masked.png"):
            if digest(path / key) != signoff.get(key):
                raise ValueError(f"{path.name}: {key} differs from review")
        if not spec.get("subject"):
            raise ValueError("Describe the surface")
    return spec


def choose(folder):
    # An interrupted prompt must be collected before starting a different batch.
    submitted = sorted(folder.glob("*/submitted.json"))
    for path in submitted:
        if not (path.parent / "result.json").exists():
            return [path.parent]
    groups = {"hunyuan": [], "h3": []}
    for job in sorted(folder.glob("*/job.json"), key=lambda f: (f.stat().st_mtime_ns, f.parent.name)):
        path = job.parent
        if (path / "result.json").exists():
            continue
        try:
            spec = prepare(path)
        except (KeyError, ValueError, OSError) as exc:
            print("Hold", path.name, exc, file=sys.stderr)
            continue
        groups[spec["phase"]].append(path)
    last = folder / "last.json"
    previous = json.loads(last.read_text())["phase"] if last.exists() else None
    first = "h3" if previous == "hunyuan" else "hunyuan"
    second = "hunyuan" if first == "h3" else "h3"
    return (groups[first] or groups[second])[:BATCH]


def fetch(endpoint):
    response = requests.get(COMFY + endpoint, timeout=20)
    response.raise_for_status()
    return response.json()


def busy():
    queue = fetch("/queue")
    return bool(queue["queue_running"] or queue["queue_pending"])


def upload(file, name):
    with file.open("rb") as stream:
        reply = requests.post(COMFY + "/upload/image", files={"image": (name, stream, "image/png")},
                              timeout=30)
    reply.raise_for_status()
    return reply.json()["name"]


def submit(path, spec):
    run = uuid4().hex
    photo = upload(path / "masked.png", run + "-masked.png")
    if spec["phase"] == "hunyuan":
        graph = hunyuan(photo, spec["seed"], "3d/" + run)
    else:
        clay = upload(path / "clay.png", run + "-clay.png")
        with Image.open(path / "clay.png") as image:
            graph = h3_image(clay, photo, spec["subject"], spec["seed"], "guides/" + run, image.size)
    write(path / "graph.json", graph)
    if busy():
        return None
    # A lost HTTP reply must never result in a duplicate generation.
    record = dict(client_id=run, phase=spec["phase"], started=stamp(), source=spec["source"],
                  input_hash=digest(path / "masked.png"))
    with (path / "submitted.json").open("x") as stream:
        json.dump(record, stream)
    response = requests.post(COMFY + "/prompt", json={"prompt": graph, "client_id": run}, timeout=40)
    response.raise_for_status()
    record["prompt_id"] = response.json()["prompt_id"]
    write(path / "submitted.json", record)
    return record


def collect(path, record):
    pid = record.get("prompt_id")
    if not pid:
        raise RuntimeError(f"Inspect ComfyUI history for client {record['client_id']} before retrying")
    started = time.monotonic()
    while True:
        result = fetch("/history/" + pid).get(pid)
        if result:
            break
        if time.monotonic() - started > 900:
            raise TimeoutError(f"Prompt {pid} still unresolved. Recheck history.")
        time.sleep(2)
    write(path / "history.json", result)
    if result["status"]["status_str"] != "success":
        write(path / "result.json", dict(**record, status="failed", finished=stamp()))
        raise RuntimeError(f"Failed prompt {pid}. See {path}/history.json")
    shape = record["phase"] == "hunyuan"
    key, kind, filename = ("9", "3d", "draft.glb") if shape else ("14", "images", "guide.png")
    output = result["outputs"][key][kind][0]
    response = requests.get(COMFY + "/view", params={k: output[k] for k in ("filename", "subfolder", "type")},
                            timeout=90)
    response.raise_for_status()
    if not response.content.startswith(b"glTF" if shape else b"\x89PNG"):
        raise ValueError("Invalid ComfyUI output")
    target = path / filename
    target.write_bytes(response.content)
    write(path / "result.json", dict(**record, status="ready", finished=stamp(), output=filename,
                                     digest=digest(target)))
    print("Ready", target, flush=True)


def dispatch(folder):
    if not choose(folder):
        print("No ready jobs")
        return
    try:
        while not scene("acquire", "gpu"):
            time.sleep(4)
        for path in choose(folder):
            scene("heartbeat")
            current = path / "submitted.json"
            if current.exists():
                record = json.loads(current.read_text())
            else:
                if busy():
                    print("ComfyUI busy, yielding the GPU")
                    break
                spec = prepare(path)
                print("Starting", spec["phase"], path.name, flush=True)
                record = submit(path, spec)
                if not record:
                    break
            collect(path, record)
            write(folder / "last.json", dict(phase=record["phase"], finished=stamp()))
    finally:
        scene("free", "gpu")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--run", action="store_true", help="Run one batch under the worker GPU lease")
    args = parser.parse_args()
    if not args.folder.is_dir():
        parser.error("Supply a local batch directory")
    try:
        if args.run:
            dispatch(args.folder)
        else:
            print(json.dumps([p.name for p in choose(args.folder)]))
    except subprocess.CalledProcessError as exc:
        sys.exit(exc.stderr or "Scene command failed")
