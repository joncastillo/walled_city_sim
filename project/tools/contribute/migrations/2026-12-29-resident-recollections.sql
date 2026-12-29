CREATE TABLE IF NOT EXISTS recollections (
  id TEXT PRIMARY KEY,
  contributor TEXT NOT NULL REFERENCES contributors(id),
  parent TEXT REFERENCES recollections(id), series TEXT NOT NULL,
  angle TEXT NOT NULL CHECK(angle IN ('main','inside','side','opposite')),
  category TEXT NOT NULL CHECK(category IN ('scene','products','equipment')),
  place TEXT NOT NULL, period TEXT NOT NULL, memory TEXT NOT NULL, correction TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('queued','painting','ready','failed','submitted','imported')),
  created TEXT NOT NULL, claimed TEXT, image TEXT, asset TEXT, seed INTEGER
);
CREATE INDEX IF NOT EXISTS recollections_work ON recollections(state,created);
CREATE INDEX IF NOT EXISTS recollections_by_person ON recollections(contributor,created);
