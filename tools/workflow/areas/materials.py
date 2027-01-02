"""Use an image worker for a recorded material defect after checking the underlying shape."""
import re

from .stages import digest

CHANNELS = {"albedo","height","normal","roughness","metalness"}
SPEC = {"albedo":"srgb","height":"linear","normal":"linear","roughness":"linear","metalness":"linear"}


def route(problem):
    for key,action in (("fit","placement"),("shape","geometry"),("uv","mapping"),("resolution","texture budget"),
                       ("light","lighting")):
        if not problem.get(key):
            return dict(action=action,worker=False)
    if not problem.get("defect"):
        return dict(action="keep baseline",worker=False)
    if problem.get("existing"):
        return dict(action="try existing material",worker=False)
    if problem.get("procedural"):
        return dict(action="adjust procedural material",worker=False)
    if not isinstance(problem["views"],list) or len(set(problem["views"]))<2 or not problem["baseline"] or not problem["sources"]:
        raise ValueError("Keep the baseline, evidence and two locked views")
    for name in ("desktop","mobile"):
        budget = problem.get("budgets",{}).get(name,{})
        if not budget.get("route") or not all(type(budget.get(k)) in (int,float) and budget[k]>0 for k in ("p95Ms","maxMiB")):
            raise ValueError("Set a route, frame and memory budget for "+name)
    maps = set(problem["maps"])
    if not maps or not maps<=CHANNELS:
        raise ValueError("Specify material channels. Evaluate reflections in the scene")
    if maps & {"height","normal"} and not 0<problem.get("reliefMm",0):
        raise ValueError("Specify measured or bounded relief in millimetres")
    if "metalness" in maps and not problem.get("exposedMetal"):
        raise ValueError("Confirm exposed metal")
    if not problem.get("mask") or not problem.get("material") or not problem.get("guide"):
        raise ValueError("Pin a material, its UV guide and the editable region")
    if not problem.get("model") or type(problem.get("memoryGiB")) is not int or problem["memoryGiB"]<=0:
        raise ValueError("Name the installed image model and its measured working memory")
    if type(problem.get("maxPixels")) is not int or problem["maxPixels"]<=0:
        raise ValueError("Choose a texture size within the target profile")
    identity = {k:problem.get(k) for k in ("material","baseline","guide","mask","model","defect","reliefMm")}
    return dict(action="compare material candidates",worker=True,model=problem["model"],
                capability="image",memoryGiB=problem["memoryGiB"],channels={k:SPEC[k] for k in sorted(maps)},
                reuse=digest([identity,sorted(maps)]),instructions=[
                    "Preserve scale, UV boundaries, lettering and the silhouette.",
                    "Keep cast shadows, highlights and reflections out of the colour map.",
                    "Constrain height to surface relief. Test the normal direction under moving light.",
                    "Check specular highlights with roughness and the current environment."])


def check_result(problem,reply):
    request = route(problem)
    if not request["worker"] or reply.get("model")!=request["model"]:
        raise ValueError("Check the assigned model and defect")
    if not reply.get("workflow") or not reply.get("prompt") or type(reply.get("seed")) is not int:
        raise ValueError("Record the image workflow, prompt and seed")
    if reply.get("guide")!=problem["guide"] or reply.get("mask")!=problem["mask"]:
        raise ValueError("The locked UV guide or mask changed")
    if set(reply["channels"])!=set(request["channels"]):
        raise ValueError("Unexpected material channels")
    size = None
    for name,row in reply["channels"].items():
        if row["space"]!=SPEC[name] or not row.get("asset") or not re.fullmatch("[0-9a-f]{64}",row.get("hash","")):
            raise ValueError("Check the stored map hash and colour space")
        w,h = row["size"]
        if type(w) is not int or type(h) is not int or min(w,h)<1 or w*h>problem["maxPixels"] or size and size!=(w,h):
            raise ValueError("Check the texture size and alignment")
        size = w,h
    return request["reuse"]


def promote(problem,assessment):
    """The independent checker compares both views on the same basis and the same route."""
    required = ("mask","direction","neutralColour","movingLight","neighbours","mobile","desktop","review")
    if not all(assessment.get(k) for k in required):
        raise ValueError("Complete the light, neighbour and performance checks")
    if set(assessment["views"])!=set(problem["views"]):
        raise ValueError("Compare the same locked views")
    changes = []
    for v in assessment["views"].values():
        a,b = v["baseline"],v["candidate"]
        if not 0<=a<=100 or not 0<=b<=100 or not v.get("before") or not v.get("after"):
            raise ValueError("Save both view scores and renders")
        changes.append(b-a)
    within = True
    for tier in ("mobile","desktop"):
        budget = problem["budgets"][tier]
        frame = assessment[tier]
        within &= (0<frame["p95Ms"]<=budget["p95Ms"] and 0<=frame["maxMiB"]<=budget["maxMiB"]
                   and frame["route"]==budget["route"])
    return bool(within and min(changes)>=0 and max(changes)>0)
