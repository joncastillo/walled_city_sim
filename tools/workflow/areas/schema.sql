-- The scene owns its queue. Existing reference assignments stay with the scene that made them.
create table if not exists area_queue(
 scene text primary key references scenes, revision integer not null default 0,
 wave integer not null default 0, anchor text, updated text default current_timestamp);
create table if not exists area_progress(
 scene text not null references area_queue, area text not null, kind text not null,
 wave integer, priority integer, parent text, stage text, state text not null, task text,
 record text not null, stamp text not null, updated text default current_timestamp,
 primary key(scene,area), unique(task));
create table if not exists area_history(
 id integer primary key, scene text not null references area_queue, area text not null,
 revision integer not null, task text, action text not null, data text not null,
 saved text default current_timestamp);
create table if not exists area_packets(
 task text primary key references tasks, scene text not null, area text not null,
 stamp text not null, packet text not null, state text not null,
 owner text, ticket text, expires integer, result text, result_hash text,
 updated text default current_timestamp, foreign key(scene,area) references area_progress);
create table if not exists area_reservations(
 scene text not null, target text not null, task text not null references area_packets,
 primary key(scene,target));
-- Accepted poses stay fixed for other work until a reviewed replacement takes over.
create table if not exists area_placements(
 scene text not null, area text not null, object text not null, task text not null references area_packets,
 basis text not null check(basis in ('observed','inferred','fictional')), family text not null,
 asset text not null, spec text not null, pose text not null, design text, sources text not null,
 primary key(scene,object), foreign key(scene,area) references area_progress);
create index if not exists area_placed on area_placements(scene,area);
create view if not exists area_object_sources as
 select a.scene,a.area,a.object,a.task,a.basis,a.asset,a.design,j.value as source,
    e.value as evidence from area_placements a join area_packets p on p.task=a.task,
    json_each(a.sources) j,json_each(p.packet,'$.work.placement.evidence') e
 where json_extract(e.value,'$.id')=j.value;
create view if not exists area_steps as
 select a.scene,a.area,a.kind,a.wave,a.task,
  json_extract(s.value,'$.stage') as stage, json_extract(s.value,'$.state') as state,
  json_extract(s.value,'$.version') as version, json_extract(s.value,'$.blocker') as blocker,
  json_extract(s.value,'$.proof') as proof
 from area_progress a, json_each(a.record,'$.steps') s;
create index if not exists area_work on area_progress(scene,wave,priority,state);
