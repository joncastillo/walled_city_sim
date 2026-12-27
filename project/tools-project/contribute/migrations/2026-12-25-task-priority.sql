-- A task with a higher priority is handed out first (0 is usual).
ALTER TABLE tasks ADD COLUMN priority INTEGER NOT NULL DEFAULT 0;
