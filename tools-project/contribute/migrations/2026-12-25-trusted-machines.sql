-- Trusted: set by the owner's machine route only. A trusted key lets the script run the agent with commands (Bash) and auto permissions.
ALTER TABLE contributors ADD COLUMN trusted INTEGER NOT NULL DEFAULT 0;
