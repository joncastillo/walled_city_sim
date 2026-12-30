"""Bounded indexing batches. Never hold a database lock during inference."""

import os
import signal
import importlib.util
import secrets
import sys
import time
import jobs
import storage
import vectors
import picture_text

WHERE = "kind=? and digest=? and model=? and version=?"


def check(db, token):
    if any((root / ".local/STOP").exists() for root in (storage.MAIN, storage.ROOT)):
        raise ValueError("Stopped")
    if token:
        _, run, cfg = jobs.session(db, token)
        jobs.guard(db, run, cfg)


def claim(db, cfg, lease, unavailable, assets=None, kinds=None):
    with db:
        db.execute("begin immediate")
        check(db, lease)
        capacity = cfg["max_concurrent_gpu_jobs"]
        if db.execute(
            "select 1 from index_jobs where author is null and token is not null and until>unixepoch()"
        ).fetchone():
            return None
        if (
            db.execute("select count(*) from queue where resource='gpu'").fetchone()[0]
            >= capacity
        ):
            return None
        _, pending = vectors.state(db, cfg, assets)
        if kinds is not None:
            pending = {k: r for k, r in pending.items() if k[0] in kinds}
        if assets is not None:
            pending = {k: r for k, r in pending.items() if k[0] not in unavailable}
        pending = {
            k: r for k, r in pending.items() if k[0] != "vision" or k[2] != "agent"
        }
        if not pending:
            return None
        # Finish batches of a single model together. Vision changes the text input.
        for kind in ("image", "vision", "ocr", "text"):
            batch = [(key, row) for key, row in pending.items() if key[0] == kind]
            if batch:
                break
        if kind not in unavailable:
            if kind in ("vision", "ocr") or batch[0][1]["retry"]:
                batch = batch[:1]
            else:
                batch = [item for item in batch[:8] if not item[1]["retry"]]
        token = secrets.token_hex(16)
        db.executemany(
            """insert into index_jobs(kind,digest,model,version,token,until)
            values(?,?,?,?,?,unixepoch()+600) on conflict do update set
            token=excluded.token,until=excluded.until""",
            [(*key, token) for key, _ in batch],
        )
        return token, batch


def complete(db, token, batch, results, error=None):
    with db:
        db.execute("begin immediate")
        for (key, row), value in zip(batch, results, strict=True):
            if not db.execute(
                "select 1 from index_jobs where " + WHERE + " and token=?",
                (*key, token),
            ).fetchone():
                continue
            if error:
                db.execute(
                    """update index_jobs set token=null,attempts=attempts+1,error=?,
                    until=unixepoch()+case attempts when 0 then 15 else 60 end where """
                    + WHERE,
                    (error, *key),
                )
                continue
            if key[0] in ("vision", "ocr"):
                db.execute(
                    "insert or replace into image_descriptions(digest,model,version,caption) values(?,?,?,?)",
                    (*key[1:], value),
                )
            else:
                vectors.save(db, key, value)
            db.execute("delete from index_jobs where " + WHERE, key)


class Models:
    def __init__(self):
        self.image = None
        self.ocr = None
        self.unavailable = {}

    def refresh(self, db, cfg):
        path = str(storage.ROOT / "tools/reference-search")
        if path not in sys.path:
            sys.path.insert(0, path)
        self.unavailable.clear()
        for kind in ("vision", "image", "text"):
            model = cfg[kind + "_model"]
            if not model or (kind == "vision" and model == "agent"):
                continue
            try:
                if kind == "vision":
                    import vision

                    version = vision.version(model)
                elif kind == "text":
                    import captions

                    captions.TEXT = model
                    version = captions.version()
                else:
                    import encoder

                    if model != encoder.MODEL:
                        raise ValueError("Use the pinned DINOv2 image model")
                    version = encoder.ENCODER
                    for package in ("torch", "transformers"):
                        if not importlib.util.find_spec(package):
                            raise ImportError("Install " + package)
                with db:
                    db.execute(
                        """insert into index_versions values(?,?,?)
                        on conflict(kind,model) do update set version=excluded.version
                        where version != excluded.version""",
                        (kind, model, version),
                    )
            except Exception as exc:
                self.unavailable[kind] = message(exc)

    def encode(self, batch):
        kind, _, model, _ = batch[0][0]
        if kind == "text":
            import captions

            captions.TEXT = model
            values = captions.embed([row["description"] for _, row in batch])
        else:
            paths = [storage.locate(row["path"], row["image"]) for _, row in batch]

            def validate():
                for path, (key, _) in zip(paths, batch):
                    if storage.digest(path) != key[1]:
                        raise ValueError("Register changed assets first")

            validate()
            if kind == "ocr":
                if self.ocr is None:
                    self.ocr = picture_text.scanner()
                result = picture_text.recognise(paths[0], self.ocr)
                validate()
                return [picture_text.pack(result)]
            if kind == "vision":
                import vision

                result = vision.describe(paths[0], model)
                validate()
                return [result]
            if self.image is None:
                import encoder

                self.image = encoder.Encoder()
            values = self.image.encode(paths)
            validate()
        import numpy as np

        if len(values) != len(batch) or not np.isfinite(values).all():
            raise ValueError("Invalid encoder response")
        return [v.tobytes() for v in values]


def message(exc):
    return (type(exc).__name__ + ": " + str(exc))[:180]


def scan_before_build(db, cfg):
    """Use the same claims for the one-shot builder as the long-running worker."""
    lease = os.getenv("SCENE_LEASE")
    models = Models()
    while work := claim(db, cfg, lease, {}, kinds={"ocr"}):
        token, batch = work
        try:
            values = models.encode(batch)
        except Exception as exc:
            complete(db, token, batch, [None], message(exc))
        else:
            complete(db, token, batch, values)
    return vectors.state(db, cfg)[0].get("ocr", {})


def run(db, scene, mode, assets=None):
    if mode == "watch":

        def stop(*_):
            raise KeyboardInterrupt

        signal.signal(signal.SIGTERM, stop)
    try:
        return process(db, scene, mode, assets)
    except KeyboardInterrupt:
        return None


def process(db, scene, mode, assets=None):
    lease = os.getenv("SCENE_LEASE")
    models = Models()
    refresh = float("-inf")
    previous = None
    while True:
        cfg = jobs.config(db, scene)
        if cfg != previous or time.monotonic() >= refresh:
            previous = cfg
            with db:
                check(db, lease)
            models.refresh(db, cfg)
            refresh = time.monotonic() + 60
        work = claim(db, cfg, lease, models.unavailable, assets)
        if not work:
            if mode == "drain":
                return vectors.state(db, cfg, assets)[0]
            models.image = None
            time.sleep(5)
            continue
        token, batch = work
        kind = batch[0][0][0]
        error = models.unavailable.get(kind)
        try:
            values = models.encode(batch) if not error else [None] * len(batch)
        except Exception as exc:
            # Split corrupt or invalid inputs away from the rest on retry.
            error = message(exc)
            values = [None] * len(batch)
        except BaseException:
            with db:
                db.execute(
                    "update index_jobs set token=null,until=0 where token=?", (token,)
                )
            raise
        complete(db, token, batch, values, error)
