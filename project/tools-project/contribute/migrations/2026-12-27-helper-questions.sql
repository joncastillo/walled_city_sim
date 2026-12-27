CREATE TABLE IF NOT EXISTS helper_questions(
  id TEXT PRIMARY KEY, task TEXT NOT NULL REFERENCES tasks, contributor TEXT NOT NULL REFERENCES contributors,
  stage TEXT NOT NULL, draft TEXT NOT NULL, choices TEXT NOT NULL, created TEXT NOT NULL, expires TEXT NOT NULL,
  preview TEXT, media TEXT, answer TEXT, UNIQUE(task,contributor,stage)
);
CREATE INDEX IF NOT EXISTS helper_questions_inbox ON helper_questions(contributor,expires) WHERE answer IS NULL;
