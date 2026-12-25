-- A helper's cancelled task: who gave it up, which agent slot, and when.
CREATE TABLE IF NOT EXISTS cancels(id INTEGER PRIMARY KEY AUTOINCREMENT, task TEXT NOT NULL REFERENCES tasks,
  contributor TEXT NOT NULL REFERENCES contributors, slot INTEGER NOT NULL, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS cancels_at ON cancels(at);
