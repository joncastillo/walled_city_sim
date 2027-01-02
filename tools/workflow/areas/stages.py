"""The next check for a bounded part of a scene. Keep history when its inputs change."""
import hashlib
import json
import re

# Each guide owns one decision. A task has exactly one output, even for a shared object.
CHECKS = {
    "01": ("setup", "Record the view, scope, period and first test"),
    "02": ("research", "Check the date, address, use and confidence of each source"),
    "03": ("layout", "Fit the shell, access and fixed services to the measured limits"),
    "03B": ("layout", "Reconcile landmarks, incidental features and unseen connections"),
    "04": ("cutouts", "Reconcile crops, omissions and repeated views of this area"),
    "04P": ("cutouts", "Place the assigned objects and check the whole route"),
    "05": ("refine", "Check shape, materials and context against locked views"),
    "05M": ("refine", "Compare the requested material change in the locked views"),
    "06": ("characters", "Check the cast and clothing required by this activity"),
    "07": ("motion", "Verify actions, contacts and transitions in the scene"),
    "08": ("audio", "Verify voices, contact sounds and ambient sound in play"),
    "09": ("lighting", "Check the assembled lighting and changed bake inputs"),
    "10": ("optimize", "Check the route on desktop and phone against the recorded budgets"),
    "11": ("playtest", "Walk the route and check for regressions in adjoining areas"),
    "12": ("feedback", "Reproduce the report, fix its cause and verify the original view"),
}
KINDS = {"building","room","roof","wall","alley","surrounding"}
EXTERIOR = {
    "03": "Check outline, height, silhouette and collision from the playable edge",
    "03B": "Check public features, signs and roof forms seen from the route",
    "04": "List visible exterior features and record occlusions",
    "04P": "Place only visible exterior details inside the approved envelope",
    "11": "Check skyline, visibility and barriers from the playable side",
}
OPTIONAL = {"05M":"materials","06":"cast","07":"motion","08":"audio","12":"feedback"}


def encode(value):
    return json.dumps(value,ensure_ascii=True,sort_keys=True,separators=(",",":"),allow_nan=False)


def digest(value):
    return hashlib.sha256(encode(value).encode("ascii")).hexdigest()


def key(value):
    if not isinstance(value,str) or not re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,95}",value):
        raise ValueError("Choose a stable area or worker ID")
    return value


def plan(scope):
    """The subject and its inputs determine what needs checking, independent of who runs it."""
    if scope["kind"] not in KINDS:
        raise ValueError("Unknown kind of area")
    if not all(scope.get(k) for k in ("brief","period","view","test")):
        raise ValueError("Complete the brief first")
    flags = set(scope.get("needs",()))
    if flags-set(OPTIONAL.values()):
        raise ValueError("Unknown review request")
    exterior = scope["kind"]=="surrounding"
    if exterior and "cast" in flags:
        raise ValueError("Assign an occupied place its own playable scope")
    return [code for code in CHECKS if code not in OPTIONAL or OPTIONAL[code] in flags]


def instruction(scope,code):
    if scope["kind"]=="surrounding" and code in EXTERIOR:
        return EXTERIOR[code]
    return CHECKS[code][1]


def identity(scope):
    return key(scope["scene"]),key(scope["area"])


def refresh(scope,old=None):
    """Keep a previously checked prefix. Reopen from the first changed dependency."""
    scene,area = identity(scope)
    if old and identity(old["scope"])!=(scene,area):
        raise ValueError("Wrong scope for refresh")
    common = {k:scope.get(k) for k in ("scene","area","kind","parent","period","brief","view","test")}
    before = {s["stage"]:s for s in old["steps"]} if old else {}
    steps = []
    prefix = digest(common)
    inputs = scope["inputs"]
    stages = plan(scope)
    extra = scope.get("extra",{})
    if (set(inputs)|set(extra))-set(stages):
        raise ValueError("An input references a missing step")
    for code in stages:
        prefix = digest([prefix,code,instruction(scope,code),inputs.get(code)])
        if code in extra:
            prefix = digest([prefix,extra[code]])
        saved = before.get(code)
        if saved and saved["version"]==prefix:
            steps.append(saved.copy())
            continue
        row = dict(stage=code,version=prefix,state="pending")
        if code=="01":
            row.update(state="done",proof=common)
        steps.append(row)
    return dict(scope=scope,steps=steps)


def current(record):
    return next((s for s in record["steps"] if s["state"]!="done"),None)


def task_id(record):
    step = current(record)
    if not step:
        return None
    scene,area = identity(record["scope"])
    return "/".join(("area",scene,area,step["stage"],step["version"][:16]))


def decide(record,stage,version,reviewer,author,proof,blocker=None):
    """Only a matching, independently checked result can advance the pointer."""
    step = current(record)
    if not step or step["stage"]!=stage or step["version"]!=version:
        raise ValueError("Check the current stage and revision")
    if not key(reviewer) or key(author)==reviewer:
        raise ValueError("Use a separate reviewer")
    if not isinstance(proof,dict) or not all(proof.get(k) for k in ("checks","sources","result")):
        raise ValueError("Save the checks, source IDs and result")
    if blocker is not None and (not isinstance(blocker,str) or not blocker.strip()):
        raise ValueError("Record the reason for the hold")
    step.update(state="blocked" if blocker else "done",reviewer=reviewer,author=author,
                proof=proof,blocker=blocker)
    return current(record)


def adjacent(index,active,origin,count=3):
    """Choose from direct neighbours first. Distance is measured from the last active site."""
    if not 1<=count<=8:
        raise ValueError("Choose one to eight neighbouring buildings")
    if origin not in index or index[origin]["kind"]!="building":
        raise ValueError("Choose a known starting building")
    if active and origin not in active:
        raise ValueError("Choose a building inside the current work area")
    if not active:
        active = {origin}
    candidates = {}
    for a in sorted(active):
        for edge in index[a]["near"]:
            b = edge["id"]
            if b in active or b not in index or index[b]["kind"]!="building":
                continue
            cost = (a!=origin,edge["gap"],edge["distance"],b)
            candidates[b] = min(cost,candidates.get(b,cost))
    return sorted(candidates,key=candidates.get)[:count]
