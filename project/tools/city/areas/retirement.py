"""Read-only inventory of dependencies to protect when the original map leaves play."""
from inventory import SCENE
import service
from d1 import statement

ORIGINAL = "lane-20261220"


def report(db):
    ids = [r["task"] for r in db.rows("""select distinct j.value as task from area_progress a,
        json_each(a.record,'$.scope.references') j where a.scene=?""",SCENE)]
    if not ids:
        raise ValueError("Check the map's source groups")
    def catalog(sql,*params):
        sql = sql.replace("GROUPS_FROM_MAP","values "+",".join("(?)" for _ in ids))
        data = service.query(statement(sql,(*ids,*params)))[0]
        return [dict(zip(data["columns"],r)) for r in data["rows"]]
    groups = catalog("""with links(task) as (GROUPS_FROM_MAP)
      select t.id,t.status,count(e.source) links,count(distinct e.source) source_ids
      from tasks t join links l on l.task=t.id left join kowloon_extraction_sources e on e.task=t.id
      where t.scene=? group by t.id,t.status order by t.id""",ORIGINAL)
    counts = catalog("""with protected(id) as (GROUPS_FROM_MAP),
      depends as (select e.task,e.source from kowloon_extraction_sources e join protected p on e.task=p.id),
      linked as (select distinct t.photo from task_photos t join protected p on t.task=p.id),
      old_assets(asset) as (
        select asset from photos where scene=?
        union select render from objects where scene=? and render is not null
        union select c.asset from cutouts c join photos p on c.photo=p.id where p.scene=? and c.asset is not null)
      select
        (select count(*) from tasks where scene=?) originalTasks,
        (select count(*) from tasks where scene=? and (agent is not null or status='working')) assignedTasks,
        (select count(*) from photos where scene=?) originalPhotos,
        (select count(*) from objects where scene=?) originalObjects,
        (select count(*) from placement_checks where scene=?) placementChecks,
        (select count(*) from protected) linkedTaskGroups,
        (select count(distinct source) from depends) linkedSourceIds,
        (select count(*) from linked) linkedPhotoIds,
        (select count(*) from photos p join linked l on p.id=l.photo where p.scene=?) linkedOriginalPhotos,
        (select count(distinct l.asset) from library l join old_assets a on a.asset=l.asset) libraryAssets,
        (select count(*) from dependencies d join old_assets a on a.asset=d.input
          where d.output not in (select asset from old_assets)) otherAssetOutputs,
        (select count(distinct p.id) from object_references r join objects o on o.id=r.object
          left join cutouts c on c.id=r.cutout join photos p on p.id=coalesce(r.photo,c.photo)
          where o.scene!=? and p.scene=?) photosInOtherScenes""",*([ORIGINAL]*11))[0]
    return dict(mode="read-only",original=ORIGINAL,persistent=SCENE,counts=counts,
                preserve=groups,decision="Keep dependencies. Review the full database and game references before retirement.",
                coverage="Direct task, photo, library and asset links only. A zero count does not establish that a file is unused.")
