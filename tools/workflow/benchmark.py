"""Keep failed measurements and check the latest pair against frozen targets."""

import json
import math
from statistics import median
import jobs


def record(db, run, platform, build, route, device, samples):
    jobs.one(
        db,
        "select id from runs where id=? and workflow in ('optimize','refine') and reason is null",
        (run,),
    )
    if platform not in ("desktop", "mobile") or not all(
        x.strip() for x in (build, route, device)
    ):
        raise ValueError("Supply platform, build, route and device settings")
    fields = ("fps", "p50", "p95", "worst")
    if not isinstance(samples, list) or len(samples) != 3:
        raise ValueError("Supply three timed samples")
    for row in samples:
        if (
            not isinstance(row, dict)
            or set(row) != set(fields)
            or not all(
                type(v) in (int, float) and 0 < v < math.inf for v in row.values()
            )
            or not row["p50"] <= row["p95"] <= row["worst"]
        ):
            raise ValueError("Supply positive FPS and ordered frame times in ms")
    cfg = jobs.snapshot(db, run)
    fps, p50, p95 = (median(row[k] for row in samples) for k in fields[:3])
    worst = max(row["worst"] for row in samples)
    passed = (
        round(fps) >= cfg[platform + "_fps"]
        and p95 <= cfg[platform + "_p95_ms"]
        and worst <= cfg["worst_frame_ms"]
    )
    status = "passed" if passed else "slow"
    db.execute(
        """insert into benchmarks(run,platform,build,route,device,samples,fps,p50,p95,worst,status)
        values(?,?,?,?,?,?,?,?,?,?,?)""",
        (
            run,
            platform,
            build,
            route,
            device,
            json.dumps(samples),
            fps,
            p50,
            p95,
            worst,
            status,
        ),
    )
    db.execute("delete from verification where run=?", (run,))
    return latest(db, run, platform)


def latest(db, run, platform):
    row = db.execute(
        "select * from benchmarks where run=? and platform=? order by id desc limit 1",
        (run, platform),
    ).fetchone()
    return dict(row) if row else None


def check(db, run):
    rows = [latest(db, run, p) for p in ("desktop", "mobile")]
    for row in rows:
        if not row or row["status"] != "passed":
            raise ValueError("Missing or slow desktop or mobile benchmark")
    if len({(r["build"], r["route"]) for r in rows}) != 1:
        raise ValueError("Benchmark the same build and route")
