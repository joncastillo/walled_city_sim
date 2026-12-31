-- Where each object comes from. One row for each source an object uses, and for what.
CREATE TABLE IF NOT EXISTS sources(
 id TEXT PRIMARY KEY, title TEXT NOT NULL, link TEXT,
 kind TEXT NOT NULL CHECK(kind IN ('picture','plan','film','model','data','rule')));

-- read: read off this source for this very object. example: the same sort of thing, seen elsewhere.
-- rule: our own estimate, and the file that makes it.
CREATE TABLE IF NOT EXISTS object_sources(
 object TEXT NOT NULL, source TEXT NOT NULL REFERENCES sources,
 tells TEXT NOT NULL CHECK(tells IN ('place','height','look','colour')),
 basis TEXT NOT NULL CHECK(basis IN ('read','example','rule')),
 PRIMARY KEY(object,source,tells));

CREATE INDEX IF NOT EXISTS object_sources_source ON object_sources(source);
