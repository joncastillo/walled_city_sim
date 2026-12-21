UPDATE settings SET value='["setup","research","layout","cutouts","refine","characters","motion","audio","lighting","optimize","playtest"]'
 WHERE scope='global' AND owner='*' AND name='workflows'
 AND json(value)='["setup","research","layout","cutouts","refine","characters","motion","audio","lighting","playtest"]';

CREATE TABLE IF NOT EXISTS benchmarks(
 id INTEGER PRIMARY KEY, run TEXT NOT NULL REFERENCES runs,
 platform TEXT NOT NULL CHECK(platform IN ('desktop','mobile')),
 build TEXT NOT NULL, route TEXT NOT NULL, device TEXT NOT NULL,
 samples TEXT NOT NULL CHECK(json_valid(samples)),
 fps REAL NOT NULL, p50 REAL NOT NULL, p95 REAL NOT NULL, worst REAL NOT NULL,
 status TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS benchmark_run ON benchmarks(run,platform,id);
