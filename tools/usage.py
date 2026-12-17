"""Report token deltas from local project sessions. Never export conversations."""
import csv
import json
import os
import subprocess
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
SESSIONS = Path(os.environ.get("CODEX_HOME", Path.home() / ".codex")) / "sessions"
OUT = PROJECT / ".local" / "usage"
# OpenAI Standard API USD per million tokens, 2026-12-17. Input, cached, output.
RATES = {
    "gpt-6.3-astra": (8, .40, 40),
    "gpt-6.2-sol": (2, .10, 10),
    "gpt-6.1-terra": (1, .05, 5),
    "gpt-6-luna": (.1, .01, .5),
}


def events(path):
    with path.open("rb") as log:
        first = log.readline()
        if not first.endswith(b"\n"):
            return
        header = json.loads(first).get("payload", {})
        cwd = Path(header.get("cwd") or ".")
        if cwd != PROJECT and not cwd.is_relative_to(PROJECT / ".local/passes"):
            return
        role = "agent" if isinstance(header.get("source"), dict) else "main"
        model = "unknown"
        previous = [0, 0, 0]
        for line in log:
            if b'"type":"turn_context"' in line[:140]:
                model = json.loads(line)["payload"].get("model", "unknown")
            if b'"type":"token_count"' not in line[:160] or not line.endswith(b"\n"):
                continue
            event = json.loads(line)
            payload = event["payload"]
            info = payload.get("info") or {}
            usage = info.get("total_token_usage")
            if not usage:
                continue
            counts = [usage[k] for k in ("input_tokens", "cached_input_tokens", "output_tokens")]
            delta = [n - old for n, old in zip(counts, previous)]
            if min(delta) < 0:
                continue
            previous = counts
            limits = payload.get("rate_limits") or {}
            weekly = next((v["used_percent"] for v in limits.values()
                           if isinstance(v, dict) and v.get("window_minutes") == 10080), None)
            yield event["timestamp"], role, model, delta, weekly


def active_seconds(intervals):
    days = defaultdict(float)
    end = None
    for start, stop in sorted(intervals):
        start = max(start, end) if end else start
        while start < stop:
            midnight = start.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
            edge = min(stop, midnight)
            days[start.date().isoformat()] += (edge - start).total_seconds()
            start = edge
        end = max(end, stop) if end else stop
    return {day: round(seconds) for day, seconds in days.items()}


def main():
    intervals = []
    buckets = defaultdict(lambda: [0, 0, 0, 0.0])
    weekly = {}
    for path in SESSIONS.glob("*/*/*/rollout-*.jsonl"):
        if path.parent.relative_to(SESSIONS).as_posix() < "2026/12/17":
            continue
        previous = None
        for stamp, role, model, (inputs, cached, output), meter in events(path):
            time = datetime.fromisoformat(stamp).astimezone(timezone.utc)
            if inputs or output:
                if previous and 0 < (time - previous).total_seconds() <= 300:
                    intervals.append((previous, time))
                previous = time
            bucket = time.replace(minute=time.minute // 10 * 10, second=0, microsecond=0).isoformat()
            row = buckets[bucket, role, model]
            delta = (inputs - cached, cached, output)
            for i, count in enumerate(delta):
                row[i] += count
            if model in RATES:
                factor = 2 if inputs > 272000 else 1
                row[3] += sum(n * rate for n, rate in zip(delta, RATES[model])) * factor / 1e6
            if meter is not None and (bucket not in weekly or stamp > weekly[bucket][0]):
                weekly[bucket] = stamp, meter
    if not buckets:
        raise SystemExit("No matching project counters found. Existing reports left unchanged.")
    OUT.mkdir(parents=True, exist_ok=True)
    days = active_seconds(intervals)
    (OUT / "active-seconds.json").write_text(json.dumps(days), encoding="ascii")
    print("Estimated active minutes:", round(sum(days.values()) / 60))
    with (OUT / "history.csv").open("w", newline="", encoding="ascii") as report:
        writer = csv.writer(report)
        writer.writerow(["utc_start", "role", "model", "uncached_input", "cached_input", "output",
                         "total_tokens", "api_equivalent_usd", "account_week_used_pct"])
        for (bucket, role, model), row in sorted(buckets.items()):
            cost = round(row[3], 6) if model in RATES else ""
            writer.writerow([bucket, role, model, *row[:3], sum(row[:3]), cost, weekly.get(bucket, ("",""))[1]])
    totals = [sum(row[i] for row in buckets.values()) for i in range(4)]
    revision = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=PROJECT, text=True).strip()
    with (OUT / "snapshots.csv").open("a", newline="", encoding="ascii") as report:
        writer = csv.writer(report)
        if not report.tell():
            writer.writerow(["recorded_utc", "revision", "uncached_input", "cached_input", "output",
                             "total_tokens", "api_equivalent_usd", "account_week_used_pct"])
        writer.writerow([datetime.now(timezone.utc).isoformat(), revision, *totals[:3], sum(totals[:3]),
                         round(totals[3], 6), weekly[max(weekly)][1] if weekly else ""])
    print(f"{sum(totals[:3]):,} tokens, {totals[1]:,} cached, estimated USD {totals[3]:.2f} for known rates")
    if weekly:
        print("Account weekly usage:", weekly[max(weekly)][1], "%")
    print(OUT / "history.csv")


if __name__ == "__main__":
    main()
