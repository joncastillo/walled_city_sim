CREATE TABLE IF NOT EXISTS inventory(
 object TEXT PRIMARY KEY REFERENCES objects, kind TEXT NOT NULL CHECK(kind IN ('prop','room','person')),
 owner TEXT NOT NULL CHECK(length(trim(owner))>0), likeness TEXT);
CREATE VIEW IF NOT EXISTS routing AS
 SELECT v.cutout, count(*) links,count(i.kind) classified,
 sum(i.kind='person') people,group_concat(distinct i.owner) owners
 FROM refinement_views v LEFT JOIN inventory i ON i.object=v.object GROUP BY v.cutout;

CREATE TABLE IF NOT EXISTS cast_rounds(
 id INTEGER PRIMARY KEY, character TEXT NOT NULL REFERENCES characters, run TEXT NOT NULL REFERENCES runs,
 maker TEXT NOT NULL REFERENCES agents, model TEXT NOT NULL REFERENCES assets, rig TEXT NOT NULL,
 evidence TEXT NOT NULL, hashes TEXT NOT NULL, checker TEXT REFERENCES agents, grades TEXT,
 score REAL, detail TEXT, status TEXT NOT NULL DEFAULT 'pending', created DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(character,hashes));
CREATE UNIQUE INDEX IF NOT EXISTS one_cast_round ON cast_rounds(character) WHERE status='pending';

CREATE TABLE IF NOT EXISTS assemblies(
 id INTEGER PRIMARY KEY, run TEXT NOT NULL REFERENCES runs, revision TEXT NOT NULL,
 benchmark INTEGER NOT NULL REFERENCES benchmarks, draws INTEGER NOT NULL, triangles INTEGER NOT NULL, valid INTEGER NOT NULL DEFAULT 1,
 created DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS integrated_views(
 assembly INTEGER NOT NULL REFERENCES assemblies, cutout TEXT NOT NULL REFERENCES cutouts,
 render TEXT NOT NULL REFERENCES assets, hash TEXT NOT NULL, checker TEXT NOT NULL REFERENCES agents,
 baseline TEXT NOT NULL REFERENCES assets, grades TEXT, score REAL NOT NULL, detail TEXT NOT NULL,
 status TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(assembly,cutout));
CREATE TABLE IF NOT EXISTS view_locks(
 cutout TEXT PRIMARY KEY REFERENCES cutouts, camera TEXT NOT NULL, box TEXT NOT NULL);
INSERT OR IGNORE INTO view_locks SELECT v.cutout,v.camera,v.box FROM capture_views v
 JOIN cutouts c ON c.id=v.cutout WHERE c.best IS NOT NULL OR c.candidate IS NOT NULL;
CREATE TRIGGER IF NOT EXISTS lock_camera BEFORE UPDATE ON capture_views
 WHEN EXISTS(SELECT 1 FROM view_locks l WHERE l.cutout=old.cutout AND (new.camera<>l.camera OR new.box<>l.box))
 BEGIN SELECT RAISE(ABORT,'Scoring view locked. Use reset-view before rebaselining.'); END;
CREATE TRIGGER IF NOT EXISTS stale_cast AFTER UPDATE OF hash,status ON assets
 WHEN new.hash<>old.hash OR new.status='stale' BEGIN
 UPDATE characters SET status='stale' WHERE id IN
 (SELECT r.character FROM cast_rounds r,json_each(r.evidence) e WHERE e.value=new.id AND r.status='passed');
 UPDATE cast_rounds SET status='stale' WHERE status IN ('pending','passed') AND
 (model=new.id OR EXISTS(SELECT 1 FROM json_each(evidence) WHERE value=new.id));
END;
CREATE TRIGGER IF NOT EXISTS stale_motion AFTER UPDATE OF status,rig,asset ON characters
 WHEN new.status IS NOT 'verified' OR new.asset IS NOT old.asset OR new.rig IS NOT old.rig
 BEGIN UPDATE motions SET status='stale' WHERE character=new.id; END;
CREATE TRIGGER IF NOT EXISTS invalidate_merged_baseline AFTER UPDATE OF status,sample ON cutouts
 WHEN old.status='processed' AND (new.status<>'processed' OR new.sample IS NOT old.sample)
 BEGIN
 UPDATE assemblies SET valid=0 WHERE run IN
 (SELECT r.id FROM runs r JOIN photos p ON r.scene=p.scene WHERE p.id=new.photo AND r.reason IS NULL);
 END;
CREATE TRIGGER IF NOT EXISTS invalidate_merged_render AFTER UPDATE OF hash,status ON assets
 WHEN new.hash<>old.hash OR new.status='stale'
 BEGIN
 UPDATE assemblies SET valid=0 WHERE id IN (SELECT assembly FROM integrated_views WHERE render=new.id);
 END;
