CREATE TABLE IF NOT EXISTS task_events(
 id INTEGER PRIMARY KEY, task TEXT NOT NULL REFERENCES tasks,
 scene TEXT NOT NULL REFERENCES scenes, workflow TEXT NOT NULL,
 description TEXT NOT NULL, status TEXT NOT NULL, agent TEXT, blocker TEXT,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS events_by_scene ON task_events(scene,created);
INSERT INTO task_events(task,scene,workflow,description,status,agent,blocker,created)
 SELECT id,scene,workflow,description,status,agent,blocker,updated FROM tasks t
 WHERE workflow!='legacy' AND NOT EXISTS(SELECT 1 FROM task_events WHERE task=t.id);
CREATE TRIGGER IF NOT EXISTS task_added AFTER INSERT ON tasks WHEN new.workflow!='legacy' BEGIN
 INSERT INTO task_events(task,scene,workflow,description,status,agent,blocker)
 VALUES(new.id,new.scene,new.workflow,new.description,new.status,new.agent,new.blocker);
END;
CREATE TRIGGER IF NOT EXISTS task_changed AFTER UPDATE ON tasks WHEN new.workflow!='legacy'
 AND (new.status,new.description,new.agent,new.blocker,new.workflow,new.scene)
 IS NOT (old.status,old.description,old.agent,old.blocker,old.workflow,old.scene) BEGIN
 INSERT INTO task_events(task,scene,workflow,description,status,agent,blocker)
 VALUES(new.id,new.scene,new.workflow,new.description,new.status,new.agent,new.blocker);
END;
CREATE TABLE IF NOT EXISTS task_photos(
 task TEXT NOT NULL REFERENCES tasks, photo TEXT NOT NULL REFERENCES photos,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(task,photo));
CREATE TRIGGER IF NOT EXISTS same_scene BEFORE INSERT ON task_photos WHEN
 (SELECT scene FROM tasks WHERE id=new.task) IS NOT (SELECT scene FROM photos WHERE id=new.photo)
 BEGIN SELECT RAISE(ABORT,'Photo and task must share a scene'); END;
