-- Model tag for a task: only a helper set to this model is offered it. Empty means any model.
ALTER TABLE tasks ADD COLUMN model TEXT NOT NULL DEFAULT '';
