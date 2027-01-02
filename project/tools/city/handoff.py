"""Prepare 04 extraction from the private 03B reports. Leave the tasks unclaimed."""
import argparse
from collections import Counter
from contextlib import closing
import json
from pathlib import Path
import sys

from cutout_sources import BATCHES, TASK, collect
from review_index import OUT, select
from source_links import literal

sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"tools/workflow"))

SCENE = "lane-20261220"
GUIDE = " See project/docs/research/places.md."
CHECKS = {
    "symbols":("layout","done","Reviewed isolated marks and eight traces against the previous editions.",None),
    "access":("layout","blocked","Tested all four sides of Fuk Tak from three existing routes.",
              "No ground beyond the paths. Verify the bearing and street edge before adding an approach."),
    "gaps":("layout","done","Compared the four enclosed spaces. Retain all four without a through route.",None),
    "views":("layout","done","Checked 369 book records, 40 markers and repeated photographs. Keep 17, 24 and 40 disputed.",None),
    "walking":("layout","blocked","Existing paths and two well rims checked both ways.",
               "Repeat with carried objects after placing new street fittings. Check sight lines separately."),
    "sources":("research","open","Find records for the remaining detailed objects in sources.html. Check location and appearance separately.",None),
    "utilities":("research","blocked","Recorded the reconstructed meter, valve and utility paths in kowloon_service_evidence.",
                 "Need visible endpoints for suppliers, deliveries, room ties and outfalls. See city-04/05-services."),
    "roofs":("research","blocked","Compared the 49 proposed hut positions with the registered aerials.",
             "Need another angle for the roof assignments and materials. Keep access to tanks and hatches clear."),
    "surroundings":("research","blocked","Compared outer streets, park and cemetery. Footprints remain map context.",
                    "Need independent views for entrances, heights and the extent of the hill. Check SMO flight dates."),
}
SCHEMA = """create table if not exists kowloon_extraction_sources(
 task text not null references tasks(id), source text not null,
 purpose text not null check(purpose in ('study','compare','map','context','note')),
 parent text, review text, digest text, primary key(task,source),
 check((purpose='note')=(digest is null)),check((review is null)=(parent is null)));"""
FIELDS = "task,source,purpose,parent,review,digest"
INDEX = """select c.id,a.hash,s.name,f.view_key,p.id,
 case when json_valid(l.metadata) then json_extract(l.metadata,'$.reviewOf') end
 from catalog c left join assets a on a.id=c.asset and a.status='ready'
 left join reference_sets s on s.id=c.id
 left join kowloon_reference_frames f on f.id=c.id and f.digest=a.hash
 left join photos p on p.id=c.id left join library l on l.id=c.id
 where c.id not like '%fable%'"""
TASKS = "select * from tasks where id like 'city-03b/check-%' or id like 'city-04/%'"


def prepare():
    def read(key):
        return json.loads((OUT/(key+".json")).read_text(encoding="utf8"))
    audit = read("handoff")
    records = [read(k)["records"] for k in ("views","markers","survey","surroundings","roofs")]
    views,markers = records[:2]
    if (list(audit["views"].values())!=views or audit["markers"]!=markers
            or [len(rows) for rows in records]!=[369,40,39,13,49]
            or Counter(r["placement"] for r in views)!={"hold":227,"comparison":113,"excluded":29}
            or audit["directions"]!=256 or audit["mesh"]["holes"] or audit["mesh"]["obstructions"]
            or len(audit["gaps"])!=4 or len(audit["uncertain"])!=8
            or len(read("survey")["probes"]["stops"])!=12
            or {r["marker"] for r in markers if r["evidence"]=="conflict"}!={17,24,40}):
        raise ValueError("Recheck the 03B scope and refresh the reports before updating the tasks")
    return collect(*records),views


def definitions():
    rows = {}
    for suffix,(workflow,status,body,blocker) in CHECKS.items():
        key = "city-03b/check-"+suffix
        rows[key] = dict(id=key,scene=SCENE,workflow=workflow,description=body+GUIDE,status=status,blocker=blocker)
    for suffix,body in BATCHES.items():
        key = TASK+suffix
        text = body+" Extraction only. Read kowloon_extraction_sources for this task."+GUIDE
        rows[key] = dict(id=key,scene=SCENE,workflow="cutouts",description=text,status="open",blocker=None)
    return rows


def bind(links,catalog):
    records = {k:(h,scope,frame,photo,original) for k,h,scope,frame,photo,original in catalog}
    rows,attachments,frames = set(),set(),{}
    for (task,key),(purpose,parent,review) in links.items():
        digest,scope,frame,photo,_ = records[key]
        if ((digest is None)!=(purpose=="note") or purpose=="study" and scope!="primary"
                or purpose in ("compare","study") and (scope not in ("primary","comparison") or not frame)):
            raise ValueError("Unverified source "+key)
        if review and (records[review][-1]!=key or records[parent][2]!=frame or (task,parent) not in links):
            raise ValueError("Check parent and review for "+key)
        rows.add((task,key,purpose,parent,review,digest))
        if frame:
            frames[key] = frame
        if photo:
            attachments.add((task,photo))
    return rows,attachments,frames


def changes(current,expected,discovered):
    updates = []
    for key,r in expected.items():
        old = current.get(key)
        if old and all(old[k]==v for k,v in r.items()):
            continue
        if (key in discovered or old and (old["scene"]!=SCENE or old["workflow"]!=r["workflow"]
                or old["status"]!="open" or old["agent"] or old["run"] or old["blocker"])):
            raise ValueError("Do not overwrite a claimed or changed task "+key)
        updates.append(r)
    return updates


def pending(prior,desired):
    # A refreshed source or a manual reclassification needs a fresh review.
    tasks = {r[0] for r in desired}
    extra = {r for r in prior-desired if r[0] in tasks}
    if extra:
        raise ValueError("Recheck existing assignment "+str(sorted(extra)[0][:2]))
    return sorted(desired-prior)


def saved():
    return set(map(tuple,select("select "+FIELDS+" from kowloon_extraction_sources where task like 'city-04/%'")))


def apply(tasks,rows,attachments):
    import scene
    import service
    import storage

    service.query(SCHEMA)
    previous = saved()
    new = pending(previous,rows)
    with closing(storage.connect()) as db, db:
        current = {r["id"]:dict(r) for r in db.execute(TASKS)}
        discovered = {r[0] for r in db.execute("select task from discovered_tasks where task like 'city-%'")}
        prior = {tuple(r) for r in db.execute("select task,photo from task_photos where task like 'city-04/%'")}
        updates = changes(current,tasks,discovered)
        if previous and any(t["id"] in current for t in updates):
            raise ValueError("Keep changes made to the tasks since the handoff")
        touched = {r[0] for r in new}|{t for t,_ in attachments-prior}
        for k in touched & current.keys():
            if current[k]["agent"] or current[k]["run"] or current[k]["status"]!="open" or k in discovered:
                raise ValueError("Source changes require an unclaimed task "+k)
        backup = OUT/"before-extraction.json"
        if not backup.exists():
            backup.write_text(json.dumps(dict(tasks=current,photos=sorted(prior))),encoding="ascii")
        for r in updates:
            scene.save(db,"tasks",r)
            db.execute("update tasks set updated=current_timestamp where id=?",(r["id"],))
        for task,photo in sorted(attachments-prior):
            scene.save(db,"task_photos",dict(task=task,photo=photo))
    for start in range(0,len(new),80):
        values = ",".join("("+",".join(map(literal,r))+")" for r in new[start:start+80])
        service.query("insert into kowloon_extraction_sources("+FIELDS+") values "+values+" on conflict do nothing")
    print("Updated",len(updates),"tasks,",len(new),"sources,",len(attachments-prior),"photo links")


def verify(tasks,rows,attachments):
    current = {k:(scene,flow,text,status,blocker) for k,scene,flow,text,status,blocker in
               select(TASKS.replace("*","id,scene,workflow,description,status,blocker"))}
    for key,r in tasks.items():
        if current.get(key)!=tuple(r[k] for k in ("scene","workflow","description","status","blocker")):
            raise ValueError("Check task "+key)
    photos = set(map(tuple,select("select task,photo from task_photos where task like 'city-04/%'")))
    if not attachments<=photos or pending(saved(),rows):
        raise ValueError("Missing extraction links")
    print("Verified",len(tasks),"tasks,",len(rows),"sources and",len(attachments),"photo links")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--publish",action="store_true")
    mode.add_argument("--verify",action="store_true")
    args = parser.parse_args()
    links,views = prepare()
    tasks = definitions()
    rows,attachments,frames = bind(links,select(INDEX))
    if args.publish:
        apply(tasks,rows,attachments)
    if args.publish or args.verify:
        verify(tasks,rows,attachments)
    from extraction_report import report
    report(tasks,rows,frames,views)
    selected = [r[1] for r in rows if r[2] in ("study","compare")]
    print(len(BATCHES),"batches,",len(selected),"study and comparison records,",
          len({frames[k] for k in selected}),"distinct views")


if __name__=="__main__":
    main()
