-- The chat has three rooms, and the service greets a new person in the Welcome room.
ALTER TABLE chat ADD COLUMN channel TEXT NOT NULL DEFAULT 'anything';
ALTER TABLE chat ADD COLUMN auto INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS chat_room ON chat(channel, at);
-- A person's picked tasks are a list that stays until each task is done. Run this before the new service goes live.
CREATE TABLE IF NOT EXISTS picks(contributor TEXT NOT NULL REFERENCES contributors, task TEXT NOT NULL REFERENCES tasks, at TEXT NOT NULL,
  PRIMARY KEY(contributor, task));
CREATE INDEX IF NOT EXISTS picks_task ON picks(task);
