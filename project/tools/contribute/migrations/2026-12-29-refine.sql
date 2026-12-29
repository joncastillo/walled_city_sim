ALTER TABLE contributors ADD COLUMN refine_limit INTEGER NOT NULL DEFAULT 3 CHECK(refine_limit BETWEEN 3 AND 10);
ALTER TABLE contributions ADD COLUMN before_score REAL CHECK(before_score BETWEEN 0 AND 100);
ALTER TABLE contributions ADD COLUMN result_score REAL CHECK(result_score BETWEEN 0 AND 100);
ALTER TABLE tasks ADD COLUMN score_required INTEGER NOT NULL DEFAULT 0;
