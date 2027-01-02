"""Private host controls. Give a worker one file and retain source decisions on the host."""
from pathlib import Path
import json

from areas import dispatch, stages, worker
from inventory import SCENE, PROJECT
import assignments
import controls
import placement
import room_plan
import room_services


def commands(group):
    def change(name,help):
        cmd = group.add_parser(name,help=help)
        cmd.add_argument("--apply",action="store_true",help="Save the preview")
        return cmd
    def profile(cmd):
        cmd.add_argument("--model",action="append",default=[])
        cmd.add_argument("--free-gib",type=float,default=0)
        cmd.add_argument("--images-only",action="store_true")
    make = change("prepare","Prepare one current stage. Research starts with checked leads")
    make.add_argument("area")
    make.add_argument("--brief",type=Path)
    make.add_argument("--guide",type=Path,help="Save the original empty view used for these studies")
    fit = group.add_parser("fit",help="Check a placement brief and propose layouts without assigning a worker")
    fit.add_argument("file",type=Path)
    variants = group.add_parser("variants",help="Choose period comparisons for marked designs before fitting")
    variants.add_argument("file",type=Path)
    units = group.add_parser("units",help="Inspect estimated unit feeds for a building and floor")
    units.add_argument("lot")
    units.add_argument("floor",type=int)
    change("connect","Check the reviewed service link of a room").add_argument("file",type=Path)
    for name,help in (("room","Register a reviewed floor plan"),("record","Record an independent local review")):
        change(name,help).add_argument("file",type=Path)
    extra = change("request","Record a changed input, feedback or an optional review")
    extra.add_argument("area")
    extra.add_argument("stage")
    extra.add_argument("file",type=Path)
    profile(group.add_parser("capacity",help="Count tasks that can run at once on the requested profile"))
    lease = group.add_parser("claim",help="Lease a prepared map task to one worker")
    profile(lease)
    lease.add_argument("worker")
    lease.add_argument("--task")
    lease.add_argument("--minutes",type=int,default=30)
    lease.add_argument("--out",required=True,type=Path)
    receive = group.add_parser("receive",help="Check the worker reply, then reserve it for review")
    receive.add_argument("file",type=Path)
    receive.add_argument("--files",type=Path,help="Directory of PNG files named by hash")
    inspect = group.add_parser("proposal",help="Inspect the returned data and hash without an access ticket")
    inspect.add_argument("task")
    review = group.add_parser("review",help="Independently accept or reject a checked result")
    review.add_argument("task")
    review.add_argument("reviewer")
    review.add_argument("proof",type=Path)
    decision = review.add_mutually_exclusive_group(required=True)
    decision.add_argument("--accept",action="store_true")
    decision.add_argument("--reject",action="store_true")
    withdraw = group.add_parser("withdraw",help="Retire a stale packet without erasing the result")
    withdraw.add_argument("task")
    withdraw.add_argument("reviewer")
    withdraw.add_argument("reason")


def profile(args):
    caps = [] if args.images_only else ["cpu"]
    if args.model and args.free_gib>0:
        caps.append("image")
    if not caps:
        raise ValueError("Provide the installed model and free GPU memory")
    return dict(scene=SCENE,worker=getattr(args,"worker","preview"),capabilities=caps,models=args.model,
                freeGpuGiB=args.free_gib)


def transfer(args,db):
    dest = args.out.resolve()
    if not dest.is_relative_to((PROJECT.parent/".local").resolve()) or dest.exists():
        raise ValueError("Choose a new private job file under .local")
    dest.parent.mkdir(exist_ok=True,parents=True)
    checks = assignments.checks(db)
    locked = dest.with_suffix(".guide.png")
    def verify(packet,rows):
        checks(packet,rows)
        if "studies" in packet["work"]:
            from artifacts import saved_guide
            data = saved_guide(db,packet,download=True)
            if locked.exists() and (locked.is_symlink() or locked.read_bytes()!=data):
                raise ValueError("Choose a fresh destination for the locked view")
            if not locked.exists():
                with locked.open("xb") as f:
                    f.write(data)
    job = dispatch.claim(db,SCENE,profile(args),args.task,args.minutes,verify=verify)
    if not job:
        return dict(available=False)
    worker.save(dest,job)
    return dict(available=True,task=job["task"],worker=job["worker"],saved=str(dest),minutes=args.minutes,
                **({"guide":str(locked)} if "studies" in job["work"] else {}))


def command(args,db,rows):
    cmd = args.command
    read = worker.read
    if cmd=="units":
        return room_services.options(db,args.lot,args.floor)
    if cmd=="connect":
        return room_services.bind(db,read(args.file),args.apply)
    if cmd=="prepare":
        return assignments.prepare(db,args.area,read(args.brief) if args.brief else None,args.apply,args.guide)
    if cmd=="capacity":
        return assignments.capacity(db,profile(args))
    if cmd=="claim":
        return transfer(args,db)
    if cmd=="receive":
        return dispatch.receive(db,SCENE,read(args.file),verify=assignments.checks(db,args.files))
    if cmd=="proposal":
        _,_,r,p = dispatch.locate(db,SCENE,args.task,"returned")
        return dict(author=r["owner"],task=args.task,area=p["area"],decision=p["decision"],sources=p["work"]["sources"],
                    result=r["result_hash"],proposal=json.loads(r["result"]))
    if cmd=="review":
        proof = read(args.proof)
        if args.accept:
            _,_,r,p = dispatch.locate(db,SCENE,args.task,"returned")
            if p["stage"]=="04" and not (proof.get("placement") or proof.get("empty")):
                raise ValueError("Pin checked bounds and inventory before placement")
        return dispatch.review(db,SCENE,args.task,args.reviewer,proof,args.accept,verify=assignments.checks(db))
    if cmd=="withdraw":
        return dispatch.withdraw(db,SCENE,args.task,args.reviewer,args.reason)
    if cmd=="record":
        return controls.record(db,read(args.file),args.apply)
    if cmd=="request":
        return controls.request(db,args.area,args.stage,read(args.file),args.apply)
    if cmd=="room":
        plan = read(args.file)
        controls.live(db,plan["lot"])
        return room_plan.register(db,plan,args.apply)
    if cmd in ("fit","variants"):
        request = read(args.file)["placement"]
        row = rows[request["area"]]
        scope = row["record"]["scope"]
        if not row["wave"]:
            raise ValueError("This area has no reviewed parent")
        if cmd=="variants":
            from variations import preview
            return preview(db,scope,request)
        result = placement.preview(placement.contract(db,scope,request))
        result["placement"] = assignments.placement_hash(request)
        return result
    raise ValueError("Unknown command")
