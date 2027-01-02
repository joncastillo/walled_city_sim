"""Package the exact PNG files and run metadata produced by a local image model."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path

from . import materials, worker
from .evidence import text
from .stages import digest


def png(data):
    from PIL import Image
    with Image.open(BytesIO(data)) as image:
        if image.format!="PNG" or getattr(image,"is_animated",False):
            raise ValueError("Return one PNG per output")
        size = list(image.size)
        image.verify()
        return size


def inspect(folder,slot,scene,files):
    path = folder/(slot+".png")
    if path.is_symlink() or not path.is_file():
        raise ValueError("Provide "+path.name)
    data = path.read_bytes()
    h = sha256(data).hexdigest()
    if h in files:
        raise ValueError("Return distinct images")
    files[h] = data
    return dict(hash=h,asset=scene+"/image/"+h,size=png(data))


def studies(work,log,folder,scene,files):
    attempts = log.get("attempts",[])
    if len(attempts)!=len(work["plans"]):
        raise ValueError("Record all three attempts")
    result = []
    inputs = {r["hash"] for r in work["studies"]["evidence"]}
    for i,plan in enumerate(work["plans"]):
        attempt = attempts[i]
        if any(attempt.get(k)!=plan[k] for k in ("prompt","seed","guide","camera")):
            raise ValueError("Check the exact guide, camera, prompt and seed used for this attempt")
        image = inspect(folder,"study-"+str(i+1),scene,files)
        if image["hash"] in inputs or image["hash"]!=attempt.get("hash"):
            raise ValueError("Check the saved output for each attempt")
        row = dict(plan,**image,model=log["model"],workflow=log["workflow"],
                   id="study/"+image["hash"],type="image",locator=image["asset"],
                   claim="Fictional layout study. Use only to explore the recorded gap.")
        if attempt.get("graph"):
            row.update(graph=attempt["graph"],graphHash=digest(attempt["graph"]))
        result.append(row)
    return dict(images=result)


def collect(job,folder,destination):
    """Validate before writing. The coordinator reopens all files before registering them."""
    worker.verify(job)
    if job["requires"]["capability"]!="image":
        raise ValueError("Choose an image assignment")
    folder,destination = Path(folder),Path(destination)
    log = worker.read(folder/"run.json")
    if log.get("model")!=job["requires"]["model"] or not text(log.get("workflow")):
        raise ValueError("Record the exact model and workflow used")
    files = {}
    work,scene = job["work"],job["scene"]
    if "studies" in work:
        output = studies(work,log,folder,scene,files)
    else:
        output = {k:log[k] for k in ("workflow","model","prompt","seed","guide","mask")}
        channels = materials.route(work["material"])["channels"]
        output["channels"] = {k:dict(inspect(folder,k,scene,files),space=v) for k,v in channels.items()}
    reply = worker.reply(job,output)
    destination.mkdir(parents=True,exist_ok=False)
    for h,data in files.items():
        (destination/(h+".png")).write_bytes(data)
    worker.save(destination/"result.json",reply)
    return dict(task=job["task"],images=len(files),saved=str(destination))
