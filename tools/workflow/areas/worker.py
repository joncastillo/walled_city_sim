"""Inspect an isolated task, draft legal poses or package a worker's checked reply."""
import argparse
import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile


def include(z):
    root = Path(__file__).resolve().parent
    z.writestr("areas/__init__.py","")
    for name in ("boundary","evidence","image_files","layout","materials","packets","stages","worker"):
        z.write(root/(name+".py"),"areas/"+name+".py")


def package(destination):
    """Copy just the data validators into a portable Python application."""
    root = Path(__file__).resolve().parent
    with ZipFile(destination,"x",ZIP_DEFLATED) as z:
        z.write(root/"worker.py","__main__.py")
        include(z)
    return dict(path=str(destination),dependency="Python 3.11+ and Shapely 2")


def read(path):
    return json.loads(Path(path).read_text("utf-8-sig"))


def save(path,data):
    with Path(path).open("x",encoding="ascii") as f:
        json.dump(data,f,ensure_ascii=True,allow_nan=False,separators=(",",":"))


def verify(job):
    from areas.stages import digest,key
    body = {k:v for k,v in job.items() if k not in {"worker","ticket","stamp","leaseMinutes"}}
    if digest(body)!=job["stamp"] or not job["ticket"] or not key(job["worker"]):
        raise ValueError("Use the original coordinator assignment")
    if job["task"].split("/")[:4]!=["area",job["scene"],job["area"],job["stage"]]:
        raise ValueError("Check the scope of this task")


def summary(job):
    work = job["work"]
    result = {k:job[k] for k in ("scene","area","kind","stage","decision","requires")}
    result.update(instructions=work["instructions"],sources=work["sources"])
    if "placement" in work:
        r = work["placement"]
        result.update(use=r["use"],basis=r["useBasis"],reserved=len(r["fixed"]),
                      editable=[{k:o[k] for k in ("id","basis","family","mount","size")} for o in r["objects"]])
    elif "plans" in work:
        result.update(studies=work["plans"],guide=next(r for r in work["studies"]["evidence"]
                      if r["id"]==work["studies"]["guide"]))
    elif "material" in work:
        from areas.materials import route
        result.update(material=work["material"],checks=route(work["material"]))
    elif "context" in work:
        result.update(context=work["context"])
    return result


def draft(job,attempt):
    from areas.layout import propose
    if job["stage"]!="04P":
        raise ValueError("Choose a placement task")
    candidates = propose(job["work"]["placement"],attempt)
    if not candidates:
        raise ValueError("No clear layout found. Inspect the limits and report the conflict")
    return [dict(poses=r["poses"],reason="") for r in candidates]


def reply(job,output):
    from areas.packets import validate
    verify(job)
    result = {k:job[k] for k in ("task","stamp","worker","ticket")}
    result["output"] = output
    validate(job,result)
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="action",required=True)
    if not getattr(sys,"frozen",False) and Path(__file__).name=="worker.py":
        sub.add_parser("pack").add_argument("file",type=Path)
        sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
    for name in ("view","draft","reply","images"):
        cmd = sub.add_parser(name)
        cmd.add_argument("job")
        if name=="draft":
            cmd.add_argument("--attempt",type=int,default=1)
        if name=="reply":
            cmd.add_argument("answer")
            cmd.add_argument("out")
        if name=="images":
            cmd.add_argument("source",type=Path)
            cmd.add_argument("destination",type=Path)
    args = p.parse_args()
    if args.action=="pack":
        return package(args.file)
    job = read(args.job)
    verify(job)
    if args.action=="view":
        return summary(job)
    if args.action=="draft":
        return draft(job,args.attempt)
    if args.action=="images":
        from areas.image_files import collect
        return collect(job,args.source,args.destination)
    save(args.out,reply(job,read(args.answer)))
    return dict(task=job["task"],saved=args.out)


if __name__=="__main__":
    try:
        print(json.dumps(main(),ensure_ascii=True,indent=2))
    except (ValueError,OSError,KeyError,TypeError) as exc:
        raise SystemExit(str(exc)) from None
