"""Store matched views, capture missing frames and prepare compact checker pairs."""

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import sys
from contextlib import closing
from tempfile import TemporaryDirectory, NamedTemporaryFile

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT.parent / "tools/workflow"))
import storage

CACHE = Path(os.getenv("SCENE_SCREENSHOTS", ROOT / ".local/screenshots")) / "studies"
RUNNER = Path(__file__).with_suffix(".mjs")


def revision():
    # Index object IDs cover clean files. Hash only dirty and new files on disk.
    host = "apps-project components engine-project game materials public world index.html vite.config.ts tools-project/shared-source.mjs tools-project/realism/study.mjs".split()
    paths = ["apps", "engine", "package-lock.json", *("project/" + path for path in host)]
    repo = ROOT.parent

    def git(*args):
        return subprocess.check_output(["git", *args, "-z", "--", *paths], cwd=repo)

    result = hashlib.sha256(git("ls-files", "--stage"))
    dirty = git("diff-files", "--name-only") + git(
        "ls-files", "--others", "--exclude-standard"
    )
    for name in sorted(set(dirty.split(b"\0")) - {b""}):
        path = repo / os.fsdecode(name)
        result.update(name + b"\0")
        result.update(storage.digest(path).encode() if path.is_file() else b"missing")
    result.update(Path(__file__).read_bytes())
    result.update(os.getenv("CHROMIUM_PATH", "chrome").encode())
    return result.hexdigest()


def numbers(values, count):
    if (
        not isinstance(values, list)
        or len(values) != count
        or not all(type(n) in (int, float) and math.isfinite(n) for n in values)
    ):
        raise ValueError(f"Expected {count} finite numbers")
    return values


def bounds(box):
    x, y, w, h = numbers(box, 4)
    if min(x, y) < 0 or min(w, h) <= 0 or x + w > 1.000001 or y + h > 1.000001:
        raise ValueError("Crop outside frame")
    return box


def save_view(db, key, config):
    config = dict(config)
    box = config.pop("box", None)
    camera = dict(time="day", tier="high", block=False, size=[1280, 720])
    if set(config) - set(camera) - {"position", "target", "fov"}:
        raise ValueError("Unknown camera option")
    camera.update(config)
    if (
        camera["tier"] not in ("low", "mid", "high")
        or camera["time"] not in ("day", "night")
        or type(camera["block"]) != bool
    ):
        raise ValueError("Invalid tier, time or block")
    if (
        numbers(camera["position"], 3) == numbers(camera["target"], 3)
        or not 0 < numbers([camera["fov"]], 1)[0] < 180
    ):
        raise ValueError("Invalid pose")
    if not all(type(n) == int and 2 <= n <= 4096 for n in numbers(camera["size"], 2)):
        raise ValueError("Invalid viewport")
    row = db.execute("select box,candidate from cutouts where id=?", (key,)).fetchone()
    if not row or row["candidate"]:
        raise ValueError("Unknown cutout or pending review")
    if box == "reference":
        box = json.loads(row["box"] or "null")
    db.execute(
        """insert into capture_views(cutout,camera,box) values(?,?,?)
      on conflict(cutout) do update set camera=excluded.camera,box=excluded.box,updated=CURRENT_TIMESTAMP""",
        (key, json.dumps(camera, sort_keys=True), json.dumps(bounds(box))),
    )


def render(requests):
    if not os.getenv("SCENE_URL"):
        raise ValueError(
            "Uncached views require SCENE_URL for this checkout's existing dev server"
        )
    subprocess.run(
        ["node", str(RUNNER)],
        input=json.dumps(requests),
        text=True,
        cwd=ROOT,
        check=True,
    )


def photo_keys(db, photo):
    keys = [
        row[0]
        for row in db.execute(
            "select id from cutouts where photo=? order by id", (photo,)
        )
    ]
    if not keys:
        raise ValueError("No cutouts for this photo")
    return keys


def validate(path, camera):
    ratio = 0.75 if camera["tier"] == "low" else 1
    size = [math.floor(n * ratio) for n in camera["size"]]
    try:
        with Image.open(path) as im:
            im.verify()
            return im.size == tuple(size)
    except (OSError, SyntaxError):
        return False


def frames(cameras, rev, refresh):
    CACHE.mkdir(parents=True, exist_ok=True)
    paths = {}
    with TemporaryDirectory(dir=CACHE) as temp:
        missing = []
        for raw in cameras:
            camera = json.loads(raw)
            name = hashlib.sha256((raw + rev).encode()).hexdigest() + ".png"
            paths[raw] = CACHE / name
            if refresh or not validate(paths[raw], camera):
                missing.append(dict(camera=camera, file=str(Path(temp) / name)))
        if missing:
            render(missing)
            if revision() != rev:
                raise ValueError("Scene changed during capture. Retry.")
            for item in missing:
                src = Path(item["file"])
                if not validate(src, item["camera"]):
                    raise ValueError("Invalid frame")
                src.replace(CACHE / src.name)
    return paths, len(missing)


def store_image(image, folder):
    with NamedTemporaryFile(dir=folder, delete=False) as tmp:
        image.save(tmp, "PNG")
    path = Path(tmp.name)
    dest = folder / (storage.digest(path) + ".png")
    if dest.exists() and storage.digest(dest) == dest.stem:
        path.unlink()
    else:
        path.replace(dest)
    return dest


def pair(frame, row, limit):
    reference = storage.locate(row["path"])
    with Image.open(reference) as src:
        ref = ImageOps.exif_transpose(src).convert("RGB")
    x, y, w, h = bounds(json.loads(row["box"]))
    width, height = frame.size
    crop = frame.crop(
        (
            math.floor(x * width),
            math.floor(y * height),
            min(width, math.ceil((x + w) * width)),
            min(height, math.ceil((y + h) * height)),
        )
    ).convert("RGB")
    render_path = store_image(crop, storage.HOME / "renders")
    for image in [ref, crop]:
        image.thumbnail((limit, limit), Image.Resampling.LANCZOS)
    board = Image.new(
        "RGB", (ref.width + 4 + crop.width, max(ref.height, crop.height)), (32, 32, 32)
    )
    board.paste(ref, (0, (board.height - ref.height) // 2))
    board.paste(crop, (ref.width + 4, (board.height - crop.height) // 2))
    return render_path, store_image(board, CACHE)


def comparison(db, frame, row, key):
    cached = db.execute(
        """select a.id,a.path,a.hash,p.pair_hash from capture_pairs p
         join assets a on p.render=a.id where frame_hash=? and box=? and reference_hash=?
         and edge=? and a.status='ready'""",
        key,
    ).fetchone()
    if cached:
        board = CACHE / (cached["pair_hash"] + ".png")
        render_path = storage.locate(cached["path"])
        if (
            board.is_file()
            and render_path.is_file()
            and storage.digest(board) == cached["pair_hash"]
            and storage.digest(render_path) == cached["hash"]
        ):
            return cached["id"], board
    render_path, board = pair(frame, row, key[-1])
    with db:
        aid = storage.asset(db, render_path)
        db.execute(
            "insert or replace into capture_pairs values(?,?,?,?,?,?)",
            (*key, aid, board.stem),
        )
    return aid, board


def capture(db, keys, limit=512, refresh=False):
    if not 64 <= limit <= 2048:
        raise ValueError("Use a checker edge between 64 and 2048")
    groups = {}
    for key in dict.fromkeys(keys):
        row = db.execute(
            """select v.*,a.path,a.hash from capture_views v join cutouts c on v.cutout=c.id
            join assets a on c.asset=a.id where v.cutout=? and a.status='ready'""",
            (key,),
        ).fetchone()
        if not row:
            raise ValueError(f"Missing camera or reference crop for {key}")
        if storage.digest(storage.locate(row["path"])) != row["hash"]:
            raise ValueError("Reference changed. Register the updated asset first.")
        groups.setdefault(row["camera"], []).append(row)
    rev = revision()
    paths, count = frames(groups, rev, refresh)
    results = []
    for camera, items in groups.items():
        frame_hash = storage.digest(paths[camera])
        with Image.open(paths[camera]) as frame:
            for row in items:
                key = (frame_hash, row["box"], row["hash"], limit)
                aid, board = comparison(db, frame, row, key)
                with db:
                    db.execute(
                        """insert or ignore into captures(cutout,render,camera,box,revision)
                      values(?,?,?,?,?)""",
                        (row["cutout"], aid, camera, row["box"], rev),
                    )
                results.append(dict(cutout=row["cutout"], render=aid, revision=rev, pair=str(board)))
    return dict(rendered=count, reused=len(paths) - count, results=results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    view = actions.add_parser("view")
    view.add_argument("--photo", action="store_true")
    view.add_argument("key")
    view.add_argument("config", type=json.loads)
    batch = actions.add_parser("capture")
    batch.add_argument("--photo", action="store_true")
    batch.add_argument("keys", nargs="+")
    batch.add_argument("--refresh", action="store_true")
    batch.add_argument("--edge", type=int, default=512)
    args = parser.parse_args()
    try:
        with closing(storage.connect()) as db, db:
            if args.action == "view":
                if args.photo and args.config.get("box") != "reference":
                    raise ValueError("Use reference boxes only for matched photos")
                db.execute("begin immediate")
                for key in photo_keys(db, args.key) if args.photo else [args.key]:
                    save_view(db, key, args.config)
            else:
                keys = (
                    [k for p in args.keys for k in photo_keys(db, p)]
                    if args.photo
                    else args.keys
                )
                print(json.dumps(capture(db, keys, args.edge, args.refresh)))
    except (
        KeyError,
        ValueError,
        OSError,
        subprocess.CalledProcessError,
    ) as error:
        sys.exit(str(error))
