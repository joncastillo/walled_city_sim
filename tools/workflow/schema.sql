CREATE TABLE projects(id TEXT PRIMARY KEY);

CREATE TABLE scenes(id TEXT PRIMARY KEY, project TEXT NOT NULL REFERENCES projects);

CREATE TABLE settings(scope TEXT, owner TEXT, name TEXT, value TEXT NOT NULL, PRIMARY KEY(scope,owner,name));

CREATE TABLE settings_history(scope TEXT, owner TEXT, name TEXT, value TEXT, changed DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE runs(id TEXT PRIMARY KEY, scene TEXT NOT NULL REFERENCES scenes, workflow TEXT NOT NULL,
 started INTEGER DEFAULT(unixepoch()), reason TEXT, summary TEXT, next_action TEXT, ended INTEGER);

CREATE TABLE run_settings(run TEXT REFERENCES runs, agent TEXT, config TEXT, PRIMARY KEY(run,agent));

CREATE TABLE agents(id TEXT PRIMARY KEY, run TEXT NOT NULL REFERENCES runs, lease TEXT UNIQUE,
 heartbeat INTEGER, port INTEGER UNIQUE, url TEXT, worktree TEXT UNIQUE, test TEXT);

CREATE TABLE tasks(id TEXT PRIMARY KEY, scene TEXT NOT NULL REFERENCES scenes, workflow TEXT NOT NULL,
 description TEXT NOT NULL, status TEXT DEFAULT 'open', blocker TEXT, agent TEXT REFERENCES agents,
 run TEXT REFERENCES runs, updated DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE queue(id INTEGER PRIMARY KEY, resource TEXT, agent TEXT REFERENCES agents, active INTEGER DEFAULT 0,
 UNIQUE(resource,agent));

CREATE TABLE progress(id INTEGER PRIMARY KEY, scene TEXT REFERENCES scenes, workflow TEXT,
 agent TEXT REFERENCES agents, run TEXT REFERENCES runs, task TEXT REFERENCES tasks,
 status TEXT, detail TEXT, cost REAL DEFAULT 0 CHECK(cost>=0), created DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE assets(id TEXT PRIMARY KEY, path TEXT NOT NULL UNIQUE, hash TEXT, version INTEGER DEFAULT 1,
 status TEXT DEFAULT 'ready', updated DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE dependencies(input TEXT REFERENCES assets, output TEXT REFERENCES assets, PRIMARY KEY(input,output));

CREATE TABLE objects(id TEXT PRIMARY KEY, scene TEXT NOT NULL REFERENCES scenes, description TEXT NOT NULL,
 component TEXT, render TEXT REFERENCES assets, status TEXT DEFAULT 'draft', agent TEXT REFERENCES agents);

CREATE TABLE photos(id TEXT PRIMARY KEY, scene TEXT NOT NULL REFERENCES scenes, asset TEXT NOT NULL REFERENCES assets,
 origin TEXT NOT NULL CHECK(origin IN ('research','refine')), purpose TEXT NOT NULL, target TEXT REFERENCES objects,
 source TEXT, historical_date TEXT, acquired TEXT, agent TEXT REFERENCES agents, run TEXT REFERENCES runs,
 description TEXT NOT NULL, confidence TEXT, inspected INTEGER DEFAULT 0, applicable INTEGER DEFAULT 0,
 saturated INTEGER DEFAULT 0, notes TEXT, UNIQUE(scene,asset,origin,target),
 CHECK(origin='research' OR target IS NOT NULL),
 CHECK(inspected BETWEEN 0 AND applicable AND (saturated=0 OR
 (origin='research' AND inspected=applicable AND applicable>0 AND length(coalesce(notes,''))>0))));

CREATE TABLE cutouts(id TEXT PRIMARY KEY, photo TEXT NOT NULL REFERENCES photos, asset TEXT REFERENCES assets,
 description TEXT NOT NULL, box TEXT, status TEXT DEFAULT 'open', sample TEXT REFERENCES assets,
 tries INTEGER DEFAULT 0, dry INTEGER DEFAULT 0, best REAL, legacy TEXT, candidate TEXT REFERENCES assets, checked REAL, checker TEXT, finish_reason TEXT);

CREATE TABLE object_references(object TEXT REFERENCES objects, photo TEXT REFERENCES photos,
 cutout TEXT REFERENCES cutouts, UNIQUE(object,photo,cutout));

CREATE TABLE scores(id TEXT PRIMARY KEY, cutout TEXT REFERENCES cutouts, object TEXT REFERENCES objects,
 score REAL, render TEXT REFERENCES assets, detail TEXT, agent TEXT REFERENCES agents, created DEFAULT CURRENT_TIMESTAMP, kind TEXT DEFAULT 'legacy', run TEXT REFERENCES runs);

CREATE TABLE reviews(id TEXT PRIMARY KEY, scene TEXT REFERENCES scenes, object TEXT REFERENCES objects,
 workflow TEXT, reviewer TEXT, status TEXT, detail TEXT, created DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE characters(id TEXT PRIMARY KEY, scene TEXT REFERENCES scenes, description TEXT, rig TEXT,
 voice TEXT, asset TEXT REFERENCES assets, status TEXT);

CREATE TABLE motions(id TEXT PRIMARY KEY, character TEXT REFERENCES characters NOT NULL, description TEXT,
 asset TEXT REFERENCES assets, preview TEXT REFERENCES assets, parameters TEXT, status TEXT);

CREATE TABLE audio(id TEXT PRIMARY KEY, scene TEXT REFERENCES scenes, character TEXT REFERENCES characters,
 description TEXT, language TEXT, parameters TEXT, asset TEXT REFERENCES assets, status TEXT, payment INTEGER REFERENCES progress);

CREATE TABLE lighting(id TEXT PRIMARY KEY, scene TEXT REFERENCES scenes, description TEXT,
 asset TEXT REFERENCES assets, before TEXT REFERENCES assets, preview TEXT REFERENCES assets, status TEXT);

CREATE TABLE embeddings(kind TEXT, digest TEXT, model TEXT, version TEXT, vector TEXT,
 PRIMARY KEY(kind,digest,model,version));

CREATE TABLE archive(source TEXT PRIMARY KEY, data TEXT);

CREATE TABLE library(id TEXT PRIMARY KEY, description TEXT, asset TEXT REFERENCES assets, metadata TEXT);

CREATE TABLE submissions(
 cutout TEXT REFERENCES cutouts, render TEXT REFERENCES assets, hash TEXT NOT NULL,
 maker TEXT NOT NULL REFERENCES agents, run TEXT NOT NULL REFERENCES runs,
 note TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(cutout,render));

CREATE TABLE capture_views(
 cutout TEXT PRIMARY KEY REFERENCES cutouts,
 camera TEXT NOT NULL, box TEXT NOT NULL, updated DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE captures(
 cutout TEXT REFERENCES cutouts, render TEXT REFERENCES assets,
 camera TEXT NOT NULL, box TEXT NOT NULL, revision TEXT NOT NULL,
 created DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(cutout,render,revision,camera,box)
);

CREATE TABLE capture_pairs(
 frame_hash TEXT, box TEXT, reference_hash TEXT, edge INTEGER,
 render TEXT REFERENCES assets, pair_hash TEXT NOT NULL,
 PRIMARY KEY(frame_hash,box,reference_hash,edge)
);

CREATE TABLE setup_answers(
 id INTEGER PRIMARY KEY, run TEXT NOT NULL REFERENCES runs,
 topic TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('user','delegated','open')),
 answer TEXT NOT NULL CHECK(json_valid(answer)), created DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE verification(
 run TEXT PRIMARY KEY REFERENCES runs, evidence TEXT NOT NULL CHECK(json_valid(evidence)),
 created DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE task_events(
 id INTEGER PRIMARY KEY, task TEXT NOT NULL REFERENCES tasks,
 scene TEXT NOT NULL REFERENCES scenes, workflow TEXT NOT NULL,
 description TEXT NOT NULL, status TEXT NOT NULL, agent TEXT, blocker TEXT,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE task_photos(
 task TEXT NOT NULL REFERENCES tasks, photo TEXT NOT NULL REFERENCES photos,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(task,photo));

CREATE TABLE index_versions(
 kind TEXT, model TEXT, version TEXT NOT NULL, PRIMARY KEY(kind,model));

CREATE TABLE image_descriptions(
 digest TEXT, model TEXT, version TEXT, caption TEXT NOT NULL, author TEXT,
 created TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(digest,model,version));

CREATE TABLE index_jobs(
 kind TEXT, digest TEXT, model TEXT, version TEXT,
 token TEXT, author TEXT, until INTEGER DEFAULT 0, attempts INTEGER DEFAULT 0, error TEXT,
 PRIMARY KEY(kind,digest,model,version));

CREATE TABLE discovered_tasks(
 task TEXT PRIMARY KEY REFERENCES tasks, kind TEXT NOT NULL, target TEXT NOT NULL,
 phase TEXT NOT NULL, exclude_agent TEXT, fingerprint TEXT NOT NULL);

CREATE TABLE checker_grades(
 score_id TEXT PRIMARY KEY REFERENCES scores,
 grades TEXT NOT NULL CHECK(json_valid(grades)),
 minimum REAL NOT NULL CHECK(minimum BETWEEN 0 AND 5));

CREATE TABLE escalations(
 id INTEGER PRIMARY KEY, cutout TEXT NOT NULL, render TEXT NOT NULL,
 strategy TEXT NOT NULL, evidence TEXT NOT NULL REFERENCES assets, evidence_hash TEXT NOT NULL,
 baseline TEXT NOT NULL REFERENCES assets, best REAL NOT NULL, tries INTEGER NOT NULL,
 dry INTEGER NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(cutout,render) REFERENCES submissions(cutout,render),
 UNIQUE(cutout,strategy), UNIQUE(cutout,evidence_hash));

CREATE TABLE color_findings(
 id INTEGER PRIMARY KEY, cutout TEXT NOT NULL REFERENCES cutouts,
 run TEXT NOT NULL REFERENCES runs, reviewer TEXT NOT NULL REFERENCES agents,
 evidence TEXT NOT NULL REFERENCES assets, digest TEXT NOT NULL,
 sample TEXT NOT NULL REFERENCES assets, best REAL NOT NULL, tries INTEGER NOT NULL,
 dry INTEGER NOT NULL, detail TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(cutout,digest));

CREATE TABLE benchmarks(
 id INTEGER PRIMARY KEY, run TEXT NOT NULL REFERENCES runs,
 platform TEXT NOT NULL CHECK(platform IN ('desktop','mobile')),
 build TEXT NOT NULL, route TEXT NOT NULL, device TEXT NOT NULL,
 samples TEXT NOT NULL CHECK(json_valid(samples)),
 fps REAL NOT NULL, p50 REAL NOT NULL, p95 REAL NOT NULL, worst REAL NOT NULL,
 status TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE inventory(
 object TEXT PRIMARY KEY REFERENCES objects, kind TEXT NOT NULL CHECK(kind IN ('prop','room','person')),
 owner TEXT NOT NULL CHECK(length(trim(owner))>0), likeness TEXT);

CREATE TABLE cast_rounds(
 id INTEGER PRIMARY KEY, character TEXT NOT NULL REFERENCES characters, run TEXT NOT NULL REFERENCES runs,
 maker TEXT NOT NULL REFERENCES agents, model TEXT NOT NULL REFERENCES assets, rig TEXT NOT NULL,
 evidence TEXT NOT NULL, hashes TEXT NOT NULL, checker TEXT REFERENCES agents, grades TEXT,
 score REAL, detail TEXT, status TEXT NOT NULL DEFAULT 'pending', created DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(character,hashes));

CREATE TABLE assemblies(
 id INTEGER PRIMARY KEY, run TEXT NOT NULL REFERENCES runs, revision TEXT NOT NULL,
 benchmark INTEGER NOT NULL REFERENCES benchmarks, draws INTEGER NOT NULL, triangles INTEGER NOT NULL, valid INTEGER NOT NULL DEFAULT 1,
 created DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE integrated_views(
 assembly INTEGER NOT NULL REFERENCES assemblies, cutout TEXT NOT NULL REFERENCES cutouts,
 render TEXT NOT NULL REFERENCES assets, hash TEXT NOT NULL, checker TEXT NOT NULL REFERENCES agents,
 baseline TEXT NOT NULL REFERENCES assets, grades TEXT, score REAL NOT NULL, detail TEXT NOT NULL,
 status TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(assembly,cutout));

CREATE TABLE view_locks(
 cutout TEXT PRIMARY KEY REFERENCES cutouts, camera TEXT NOT NULL, box TEXT NOT NULL);

CREATE TABLE nodes(
 id TEXT PRIMARY KEY, scene TEXT REFERENCES scenes, parent TEXT REFERENCES nodes DEFERRABLE INITIALLY DEFERRED,
 kind TEXT NOT NULL CHECK(kind IN ('global','project','scene','area','building','apartment','common','room','wall','floor','ceiling','roof','ground','fixture','object','person','animal','light')),
 name TEXT NOT NULL, level INTEGER, module TEXT, object TEXT REFERENCES objects, CHECK(parent IS NOT id));

CREATE TABLE historical_task_events(
 id INTEGER PRIMARY KEY, task TEXT NOT NULL,
 scene TEXT NOT NULL REFERENCES scenes, workflow TEXT NOT NULL,
 description TEXT NOT NULL, status TEXT NOT NULL, agent TEXT, blocker TEXT,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE placement_versions(
 scene TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('object','room','building','map')),
 key TEXT NOT NULL, number INTEGER NOT NULL, hash TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(scene,kind,key,number), UNIQUE(scene,kind,key,hash));

CREATE TABLE placement_checks(
 scene TEXT NOT NULL, object TEXT NOT NULL, object_version INTEGER NOT NULL,
 room TEXT NOT NULL, room_version INTEGER NOT NULL,
 building TEXT NOT NULL, building_version INTEGER NOT NULL, map_version INTEGER NOT NULL,
 verdict TEXT NOT NULL CHECK(verdict IN ('correct','wrong')), method TEXT NOT NULL, checker TEXT NOT NULL,
 revision TEXT NOT NULL, box TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(scene,object,object_version,room_version,building_version,map_version));

CREATE TABLE scene_revision (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL CHECK(revision>=0));

CREATE TRIGGER initial_setting AFTER INSERT ON settings BEGIN
 INSERT INTO settings_history(scope,owner,name,value) VALUES(new.scope,new.owner,new.name,new.value);
END;

CREATE UNIQUE INDEX initial_photo ON photos(scene,asset) WHERE origin='research';

CREATE TRIGGER new_detail AFTER INSERT ON cutouts BEGIN
 UPDATE photos SET saturated=0 WHERE id=new.photo;
END;

CREATE VIEW searchable AS
 SELECT id,description,asset FROM photos UNION ALL
 SELECT id,description,asset FROM cutouts UNION ALL
 SELECT id,description,render FROM objects;

CREATE TRIGGER invalidate AFTER UPDATE OF hash ON assets WHEN old.hash IS NOT new.hash BEGIN
 UPDATE assets SET status='stale' WHERE id IN (
 WITH RECURSIVE affected(id) AS (SELECT output FROM dependencies WHERE input=new.id
 UNION SELECT output FROM dependencies JOIN affected ON input=affected.id) SELECT id FROM affected);
 UPDATE photos SET inspected=0,saturated=0 WHERE asset=new.id;
 UPDATE lighting SET status='stale' WHERE asset IN (SELECT id FROM assets WHERE status='stale');
 UPDATE cutouts SET status='open' WHERE asset=new.id OR sample=new.id OR photo IN (SELECT id FROM photos WHERE asset=new.id);
 UPDATE objects SET status='draft' WHERE render=new.id OR render IN (SELECT id FROM assets WHERE status='stale');
END;

CREATE VIEW catalog AS SELECT * FROM searchable UNION ALL SELECT id,description,asset FROM library;

CREATE TRIGGER changed_evidence AFTER UPDATE OF candidate ON cutouts
 WHEN new.candidate IS NOT NULL BEGIN
 UPDATE objects SET status='draft' WHERE id IN (SELECT object FROM object_references WHERE cutout=new.id);
 UPDATE reviews SET status='stale' WHERE status IN ('accepted','graded')
 AND object IN (SELECT object FROM object_references WHERE cutout=new.id);
END;

CREATE TRIGGER changed_render AFTER UPDATE OF hash ON assets WHEN old.hash IS NOT new.hash BEGIN
 UPDATE cutouts SET checked=NULL,best=NULL,checker=NULL,status='open',
 candidate=NULL,dry=0,finish_reason=NULL
 WHERE new.id IN (asset,sample,candidate) OR photo IN (SELECT id FROM photos WHERE asset=new.id);
END;

CREATE TRIGGER stale_output AFTER UPDATE OF status ON assets WHEN new.status='stale' BEGIN
 UPDATE cutouts SET checked=NULL,best=NULL,checker=NULL,status='open',candidate=NULL,dry=0,finish_reason=NULL
 WHERE new.id IN (asset,sample,candidate);
 UPDATE motions SET status='stale' WHERE asset=new.id;
 UPDATE audio SET status='stale' WHERE asset=new.id;
END;

CREATE TRIGGER reopen_review AFTER UPDATE OF status ON objects WHEN new.status='draft' BEGIN
 UPDATE reviews SET status='stale' WHERE object=new.id AND status='accepted';
END;

CREATE TRIGGER changed_setting AFTER UPDATE ON settings BEGIN
 INSERT INTO settings_history(scope,owner,name,value) VALUES(new.scope,new.owner,new.name,new.value);
END;

CREATE INDEX submission_content ON submissions(cutout,hash);

CREATE INDEX events_by_scene ON task_events(scene,created);

CREATE TRIGGER task_status_added BEFORE INSERT ON tasks
 WHEN new.status IS NULL OR new.status NOT IN ('open','working','blocked','stalled','review','done','superseded') BEGIN
 SELECT RAISE(ABORT,'Task status must be open, working, blocked, stalled, review, done or superseded');
END;

CREATE TRIGGER task_status_changed BEFORE UPDATE OF status ON tasks
 WHEN new.status IS NULL OR new.status NOT IN ('open','working','blocked','stalled','review','done','superseded') BEGIN
 SELECT RAISE(ABORT,'Task status must be open, working, blocked, stalled, review, done or superseded');
END;

CREATE TRIGGER task_added AFTER INSERT ON tasks WHEN new.workflow!='legacy' BEGIN
 INSERT INTO task_events(task,scene,workflow,description,status,agent,blocker)
 VALUES(new.id,new.scene,new.workflow,new.description,new.status,new.agent,new.blocker);
END;

CREATE TRIGGER task_changed AFTER UPDATE ON tasks WHEN new.workflow!='legacy'
 AND (new.status,new.description,new.agent,new.blocker,new.workflow,new.scene)
 IS NOT (old.status,old.description,old.agent,old.blocker,old.workflow,old.scene) BEGIN
 INSERT INTO task_events(task,scene,workflow,description,status,agent,blocker)
 VALUES(new.id,new.scene,new.workflow,new.description,new.status,new.agent,new.blocker);
END;

CREATE TRIGGER same_scene BEFORE INSERT ON task_photos WHEN
 (SELECT scene FROM tasks WHERE id=new.task) IS NOT (SELECT scene FROM photos WHERE id=new.photo)
 BEGIN SELECT RAISE(ABORT,'Photo and task must share a scene'); END;

CREATE INDEX live_index_jobs ON index_jobs(token,until);

CREATE INDEX discovered_target ON discovered_tasks(kind,target);

CREATE VIEW refinement_views AS
 SELECT DISTINCT o.scene,l.object,c.id cutout,c.photo,c.status,c.best,c.tries,c.dry,
 c.sample,c.candidate,a.status sample_status
 FROM object_references l JOIN objects o ON o.id=l.object
 JOIN cutouts c ON c.id=l.cutout AND c.photo=l.photo
 JOIN photos p ON p.id=c.photo AND p.scene=o.scene AND p.origin='research'
 LEFT JOIN assets a ON a.id=c.sample;

CREATE TRIGGER changed_output AFTER UPDATE OF hash,status ON assets
 WHEN new.hash IS NOT old.hash OR (new.status='stale' AND old.status!='stale') BEGIN
 UPDATE cutouts SET status='open',checked=NULL,best=NULL,dry=0,checker=NULL,candidate=NULL,finish_reason=NULL
 WHERE id IN (SELECT v.cutout FROM refinement_views v JOIN objects o ON o.id=v.object WHERE o.render=new.id);
 UPDATE objects SET status='draft' WHERE id IN (
   SELECT cut.object FROM refinement_views cut JOIN photos p ON p.id=cut.photo
   JOIN cutouts c ON c.id=cut.cutout WHERE new.id IN (p.asset,c.asset,c.sample));
 UPDATE characters SET status='stale' WHERE asset=new.id;
 UPDATE motions SET status='stale' WHERE new.id IN (asset,preview);
 UPDATE audio SET status='stale' WHERE asset=new.id;
 UPDATE lighting SET status='stale' WHERE new.id IN (asset,preview);
END;

CREATE TRIGGER new_required_view AFTER INSERT ON object_references
 WHEN new.cutout IS NOT NULL AND EXISTS
 (SELECT 1 FROM photos WHERE id=new.photo AND origin='research') BEGIN
 UPDATE objects SET status='draft' WHERE id=new.object AND status='refined';
END;

CREATE INDEX checker_sample ON scores(cutout,render,kind);

CREATE VIEW retained_grades AS
 SELECT c.id cutout,g.minimum,g.grades,s.detail FROM cutouts c
 JOIN scores s ON s.cutout=c.id AND s.render=c.sample AND s.kind='checker'
 LEFT JOIN checker_grades g ON g.score_id=s.id;

CREATE VIEW object_refinement AS
 SELECT o.*,count(v.cutout) views,
 count(*) FILTER(WHERE v.status='processed' AND v.sample_status='ready') processed,
 CASE WHEN count(v.best)=count(v.cutout) THEN min(v.best) END score,
 min(g.minimum) weakest_grade,
 coalesce(sum(v.tries),0) tries,
 CASE WHEN count(v.cutout)=1 THEN max(v.dry) END dry,
 json_group_object(v.cutout,v.dry) FILTER(WHERE v.cutout IS NOT NULL) dry_by_cutout
 FROM objects o LEFT JOIN refinement_views v ON o.id=v.object
 LEFT JOIN retained_grades g ON g.cutout=v.cutout GROUP BY o.id;

CREATE TRIGGER invalidate_scene_comparison
 AFTER UPDATE OF status,sample ON cutouts
 WHEN old.status IS NOT new.status OR old.sample IS NOT new.sample BEGIN
 DELETE FROM verification WHERE run IN
 (SELECT r.id FROM runs r JOIN photos p ON p.scene=r.scene
 WHERE p.id=new.photo AND p.origin='research' AND r.workflow='refine' AND r.reason IS NULL);
END;

CREATE INDEX benchmark_run ON benchmarks(run,platform,id);

CREATE VIEW routing AS
 SELECT v.cutout, count(*) links,count(i.kind) classified,
 sum(i.kind='person') people,group_concat(distinct i.owner) owners
 FROM refinement_views v LEFT JOIN inventory i ON i.object=v.object GROUP BY v.cutout;

CREATE UNIQUE INDEX one_cast_round ON cast_rounds(character) WHERE status='pending';

CREATE TRIGGER lock_camera BEFORE UPDATE ON capture_views
 WHEN EXISTS(SELECT 1 FROM view_locks l WHERE l.cutout=old.cutout AND (new.camera<>l.camera OR new.box<>l.box))
 BEGIN SELECT RAISE(ABORT,'Scoring view locked. Use reset-view before rebaselining.'); END;

CREATE TRIGGER stale_cast AFTER UPDATE OF hash,status ON assets
 WHEN new.hash<>old.hash OR new.status='stale' BEGIN
 UPDATE characters SET status='stale' WHERE id IN
 (SELECT r.character FROM cast_rounds r,json_each(r.evidence) e WHERE e.value=new.id AND r.status='passed');
 UPDATE cast_rounds SET status='stale' WHERE status IN ('pending','passed') AND
 (model=new.id OR EXISTS(SELECT 1 FROM json_each(evidence) WHERE value=new.id));
END;

CREATE TRIGGER stale_motion AFTER UPDATE OF status,rig,asset ON characters
 WHEN new.status IS NOT 'verified' OR new.asset IS NOT old.asset OR new.rig IS NOT old.rig
 BEGIN UPDATE motions SET status='stale' WHERE character=new.id; END;

CREATE TRIGGER invalidate_merged_baseline AFTER UPDATE OF status,sample ON cutouts
 WHEN old.status='processed' AND (new.status<>'processed' OR new.sample IS NOT old.sample)
 BEGIN
 UPDATE assemblies SET valid=0 WHERE run IN
 (SELECT r.id FROM runs r JOIN photos p ON r.scene=p.scene WHERE p.id=new.photo AND r.reason IS NULL);
 END;

CREATE TRIGGER invalidate_merged_render AFTER UPDATE OF hash,status ON assets
 WHEN new.hash<>old.hash OR new.status='stale'
 BEGIN
 UPDATE assemblies SET valid=0 WHERE id IN (SELECT assembly FROM integrated_views WHERE render=new.id);
 END;

CREATE INDEX node_parent ON nodes(parent);

-- Who asked for each record and each change to it. Work that an AI placed by itself says 'system'.
-- before holds the row as it was, so that one person's changes can be put back. See requested.py.
CREATE TABLE requests(
 id INTEGER PRIMARY KEY, kind TEXT NOT NULL, record TEXT NOT NULL, requested_by TEXT NOT NULL DEFAULT 'system',
 before TEXT CHECK(before IS NULL OR json_valid(before)), created DEFAULT CURRENT_TIMESTAMP);

CREATE INDEX requests_by_person ON requests(requested_by,kind);

CREATE INDEX requests_by_record ON requests(kind,record);

CREATE TRIGGER requested_tasks AFTER INSERT ON tasks BEGIN
 INSERT INTO requests(kind,record) VALUES('tasks',new.id);
END;

CREATE TRIGGER requested_objects AFTER INSERT ON objects BEGIN
 INSERT INTO requests(kind,record) VALUES('objects',new.id);
END;

CREATE TRIGGER requested_photos AFTER INSERT ON photos BEGIN
 INSERT INTO requests(kind,record) VALUES('photos',new.id);
END;

CREATE TRIGGER requested_cutouts AFTER INSERT ON cutouts BEGIN
 INSERT INTO requests(kind,record) VALUES('cutouts',new.id);
END;

CREATE TRIGGER requested_library AFTER INSERT ON library BEGIN
 INSERT INTO requests(kind,record) VALUES('library',new.id);
END;

CREATE TRIGGER requested_reviews AFTER INSERT ON reviews BEGIN
 INSERT INTO requests(kind,record) VALUES('reviews',new.id);
END;
