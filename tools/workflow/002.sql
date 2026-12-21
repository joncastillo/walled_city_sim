-- Keep historical maker estimates in scores. Compare only checker grades.
CREATE TABLE submissions(
 cutout TEXT REFERENCES cutouts, render TEXT REFERENCES assets, hash TEXT NOT NULL,
 maker TEXT NOT NULL REFERENCES agents, run TEXT NOT NULL REFERENCES runs,
 note TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(cutout,render));
ALTER TABLE scores ADD COLUMN kind TEXT DEFAULT 'legacy';
ALTER TABLE scores ADD COLUMN run TEXT REFERENCES runs;
ALTER TABLE cutouts ADD COLUMN candidate TEXT REFERENCES assets;
ALTER TABLE cutouts ADD COLUMN checked REAL;
ALTER TABLE cutouts ADD COLUMN checker TEXT;
UPDATE cutouts SET checked=(SELECT CAST(detail AS REAL) FROM reviews r
 WHERE r.id=cutouts.id AND r.status='graded') WHERE legacy IS NOT NULL;
UPDATE cutouts SET best=checked WHERE legacy IS NOT NULL;
CREATE TRIGGER changed_render AFTER UPDATE OF hash ON assets WHEN old.hash IS NOT new.hash BEGIN
 UPDATE cutouts SET checked=NULL,best=NULL,checker=NULL,status='open'
 WHERE new.id IN (asset,sample,candidate) OR photo IN (SELECT id FROM photos WHERE asset=new.id)
 OR sample IN (SELECT id FROM assets WHERE status='stale');
 UPDATE reviews SET status='stale' WHERE status='accepted' AND object IN
 (SELECT id FROM objects WHERE status='draft');
END;
CREATE TRIGGER changed_evidence AFTER UPDATE OF candidate ON cutouts
 WHEN new.candidate IS NOT NULL BEGIN
 UPDATE objects SET status='draft' WHERE id IN (SELECT object FROM object_references WHERE cutout=new.id);
 UPDATE reviews SET status='stale' WHERE status IN ('accepted','graded')
 AND object IN (SELECT object FROM object_references WHERE cutout=new.id);
END;
