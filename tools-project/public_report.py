"""Build only the public aggregate, never the local log or account meter."""
import csv
import json
import re
import shutil
import subprocess
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import claude_usage
from timeline import timeline

root = Path(__file__).resolve().parents[1]
out = root / (".local/site-dist/progress" if sys.argv[1:] == ["--site"] else "public/progress")
out.mkdir(exist_ok=True, parents=True)
COUNTS = dict(uncached="uncached_input", write5m="cache_write_5m", write1h="cache_write_1h",
              cached="cached_input", output="output")


def blank():
    return dict(uncached=0, write5m=0, write1h=0, cached=0, output=0, tokens=0, usd=0.0, unpriced=0)


models = defaultdict(blank)
days = defaultdict(lambda: dict(blank(), providers=defaultdict(blank)))
with (claude_usage.PROJECT / ".local/usage/history.csv").open(encoding="ascii") as history:
    for row in csv.DictReader(history):
        model = row["model"]
        if not re.fullmatch(r"gpt-[0-9.]+-[a-z]+|claude-[a-z]+-[0-9]+(-[0-9]+)?", model):
            model = "other " + row["provider"]
        day = days[datetime.fromisoformat(row["utc_start"]).date().isoformat()]
        models[model]["provider"] = row["provider"]
        for group in (models[model], day, day["providers"][row["provider"]]):
            for name, column in COUNTS.items():
                group[name] += int(row[column])
            group["tokens"] += int(row["total_tokens"])
            group["unpriced"] += int(row["unpriced_tokens"])
            group["usd"] += float(row["api_equivalent_usd"] or 0)

for date, seconds in json.loads((claude_usage.PROJECT / ".local/usage/active-seconds.json").read_text()).items():
    days[date]["seconds"] = seconds

def git(*args):
    return subprocess.check_output(["git", *args], cwd=root, text=True).strip()

report = dict(models=models, days=days, timeline=timeline(root, out),
              commits=int(git("rev-list","--first-parent","--count","HEAD")),
              recorded=datetime.now(timezone.utc).isoformat(timespec="minutes"))
(out / "summary.json").write_text(json.dumps(report), encoding="ascii")
shots = root / "docs-project/progress/2026-12-17"
for name in ["barber", "workshop"]:
    shutil.copyfile(shots / "15f9584" / (name+".jpg"), out / (name+"-before.jpg"))
shutil.copyfile(shots / "01-first-alley.png", out / "alley-before.png")
