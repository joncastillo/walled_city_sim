-- What former residents tell on /progress/lived-there.html, without an account. key_hash lets the sender remove it.
CREATE TABLE IF NOT EXISTS memories(id TEXT PRIMARY KEY, at TEXT NOT NULL, language TEXT NOT NULL, text TEXT NOT NULL,
  place TEXT NOT NULL, period TEXT NOT NULL, name TEXT NOT NULL, contact TEXT NOT NULL, quote INTEGER NOT NULL DEFAULT 0,
  sound TEXT, key_hash TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS memories_at ON memories(at);
