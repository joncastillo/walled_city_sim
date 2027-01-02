"""Run one sealed fictional study assignment on the worker's local ComfyUI."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile

SHIPPED = Path(__file__).name=="__main__.py"
if not SHIPPED:
    HERE = Path(__file__).resolve().parent
    sys.path[:0] = [str(HERE.parents[3]/"tools/workflow"),str(HERE.parents[1]/"textures")]

import h3
from areas import image_files, worker
from areas.stages import digest


def pack(destination):
    with ZipFile(destination,"x",ZIP_DEFLATED) as archive:
        archive.write(Path(__file__),"__main__.py")
        archive.write(Path(h3.__file__),"h3.py")
        worker.include(archive)
    return dict(path=str(destination),dependencies=["Pillow","Shapely 2","ComfyUI with P-H3-Image"])


def prepare(job,guide):
    worker.verify(job)
    work = job["work"]
    if (job["stage"]!="04" or job["requires"]["capability"]!="image"
            or not work.get("studies") or len(work.get("plans",[]))!=3):
        raise ValueError("Select a task with three guide-based studies")
    locked = worker.summary(job)["guide"]
    data = guide.read_bytes()
    if sha256(data).hexdigest()!=locked["hash"]:
        raise ValueError("Use the exact reviewed empty scene")
    size = image_files.png(data)
    if list(h3.fit(size))!=size:
        raise ValueError("Prepare the locked view with dimensions divisible by 32")
    limit = work["studies"].get("maxPixels")
    if limit and size[0]*size[1]>limit:
        raise ValueError("Prepare a guide within the assigned image budget")
    for plan in work["plans"]:
        if plan["camera"]!=locked["camera"] or plan["guide"]!=locked["id"] or plan["basis"]!="fictional":
            raise ValueError("Check the locked guide and camera")
        graph = h3.graph([locked["hash"]+".png"],plan["prompt"],size,plan["seed"])
        if graph["model"]["inputs"]["unet_name"]!=job["requires"]["model"]:
            raise ValueError("Select a compatible installed model for this job")
    return size,locked["hash"]


def run(job,guide,destination,port):
    """Keep the assignment ticket on this worker. ComfyUI only sees the guide, prompt and seed."""
    size,source = prepare(job,guide)
    if not 1<=port<=65535 or guide.suffix.lower()!=".png":
        raise ValueError("Choose a local ComfyUI port and a PNG guide")
    dest = destination/"attempts"
    dest.mkdir(parents=True,exist_ok=True)
    if (destination/"return").exists():
        raise ValueError("This assignment already has a return package")
    attempts = []
    for i,plan in enumerate(job["work"]["plans"],1):
        graph = h3.graph([source+".png"],plan["prompt"],size,plan["seed"])
        stamp = digest([job["stamp"],graph])
        path = dest/("study-"+str(i)+".png")
        note = path.with_suffix(".json")
        if note.exists():
            saved = worker.read(note)
            if saved["request"]!=stamp or saved["hash"]!=sha256(path.read_bytes()).hexdigest():
                raise ValueError("Use a fresh directory for this assignment")
        else:
            if path.exists():
                raise ValueError("Inspect the incomplete output before running again")
            print("Generating fictional study",i,"of 3",file=sys.stderr,flush=True)
            data = h3.paint("http://127.0.0.1:"+str(port),[guide],plan["prompt"],size,plan["seed"])
            if image_files.png(data)!=size or sha256(data).hexdigest()==source:
                raise ValueError("Check the output dimensions and change against the guide")
            saved = {k:plan[k] for k in ("prompt","seed","guide","camera")}
            saved.update(request=stamp,graph=graph,hash=sha256(data).hexdigest())
            with path.open("xb") as f:
                f.write(data)
            worker.save(note,saved)
        attempts.append(saved)
    log = dict(model=job["requires"]["model"],workflow="ComfyUI P-H3-Image / guide edit",attempts=attempts)
    if not (dest/"run.json").exists():
        worker.save(dest/"run.json",log)
    elif worker.read(dest/"run.json")!=log:
        raise ValueError("The earlier run used different inputs")
    return image_files.collect(job,dest,destination/"return")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    cmd = p.add_subparsers(dest="action",required=True)
    if not SHIPPED:
        cmd.add_parser("pack").add_argument("file",type=Path)
    for action in ("check","run"):
        tool = cmd.add_parser(action)
        tool.add_argument("job",type=Path)
        tool.add_argument("guide",type=Path)
        if action=="run":
            tool.add_argument("destination",type=Path)
            tool.add_argument("--port",type=int,default=8188)
    args = p.parse_args()
    if args.action=="pack":
        return pack(args.file)
    job = worker.read(args.job)
    if args.action=="check":
        size,guide = prepare(job,args.guide)
        return dict(size=size,guide=guide,model=job["requires"]["model"],attempts=3)
    return run(job,args.guide,args.destination,args.port)


if __name__=="__main__":
    try:
        print(json.dumps(main(),ensure_ascii=True))
    except (ValueError,KeyError,TypeError,OSError) as exc:
        raise SystemExit(str(exc)) from None
