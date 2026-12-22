-- A matched in-scene view can cover an assembly with no single photo crop.
-- Keep these checks separate from crop scoring and acceptance.
CREATE TABLE IF NOT EXISTS hierarchy_checks(
 id INTEGER PRIMARY KEY,
 node TEXT NOT NULL, view TEXT NOT NULL, maker TEXT NOT NULL, checker TEXT NOT NULL,
 render TEXT NOT NULL REFERENCES assets, digest TEXT NOT NULL,
 grades TEXT NOT NULL CHECK(json_valid(grades)), score REAL NOT NULL CHECK(score BETWEEN 0 AND 100),
 finding TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 CHECK(maker <> checker), UNIQUE(node,view,digest));

-- The earliest highest grade retains its image. Count only later attempts.
CREATE VIEW IF NOT EXISTS hierarchy_progress AS
 WITH ranked AS (
   SELECT *, row_number() OVER (PARTITION BY node,view ORDER BY score DESC,id) AS rank,
     count(*) OVER (PARTITION BY node,view ORDER BY id DESC) - 1 AS dry
   FROM hierarchy_checks
 )
 SELECT node,view,render AS sample,score AS best,dry,dry>=3 AS cannot_improve
 FROM ranked WHERE rank=1;
