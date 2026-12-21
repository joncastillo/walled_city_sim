-- Ownership tree: building > apartment > room > wall > fixture or object.
CREATE TABLE IF NOT EXISTS nodes(
 id TEXT PRIMARY KEY, scene TEXT NOT NULL REFERENCES scenes, parent TEXT REFERENCES nodes DEFERRABLE INITIALLY DEFERRED,
 kind TEXT NOT NULL CHECK(kind IN ('building','apartment','common','room','wall','floor','ceiling','roof','ground','fixture','object','person')),
 name TEXT NOT NULL, level INTEGER, module TEXT, object TEXT REFERENCES objects, CHECK(parent IS NOT id));
CREATE INDEX IF NOT EXISTS node_parent ON nodes(parent);
