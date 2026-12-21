"""Private Progress data adapted from tools/run-board. Derive workers from claims."""

import time

import jobs


def attach(db, data):
    scene = data["scene"]
    live = {
        a["id"]: a["run"]
        for a in data["agents"]
        if a["heartbeat"]
        and time.time() - a["heartbeat"]
        <= jobs.snapshot(db, a["run"], a["id"])["stale_agent_timeout_seconds"]
    }
    data["agents"] = [a for a in data["agents"] if a["id"] in live]
    claims = {}
    for t in data["tasks"]:
        if t["status"] != "working":
            continue
        if live.get(t["agent"]) != t["run"]:
            t.update(status="expired", agent=None)
        elif t["subject"] in ("cutout", "integration"):
            claims[t["target"]] = t
    data["actions"] = jobs.rows(
        db,
        """select p.run,p.agent,p.created,p.status,p.detail,p.workflow,p.task,d.target
        from progress p left join discovered_tasks d on d.task=p.task where p.scene=? and p.run is not null
        union all select t.run,t.agent,t.updated,'working',t.description,t.workflow,t.id,d.target
        from tasks t left join discovered_tasks d on d.task=t.id
        where t.scene=? and t.status='working' and t.run is not null order by created desc""",
        (scene, scene),
    )
    data["actions"] = [
        a
        for a in data["actions"]
        if a["status"] != "working" or live.get(a["agent"]) == a["run"]
    ]
    for c in data["cutouts"]:
        t = claims.get(c["id"])
        c["worker"] = t["agent"] if t else None
        c["active_run"] = t["run"] if t else None
    data["run_views"] = jobs.rows(
        db,
        """with touched(run,cutout) as (
        select run,cutout from submissions union select run,cutout from scores
        union select a.run,i.cutout from integrated_views i join assemblies a on a.id=i.assembly
        union select t.run,d.target from tasks t join discovered_tasks d on d.task=t.id
         where d.kind in ('cutout','integration') and t.status='working'
        union select p.run,d.target from progress p join discovered_tasks d on d.task=p.task
         where d.kind in ('cutout','integration'))
        select x.run,x.cutout,c.description,c.asset reference,c.sample baseline,c.best,
        s.render,s.maker,g.score latest,case when i.status='failed' or a.valid then i.score end integrated,i.status integration_status,
        (select count(distinct v.object) from refinement_views v join reviews w on w.object=v.object
         where v.cutout=c.id and w.status='accepted') accepted,
        k.owners,(select group_concat(v.object,'|') from refinement_views v where v.cutout=c.id) objects,
        case when c.candidate=s.render then 'awaiting checker'
        when i.status='failed' then 'regression'
        when d.phase='diagnose' and exists(select 1 from tasks t where t.id=d.task and t.status in ('blocked','stalled')) then 'blocked'
        when c.status='processed' and d.phase='diagnose' then 'diagnose'
        else c.status end status
        from touched x join runs r on r.id=x.run join cutouts c on c.id=x.cutout
        left join routing k on k.cutout=c.id
        left join discovered_tasks d on d.target=c.id and d.kind='cutout'
        left join submissions s on s.rowid=(select max(rowid) from submissions where run=x.run and cutout=x.cutout)
        left join scores g on g.cutout=x.cutout and g.render=s.render and g.kind='checker'
        left join integrated_views i on i.cutout=x.cutout and i.assembly=(select max(id) from assemblies where run=x.run)
        left join assemblies a on a.id=i.assembly
        where r.scene=? and r.workflow='refine' order by r.rowid desc,c.id""",
        (scene,),
    )
    for v in data["run_views"]:
        t = claims.get(v["cutout"])
        if t and t["run"] == v["run"]:
            v.update(agent=t["agent"], status="working")
