-- A CPU lease never occupies an assistant slot or earns model tokens.
CREATE TABLE IF NOT EXISTS cpu_tasks(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, recipe TEXT NOT NULL,
  requires TEXT NOT NULL, input TEXT NOT NULL, parent TEXT REFERENCES cpu_tasks(id),
  state TEXT NOT NULL DEFAULT 'open' CHECK (state IN ('open','claimed','done','failed')),
  contributor TEXT REFERENCES contributors(id), session TEXT, lease TEXT, lease_until TEXT,
  attempts INTEGER NOT NULL DEFAULT 0, misses INTEGER NOT NULL DEFAULT 0,
  patience INTEGER NOT NULL CHECK (patience BETWEEN 3 AND 10),
  best REAL, result TEXT, errors INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL, updated TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS cpu_waiting ON cpu_tasks(state, lease_until, created);
CREATE UNIQUE INDEX IF NOT EXISTS cpu_active ON cpu_tasks(contributor) WHERE state='claimed';

CREATE TABLE IF NOT EXISTS cpu_capacity(
  contributor TEXT PRIMARY KEY REFERENCES contributors(id), seen TEXT NOT NULL,
  status TEXT NOT NULL, hardware TEXT NOT NULL);
