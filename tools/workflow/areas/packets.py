"""Build and validate data-only assignments. Rental workers receive no database connection."""
from . import boundary, evidence, layout, materials
from .stages import current, digest, encode, instruction, task_id

REVIEW_ONLY = {"09","10","11","12"}
RESULT_KEYS = {"task","stamp","worker","ticket","output"}


def make(row,work):
    rec = row["record"]
    scope = rec["scope"]
    step = current(rec)
    if not row["wave"] or not step or step["state"]!="pending" or row["state"]!="open":
        raise ValueError("Choose an open area stage")
    code = step["stage"]
    if code in REVIEW_ONLY:
        raise ValueError("Run integration and route checks in the project checkout")
    if row["task"]!=task_id(rec):
        raise ValueError("Check the task revision")
    if work.get("area")!=scope["area"] or work.get("scene")!=scope["scene"] or work.get("stage")!=code:
        raise ValueError("The packet must match one area, scene and stage")
    area = scope["area"]
    needs = dict(capability="cpu")
    locks = {"area/"+area}
    if (not isinstance(work.get("sources"),list) or not work["sources"]
            or not all(map(evidence.text,work["sources"])) or not evidence.text(work.get("instructions"))):
        raise ValueError("Select the sources and the requested decision")
    if code=="04P":
        contract = work["placement"]
        if contract["area"]!=area or contract["kind"]!=scope["kind"]:
            raise ValueError("Use the exact placement boundary")
        boundary.prepare(contract)
        if set(evidence.check_objects(contract))!=set(work["sources"]):
            raise ValueError("List each placement source in the assignment")
        if not contract.get("fixtureVersion") or not contract.get("accessVersion"):
            raise ValueError("Pin the fixture inventory and the walk test")
        locks.update("object/"+o["id"] for o in contract["objects"])
        locks.update("joint/"+j for j in contract.get("joints",[]))
        if contract.get("wall"):
            locks.add("wall/"+contract["wall"])
        for k in contract.get("territories",[]):
            locks.add("territory/"+k)
    elif code=="04" and work.get("context",{}).get("inventory"):
        source = work["context"]["inventory"]
        locks.add("photo/"+source["records"]+"/"+str(source["batch"]))
    elif code=="05M":
        req = materials.route(work["material"])
        if not req["worker"]:
            raise ValueError("Check "+req["action"]+" first")
        needs.update({k:req[k] for k in ("capability","model","memoryGiB")})
        locks.add("material/"+work["material"]["material"])
    elif work.get("studies"):
        if code!="04" or work["studies"]["area"]!=area:
            raise ValueError("Choose a gap within the assigned area")
        work = dict(work,plans=evidence.studies(work["studies"]))
        needs.update(capability="image",model=work["model"],memoryGiB=work["memoryGiB"])
    if needs["capability"]=="image" and (not needs.get("model") or needs.get("memoryGiB",0)<=0):
        raise ValueError("Record the image worker requirements")
    message = dict(scene=scope["scene"],area=area,kind=scope["kind"],task=row["task"],stage=code,
                   decision=instruction(scope,code),revision=step["version"],version=row["stamp"],
                   requires=needs,locks=sorted(locks),work=work)
    # A result contains data only. Editable scripts, database addresses and patches are outside this format.
    return dict(message,stamp=digest(message))


def capable(packet,profile):
    needs = packet["requires"]
    if profile.get("scene")!=packet["scene"] or needs["capability"] not in profile.get("capabilities",[]):
        return False
    if needs["capability"]=="image":
        return (needs["model"] in profile.get("models",[]) and
                profile.get("freeGpuGiB",0)>=needs["memoryGiB"])
    return True


def validate(packet,result):
    if set(result)!=RESULT_KEYS or result["stamp"]!=packet["stamp"] or result["task"]!=packet["task"]:
        raise ValueError("Return the exact assignment and its fingerprint")
    reply = result["output"]
    if not isinstance(reply,dict) or len(encode(reply))>1048576:
        raise ValueError("Return a compact JSON proposal. Register files separately")
    work = packet["work"]
    if packet["stage"]=="04P":
        if set(reply)-{"poses","reason","designs"} or not reply.get("reason"):
            raise ValueError("Supply poses, reasons and any new design descriptions")
        for name,description in reply.get("designs",{}).items():
            slots = {o["id"] for o in work["placement"]["objects"] if o["basis"]=="fictional"}
            if name not in slots or not evidence.text(description):
                raise ValueError("Only an approved fictional slot can request a design")
        return dict(layout=layout.validate(work["placement"],reply["poses"]))
    if packet["stage"]=="05M":
        return dict(material=materials.check_result(work["material"],reply))
    if work.get("studies"):
        if set(reply)!={"images"}:
            raise ValueError("Return the named study records")
        plans = work["plans"]
        if len(reply["images"])!=len(plans):
            raise ValueError("Report every attempt")
        for plan,image in zip(plans,reply["images"]):
            if any(image.get(k)!=v for k,v in plan.items()) or image.get("model")!=work["model"]:
                raise ValueError("A study has lost its link to the original request")
        evidence.sources(work["studies"]["evidence"]+reply["images"])
        return dict(ideas=len(plans))
    if (set(reply)!={"finding","sources","uncertainty"} or not evidence.text(reply["finding"])
            or not evidence.text(reply["uncertainty"])):
        raise ValueError("Return a finding, source IDs and remaining uncertainty")
    if (not isinstance(reply["sources"],list) or not reply["sources"] or not all(map(evidence.text,reply["sources"]))
            or not set(reply["sources"])<=set(work["sources"])):
        raise ValueError("Cite only a supplied source. Flag missing evidence for the coordinator")
    return dict(sources=len(reply["sources"]))
