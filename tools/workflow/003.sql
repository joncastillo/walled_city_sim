-- Self-rated streaks cannot establish checker completion.
DELETE FROM settings WHERE name='gain';
ALTER TABLE cutouts ADD COLUMN finish_reason TEXT;
UPDATE cutouts SET dry=0,tries=CASE WHEN checked IS NULL THEN 0 ELSE 1 END,
 status=CASE WHEN status='processed' THEN 'open' ELSE status END
 WHERE legacy IS NOT NULL AND NOT EXISTS
 (SELECT 1 FROM scores WHERE scores.cutout=cutouts.id AND kind='checker');
DROP TRIGGER changed_render;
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
