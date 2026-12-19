"""Report token deltas from local project sessions. Never export conversations."""
import csv
import json
import os
import subprocess
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

import claude_usage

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


FIELDS = ["utc_start", "role", "model", "uncached_input", "cached_input", "output",
          "total_tokens", "api_equivalent_usd", "account_week_used_pct",
          "provider", "cache_write_5m", "cache_write_1h", "unpriced_tokens"]
TOKENS = ["uncached_input", "cache_write_5m", "cache_write_1h", "cached_input", "output"]
SNAPSHOT = ["recorded_utc", "revision", "uncached_input", "cached_input", "output", "total_tokens",
            "api_equivalent_usd", "account_week_used_pct", "cache_write_5m", "cache_write_1h", "unpriced_tokens"]


def codex():
    for path in SESSIONS.glob("*/*/*/rollout-*.jsonl"):
        if path.parent.relative_to(SESSIONS).as_posix() < "2026/12/17":
            continue
        for stamp, role, model, (inputs, cached, output), meter in events(path):
            counts = (inputs - cached, 0, 0, cached, output)
            usd = None
            if model in RATES:
                factor = 2 if inputs > 272000 else 1
                usd = sum(n * r for n, r in zip((inputs - cached, cached, output), RATES[model])) * factor / 1e6
            yield "openai", stamp, (str(path),), role, model, counts, usd, meter


def records():
    yield from codex()
    for stamp, session, role, model, counts, usd in claude_usage.requests():
        yield "anthropic", stamp, session, role, model, counts, usd, None


def collect(source):
    """Return ten-minute rows and merged active seconds per UTC day."""
    sessions = defaultdict(list)
    buckets = defaultdict(lambda: [0, 0, 0, 0, 0, 0.0, 0])
    weekly = {}
    for provider, stamp, session, role, model, counts, usd, meter in source:
        time = datetime.fromisoformat(stamp).astimezone(timezone.utc)
        if any(counts):
            for log in session:
                sessions[log].append(time)
        bucket = time.replace(minute=time.minute // 10 * 10, second=0, microsecond=0).isoformat()
        row = buckets[bucket, role, model, provider]
        for i, count in enumerate(counts):
            row[i] += count
        row[5] += usd or 0
        if usd is None:
            row[6] += sum(counts)
        if meter is not None and (bucket not in weekly or stamp > weekly[bucket][0]):
            weekly[bucket] = stamp, meter
    intervals = []
    for times in sessions.values():
        times.sort()
        intervals.extend((a, b) for a, b in zip(times, times[1:]) if 0 < (b - a).total_seconds() <= 300)
    rows = {}
    for key, row in buckets.items():
        bucket, role, model, provider = key
        total = sum(row[:5])
        cost = "" if total and row[6] == total else round(row[5], 6)
        rows[key] = dict(zip(TOKENS, row), utc_start=bucket, role=role, model=model, provider=provider,
                         total_tokens=total, api_equivalent_usd=cost, unpriced_tokens=row[6],
                         account_week_used_pct=weekly.get(bucket, ("", ""))[1] if provider == "openai" else "")
    return rows, active_seconds(intervals)


def merge(rows, path):
    """Keep earlier readings when their source logs are missing or shorter."""
    if path.is_file():
        with path.open(encoding="ascii") as file:
            for old in csv.DictReader(file):
                old = {name: old.get(name) or "" for name in FIELDS}
                old["provider"] = old["provider"] or "openai"
                for name in ("cache_write_5m", "cache_write_1h"):
                    old[name] = old[name] or 0
                if old["unpriced_tokens"] == "":
                    old["unpriced_tokens"] = 0 if old["api_equivalent_usd"] else old["total_tokens"]
                key = tuple(old[name] for name in ("utc_start", "role", "model", "provider"))
                if key not in rows or int(old["total_tokens"]) > int(rows[key]["total_tokens"]):
                    rows[key] = old
    return [rows[key] for key in sorted(rows)]


def save(path, fields, rows):
    draft = path.with_suffix(".tmp")
    with draft.open("w", newline="", encoding="ascii") as file:
        writer = csv.DictWriter(file, fields)
        writer.writeheader()
        writer.writerows(rows)
    draft.replace(path)


def main():
    fresh, days = collect(records())
    if not fresh:
        raise SystemExit("No matching project counters found. Existing reports left unchanged.")
    OUT.mkdir(parents=True, exist_ok=True)
    rows = merge(fresh, OUT / "history.csv")
    save(OUT / "history.csv", FIELDS, rows)
    active = OUT / "active-seconds.json"
    for day, seconds in (json.loads(active.read_text()) if active.is_file() else {}).items():
        days[day] = max(days.get(day, 0), seconds)
    active.write_text(json.dumps(dict(sorted(days.items()))), encoding="ascii")
    print("Estimated active minutes:", round(sum(days.values()) / 60))

    def total(name, provider=None):
        return sum(float(r[name] or 0) for r in rows if provider in (None, r["provider"]))

    meters = [r["account_week_used_pct"] for r in rows if r["account_week_used_pct"] != ""]
    revision = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=PROJECT, text=True).strip()
    snapshots = OUT / "snapshots.csv"
    earlier = []
    if snapshots.is_file():
        with snapshots.open(encoding="ascii") as file:
            earlier = [{name: row.get(name) or "" for name in SNAPSHOT} for row in csv.DictReader(file)]
    reading = {name: int(total(name)) for name in [*TOKENS, "total_tokens", "unpriced_tokens"]}
    earlier.append(dict(reading, recorded_utc=datetime.now(timezone.utc).isoformat(), revision=revision,
                        api_equivalent_usd=round(total("api_equivalent_usd"), 6),
                        account_week_used_pct=meters[-1] if meters else ""))
    save(snapshots, SNAPSHOT, earlier)
    for provider in ("openai", "anthropic"):
        if not any(key[3] == provider for key in fresh):
            print(provider, "logs unavailable. Keeping earlier readings.")
        print(f"{provider}: {total('total_tokens', provider):,.0f} tokens, "
              f"{total('cached_input', provider):,.0f} cache reads, "
              f"estimated USD {total('api_equivalent_usd', provider):.2f} for known rates")
    # Order the per-model lines: --sort name (default), cost or tokens; add --desc to reverse. USAGE_SORT works too (for example cost or cost-desc).
    words = [a.lstrip("-") for a in sys.argv[1:]] + os.environ.get("USAGE_SORT", "").lower().replace("-", " ").split()
    order = next((w for w in words if w in ("name", "cost", "tokens")), "name")
    for provider in ("anthropic", "openai"):
        models = {r["model"] for r in rows if r["provider"] == provider and r["model"]}
        if not models:
            continue
        spent = {m: [r for r in rows if r["model"] == m and r["provider"] == provider] for m in models}
        cost = lambda m: sum(float(r["api_equivalent_usd"] or 0) for r in spent[m])
        tokens = lambda m: sum(float(r["total_tokens"]) for r in spent[m])
        key = {"name": lambda m: m, "cost": cost, "tokens": tokens}.get(order, lambda m: m)
        flip = "desc" in words or order in ("cost", "tokens") and "asc" not in words
        for model in sorted(models, key=key, reverse=flip):
            print(f"  {provider} {model}: {tokens(model):,.0f} tokens, estimated USD {cost(model):.2f}")
    if meters:
        print("Codex account weekly usage:", meters[-1], "%. Claude has no local meter.")
    print(OUT / "history.csv")


if __name__ == "__main__":
    main()
