CREATE TABLE projects(id TEXT PRIMARY KEY);
CREATE TABLE scenes(id TEXT PRIMARY KEY, project TEXT NOT NULL REFERENCES projects);
CREATE TABLE settings(scope TEXT, owner TEXT, name TEXT, value TEXT NOT NULL, PRIMARY KEY(scope,owner,name));
CREATE TABLE settings_history(scope TEXT, owner TEXT, name TEXT, value TEXT, changed DEFAULT CURRENT_TIMESTAMP);
CREATE TRIGGER initial_setting AFTER INSERT ON settings BEGIN
 INSERT INTO settings_history(scope,owner,name,value) VALUES(new.scope,new.owner,new.name,new.value);
END;
CREATE TRIGGER changed_setting AFTER UPDATE ON settings BEGIN
 INSERT INTO settings_history(scope,owner,name,value) VALUES(new.scope,new.owner,new.name,new.value);
END;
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
CREATE UNIQUE INDEX initial_photo ON photos(scene,asset) WHERE origin='research';
CREATE TABLE cutouts(id TEXT PRIMARY KEY, photo TEXT NOT NULL REFERENCES photos, asset TEXT REFERENCES assets,
 description TEXT NOT NULL, box TEXT, status TEXT DEFAULT 'open', sample TEXT REFERENCES assets,
 tries INTEGER DEFAULT 0, dry INTEGER DEFAULT 0, best REAL, legacy TEXT);
CREATE TRIGGER new_detail AFTER INSERT ON cutouts BEGIN
 UPDATE photos SET saturated=0 WHERE id=new.photo;
END;
CREATE TABLE object_references(object TEXT REFERENCES objects, photo TEXT REFERENCES photos,
 cutout TEXT REFERENCES cutouts, UNIQUE(object,photo,cutout));
CREATE TABLE scores(id TEXT PRIMARY KEY, cutout TEXT REFERENCES cutouts, object TEXT REFERENCES objects,
 score REAL, render TEXT REFERENCES assets, detail TEXT, agent TEXT REFERENCES agents, created DEFAULT CURRENT_TIMESTAMP);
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
CREATE TABLE embeddings(kind TEXT, digest TEXT, model TEXT, version TEXT, vector BLOB,
 PRIMARY KEY(kind,digest,model,version));
CREATE TABLE archive(source TEXT PRIMARY KEY, data TEXT);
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
CREATE TABLE library(id TEXT PRIMARY KEY, description TEXT, asset TEXT REFERENCES assets, metadata TEXT);
CREATE VIEW catalog AS SELECT * FROM searchable UNION ALL SELECT id,description,asset FROM library;
