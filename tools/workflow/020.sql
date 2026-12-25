-- Refining without a pass mark: every try at an object, and where the object stands.
-- An object is refined until its newest tries bring no gain. Then it is complete, with the number of tries it took.
CREATE TABLE IF NOT EXISTS refine_objects(
 key TEXT PRIMARY KEY, title TEXT NOT NULL, model TEXT NOT NULL, object TEXT REFERENCES objects,
 status TEXT NOT NULL CHECK(status IN ('open','complete')), tries INTEGER NOT NULL,
 score REAL, own_score REAL, completed TEXT, updated TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS refine_tries(
 id TEXT PRIMARY KEY, key TEXT NOT NULL REFERENCES refine_objects, number INTEGER NOT NULL, at TEXT,
 worker TEXT NOT NULL, model TEXT NOT NULL, tokens INTEGER, checked REAL, score REAL,
 merged TEXT NOT NULL CHECK(merged IN ('yes','waiting','dropped')));

CREATE INDEX IF NOT EXISTS refine_tries_key ON refine_tries(key, number);
