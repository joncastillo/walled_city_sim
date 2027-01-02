"""Rebuild the private historical review and compare it to the last verified handoff."""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import subprocess
import sys

from changes import changes

CITY = Path(__file__).resolve().parents[1]
ROOT = CITY.parents[2]
OUT = ROOT / ".local/places"


def steps(draft):
    yield "generated map", "build.py", "--check"
    yield "survey controls", "verify.py", "--report", str(OUT/"plan.json")
    yield "walking map", "test_chart.py"
    yield "service geometry and object IDs", "check-objects.mjs"
    yield "book and public routes", "place_audit.py", "--photos"
    yield "site access", "survey_review.py", "--photos", "--probe"
    yield "map circles", "marker_review.py", "--photos"
    yield "picture subjects", "view_review.py", "--photos"
    yield "roof access and views", "roof_review.py", "--photos"
    yield "outer streets", "district_review.py", "--photos"
    yield "repeated photographs", "frame_review.py"
    yield "reference gaps", "references.py", "--gaps"
    yield "published object coverage", "source_review.py"
    if not draft:
        yield "stored services", "connections.py", "--verify"
        yield "stored photo groups", "frame_review.py", "--verify"
        yield "stored extraction sources", "handoff.py", "--verify"


def status(name,**fields):
    data = dict(state=name,time=datetime.now(timezone.utc).isoformat(),**fields)
    (OUT/"review-status.json").write_text(json.dumps(data,indent=2),encoding="ascii")


def refresh_index(draft):
    # The first step produces handoff.json. Link later reports on the first run too.
    sys.path.insert(0,str(CITY))
    from place_audit import report
    audit = json.loads((OUT/"handoff.json").read_text("utf8"))
    records = audit.pop("features")
    report(OUT,records,audit,draft=draft)


def run(draft):
    OUT.mkdir(exist_ok=True,parents=True)
    env = dict(os.environ,PYTHONUTF8="1")
    env.setdefault("SCENE_HOME",str(ROOT/".local/full-city"))
    if env.get("SCENE_HOME"):
        env["SCENE_HOME"] = str(Path(env["SCENE_HOME"]).resolve())
    plan = list(steps(draft))
    current = "starting"
    log = OUT/"review.log"
    try:
        with log.open("w",encoding="utf8") as stream:
            for n,(label,tool,*args) in enumerate(plan,1):
                current = label
                status("running",step=label,number=n,draft=draft)
                command = [sys.executable if tool.endswith(".py") else "node",str(CITY/tool),*args]
                print(f"[{n}/{len(plan)}] {label}",flush=True)
                print(tool,*args,file=stream,flush=True)
                p = subprocess.run(command,env=env,cwd=ROOT,stdout=stream,stderr=subprocess.STDOUT)
                if p.returncode:
                    raise RuntimeError("Check "+tool+" in "+str(log))
                if tool=="source_review.py":
                    current = "comparing the inventory"
                    delta = changes(OUT)
        current = "linking the reports"
        refresh_index(draft)
        if not draft:
            delta = changes(OUT,include_tasks=True)
        counts = {name:sum(map(len,row.values())) for name,row in delta["changes"].items()}
        status("draft" if draft else "verified",changes=counts,baseline=delta["baseline"])
        print("First inventory" if delta["baseline"] else f"Changed records: {sum(counts.values())}",counts)
        print("Draft only." if draft else "Verified against the database.",OUT/"index.html")
    except BaseException:
        status("incomplete",step=current,draft=draft)
        print("Stopped at",current,"/ see",log,file=sys.stderr)
        raise


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--draft",action="store_true",help="compare the current material before checking the stored handoff")
    run(parser.parse_args().draft)
