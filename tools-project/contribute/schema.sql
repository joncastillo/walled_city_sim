-- Contributor records for the public site. Apply with wrangler d1 execute (see docs-project/contributors.md).
CREATE TABLE IF NOT EXISTS contributors(id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  token_hash TEXT NOT NULL UNIQUE, weekly_cap INTEGER NOT NULL DEFAULT 0, tools TEXT NOT NULL DEFAULT '',
  blocked INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL, look TEXT NOT NULL DEFAULT '{}');

-- previous is an image address from before the work. needs is any, claude or codex.
CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY, title TEXT NOT NULL, brief TEXT NOT NULL,
  needs TEXT NOT NULL DEFAULT 'any', previous TEXT, state TEXT NOT NULL DEFAULT 'open',
  contributor TEXT REFERENCES contributors, lease_until TEXT, created TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS tasks_state ON tasks(state, created);

-- kind is token, photo, note or money. Only accepted rows count. cents is a gift toward server costs in US cents.
-- image, current and patch are stored file names. A private photo is never shown.
-- A note has a category: bug, scene or dialog. A scene note has a basis: lived, visited or researched.
-- place is the name of the spot. x, y, z are metres in the game world and facing is degrees, from where Mei stood.
CREATE TABLE IF NOT EXISTS contributions(id TEXT PRIMARY KEY, contributor TEXT NOT NULL REFERENCES contributors,
  kind TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', at TEXT NOT NULL, task TEXT REFERENCES tasks,
  model TEXT, tokens INTEGER NOT NULL DEFAULT 0, cents INTEGER NOT NULL DEFAULT 0, text TEXT, place TEXT, basis TEXT, source TEXT, link TEXT,
  image TEXT, previous TEXT, current TEXT, completed TEXT, reviewed TEXT, private INTEGER NOT NULL DEFAULT 0, patch TEXT,
  category TEXT, x REAL, y REAL, z REAL, facing REAL);
CREATE INDEX IF NOT EXISTS contributions_person ON contributions(contributor, state, at);
CREATE INDEX IF NOT EXISTS contributions_state ON contributions(state, at);

-- One row per contributor and period: day:2026-12-23, week:2026-W52, month:2026-12, year:2026 or all.
CREATE TABLE IF NOT EXISTS totals(period TEXT NOT NULL, contributor TEXT NOT NULL REFERENCES contributors,
  tokens INTEGER NOT NULL DEFAULT 0, tasks INTEGER NOT NULL DEFAULT 0, photos INTEGER NOT NULL DEFAULT 0,
  notes INTEGER NOT NULL DEFAULT 0, cents INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(period, contributor));
CREATE INDEX IF NOT EXISTS totals_tokens ON totals(period, tokens DESC);

CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY, n INTEGER NOT NULL);

-- What a contributor bought with coins. look on the contributor says what is worn. See shop.js.
CREATE TABLE IF NOT EXISTS owned(contributor TEXT NOT NULL REFERENCES contributors, item TEXT NOT NULL, price INTEGER NOT NULL,
  at TEXT NOT NULL, PRIMARY KEY(contributor, item));

-- Messages between contributors. The owner hides a message by setting hidden.
CREATE TABLE IF NOT EXISTS chat(id TEXT PRIMARY KEY, contributor TEXT NOT NULL REFERENCES contributors, at TEXT NOT NULL,
  text TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS chat_at ON chat(hidden, at);
