"""Build only the public aggregate, never the local log or account meter."""
import csv
import json
import re
import shutil
import subprocess
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from timeline import timeline

root = Path(__file__).resolve().parents[1]
out = root / "public" / "progress"
out.mkdir(exist_ok=True, parents=True)
models = defaultdict(lambda: dict(uncached=0, cached=0, output=0, usd=0.0))
days = defaultdict(lambda: dict(tokens=0, usd=0.0))
with (root / ".local/usage/history.csv").open(encoding="ascii") as history:
    for row in csv.DictReader(history):
        model = row["model"]
        if not re.fullmatch(r"gpt-[0-9.]+-[a-z]+", model):
            model = "other"
        totals = models[model]
        totals["uncached"] += int(row["uncached_input"])
        totals["cached"] += int(row["cached_input"])
        totals["output"] += int(row["output"])
        cost = row["api_equivalent_usd"]
        totals["usd"] = totals["usd"] + float(cost) if cost and totals["usd"] is not None else None
        day = days[datetime.fromisoformat(row["utc_start"]).date().isoformat()]
        day["tokens"] += int(row["total_tokens"])
        day["usd"] += float(cost or 0)

for date, seconds in json.loads((root / ".local/usage/active-seconds.json").read_text()).items():
    days[date]["seconds"] = seconds

def git(*args):
    return subprocess.check_output(["git", *args], cwd=root, text=True).strip()

report = dict(models=models, days=days, timeline=timeline(root, out),
              commits=int(git("rev-list","--first-parent","--count","HEAD")),
              recorded=datetime.now(timezone.utc).isoformat(timespec="minutes"))
(out / "summary.json").write_text(json.dumps(report), encoding="ascii")
shots = root / "docs/progress/2026-12-17"
for name in ["barber", "workshop"]:
    shutil.copyfile(shots / "15f9584" / (name+".jpg"), out / (name+"-before.jpg"))
shutil.copyfile(shots / "01-first-alley.png", out / "alley-before.png")
release = root / ".local/releases" / git("rev-parse", "HEAD")
for name in ["alley", "barber", "workshop", "flight", "stair", "road", "flat", "outside", "laundry"]:
    image = release / (name + ".jpg")
    if not image.exists():
        image = root / git("log", "-1", "--format=", "--name-only", "--", "docs/progress/*/*/" + name + ".jpg")
    shutil.copyfile(image, out / (name+"-after.jpg"))
