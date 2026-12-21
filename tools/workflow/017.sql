-- Let the tree reach above scenes: global > project > scene > area.
CREATE TEMP TABLE kept_nodes AS SELECT * FROM nodes;
DROP TABLE nodes;
CREATE TABLE nodes(
 id TEXT PRIMARY KEY, scene TEXT REFERENCES scenes, parent TEXT REFERENCES nodes DEFERRABLE INITIALLY DEFERRED,
 kind TEXT NOT NULL CHECK(kind IN ('global','project','scene','area','building','apartment','common','room','wall','floor','ceiling','roof','ground','fixture','object','person','animal','light')),
 name TEXT NOT NULL, level INTEGER, module TEXT, object TEXT REFERENCES objects, CHECK(parent IS NOT id));
INSERT INTO nodes SELECT * FROM kept_nodes;
DROP TABLE kept_nodes;
CREATE INDEX node_parent ON nodes(parent);
