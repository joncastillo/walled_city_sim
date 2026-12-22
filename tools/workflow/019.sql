-- Placement checks, versioned: an object, its room, its building and its map each keep a
-- number that goes up whenever what is in it moves or changes.
CREATE TABLE IF NOT EXISTS placement_versions(
 scene TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('object','room','building','map')),
 key TEXT NOT NULL, number INTEGER NOT NULL, hash TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(scene,kind,key,number), UNIQUE(scene,kind,key,hash));

CREATE TABLE IF NOT EXISTS placement_checks(
 scene TEXT NOT NULL, object TEXT NOT NULL, object_version INTEGER NOT NULL,
 room TEXT NOT NULL, room_version INTEGER NOT NULL,
 building TEXT NOT NULL, building_version INTEGER NOT NULL, map_version INTEGER NOT NULL,
 verdict TEXT NOT NULL CHECK(verdict IN ('correct','wrong')), method TEXT NOT NULL, checker TEXT NOT NULL,
 revision TEXT NOT NULL, box TEXT NOT NULL, created DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(scene,object,object_version,room_version,building_version,map_version));
