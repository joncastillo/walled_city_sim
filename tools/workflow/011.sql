-- Stable work identity is independent of task titles and run IDs.
CREATE TABLE IF NOT EXISTS discovered_tasks(
 task TEXT PRIMARY KEY REFERENCES tasks, kind TEXT NOT NULL, target TEXT NOT NULL,
 phase TEXT NOT NULL, exclude_agent TEXT, fingerprint TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS discovered_target ON discovered_tasks(kind,target);

CREATE VIEW IF NOT EXISTS refinement_views AS
 SELECT DISTINCT o.scene,l.object,c.id cutout,c.photo,c.status,c.best,c.tries,c.dry,
 c.sample,c.candidate,a.status sample_status
 FROM object_references l JOIN objects o ON o.id=l.object
 JOIN cutouts c ON c.id=l.cutout AND c.photo=l.photo
 JOIN photos p ON p.id=c.photo AND p.scene=o.scene AND p.origin='research'
 LEFT JOIN assets a ON a.id=c.sample;

CREATE VIEW IF NOT EXISTS object_refinement AS
 SELECT o.*,count(v.cutout) views,
 count(*) FILTER(WHERE v.status='processed' AND v.sample_status='ready') processed,
 CASE WHEN count(v.best)=count(v.cutout) THEN min(v.best) END score,
 coalesce(sum(v.tries),0) tries,
 CASE WHEN count(v.cutout)=1 THEN max(v.dry) END dry,
 json_group_object(v.cutout,v.dry) FILTER(WHERE v.cutout IS NOT NULL) dry_by_cutout
 FROM objects o LEFT JOIN refinement_views v ON o.id=v.object GROUP BY o.id;

-- Recheck changed outputs even when the registered path stays the same.
CREATE TRIGGER IF NOT EXISTS changed_output AFTER UPDATE OF hash,status ON assets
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
CREATE TRIGGER IF NOT EXISTS new_required_view AFTER INSERT ON object_references
 WHEN new.cutout IS NOT NULL AND EXISTS
 (SELECT 1 FROM photos WHERE id=new.photo AND origin='research') BEGIN
 UPDATE objects SET status='draft' WHERE id=new.object AND status='refined';
END;
