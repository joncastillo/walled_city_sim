"""Scene administration and worker commands. See docs/DATABASE_how_to_manage.txt."""

import json
import os
import sys
import d1
from pathlib import Path
from contextlib import closing
import jobs
import requested
import storage
import importer
import report
import daily
import verification
from storage import ROOT


def record(db, table, data):
    """Save one record. An extra field, requested_by, names the person who asked for it."""
    data = dict(data)
    person = data.pop("requested_by", None) or requested.SYSTEM
    before = db.execute("select * from " + table + " where id=?", (data["id"],)).fetchone() if table in requested.KINDS and "id" in data else None
    result = save(db, table, data)
    requested.note(db, table, data.get("id"), person, before)
    return result


def save(db, table, data):
    if (
        table
        not in "photos cutouts objects object_references characters motions audio lighting dependencies reviews tasks task_photos".split()
    ):
        raise ValueError(table)
    fields = {r["name"] for r in db.execute("pragma table_info(" + table + ")")}
    if not data or not fields.issuperset(data):
        raise ValueError(sorted(fields))
    if (
        table == "tasks"
        and "id" in data
        and db.execute(
            "select 1 from tasks where id=? and status='working'", (data["id"],)
        ).fetchone()
    ):
        raise ValueError("Task is claimed")
    if (
        table == "tasks"
        and db.execute(
            "select 1 from discovered_tasks where task=?", (data.get("id"),)
        ).fetchone()
    ):
        prior = jobs.one(db, "select * from tasks where id=?", (data["id"],))
        if (
            any(
                value != prior[k]
                for k, value in data.items()
                if k not in ("status", "blocker")
            )
            or data.get("status") != "open"
        ):
            raise ValueError(
                "Only reopen a discovered task. Update evidence to resolve it"
            )
    if table == "cutouts":
        old = db.execute("select * from cutouts where id=?", (data["id"],)).fetchone()
        if (
            old
            and old["best"] is not None
            and data.get("sample", old["sample"]) != old["sample"]
        ):
            raise ValueError(
                "Only a better checker result can replace the retained render"
            )
        for key in (
            "checked",
            "best",
            "dry",
            "tries",
            "checker",
            "candidate",
            "finish_reason",
        ):
            if key in data and (not old or data[key] != old[key]):
                raise ValueError("Use submit and score to change grades")
        if (
            old
            and old["status"] in ("pending", "processed")
            and data.get("status", old["status"]) != old["status"]
        ):
            raise ValueError("Use score or escalate to change the cutout state")
        if data.get("status") == "processed" and (
            not old or old["status"] != "processed"
        ):
            raise ValueError("Checker streak required")
    if table == "objects" and data.get("status") == "refined":
        report.require_quality(db, data["scene"], data["id"])
    if table == "reviews" and data.get("status") == "accepted":
        obj = jobs.one(db, "select * from objects where id=?", (data["object"],))
        if (
            not obj["agent"]
            or not data.get("reviewer")
            or obj["agent"] == data["reviewer"]
        ):
            raise ValueError("Independent reviewer required")
    if (
        table == "characters"
        and data.get("status") == "verified"
        and jobs.config(db, data["scene"], "characters").get("strict_reviews")
        and not db.execute(
            "select 1 from cast_rounds where character=? and model=? and rig=? and status='passed'",
            (data["id"], data.get("asset"), data.get("rig")),
        ).fetchone()
    ):
        raise ValueError("Use the independent character checker")
    if table == "motions" and data.get("status") == "verified":
        jobs.one(
            db,
            "select id from characters where id=? and status='verified' and length(trim(rig))>0",
            (data["character"],),
        )
    if table == "photos" and "origin" in data:
        existing = db.execute(
            "select origin from photos where id=?", (data["id"],)
        ).fetchone()
        if existing and existing[0] != data["origin"]:
            raise ValueError("Origin is immutable")
    names = ",".join(data)
    values = ",".join("?" for _ in data)
    update = ",".join(f"{k}=excluded.{k}" for k in data if k != "id")
    action = "do update set " + update if "id" in data and update else "do nothing"
    conflict = "(id)" if "id" in data else ""
    args = [json.dumps(v) if isinstance(v, (dict, list)) else v for v in data.values()]
    db.execute(
        f"insert into {table}({names}) values({values}) on conflict{conflict} {action}",
        args,
    )
    return data.get("id")


def execute(db, cmd, *args, lease=None):
    if cmd == "init":
        return storage.init(db)
    if cmd == "export":
        return storage.export(db)
    if cmd == "object-capture":
        import object_packet
        import object_records

        return object_records.save(db, object_packet.read(args[0]))
    if cmd == "object-query":
        import object_records

        return object_records.browse(db if db.sandbox else None, json.loads(args[0]))
    if cmd == "object-media":
        import object_media

        return object_media.resolve(db if db.sandbox else None, *args)
    if cmd == "keepalive":
        import time

        token = lease or os.environ.get("SCENE_LEASE")
        while True:
            with db:
                db.execute("begin immediate")
                delay = jobs.work(db, token, "heartbeat")
            time.sleep(delay)
    if cmd == "worker":
        import worker

        return worker.launch(db, *args)
    if cmd == "api":
        from api import serve

        return serve(int(args[0]))
    if cmd == "research":
        import photo_research

        return photo_research.run(db, *args, lease=lease or os.environ.get("SCENE_LEASE"))
    if cmd == "index":
        scene, mode, *rest = args
        if mode == "read-text":
            import picture_text

            if len(rest) == 1:
                return picture_text.inspect(db, scene, rest[0])
            asset, raw = rest
            return picture_text.annotate(
                db, scene, asset, json.loads(sys.stdin.read() if raw == "-" else raw)
            )
        if mode in ("vision-claim", "vision-save"):
            import agent_vision

            if mode == "vision-claim":
                return agent_vision.claim(db, scene, *rest)
            token, raw = rest
            return agent_vision.save(
                db, scene, token, json.loads(sys.stdin.read() if raw == "-" else raw)
            )
        if mode in ("watch", "drain"):
            import index_worker

            if rest and mode != "drain":
                raise ValueError("Use drain for a selection of assets")
            return index_worker.run(db, scene, mode, set(rest) if rest else None)
        if mode in ("status", "retry"):
            import vectors

            cfg = jobs.config(db, scene)
            if mode == "retry":
                db.execute("begin immediate")
                import picture_text

                db.execute(
                    "delete from index_jobs where kind='ocr' and model=? and version=? and token is null",
                    (picture_text.MODEL, picture_text.VERSION),
                )
                for kind in ("image", "text", "vision"):
                    db.execute(
                        "delete from index_jobs where kind=? and model=? and token is null",
                        (kind, cfg[kind + "_model"]),
                    )
            return vectors.state(db, cfg)[0]
        sys.path.insert(0, str(ROOT / "tools/reference-search"))
        import scene_index

        return scene_index.index(db, jobs.config(db, scene), mode, *rest)
    if cmd == "audit":
        return storage.audit(db)
    if cmd == "snapshot":
        db.execute("begin")
        return {scene: report.counts(db, scene) for scene in args}
    if cmd == "daily-public":
        db.execute("begin")
        return daily.public(db, args[0], json.loads(Path(args[1]).read_text()))
    if cmd in ("web", "daily-web"):
        db.execute("begin")
        data = (daily.read if cmd == "daily-web" else report.report)(db, *args)
        allowed = (
            {p["src"].split("/")[-1] for p in data["photos"]}
            if cmd == "daily-web"
            else None
        )
        files = {}
        for aid, key, sha in db.execute("select id,path,hash from assets where status='ready'"):
            if allowed is not None and aid not in allowed:
                continue
            path = storage.locate(key, sha, fetch=False).resolve()
            if any(path.is_relative_to(base) for base in (storage.HOME, storage.MAIN)):
                files[aid] = str(path)
        return dict(data=data, files=files)
    if cmd == "report":
        db.execute("begin")
        return report.report(db, *args)
    if cmd == "media":
        row = jobs.one(
            db, "select path,hash from assets where id=? and status='ready'", args
        )
        path = storage.locate(row["path"], row["hash"]).resolve()
        if not any(path.is_relative_to(base) for base in [storage.MAIN, storage.HOME]):
            raise ValueError("Invalid path")
        return str(path)
    db.execute("begin immediate")
    if cmd == "brief":
        return verification.brief(db, *args)
    if cmd in ("inventory", "reset-view", "assemble", "profile"):
        import review

        return getattr(review, cmd.replace("reset-view", "reset"))(db, *args)
    if cmd == "benchmark":
        import benchmark

        if len(args) != 6:
            raise ValueError("benchmark RUN PLATFORM BUILD ROUTE DEVICE SAMPLES_JSON")
        raw = sys.stdin.read() if args[-1] == "-" else args[-1]
        return benchmark.record(db, *args[:-1], json.loads(raw))
    if cmd in ("answer", "verify"):
        raw = sys.stdin.read() if args[-1] == "-" else args[-1]
        return getattr(verification, cmd)(db, *args[:-1], json.loads(raw))
    if cmd == "scene":
        return importer.scene(db, *args)
    if cmd == "hierarchy":
        import hierarchy

        mode, key, *rest = args
        if mode in ("load", "extend"):
            raw = sys.stdin.read() if rest[0] == "-" else Path(rest[0]).read_text()
            return getattr(hierarchy, mode)(db, key, json.loads(raw))
        if mode == "register":
            return hierarchy.register(db, key, *rest)
        if mode == "tree":
            return hierarchy.tree(db, key)
        if mode == "check":
            return hierarchy.check(db, key, *rest)
        if mode == "remaining":
            return hierarchy.remaining(db, key, *rest)
        raise ValueError("hierarchy load|extend|tree|register|check|remaining")
    if cmd == "import":
        return importer.load(db)
    if cmd == "set":
        return jobs.configure(db, *args[:-1], json.loads(args[-1]))
    if cmd == "settings":
        return jobs.config(db, *args)
    if cmd == "start":
        return jobs.start(db, *args)
    if cmd == "scan":
        import discovery
        from brief import brief, options

        filters = options(args[1:]) if len(args)>1 else None
        discovery.reconcile(db, args[0], bootstrap=True)
        rows = jobs.rows(
            db,
            """select t.id,t.status,d.kind,d.target,d.phase,t.blocker from tasks t
            join runs r on t.scene=r.scene and t.workflow=r.workflow
            left join discovered_tasks d on t.id=d.task where r.id=? and t.status!='done'""",
            (args[0],),
        )
        return brief(rows,**filters) if filters else rows
    if cmd == "stop":
        return report.stop(db, *args)
    if cmd == "recover":
        return jobs.recover(db)
    if cmd == "asset":
        return storage.asset(db, args[0])
    if cmd == "put":
        return record(db, args[0], json.loads(args[1]))
    if cmd == "requested":
        return requested.of(db, args[0])
    if cmd == "reverse":
        return requested.reverse(db, args[0])
    if cmd == "patch":
        table, key, raw = args
        if table not in (
            "photos",
            "objects",
            "cutouts",
            "tasks",
            "lighting",
            "motions",
            "audio",
            "characters",
        ):
            raise ValueError(table)
        row = jobs.one(db, "select * from " + table + " where id=?", (key,))
        changes = json.loads(raw)
        if "id" in changes:
            raise ValueError("Stable ID required")
        return record(db, table, {**row, **changes})
    if cmd == "join":
        return jobs.register(db, *args)
    token = lease or os.environ.get("SCENE_LEASE")
    if cmd in ("present", "judge", "integrate"):
        import review

        return getattr(review, cmd)(db, token, *args)
    if cmd == "submit":
        return jobs.submit(db, token, *args)
    if cmd == "color-defect":
        import realism

        return realism.color_defect(db, token, *args)
    if cmd == "escalate":
        import realism

        return realism.escalate(db, token, *args)
    if cmd == "score":
        return jobs.score(db, token, *args)
    return jobs.work(db, token, cmd, *args)


def run(cmd, *args, lease=None):
    for attempt in range(4):
        try:
            with closing(storage.connect()) as db, db:
                return execute(db, cmd, *args, lease=lease)
        except d1.Conflict:
            if attempt == 3 or "-" in args or cmd in ("worker", "index", "keepalive", "api"):
                raise


if __name__ == "__main__":
    try:
        result = run(*sys.argv[1:])
        if sys.argv[1] == "worker":
            sys.exit(result)
        compact = sys.argv[1] == "scan" and "--brief" in sys.argv[3:]
        print(json.dumps(result, sort_keys=True, indent=None if compact else 2, ensure_ascii=True))
    except (ValueError, OSError) as e:
        sys.exit(str(e))
