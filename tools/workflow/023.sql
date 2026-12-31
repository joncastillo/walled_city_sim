-- Run once on the scene database. Every record that is already there counts as placed by the system.
-- Who asked for each record and each change to it. Work that an AI placed by itself says 'system'.
-- before holds the row as it was, so that one person's changes can be put back. See requested.py.
CREATE TABLE requests(
 id INTEGER PRIMARY KEY, kind TEXT NOT NULL, record TEXT NOT NULL, requested_by TEXT NOT NULL DEFAULT 'system',
 before TEXT CHECK(before IS NULL OR json_valid(before)), created DEFAULT CURRENT_TIMESTAMP);

CREATE INDEX requests_by_person ON requests(requested_by,kind);

CREATE INDEX requests_by_record ON requests(kind,record);

CREATE TRIGGER requested_tasks AFTER INSERT ON tasks BEGIN
 INSERT INTO requests(kind,record) VALUES('tasks',new.id);
END;

CREATE TRIGGER requested_objects AFTER INSERT ON objects BEGIN
 INSERT INTO requests(kind,record) VALUES('objects',new.id);
END;

CREATE TRIGGER requested_photos AFTER INSERT ON photos BEGIN
 INSERT INTO requests(kind,record) VALUES('photos',new.id);
END;

CREATE TRIGGER requested_cutouts AFTER INSERT ON cutouts BEGIN
 INSERT INTO requests(kind,record) VALUES('cutouts',new.id);
END;

CREATE TRIGGER requested_library AFTER INSERT ON library BEGIN
 INSERT INTO requests(kind,record) VALUES('library',new.id);
END;

CREATE TRIGGER requested_reviews AFTER INSERT ON reviews BEGIN
 INSERT INTO requests(kind,record) VALUES('reviews',new.id);
END;

INSERT INTO requests(kind,record) SELECT 'tasks',id FROM tasks;
INSERT INTO requests(kind,record) SELECT 'objects',id FROM objects;
INSERT INTO requests(kind,record) SELECT 'photos',id FROM photos;
INSERT INTO requests(kind,record) SELECT 'cutouts',id FROM cutouts;
INSERT INTO requests(kind,record) SELECT 'library',id FROM library;
INSERT INTO requests(kind,record) SELECT 'reviews',id FROM reviews;
