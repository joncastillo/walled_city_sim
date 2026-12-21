CREATE TABLE IF NOT EXISTS checker_grades(
 score_id TEXT PRIMARY KEY REFERENCES scores,
 grades TEXT NOT NULL CHECK(json_valid(grades)),
 minimum REAL NOT NULL CHECK(minimum BETWEEN 0 AND 5));

CREATE TABLE IF NOT EXISTS escalations(
 id INTEGER PRIMARY KEY, cutout TEXT NOT NULL, render TEXT NOT NULL,
 strategy TEXT NOT NULL, evidence TEXT NOT NULL REFERENCES assets, evidence_hash TEXT NOT NULL,
 baseline TEXT NOT NULL REFERENCES assets, best REAL NOT NULL, tries INTEGER NOT NULL,
 dry INTEGER NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(cutout,render) REFERENCES submissions(cutout,render),
 UNIQUE(cutout,strategy), UNIQUE(cutout,evidence_hash));

CREATE INDEX IF NOT EXISTS checker_sample ON scores(cutout,render,kind);
CREATE VIEW IF NOT EXISTS retained_grades AS
 SELECT c.id cutout,g.minimum,g.grades,s.detail FROM cutouts c
 JOIN scores s ON s.cutout=c.id AND s.render=c.sample AND s.kind='checker'
 LEFT JOIN checker_grades g ON g.score_id=s.id;

DROP VIEW IF EXISTS object_refinement;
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
