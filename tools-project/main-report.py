"""Use published images and fixed public edition IDs only."""

from pathlib import Path
from shutil import copyfile
import json, subprocess

out = Path(".local/main/progress")
folder = out / "studies"
(folder / "img").mkdir(exist_ok=True, parents=True)
source = Path("progress/data/studies")
counts = {}
for edition in ("north-block", "lane-20261220"):
    name = "studies" + ("" if edition == "north-block" else "-" + edition) + ".json"
    studies = json.loads((source / name).read_text())
    if Path("database/project.sqlite").exists():
        data = json.loads(
            subprocess.check_output(
                ["python", "tools/workflow/scene.py", "report", edition]
            )
        )
        if edition in data["scenes"]:
            counts[edition] = data["counts"]
    for study in studies:
        for key in ("photo", "sample", "cutout"):
            file = Path(study[key]).name
            copyfile(source / "img" / file, folder / "img" / file)
            study[key] = "/progress/studies/img/" + file
    (folder / name).write_text(json.dumps(studies))
(out / "scene-counts.json").write_text(json.dumps(counts, sort_keys=True))
