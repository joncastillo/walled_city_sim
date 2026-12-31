-- One check for each placed object: the latest. Older checks are in the backup of 2026-12-31.
DELETE FROM placement_checks WHERE rowid NOT IN (
 SELECT id FROM (SELECT rowid AS id, ROW_NUMBER() OVER (
  PARTITION BY scene,object ORDER BY map_version DESC,created DESC,object_version DESC,rowid DESC) AS place
  FROM placement_checks) WHERE place=1);

-- Task statuses come from a fixed list. The event log is off meanwhile, or old tasks would look finished today.
DROP TRIGGER IF EXISTS task_changed;
UPDATE tasks SET blocker='Old status: '||status||CASE WHEN blocker IS NULL THEN '' ELSE '. '||blocker END
 WHERE lower(status) NOT IN ('open','working','blocked','stalled','review','done','superseded','queued')
 OR status='Working';
UPDATE tasks SET status=CASE
 WHEN status IN ('Queued','Working') THEN 'open'
 WHEN lower(status) IN ('done','blocked','superseded') THEN lower(status)
 ELSE 'review' END
 WHERE status NOT IN ('open','working','blocked','stalled','review','done','superseded');

CREATE TRIGGER task_changed AFTER UPDATE ON tasks WHEN new.workflow!='legacy'
 AND (new.status,new.description,new.agent,new.blocker,new.workflow,new.scene)
 IS NOT (old.status,old.description,old.agent,old.blocker,old.workflow,old.scene) BEGIN
 INSERT INTO task_events(task,scene,workflow,description,status,agent,blocker)
 VALUES(new.id,new.scene,new.workflow,new.description,new.status,new.agent,new.blocker);
END;

CREATE TRIGGER IF NOT EXISTS task_status_added BEFORE INSERT ON tasks
 WHEN new.status IS NULL OR new.status NOT IN ('open','working','blocked','stalled','review','done','superseded') BEGIN
 SELECT RAISE(ABORT,'Task status must be open, working, blocked, stalled, review, done or superseded');
END;

CREATE TRIGGER IF NOT EXISTS task_status_changed BEFORE UPDATE OF status ON tasks
 WHEN new.status IS NULL OR new.status NOT IN ('open','working','blocked','stalled','review','done','superseded') BEGIN
 SELECT RAISE(ABORT,'Task status must be open, working, blocked, stalled, review, done or superseded');
END;

UPDATE scene_revision SET revision=revision+1 WHERE id=1;
