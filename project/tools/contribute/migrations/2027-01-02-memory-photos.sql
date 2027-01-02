-- Photos, marked pictures and the owner's trust in a memory. Run once, before the release that uses it.
ALTER TABLE memories ADD COLUMN photos TEXT NOT NULL DEFAULT '[]';
ALTER TABLE memories ADD COLUMN show_photos INTEGER NOT NULL DEFAULT 0;
ALTER TABLE memories ADD COLUMN scene TEXT;
ALTER TABLE memories ADD COLUMN verdict TEXT;
ALTER TABLE memories ADD COLUMN x INTEGER;
ALTER TABLE memories ADD COLUMN y INTEGER;
ALTER TABLE memories ADD COLUMN sender TEXT NOT NULL DEFAULT '';
ALTER TABLE memories ADD COLUMN digest TEXT NOT NULL DEFAULT '';
ALTER TABLE memories ADD COLUMN person TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE memories ADD COLUMN trust TEXT NOT NULL DEFAULT 'unchecked';
ALTER TABLE memories ADD COLUMN trust_note TEXT NOT NULL DEFAULT '';
