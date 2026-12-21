-- Rename by role once. Stable task/run IDs and free text are unchanged.
UPDATE runs SET workflow=CASE workflow WHEN 'layout' THEN 'cutouts' ELSE 'layout' END
 WHERE workflow IN ('structure','layout');
UPDATE tasks SET workflow=CASE workflow WHEN 'layout' THEN 'cutouts' ELSE 'layout' END
 WHERE workflow IN ('structure','layout');
UPDATE progress SET workflow=CASE workflow WHEN 'layout' THEN 'cutouts' ELSE 'layout' END
 WHERE workflow IN ('structure','layout');
UPDATE reviews SET workflow=CASE workflow WHEN 'layout' THEN 'cutouts' ELSE 'layout' END
 WHERE workflow IN ('structure','layout');

-- Map only workflow lists, including custom selections and per-agent snapshots.
CREATE TEMP TABLE stage_lists AS
 WITH lists(original) AS (
  SELECT value FROM settings WHERE name='workflows'
  UNION SELECT value FROM settings_history WHERE name='workflows'
  UNION SELECT json_extract(config,'$.workflows') FROM run_settings
 )
 SELECT original, (SELECT json_group_array(CASE value
   WHEN 'layout' THEN 'cutouts' WHEN 'structure' THEN 'layout' ELSE value END)
   FROM json_each(original)) AS renamed
 FROM lists WHERE EXISTS (SELECT 1 FROM json_each(original) WHERE value IN ('layout','structure'));

UPDATE run_settings SET config=json_set(config,'$.workflows',json(renamed))
 FROM stage_lists WHERE json_extract(config,'$.workflows')=original;
UPDATE settings_history SET value=renamed FROM stage_lists WHERE name='workflows' AND value=original;
UPDATE settings_history SET owner=CASE owner WHEN 'layout' THEN 'cutouts' ELSE 'layout' END
 WHERE scope='workflow' AND owner IN ('structure','layout');

-- These are identifier changes. Preserve the number and dates of historical edits.
DROP TRIGGER changed_setting;
-- Free the old layout key before assigning it to the building stage.
UPDATE settings SET owner='cutouts' WHERE scope='workflow' AND owner='layout';
UPDATE settings SET owner='layout' WHERE scope='workflow' AND owner='structure';
UPDATE settings SET value=renamed FROM stage_lists WHERE name='workflows' AND value=original;
CREATE TRIGGER changed_setting AFTER UPDATE ON settings BEGIN
 INSERT INTO settings_history(scope,owner,name,value) VALUES(new.scope,new.owner,new.name,new.value);
END;
DROP TABLE stage_lists;
