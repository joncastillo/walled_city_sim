-- Preserve custom rubrics and existing run snapshots.
UPDATE settings SET value=json_insert(value,'$[#]','color','$[#]','consistency')
 WHERE scope='global' AND owner='*' AND name='quality_criteria'
 AND json(value)='["scale","construction","materials","wear","reflections","likeness"]';

CREATE TABLE IF NOT EXISTS color_findings(
 id INTEGER PRIMARY KEY, cutout TEXT NOT NULL REFERENCES cutouts,
 run TEXT NOT NULL REFERENCES runs, reviewer TEXT NOT NULL REFERENCES agents,
 evidence TEXT NOT NULL REFERENCES assets, digest TEXT NOT NULL,
 sample TEXT NOT NULL REFERENCES assets, best REAL NOT NULL, tries INTEGER NOT NULL,
 dry INTEGER NOT NULL, detail TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(cutout,digest));

-- A previous scene comparison cannot certify a later edit.
CREATE TRIGGER IF NOT EXISTS invalidate_scene_comparison
 AFTER UPDATE OF status,sample ON cutouts
 WHEN old.status IS NOT new.status OR old.sample IS NOT new.sample BEGIN
 DELETE FROM verification WHERE run IN
 (SELECT r.id FROM runs r JOIN photos p ON p.scene=r.scene
 WHERE p.id=new.photo AND p.origin='research' AND r.workflow='refine' AND r.reason IS NULL);
END;
