-- Keep legacy publishers (including older game releases) compatible with the
-- contributor website. Do not change claims, model restrictions or task order.
CREATE VIEW IF NOT EXISTS legacy_task_resources AS
SELECT id, json_set(requires,
  '$.runner', 'assistant',
  '$.cores', coalesce(nullif(json_extract(requires, '$.cores'), 0), CASE WHEN kind IN ('rendering','characters','motion','map') THEN 2 ELSE 1 END),
  '$.ram', coalesce(nullif(json_extract(requires, '$.ram'), 0), CASE WHEN kind IN ('rendering','characters','motion','map') THEN 4 ELSE 1 END),
  '$.disk', coalesce(nullif(json_extract(requires, '$.disk'), 0), 2),
  '$.vram', coalesce(json_extract(requires, '$.vram'), 0),
  '$.gpu', json(CASE WHEN json_extract(requires, '$.vram') > 0 THEN 'true' ELSE 'false' END),
  '$.programs', json(coalesce(json_extract(requires, '$.programs'), '[]'))) AS profile
FROM tasks WHERE json_extract(requires, '$.runner') IS NULL;

CREATE TRIGGER IF NOT EXISTS legacy_task_insert AFTER INSERT ON tasks
WHEN json_extract(NEW.requires, '$.runner') IS NULL
BEGIN
  UPDATE tasks SET requires=(SELECT profile FROM legacy_task_resources WHERE id=NEW.id) WHERE id=NEW.id;
END;

UPDATE tasks SET requires=(SELECT profile FROM legacy_task_resources WHERE id=tasks.id)
WHERE json_extract(requires, '$.runner') IS NULL;
