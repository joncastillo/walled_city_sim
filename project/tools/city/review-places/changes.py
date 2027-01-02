"""Small private comparisons, keyed by source or location instead of file order."""
import json
from hashlib import sha256


def fingerprint(row):
    text = json.dumps(row,sort_keys=True,separators=(",",":"))
    return sha256(text.encode("ascii")).hexdigest()


def readings(folder):
    def load(name):
        return json.loads((folder/(name+".json")).read_text("utf8"))
    plan = load("plan")
    data = {key:plan[key] for key in ("lots","routes","entrances","stairs","unresolved","covers")}
    data["doorways"] = plan["approaches"]
    data["walking"] = {r["id"]+"/"+str(r["sign"]):r for r in load("routes")}
    handoff = load("handoff")
    data["places"] = handoff["features"]
    data["intake"] = handoff["photoIntake"]
    data["mesh"] = handoff["mesh"]
    data["services"] = {k:handoff[k] for k in ("services","meterBanks","drainSections")}
    for topic in ("survey","views","markers","roofs","surroundings"):
        data[topic] = {r["id"]:r for r in load(topic)["records"]}
    survey = load("survey")
    data["districts"] = survey["districts"]
    data["approaches"] = survey["measurements"]
    data["probes"] = survey["probes"]
    data["access"] = load("roofs")["paths"]
    data["photos"] = {key:view for view,ids in load("frames")["views"].items() for key in ids}
    sources = load("sources")
    data["coverage"] = sources["areas"]
    data["modules"] = sources["modules"]
    return {group:{k:fingerprint(v) for k,v in rows.items()} for group,rows in data.items()}


def compare(before,after):
    result = {}
    for name in sorted(before.keys()|after.keys()):
        left = before.get(name,{})
        right = after.get(name,{})
        changes = dict(added=sorted(right.keys()-left.keys()),removed=sorted(left.keys()-right.keys()),
                       changed=sorted(k for k in left.keys()&right.keys() if left[k]!=right[k]))
        if any(changes.values()):
            result[name] = changes
    return result


def changes(folder,include_tasks=False):
    new = readings(folder)
    if include_tasks:
        batch = json.loads((folder/"extraction.json").read_text("ascii"))
        new["tasks"] = {k:fingerprint(v) for k,v in batch["tasks"].items()}
        new["assignments"] = {r["task"]+" / "+r["source"]:fingerprint(r) for r in batch["sources"]}
        if len(new["assignments"]) != len(batch["sources"]):
            raise ValueError("Duplicate source assignment in extraction.json")
    previous = folder/"last-verified.json"
    if not previous.exists():
        summary = dict(baseline=True,changes={})
    else:
        old = json.loads(previous.read_text("ascii"))
        if not include_tasks:
            old.pop("assignments",None)
            old.pop("tasks",None)
        summary = dict(baseline=False,changes=compare(old,new))
    (folder/"changes.json").write_text(json.dumps(summary,indent=2),encoding="ascii")
    if include_tasks:
        temporary = previous.with_suffix(".tmp")
        temporary.write_text(json.dumps(new,sort_keys=True),encoding="ascii")
        temporary.replace(previous)
    return summary
