UPDATE settings
SET value='["setup","research","layout","cutouts","refine","characters","motion","audio","lighting","playtest"]'
WHERE scope='global' AND owner='*' AND name='workflows'
 AND json(value)='["setup","research","layout","cutouts","refine","motion","audio","lighting","playtest"]';

CREATE TABLE IF NOT EXISTS setup_answers(
 id INTEGER PRIMARY KEY, run TEXT NOT NULL REFERENCES runs,
 topic TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('user','delegated','open')),
 answer TEXT NOT NULL CHECK(json_valid(answer)), created DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS verification(
 run TEXT PRIMARY KEY REFERENCES runs, evidence TEXT NOT NULL CHECK(json_valid(evidence)),
 created DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS submission_content ON submissions(cutout,hash);
