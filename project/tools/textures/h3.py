"""Paint an image with P-H3-Image through the local ComfyUI.

python tools/textures/h3.py guide.png --prompt "Edit <Picture 1>. ..." [--reference photo.png]
Refer to the guide as <Picture 1> and the reference as <Picture 2> in the prompt.
For an original portrait, omit both images:
python tools/textures/h3.py --text-only --prompt "..." --seed 702019 --size 1216 1344
"""
import argparse
import json
import shutil
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

from PIL import Image

SIGMAS = "1.0, 0.984753, 0.967905, 0.951688, 0.925372, 0.881923, 0.810083, 0.528718, 0.0"


def graph(images, prompt, size, seed):
    def node(kind, **inputs):
        return {"class_type": kind, "inputs": inputs}
    nodes = {
        "model": node("UNETLoader", unet_name="p-h3-image_w4a8.safetensors", weight_dtype="default"),
        "clip": node("CLIPLoader", clip_name="p-h3-image_text_encoder_w4a8.safetensors", type="minimax", device="default"),
        "vae": node("VAELoader", vae_name="p-h3-image_vae_int8_convrot.safetensors"),
        "edit": node("PH3ImageConditioning", clip=["clip", 0], vae=["vae", 0], width=size[0], height=size[1], prompt=prompt),
        "shift": node("MiniMaxH3SigmaShift", model=["model", 0], shift_video=1.0, shift_audio=1.0),
        "guider": node("BasicGuider", model=["shift", 0], conditioning=["edit", 0]),
        "sampler": node("KSamplerSelect", sampler_name="er_sde"),
        "noise": node("RandomNoise", noise_seed=seed),
        "sigmas": node("ManualSigmas", sigmas=SIGMAS),
        "sample": node("SamplerCustomAdvanced", noise=["noise", 0], guider=["guider", 0], sampler=["sampler", 0],
                       sigmas=["sigmas", 0], latent_image=["edit", 1]),
        "decode": node("VAEDecode", samples=["sample", 0], vae=["vae", 0]),
        "save": node("SaveImage", images=["decode", 0], filename_prefix="h3/paint"),
    }
    for n, name in enumerate(images, 1):
        nodes[f"picture{n}"] = node("LoadImage", image=name)
        nodes["edit"]["inputs"][f"images.image_{n}"] = [f"picture{n}", 0]
    return nodes


def fit(size):
    """Round to the multiple of 32 used in the tested runs."""
    return tuple(max(32, round(edge / 32) * 32) for edge in size)


def call(url, data=None, kind="application/json"):
    with urllib.request.urlopen(urllib.request.Request(url, data, {"Content-Type": kind}), timeout=60) as reply:
        return reply.read()


def upload(base, path):
    mark = uuid.uuid4().hex
    head = f'--{mark}\r\nContent-Disposition: form-data; name="image"; filename="h3-{mark}{path.suffix}"\r\n\r\n'
    body = head.encode() + path.read_bytes() + f"\r\n--{mark}--\r\n".encode()
    return json.loads(call(base + "/upload/image", body, "multipart/form-data; boundary=" + mark))["name"]


def paint(base, paths, prompt, size, seed, wait=1800):
    body = json.dumps({"prompt": graph([upload(base, p) for p in paths], prompt, size, seed)}).encode()
    job = json.loads(call(base + "/prompt", body))["prompt_id"]
    end = time.monotonic() + wait
    while time.monotonic() < end:
        entry = json.loads(call(f"{base}/history/{job}")).get(job)
        if entry:
            if not entry["status"]["completed"]:
                raise SystemExit("ComfyUI error: " + json.dumps(entry["status"])[:1500])
            image = entry["outputs"]["save"]["images"][0]
            return call(base + "/view?" + urllib.parse.urlencode(image))
        time.sleep(1)
    raise SystemExit("Timed out waiting for the ComfyUI queue")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("guide", nargs="?", type=Path, help="Image or UV guide to paint")
    mode.add_argument("--text-only", action="store_true", help="Create an original image without a guide")
    parser.add_argument("--reference", type=Path, help="Photo showing the material")
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--source", default="", help="Photo credit or URL")
    parser.add_argument("--size", type=int, nargs=2, metavar=("WIDTH", "HEIGHT"))
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--out", type=Path, default=Path(".local/h3"))
    parser.add_argument("--port", type=int, default=8188)
    args = parser.parse_args(argv)
    if args.text_only:
        if args.reference:
            parser.error("--reference needs a guide. Remove both image inputs for --text-only.")
        size = fit(args.size or (1216, 1344))
        label = "text"
    else:
        with Image.open(args.guide) as im:
            size = fit(args.size or im.size)
        label = args.guide.stem
    pictures = [p for p in (args.guide, args.reference) if p]
    data = paint(f"http://127.0.0.1:{args.port}", pictures, args.prompt, size, args.seed)
    folder = args.out / f"{label}-{time.strftime('%Y%m%d-%H%M%S')}-{args.seed}"
    folder.mkdir(parents=True)
    (folder / "output.png").write_bytes(data)
    for name, path in zip(("guide", "reference"), pictures):
        shutil.copyfile(path, folder / (name + path.suffix))
    (folder / "settings.json").write_text(json.dumps(dict(
        model="p-h3-image_w4a8", prompt=args.prompt, seed=args.seed, size=size, source=args.source), indent=2))
    if args.text_only:
        (folder / "workflow.json").write_text(json.dumps(graph([], args.prompt, size, args.seed), indent=2))
    print(folder / "output.png")


if __name__ == "__main__":
    main()
